import { getApiBaseUrl } from '../api/base-url';
import type { ProfileDraft } from './types';

type ProfileResponse = {
  profileDraft: ProfileDraft | null;
};

export async function fetchProfile(userId: string) {
  const response = await fetch(
    `${getApiBaseUrl()}/api/profile?userId=${encodeURIComponent(userId)}`
  );

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Profile request failed (${response.status}): ${message}`);
  }

  const data = (await response.json()) as ProfileResponse;
  return data.profileDraft;
}

export async function saveProfile(userId: string, profileDraft: ProfileDraft) {
  const response = await fetch(`${getApiBaseUrl()}/api/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, profileDraft }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Profile save failed (${response.status}): ${message}`);
  }

  const data = (await response.json()) as ProfileResponse;
  if (!data.profileDraft) {
    throw new Error('Profile save failed: missing profile draft.');
  }
  return data.profileDraft;
}

export async function patchProfile(
  userId: string,
  profileDraft: Partial<ProfileDraft>
) {
  const response = await fetch(`${getApiBaseUrl()}/api/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, profileDraft }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Profile update failed (${response.status}): ${message}`);
  }

  const data = (await response.json()) as ProfileResponse;
  if (!data.profileDraft) {
    throw new Error('Profile update failed: missing profile draft.');
  }
  return data.profileDraft;
}
