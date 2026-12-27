import { handleSessionsGet, handleSessionsPost } from '../server/schoolCore.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  const code = url.searchParams.get('code');
  const authHeader = request.headers.get('authorization');

  const { status, body } = await handleSessionsGet({ action, code }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Некорректный запрос.' }, { status: 400 });
  }

  const authHeader = request.headers.get('authorization');
  const clientIp =
    request.headers.get('x-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    'unknown';
  const { status, body: payload } = await handleSessionsPost(body, authHeader, { clientIp });
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
