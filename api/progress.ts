import { handleProgressGet, handleProgressPost } from '../server/liveProgressCore.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const sessionCode = url.searchParams.get('sessionCode');
  const authHeader = request.headers.get('authorization');

  const { status, body } = await handleProgressGet({ sessionCode }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Некорректный запрос.' }, { status: 400 });
  }

  const { status, body: payload } = await handleProgressPost(body);
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
