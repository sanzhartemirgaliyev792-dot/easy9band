import { evaluateEssay } from '../server/evaluateCore.js';

export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Некорректный запрос.' }, { status: 400 });
  }

  const clientIp =
    request.headers.get('x-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    'unknown';
  const clientId = request.headers.get('x-client-id') ?? undefined;

  const { status, body: payload } = await evaluateEssay(body, {
    clientIp,
    clientId,
  });
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
