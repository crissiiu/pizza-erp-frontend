import { finishLogin, oidcEnabled } from '@/server/bff';
export const runtime = 'nodejs';
export async function GET(request: Request) {
    if (!oidcEnabled()) return new Response(null, { status: 404 });
    try { return await finishLogin(request); } catch { return Response.json({ title: 'oidc_callback_failed' }, { status: 400 }); }
}
