import 'server-only';
import http from 'node:http';
import https from 'node:https';

// Node fetch/Undici rewrites Host to the destination. Tenant routing requires the
// registered browser host while the TCP connection targets our private gateway.
export function requestUpstream(target: URL, options: { method: string; headers: Headers; body?: ArrayBuffer; timeoutMs?: number }): Promise<Response> {
    if (!['http:', 'https:'].includes(target.protocol)) return Promise.reject(new Error('Invalid API protocol.'));
    return new Promise((resolve, reject) => {
        const transport = target.protocol === 'https:' ? https : http;
        const headers = Object.fromEntries(options.headers.entries());
        if (options.body) headers['content-length'] = String(options.body.byteLength);
        const request = transport.request(target, { method: options.method, headers }, response => {
            const chunks: Buffer[] = [];
            let size = 0;
            response.on('data', (chunk: Buffer) => {
                size += chunk.length;
                if (size > 4194304) request.destroy(new Error('Upstream response too large.'));
                else chunks.push(Buffer.from(chunk));
            });
            response.on('error', reject);
            response.on('end', () => {
                clearTimeout(timer);
                const out = new Headers();
                for (const [name, value] of Object.entries(response.headers)) {
                    if (Array.isArray(value)) value.forEach(v => out.append(name, v));
                    else if (value) out.set(name, value);
                }
                const status = response.statusCode ?? 502;
                resolve(new Response([204, 304].includes(status) || options.method === 'HEAD' ? null : Buffer.concat(chunks), { status, headers: out }));
            });
        });
        const timer = setTimeout(() => request.destroy(new Error('Gateway timeout.')), options.timeoutMs ?? 15000);
        request.on('error', error => { clearTimeout(timer); reject(error); });
        if (options.body) request.write(Buffer.from(options.body));
        request.end();
    });
}
