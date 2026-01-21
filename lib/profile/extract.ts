import { getApiBaseUrl } from '../api/base-url';
import type { ConversationMessage, ProfileExtractResponse } from './types';

export async function extractProfile(messages: ConversationMessage[], baseUrl?: string) {
  if (messages.length === 0) {
    throw new Error('No transcript available for extraction.');
  }

  const apiBaseUrl = baseUrl ?? getApiBaseUrl();
  const response = await fetch(`${apiBaseUrl}/api/profile/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Profile extraction failed (${response.status}): ${message}`);
  }

  return (await response.json()) as ProfileExtractResponse;
}
