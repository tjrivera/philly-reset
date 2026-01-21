import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchProfile, patchProfile, saveProfile } from '../lib/profile/api';
import { useProfileDraft } from '../lib/profile/draft-store';
import { useClientId } from './use-client-id';

type ProfileSyncStatus = 'idle' | 'loading' | 'saving' | 'error';

type UseProfileResult = {
  status: ProfileSyncStatus;
  error: string | null;
  isReady: boolean;
  hasRemoteProfile: boolean;
  refreshProfile: () => Promise<void>;
  saveChanges: () => Promise<void>;
};

export function useProfile(): UseProfileResult {
  const { profileDraft, setProfileDraft } = useProfileDraft();
  const { clientId, status: clientStatus, error: clientError } = useClientId();
  const [status, setStatus] = useState<ProfileSyncStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [hasRemoteProfile, setHasRemoteProfile] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (!clientId) {
      return;
    }
    setStatus('loading');
    setError(null);
    try {
      const profile = await fetchProfile(clientId);
      if (profile) {
        setProfileDraft(profile);
        setHasRemoteProfile(true);
      } else {
        setHasRemoteProfile(false);
      }
      setStatus('idle');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Unable to load profile.');
    }
  }, [clientId, setProfileDraft]);

  const saveChanges = useCallback(async () => {
    if (!clientId) {
      setStatus('error');
      setError(clientError ?? 'Preparing your session. Please try again.');
      return;
    }
    setStatus('saving');
    setError(null);
    try {
      const savedProfile = hasRemoteProfile
        ? await patchProfile(clientId, profileDraft)
        : await saveProfile(clientId, profileDraft);
      setProfileDraft(savedProfile);
      setHasRemoteProfile(true);
      setStatus('idle');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  }, [clientError, clientId, hasRemoteProfile, profileDraft, setProfileDraft]);

  useEffect(() => {
    if (clientStatus === 'ready' && clientId) {
      void refreshProfile();
    }
  }, [clientId, clientStatus, refreshProfile]);

  useEffect(() => {
    if (clientStatus === 'error') {
      setStatus('error');
      setError(clientError ?? 'Unable to create client ID.');
    }
  }, [clientError, clientStatus]);

  const isReady = clientStatus === 'ready' && Boolean(clientId);

  return useMemo(
    () => ({
      status,
      error,
      isReady,
      hasRemoteProfile,
      refreshProfile,
      saveChanges,
    }),
    [status, error, isReady, hasRemoteProfile, refreshProfile, saveChanges]
  );
}
