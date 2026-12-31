import http from 'node:http';
import https from 'node:https';
import { bffProxy, oidcEnabled } from '@/server/bff';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
async function proxy(request: Request) {
    if (oidcEnabled()) {
        try { return await bffProxy(request); }
        catch { return Response.json({ title: 'bff_unavailable' }, { status: 503, headers: { 'cache-control': 'no-store' } }); }
    }
    const base = new URL(process.env.API_BASE_URL ?? 'http://127.0.0.1:5383/api');
    const incoming = new URL(request.url);
    const target = new URL(base.origin + base.pathname.replace(/\/$/, '') + incoming.pathname.slice(4) + incoming.search);
    const body = await request.arrayBuffer();
    if (body.byteLength > 1048576)
        return Response.json({ detail: 'Request body quá lớn.' }, { status: 413 });
    const headers: Record<string, string> = {};
    for (const name of ['cookie', 'content-type', 'x-csrf-token', 'if-match', 'idempotency-key', 'accept']) {
        const value = request.headers.get(name);
        if (value)
            headers[name] = value;
    }
    headers.host = request.headers.get('host') ?? incoming.host;
    if (body.byteLength)
        headers['content-length'] = String(body.byteLength);
    return new Promise<Response>(resolve => {
        const transport = target.protocol === 'https:' ? https : http;
        const upstream = transport.request(target, { method: request.method, headers }, response => { const chunks: Buffer[] = []; response.on('data', chunk => chunks.push(Buffer.from(chunk))); response.on('end', () => { const out = new Headers({ 'cache-control': 'no-store' }); for (const name of ['content-type', 'etag', 'location', 'retry-after', 'set-cookie']) {
            const value = response.headers[name];
            if (Array.isArray(value))
                value.forEach(v => out.append(name, v));
            else if (value)
                out.set(name, value);
        } const status = response.statusCode ?? 502; resolve(new Response([204, 304].includes(status) ? null : Buffer.concat(chunks), { status, headers: out })); }); response.on('error', () => resolve(Response.json({ detail: 'Kết nối backend bị gián đoạn.' }, { status: 502 }))); });
        upstream.setTimeout(30000, () => upstream.destroy(new Error('timeout')));
        upstream.on('error', () => resolve(Response.json({ detail: 'Không kết nối được backend. Kiểm tra API_BASE_URL và backend đang chạy.' }, { status: 502 })));
        if (body.byteLength)
            upstream.write(Buffer.from(body));
        upstream.end();
    });
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE, proxy as HEAD, proxy as OPTIONS };
