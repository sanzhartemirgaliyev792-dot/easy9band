import { evaluateEssay } from '../server/evaluateCore.js';
import { extractRequestClientIp, readJsonBody } from '../server/httpUtils.js';

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJsonBody(request, 64 * 1024);
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const clientIp = extractRequestClientIp(request);
  const clientId = request.headers.get('x-client-id') ?? undefined;

  const { status, body: payload } = await evaluateEssay(parsed.body, {
    clientIp,
    clientId,
  });
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
