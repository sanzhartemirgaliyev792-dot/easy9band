import { startListening } from '../../server/listening/listeningCore.js';

export async function GET(): Promise<Response> {
  const { status, body } = startListening();
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
