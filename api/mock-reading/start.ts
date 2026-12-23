import { startMockReading } from '../../server/reading/mockReadingCore.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const excludeId = url.searchParams.get('excludeId');
  const variantId = url.searchParams.get('variantId');
  const seenRaw = url.searchParams.get('seen') ?? '';
  const seenIds = seenRaw
    ? seenRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const partIndexRaw = url.searchParams.get('partIndex');
  const partIndex =
    partIndexRaw !== null && partIndexRaw !== '' && Number.isInteger(Number(partIndexRaw))
      ? Number(partIndexRaw)
      : null;

  const authHeader = request.headers.get('authorization');
  const { status, body } = startMockReading(excludeId, variantId, seenIds, authHeader, partIndex);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
