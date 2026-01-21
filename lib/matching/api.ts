import { getApiBaseUrl } from '../api/base-url';
import type { OrgMatch } from '../../matching/types';

type MatchesResponse = {
  matches: OrgMatch[];
};

type FollowRecord = {
  orgId: string;
  actions: string[];
};

type FollowsResponse = {
  follows: FollowRecord[];
};

export async function fetchMatches(issueTags: string[]) {
  const response = await fetch(`${getApiBaseUrl()}/api/matches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ issueTags }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Matches request failed (${response.status}): ${message}`);
  }

  const data = (await response.json()) as MatchesResponse;
  return data.matches;
}

export async function fetchFollows(userId: string) {
  const response = await fetch(
    `${getApiBaseUrl()}/api/follows?userId=${encodeURIComponent(userId)}`
  );

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Follows request failed (${response.status}): ${message}`);
  }

  const data = (await response.json()) as FollowsResponse;
  return data.follows;
}

export async function followOrg(userId: string, orgId: string, actions?: string[]) {
  const response = await fetch(`${getApiBaseUrl()}/api/follows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, orgId, actions }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Follow request failed (${response.status}): ${message}`);
  }
}

export async function unfollowOrg(userId: string, orgId: string) {
  const response = await fetch(
    `${getApiBaseUrl()}/api/follows/${orgId}?userId=${encodeURIComponent(userId)}`,
    {
    method: 'DELETE',
    }
  );

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Unfollow request failed (${response.status}): ${message}`);
  }
}
