import { oidcEnabled, startLogin } from '@/server/bff';
export const runtime = 'nodejs';
export async function GET(request: Request) {
    if (!oidcEnabled()) return new Response(null, { status: 404 });
    try { return await startLogin(request); } catch { return Response.json({ title: 'identity_unavailable' }, { status: 503 }); }
}
