import { startListening } from '../../server/listening/listeningCore.js';

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode');
  const variantId = searchParams.get('variantId');
  const excludeId = searchParams.get('excludeId');
  const authHeader = request.headers.get('authorization');
  const { status, body } = startListening(mode, variantId, excludeId, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
