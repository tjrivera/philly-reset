import { useEffect, useMemo, useState } from 'react';
import { fetchFollows } from '../lib/matching/api';
import { useClientId } from './use-client-id';

export function useFollows() {
  const { clientId, status: clientStatus, error: clientError } = useClientId();
  const [followedOrgIds, setFollowedOrgIds] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clientId) {
      return;
    }

    let isMounted = true;
    setStatus('loading');
    setError(null);

    fetchFollows(clientId)
      .then((data) => {
        if (!isMounted) {
          return;
        }
        setFollowedOrgIds(data.map((item) => item.orgId));
        setStatus('idle');
      })
      .catch((err) => {
        if (!isMounted) {
          return;
        }
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Unable to load follows.');
      });

    return () => {
      isMounted = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (clientStatus === 'error') {
      setStatus('error');
      setError(clientError ?? 'Unable to create client ID.');
    }
  }, [clientError, clientStatus]);

  return useMemo(
    () => ({
      followedOrgIds,
      status,
      error,
      isLoading: status === 'loading' || clientStatus === 'loading',
    }),
    [followedOrgIds, status, error, clientStatus]
  );
}
