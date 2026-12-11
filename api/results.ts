import {
  handleResultsDelete,
  handleResultsGet,
  handleResultsPost,
} from '../server/schoolCore.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const sessionCode = url.searchParams.get('sessionCode');
  const authHeader = request.headers.get('authorization');

  const { status, body } = await handleResultsGet({ sessionCode }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Некорректный запрос.' }, { status: 400 });
  }

  const { status, body: payload } = await handleResultsPost(body);
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  const sessionCode = url.searchParams.get('sessionCode');
  const authHeader = request.headers.get('authorization');

  const { status, body } = await handleResultsDelete({ id, sessionCode }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
