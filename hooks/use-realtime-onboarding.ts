import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { connectRealtimeSession } from '../lib/realtime/client';
import {
  ONBOARDING_VOICE_INSTRUCTIONS,
  REALTIME_MODEL,
  REALTIME_VOICE,
} from '../lib/realtime/config';
import { ONBOARDING_TOOLS } from '../lib/realtime/tools';
import type { RealtimeSessionHandle, TranscriptRole } from '../lib/realtime/types';
import { extractProfile } from '../lib/profile/extract';
import type { ConversationMessage, ProfileDraft } from '../lib/profile/types';
import { useProfileDraft } from '../lib/profile/draft-store';
import { useRealtimeTools } from './use-realtime-tools';

type SessionStatus = 'idle' | 'connecting' | 'active' | 'finishing' | 'error';
type OnboardingStage = 'idle' | 'connecting' | 'listening' | 'processing' | 'review' | 'error';

type TranscriptItem = {
  id: string;
  role: TranscriptRole;
  text: string;
  timestamp: number;
};

const profileDraftKeys: (keyof ProfileDraft)[] = [
  'homeZip',
  'neighborhood',
  'ageRange',
  'hoursPerMonth',
  'preferredTimes',
  'issueTags',
  'actions',
  'skills',
  'tools',
  'mobilityNeeds',
  'childcare',
  'languages',
];

export function useRealtimeOnboarding() {
  const {
    profileDraft,
    suggestedIssues,
    setProfileDraft,
    updateProfileDraft,
    setSuggestedIssues,
    resetProfileDraft,
  } = useProfileDraft();
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [stage, setStage] = useState<OnboardingStage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
  const [assistantDraft, setAssistantDraft] = useState('');
  const [completionReason, setCompletionReason] = useState<string | undefined>(undefined);
  const [extractionStatus, setExtractionStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle');
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  const sessionRef = useRef<RealtimeSessionHandle | null>(null);
  const assistantDraftRef = useRef('');
  const transcriptRef = useRef<TranscriptItem[]>([]);

  const buildConversationMessages = useCallback((): ConversationMessage[] => {
    const items = transcriptRef.current;
    const messages = items.map((item) => ({
      role: item.role,
      content: item.text,
      timestamp: item.timestamp,
    }));
    const draft = assistantDraftRef.current.trim();
    if (draft) {
      messages.push({ role: 'assistant', content: draft });
    }
    return messages;
  }, []);

  const disconnectSession = useCallback(async () => {
    try {
      await sessionRef.current?.disconnect();
    } finally {
      sessionRef.current = null;
      setStatus('idle');
    }
  }, []);

  const finish = useCallback(async () => {
    if (status === 'idle' || status === 'finishing') {
      return;
    }

    setStatus('finishing');
    setStage('processing');
    await disconnectSession();

    const messages = buildConversationMessages();
    if (messages.length === 0) {
      setStage('idle');
      return;
    }

    setExtractionStatus('loading');
    setExtractionError(null);

    try {
      const result = await extractProfile(messages);
      setProfileDraft(result.profileDraft);
      setSuggestedIssues(result.suggestedIssues);
      setExtractionStatus('success');
      setStage('review');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Profile extraction failed.';
      setExtractionError(message);
      setExtractionStatus('error');
      setStage('error');
    }
  }, [buildConversationMessages, disconnectSession, status]);

  const cancel = useCallback(async () => {
    if (status === 'idle') {
      return;
    }
    await disconnectSession();
    setStage('idle');
  }, [disconnectSession, status]);

  const toggleMute = useCallback(() => {
    if (!sessionRef.current || status !== 'active') {
      return;
    }
    setIsMuted((current) => {
      const next = !current;
      sessionRef.current?.setMuted(next);
      return next;
    });
  }, [status]);

  const handleToolEvent = useRealtimeTools({
    onProfileUpdate: (draft) => {
      const partial: Partial<ProfileDraft> = {};
      profileDraftKeys.forEach((key) => {
        if (key in draft) {
          partial[key] = draft[key] as ProfileDraft[typeof key];
        }
      });
      updateProfileDraft(partial);
    },
    onIssuesSuggest: (issueTags) => {
      setSuggestedIssues(issueTags);
    },
    onComplete: (reason) => {
      setCompletionReason(reason);
      void finish();
    },
  });

  const appendTranscript = useCallback((role: TranscriptRole, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    setTranscript((current) => [
      ...current,
      {
        id: `${role}-${Date.now()}-${current.length}`,
        role,
        text: trimmed,
        timestamp: Date.now(),
      },
    ]);
  }, []);

  const handleEvent = useCallback(
    (event: { type: string; [key: string]: unknown }) => {
      if (event.type === 'conversation.item.input_audio_transcription.completed') {
        const text = typeof event.transcript === 'string' ? event.transcript : '';
        appendTranscript('user', text);
        return;
      }

      if (event.type === 'response.audio_transcript.delta') {
        const delta = typeof event.delta === 'string' ? event.delta : '';
        if (!delta) {
          return;
        }
        setAssistantDraft((current) => {
          const next = current + delta;
          assistantDraftRef.current = next;
          return next;
        });
        return;
      }

      if (event.type === 'response.text.delta') {
        const delta = typeof event.delta === 'string' ? event.delta : '';
        if (!delta) {
          return;
        }
        setAssistantDraft((current) => {
          const next = current + delta;
          assistantDraftRef.current = next;
          return next;
        });
        return;
      }

      if (event.type === 'response.audio_transcript.done') {
        const finalText =
          typeof event.transcript === 'string'
            ? event.transcript
            : assistantDraftRef.current;
        appendTranscript('assistant', finalText);
        assistantDraftRef.current = '';
        setAssistantDraft('');
        return;
      }

      if (event.type === 'response.text.done') {
        const finalText =
          typeof event.text === 'string' ? event.text : assistantDraftRef.current;
        appendTranscript('assistant', finalText);
        assistantDraftRef.current = '';
        setAssistantDraft('');
        return;
      }

      handleToolEvent(event);
    },
    [appendTranscript, handleToolEvent]
  );

  const start = useCallback(async () => {
    if (status === 'connecting' || status === 'active') {
      return;
    }

    setStatus('connecting');
    setStage('connecting');
    setError(null);
    setCompletionReason(undefined);
    setExtractionStatus('idle');
    setExtractionError(null);
    setIsMuted(false);

    try {
      const session = await connectRealtimeSession({
        model: REALTIME_MODEL,
        voice: REALTIME_VOICE,
        instructions: ONBOARDING_VOICE_INSTRUCTIONS,
        tools: ONBOARDING_TOOLS,
        onEvent: handleEvent,
      });

      sessionRef.current = session;
      setStatus('active');
      setStage('listening');
      session.setMuted(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start session.';
      setError(message);
      setStatus('error');
      setStage('error');
    }
  }, [handleEvent, status]);

  const reset = useCallback(async () => {
    await cancel();
    setTranscript([]);
    setAssistantDraft('');
    assistantDraftRef.current = '';
    setError(null);
    resetProfileDraft();
    setCompletionReason(undefined);
    setExtractionStatus('idle');
    setExtractionError(null);
    setStage('idle');
    setIsMuted(false);
  }, [cancel, resetProfileDraft]);

  useEffect(() => {
    return () => {
      void sessionRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active' && (status === 'active' || status === 'connecting')) {
        void cancel();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [cancel, status]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    if (status === 'active') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    if (status === 'error') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [status]);

  const canStart = stage === 'idle' || stage === 'error';
  const canFinish = stage === 'listening';
  const canCancel = stage === 'connecting';
  const canMute = stage === 'listening';

  return useMemo(
    () => ({
      stage,
      status,
      error,
      transcript,
      assistantDraft,
      profileDraft,
      suggestedIssues,
      completionReason,
      extractionStatus,
      extractionError,
      isMuted,
      canStart,
      canFinish,
      canCancel,
      canMute,
      start,
      finish,
      cancel,
      toggleMute,
      reset,
    }),
    [
      stage,
      status,
      error,
      transcript,
      assistantDraft,
      profileDraft,
      suggestedIssues,
      completionReason,
      extractionStatus,
      extractionError,
      isMuted,
      canStart,
      canFinish,
      canCancel,
      canMute,
      start,
      finish,
      cancel,
      toggleMute,
      reset,
    ]
  );
}
