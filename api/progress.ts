import { handleProgressGet, handleProgressPost } from '../server/liveProgressCore.js';
import { extractRequestClientIp, readJsonBody } from '../server/httpUtils.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const sessionCode = url.searchParams.get('sessionCode');
  const authHeader = request.headers.get('authorization');

  const { status, body } = await handleProgressGet({ sessionCode }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJsonBody(request, 16 * 1024);
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const clientIp = extractRequestClientIp(request);
  const { status, body: payload } = await handleProgressPost(parsed.body, { clientIp });
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
