import { Platform } from 'react-native';
import {
  RTCPeerConnection,
  RTCSessionDescription,
  mediaDevices,
  type MediaStream,
} from 'react-native-webrtc';
import { configureAudioSession, resetAudioSession } from '../audio/session';
import {
  REALTIME_AUDIO_FORMAT,
  REALTIME_TURN_DETECTION,
} from './config';
import { getApiBaseUrl } from '../api/base-url';
import { getRealtimeClientSecret } from './token';
import type {
  RealtimeClientEvent,
  RealtimeServerEvent,
  RealtimeSessionHandle,
  RealtimeSessionOptions,
} from './types';

const OPENAI_REALTIME_ENDPOINT = 'https://api.openai.com/v1/realtime';
const DATA_CHANNEL_LABEL = 'oai-events';

type RealtimeDataChannel = {
  readyState: string;
  send: (data: string) => void;
  close: () => void;
  onmessage: ((event: { data: string }) => void) | null;
  onopen: (() => void) | null;
};

export async function connectRealtimeSession(
  options: RealtimeSessionOptions
): Promise<RealtimeSessionHandle> {
  if (Platform.OS === 'web') {
    throw new Error('Realtime voice onboarding is available on native devices only.');
  }

  await configureAudioSession();

  let mediaStream: MediaStream | null = null;
  let remoteStream: MediaStream | null = null;
  let peerConnection: RTCPeerConnection | null = null;
  let dataChannel: RealtimeDataChannel | null = null;
  let sessionCreated = false;
  const pendingEvents: RealtimeClientEvent[] = [];
  const flushPendingEvents = () => {
    if (!dataChannel || dataChannel.readyState !== 'open' || !sessionCreated) {
      return;
    }
    while (pendingEvents.length > 0) {
      const event = pendingEvents.shift();
      if (event) {
        dataChannel.send(JSON.stringify(event));
      }
    }
  };
  const setMuted = (muted: boolean) => {
    mediaStream?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  };

  try {
    mediaStream = await mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });

    peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    peerConnection.ontrack = (event) => {
      const [stream] = event.streams;
      if (stream) {
        remoteStream = stream;
      }
    };

    mediaStream.getTracks().forEach((track) => {
      peerConnection?.addTrack(track, mediaStream as MediaStream);
    });

    dataChannel = peerConnection.createDataChannel(
      DATA_CHANNEL_LABEL
    ) as RealtimeDataChannel;
    dataChannel.onmessage = (event) => {
      const parsed = safeParseEvent(event.data);
      if (!parsed) {
        return;
      }
      if (parsed.type === 'session.created') {
        sessionCreated = true;
        flushPendingEvents();
      }
      options.onEvent?.(parsed);
    };

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    const localDescription = peerConnection.localDescription;
    if (!localDescription?.sdp) {
      throw new Error('Failed to create local session description.');
    }

    const baseUrl = getApiBaseUrl();
    const { token } = await getRealtimeClientSecret(baseUrl);

    const response = await fetch(`${OPENAI_REALTIME_ENDPOINT}?model=${options.model}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/sdp',
      },
      body: localDescription.sdp,
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`Realtime SDP exchange failed (${response.status}): ${message}`);
    }

    const remoteSdp = await response.text();
    await peerConnection.setRemoteDescription(
      new RTCSessionDescription({ type: 'answer', sdp: remoteSdp })
    );

    const sendEvent = (event: RealtimeClientEvent) => {
      if (!dataChannel || dataChannel.readyState !== 'open') {
        return;
      }
      if (!sessionCreated) {
        pendingEvents.push(event);
        return;
      }
      dataChannel.send(JSON.stringify(event));
    };

    dataChannel.onopen = () => {
      sendEvent({
        type: 'session.update',
        session: {
          modalities: ['audio', 'text'],
          instructions: options.instructions,
          voice: options.voice,
          input_audio_format: REALTIME_AUDIO_FORMAT,
          output_audio_format: REALTIME_AUDIO_FORMAT,
          turn_detection: REALTIME_TURN_DETECTION,
          tools: options.tools ?? [],
        },
      });

      sendEvent({
        type: 'response.create',
        response: {
          modalities: ['audio', 'text'],
        },
      });
    };

    const disconnect = async () => {
      dataChannel?.close();
      peerConnection?.close();
      mediaStream?.getTracks().forEach((track) => track.stop());
      remoteStream?.getTracks().forEach((track) => track.stop());
      await resetAudioSession();
    };

    return { sendEvent, disconnect, setMuted };
  } catch (error) {
    if (dataChannel) {
      dataChannel.close();
    }
    if (peerConnection) {
      peerConnection.close();
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
    }
    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => track.stop());
    }
    await resetAudioSession();
    throw error;
  }
}

function safeParseEvent(payload: string): RealtimeServerEvent | null {
  try {
    const parsed = JSON.parse(payload) as RealtimeServerEvent;
    if (!parsed || typeof parsed.type !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
