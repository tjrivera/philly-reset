import { useCallback, useEffect, useMemo, useState } from 'react';
import { HELP_ACTIONS, ORG_MATCHES } from '../matching/fixtures';
import { fetchFollows, fetchMatches, followOrg, unfollowOrg } from '../lib/matching/api';
import { useClientId } from './use-client-id';

type ActionsByOrg = Record<string, string[]>;

export function useMatches(issueTags: string[]) {
  const [matches, setMatches] = useState(ORG_MATCHES);
  const [followedOrgIds, setFollowedOrgIds] = useState<string[]>([]);
  const [actionsByOrg, setActionsByOrg] = useState<ActionsByOrg>({});
  const [matchesStatus, setMatchesStatus] = useState<'idle' | 'loading' | 'error'>(
    'loading'
  );
  const [followsStatus, setFollowsStatus] = useState<'idle' | 'loading' | 'error'>(
    'loading'
  );
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [followsError, setFollowsError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const { clientId, status: clientStatus, error: clientError } = useClientId();
  const canFollow = clientStatus === 'ready' && Boolean(clientId);

  useEffect(() => {
    let isMounted = true;
    setMatchesStatus('loading');
    setMatchesError(null);

    fetchMatches(issueTags)
      .then((data) => {
        if (!isMounted) {
          return;
        }
        setMatches(data);
        setMatchesStatus('idle');
      })
      .catch((err) => {
        if (!isMounted) {
          return;
        }
        setMatches(ORG_MATCHES);
        setMatchesStatus('error');
        setMatchesError(err instanceof Error ? err.message : 'Unable to load matches.');
      });

    return () => {
      isMounted = false;
    };
  }, [issueTags]);

  useEffect(() => {
    if (!clientId) {
      return;
    }

    let isMounted = true;
    setFollowsStatus('loading');
    setFollowsError(null);

    fetchFollows(clientId)
      .then((data) => {
        if (!isMounted) {
          return;
        }
        setFollowsStatus('idle');
        setFollowedOrgIds(data.map((item) => item.orgId));
        const nextActions: ActionsByOrg = {};
        data.forEach((item) => {
          if (item.actions.length > 0) {
            nextActions[item.orgId] = item.actions;
          }
        });
        setActionsByOrg(nextActions);
      })
      .catch((err) => {
        if (!isMounted) {
          return;
        }
        setFollowsStatus('error');
        setFollowsError(err instanceof Error ? err.message : 'Unable to load follows.');
      });

    return () => {
      isMounted = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (clientStatus === 'error') {
      setFollowsStatus('error');
      setFollowsError(clientError ?? 'Unable to create client ID.');
    }
  }, [clientError, clientStatus]);

  const toggleFollow = useCallback(
    async (orgId: string) => {
      if (!clientId) {
        setSyncError(clientError ?? 'Preparing your session. Please try again.');
        return;
      }

      const isFollowed = followedOrgIds.includes(orgId);
      setFollowedOrgIds((current) => {
        if (current.includes(orgId)) {
          return current.filter((id) => id !== orgId);
        }
        return [...current, orgId];
      });

      setActionsByOrg((current) => {
        if (current[orgId]) {
          const next = { ...current };
          delete next[orgId];
          return next;
        }
        return current;
      });

      try {
        if (isFollowed) {
          await unfollowOrg(clientId, orgId);
        } else {
          await followOrg(clientId, orgId);
        }
        setSyncError(null);
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to update follow.');
        setFollowedOrgIds((current) => {
          if (isFollowed) {
            return [...current, orgId];
          }
          return current.filter((id) => id !== orgId);
        });
      }
    },
    [clientError, clientId, followedOrgIds]
  );

  const updateActions = useCallback(
    async (orgId: string, nextActions: string[]) => {
      if (!clientId) {
        setSyncError(clientError ?? 'Preparing your session. Please try again.');
        return;
      }
      try {
        await followOrg(clientId, orgId, nextActions);
        setSyncError(null);
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to update actions.');
      }
    },
    [clientError, clientId]
  );

  const toggleAction = useCallback(
    (orgId: string, action: string) => {
      setActionsByOrg((current) => {
        const selected = current[orgId] ?? [];
        const next = selected.includes(action)
          ? selected.filter((item) => item !== action)
          : [...selected, action];
        void updateActions(orgId, next);
        return {
          ...current,
          [orgId]: next,
        };
      });
    },
    [updateActions]
  );

  const isLoading =
    matchesStatus === 'loading' ||
    followsStatus === 'loading' ||
    clientStatus === 'loading';
  const error = syncError ?? matchesError ?? followsError ?? clientError;

  return useMemo(
    () => ({
      matches,
      actionOptions: HELP_ACTIONS,
      followedOrgIds,
      actionsByOrg,
      canFollow,
      matchesStatus,
      followsStatus,
      isLoading,
      error,
      toggleFollow,
      toggleAction,
    }),
    [
      matches,
      followedOrgIds,
      actionsByOrg,
      canFollow,
      matchesStatus,
      followsStatus,
      isLoading,
      error,
      toggleFollow,
      toggleAction,
    ]
  );
}
