import {
  handleListeningAudioGet,
  handleListeningAudioPost,
} from '../../server/listening/audioJobCore.js';

export async function GET(request: Request): Promise<Response> {
  const authHeader = request.headers.get('authorization');
  const { status, body } = await handleListeningAudioGet(authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const authHeader = request.headers.get('authorization');
  const { status, body: payload } = await handleListeningAudioPost(body, authHeader);
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}
