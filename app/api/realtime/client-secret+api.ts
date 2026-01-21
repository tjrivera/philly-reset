export async function POST() {
  return Response.json(
    {
      error:
        'Token minting not implemented. Wire a Cloudflare Worker to call /v1/realtime/client_secrets.',
    },
    { status: 501 }
  );
}
