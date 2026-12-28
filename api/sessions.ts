import { handleSessionsGet, handleSessionsPost } from '../server/schoolCore.js';
import { extractRequestClientIp, readJsonBody } from '../server/httpUtils.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  const code = url.searchParams.get('code');
  const authHeader = request.headers.get('authorization');
  const clientIp = extractRequestClientIp(request);

  const { status, body } = await handleSessionsGet({ action, code }, authHeader, { clientIp });
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJsonBody(request, 24 * 1024);
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const authHeader = request.headers.get('authorization');
  const clientIp = extractRequestClientIp(request);
  const { status, body: payload } = await handleSessionsPost(parsed.body, authHeader, { clientIp });
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
