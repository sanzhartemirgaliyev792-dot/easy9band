import { submitMockReading } from '../../server/reading/mockReadingCore.js';
import { checkEndpointRateLimit, extractRequestClientIp, readJsonBody } from '../../server/httpUtils.js';

export async function POST(request: Request): Promise<Response> {
  const rl = await checkEndpointRateLimit({
    namespace: 'reading-submit',
    key: extractRequestClientIp(request),
    limit: 400,
    windowSec: 15 * 60,
  });
  if (!rl.allowed) {
    return Response.json(
      { error: 'Слишком много отправок Reading. Попробуйте чуть позже.' },
      { status: rl.status ?? 429, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const parsed = await readJsonBody(request, 24 * 1024);
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const { status, body: payload } = submitMockReading(parsed.body);
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
