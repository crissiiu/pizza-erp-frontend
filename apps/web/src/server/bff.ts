import 'server-only';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createClient } from 'redis';
import * as oidc from 'openid-client';
import { requestUpstream } from '@/server/upstream';

type Placement = { tenant: string; origin: string };
type Session = { host: string; accessToken: string; refreshToken: string; expiresAt: number; deadline: number; csrf: string };
type Transaction = { host: string; verifier: string; state: string; nonce: string };
type AnonymousSession = { host: string; csrf: string; cookies: string };
const publicAccountActions = new Set(['/api/auth/forgot-password', '/api/auth/reset-password', '/api/auth/accept-invitation']);
export const oidcEnabled = () => process.env.AUTH_MODE === 'oidc';
const httpDevelopment = () => process.env.NODE_ENV !== 'production' && process.env.BFF_ALLOW_HTTP_DEVELOPMENT === 'true';
const sessionCookie = () => httpDevelopment() ? 'pizza.bff.dev' : '__Host-pizza.bff';
const transactionCookie = () => httpDevelopment() ? 'pizza.oidc.dev' : '__Host-pizza.oidc';
const anonymousCookie = () => httpDevelopment() ? 'pizza.anonymous.dev' : '__Host-pizza.anonymous';
const random = () => randomBytes(32).toString('base64url');
let redisPromise: ReturnType<typeof connectRedis> | undefined;
let configPromise: Promise<oidc.Configuration> | undefined;

async function connectRedis() {
    const url = process.env.BFF_REDIS_URL;
    if (!url || (process.env.NODE_ENV === 'production' && !url.startsWith('rediss://'))) throw new Error('Configure private Redis; production requires TLS.');
    const client = createClient({ url, socket: { reconnectStrategy: false, connectTimeout: 5000 } });
    client.on('error', () => {});
    await client.connect();
    return client;
}
async function redis() { redisPromise ??= connectRedis().catch(error => { redisPromise = undefined; throw error; }); return redisPromise; }
async function config() {
    configPromise ??= (async () => {
        const issuer = new URL(process.env.OIDC_ISSUER ?? '');
        const secret = process.env.OIDC_CLIENT_SECRET;
        if (!secret || (issuer.protocol !== 'https:' && !httpDevelopment())) throw new Error('Configure HTTPS issuer and BFF credentials.');
        return oidc.discovery(issuer, 'pizza-bff', secret, undefined, httpDevelopment() ? { execute: [oidc.allowInsecureRequests] } : undefined);
    })().catch(error => { configPromise = undefined; throw error; });
    return configPromise;
}
export function placement(request: Request): Placement {
    const host = new URL(request.url).host.toLowerCase();
    const value = (JSON.parse(process.env.BFF_TENANTS_JSON ?? '{}') as Record<string, Placement>)[host];
    if (!value || new URL(value.origin).host !== host || (new URL(value.origin).protocol !== 'https:' && !httpDevelopment())) throw new Error('Unregistered tenant origin.');
    return value;
}
function cookie(request: Request, name: string) {
    const value = request.headers.get('cookie')?.split(';').map(s => s.trim()).find(s => s.startsWith(name + '='))?.slice(name.length + 1);
    return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : undefined;
}
function setCookie(name: string, value: string, seconds: number) {
    return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${httpDevelopment() ? '' : '; Secure'}`;
}
function equal(a: string, b: string) { const left = Buffer.from(a); const right = Buffer.from(b); return left.length === right.length && timingSafeEqual(left, right); }
function failure(status: number, title: string) { return Response.json({ title }, { status, headers: { 'cache-control': 'no-store' } }); }
function apiTarget(request: Request) {
    const target = new URL(process.env.API_BASE_URL ?? 'http://127.0.0.1:5390/api');
    target.pathname = target.pathname.replace(/\/$/, '') + new URL(request.url).pathname.slice(4);
    target.search = new URL(request.url).search;
    return target;
}
async function anonymousAccountProxy(request: Request, tenant: Placement): Promise<Response> {
    const store = await redis();
    const host = new URL(tenant.origin).host;
    let id = cookie(request, anonymousCookie());
    const raw = id ? await store.get(`pizza:anonymous:${id}`) : undefined;
    let session = raw ? JSON.parse(raw) as AnonymousSession : undefined;
    if (session?.host !== host) session = undefined;
    const csrfRequest = new URL(request.url).pathname === '/api/auth/csrf' && request.method === 'GET';
    if (csrfRequest) {
        if (!session) {
            const upstream = await requestUpstream(apiTarget(request), { method: 'GET', headers: new Headers({ host }) });
            if (!upstream.ok) return failure(503, 'identity_unavailable');
            const body = await upstream.json();
            if (typeof body.data?.token !== 'string') return failure(502, 'csrf_token_missing');
            id = random();
            session = { host, csrf: body.data.token, cookies: upstream.headers.getSetCookie().map(v => v.split(';')[0]).join('; ') };
            await store.set(`pizza:anonymous:${id}`, JSON.stringify(session), { EX: 900 });
        }
        return Response.json({ data: { token: session.csrf, headerName: 'X-CSRF-TOKEN' } }, { headers: { 'cache-control': 'no-store', 'set-cookie': setCookie(anonymousCookie(), id!, 900) } });
    }
    if (request.method !== 'POST' || !session || request.headers.get('origin') !== tenant.origin || !equal(request.headers.get('x-csrf-token') ?? '', session.csrf)) return failure(400, 'csrf_invalid');
    const body = await request.arrayBuffer();
    if (body.byteLength > 1048576) return failure(413, 'request_too_large');
    const upstream = await requestUpstream(apiTarget(request), { method: 'POST', body,
        headers: new Headers({ host, cookie: session.cookies, 'x-csrf-token': session.csrf, 'content-type': 'application/json' }) });
    // Password reset/invitation never creates an OAuth session implicitly. Sign in with OIDC afterwards.
    return new Response(upstream.body, { status: upstream.status, headers: { 'cache-control': 'no-store', 'content-type': upstream.headers.get('content-type') ?? 'application/json' } });
}

export async function startLogin(request: Request) {
    const tenant = placement(request);
    const cfg = await config();
    const id = random();
    const transaction: Transaction = { host: new URL(tenant.origin).host, verifier: oidc.randomPKCECodeVerifier(), state: oidc.randomState(), nonce: oidc.randomNonce() };
    await (await redis()).set(`pizza:oidc:${id}`, JSON.stringify(transaction), { EX: 300 });
    const url = oidc.buildAuthorizationUrl(cfg, { redirect_uri: tenant.origin + '/api/bff/callback', scope: 'openid profile email offline_access catalog identity store inventory ordering payment kitchen customer promotion notification reporting',
        code_challenge: await oidc.calculatePKCECodeChallenge(transaction.verifier), code_challenge_method: 'S256', state: transaction.state, nonce: transaction.nonce, tenant: tenant.tenant });
    return new Response(null, { status: 302, headers: { location: url.href, 'cache-control': 'no-store', 'set-cookie': setCookie(transactionCookie(), id, 300) } });
}
export async function finishLogin(request: Request) {
    const tenant = placement(request);
    const id = cookie(request, transactionCookie());
    if (!id) return failure(400, 'oidc_transaction_missing');
    const store = await redis();
    const raw = await store.getDel(`pizza:oidc:${id}`);
    if (!raw) return failure(400, 'oidc_transaction_expired');
    const transaction = JSON.parse(raw) as Transaction;
    if (transaction.host !== new URL(tenant.origin).host) return failure(400, 'oidc_host_mismatch');
    const callback = new URL(tenant.origin + '/api/bff/callback' + new URL(request.url).search);
    const tokens = await oidc.authorizationCodeGrant(await config(), callback, { pkceCodeVerifier: transaction.verifier, expectedState: transaction.state, expectedNonce: transaction.nonce });
    if (!tokens.refresh_token || !tokens.expires_in) return failure(502, 'oidc_refresh_token_missing');
    const sessionId = random();
    const session: Session = { host: transaction.host, accessToken: tokens.access_token, refreshToken: tokens.refresh_token,
        expiresAt: Date.now() + tokens.expires_in * 1000, deadline: Date.now() + 8 * 3600000, csrf: random() };
    await store.set(`pizza:session:${sessionId}`, JSON.stringify(session), { EX: 8 * 3600 });
    const headers = new Headers({ location: tenant.origin + '/dashboard', 'cache-control': 'no-store' });
    headers.append('set-cookie', setCookie(sessionCookie(), sessionId, 8 * 3600));
    headers.append('set-cookie', setCookie(transactionCookie(), '', 0));
    return new Response(null, { status: 302, headers });
}
async function getSession(request: Request): Promise<{ id: string; session: Session } | null> {
    const tenant = placement(request);
    const id = cookie(request, sessionCookie());
    if (!id) return null;
    const raw = await (await redis()).get(`pizza:session:${id}`);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (session.host !== new URL(tenant.origin).host || session.deadline <= Date.now()) return null;
    return { id, session };
}
async function accessToken(id: string, session: Session): Promise<string | null> {
    if (session.expiresAt > Date.now() + 30000) return session.accessToken;
    const store = await redis();
    const owner = random();
    const lock = `pizza:refresh:${id}`;
    if (!await store.set(lock, owner, { NX: true, PX: 30000 })) return null;
    try {
        const before = await store.get(`pizza:session:${id}`);
        if (!before) return null;
        const current = JSON.parse(before) as Session;
        if (current.expiresAt > Date.now() + 30000) return current.accessToken;
        const tokens = await oidc.refreshTokenGrant(await config(), current.refreshToken);
        const updated: Session = { ...current, accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? current.refreshToken, expiresAt: Date.now() + (tokens.expires_in ?? 0) * 1000 };
        const seconds = Math.floor((current.deadline - Date.now()) / 1000);
        if (seconds <= 0) return null;
        const saved = await store.eval("if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) end return nil",
            { keys: [`pizza:session:${id}`], arguments: [before, JSON.stringify(updated), String(seconds)] });
        return saved ? updated.accessToken : null;
    } catch (error) {
        if (error && typeof error === 'object' && 'error' in error && error.error === 'invalid_grant') {
            await store.del(`pizza:session:${id}`);
            return null;
        }
        // A known, unexpired token remains valid during an issuer outage. Once it
        // expires, fail closed; never extend its lifetime locally.
        if (session.expiresAt > Date.now()) return session.accessToken;
        throw error;
    } finally {
        await store.eval("if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0", { keys: [lock], arguments: [owner] });
    }
}
export async function bffProxy(request: Request): Promise<Response> {
    const tenant = placement(request);
    const path = new URL(request.url).pathname;
    if (path === '/api/auth/login') return failure(409, 'use_oidc_login');
    const current = await getSession(request);
    if (!current) {
        if (path === '/api/auth/csrf' || publicAccountActions.has(path)) return anonymousAccountProxy(request, tenant);
        return failure(401, 'session_expired');
    }
    if (path === '/api/auth/csrf' && request.method === 'GET') return Response.json({ data: { token: current.session.csrf, headerName: 'X-CSRF-TOKEN' } }, { headers: { 'cache-control': 'no-store' } });
    const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    if (unsafe && (request.headers.get('origin') !== tenant.origin || !equal(request.headers.get('x-csrf-token') ?? '', current.session.csrf))) return failure(400, 'csrf_invalid');
    const target = apiTarget(request);
    const headers = new Headers({ authorization: `Bearer ${current.session.accessToken}`, host: new URL(tenant.origin).host });
    for (const name of ['content-type', 'if-match', 'idempotency-key', 'accept']) { const value = request.headers.get(name); if (value) headers.set(name, value); }
    const body = unsafe ? await request.arrayBuffer() : undefined;
    if (body && body.byteLength > 1048576) return failure(413, 'request_too_large');
    if (path === '/api/auth/logout' && request.method === 'POST') {
        await (await redis()).del(`pizza:session:${current.id}`);
        try { await requestUpstream(target, { method: 'POST', headers, timeoutMs: 5000 }); } catch { /* local logout succeeds during issuer outage */ }
        return Response.json({ data: { loggedOut: true } }, { headers: { 'set-cookie': setCookie(sessionCookie(), '', 0), 'cache-control': 'no-store' } });
    }
    const token = await accessToken(current.id, current.session);
    if (!token) return await (await redis()).get(`pizza:session:${current.id}`) ? failure(503, 'session_refresh_in_progress') : failure(401, 'session_expired');
    headers.set('authorization', `Bearer ${token}`);
    const upstream = await requestUpstream(target, { method: request.method, headers, body });
    const out = new Headers({ 'cache-control': 'no-store' });
    for (const name of ['content-type', 'etag', 'location', 'retry-after']) { const value = upstream.headers.get(name); if (value) out.set(name, value); }
    return new Response([204, 304].includes(upstream.status) || request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: out });
}
