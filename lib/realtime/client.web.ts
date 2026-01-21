import type { RealtimeSessionHandle, RealtimeSessionOptions } from './types';

export async function connectRealtimeSession(
  _options: RealtimeSessionOptions
): Promise<RealtimeSessionHandle> {
  throw new Error('Realtime voice onboarding is not available on web.');
}
