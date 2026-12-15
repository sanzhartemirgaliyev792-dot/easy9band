import { handleDeveloperDelete, handleDeveloperGet } from '../server/developerCore.js';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  const authHeader = request.headers.get('authorization');
  const { status, body } = await handleDeveloperGet({ action }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  const authHeader = request.headers.get('authorization');
  const { status, body } = await handleDeveloperDelete({ action }, authHeader);
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
