import { useCallback, useMemo, useState } from 'react';
import { extractProfile } from '../lib/profile/extract';
import { useProfileDraft } from '../lib/profile/draft-store';

export function useTextOnboarding() {
  const { profileDraft, suggestedIssues, setProfileDraft, setSuggestedIssues, resetProfileDraft } =
    useProfileDraft();
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>(
    'idle'
  );
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) {
      setError('Please share a few sentences before submitting.');
      setStatus('error');
      return;
    }

    setStatus('processing');
    setError(null);

    try {
      const result = await extractProfile([
        {
          role: 'user',
          content: trimmed,
          timestamp: Date.now(),
        },
      ]);
      setProfileDraft(result.profileDraft);
      setSuggestedIssues(result.suggestedIssues);
      setStatus('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Profile extraction failed.';
      setError(message);
      setStatus('error');
    }
  }, [setProfileDraft, setSuggestedIssues]);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
    resetProfileDraft();
  }, [resetProfileDraft]);

  return useMemo(
    () => ({
      status,
      error,
      profileDraft,
      suggestedIssues,
      submit,
      reset,
    }),
    [status, error, profileDraft, suggestedIssues, submit, reset]
  );
}
