export type RealtimeTokenResponse = {
  token: string;
  expiresAt: number;
};

export async function getRealtimeClientSecret(baseUrl: string) {
  const response = await fetch(`${baseUrl}/api/realtime/client-secret`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Token minting failed (${response.status}): ${message}`);
  }

  return (await response.json()) as RealtimeTokenResponse;
}
