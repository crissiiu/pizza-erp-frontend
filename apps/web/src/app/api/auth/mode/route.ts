export function GET() { return Response.json({ oidc: process.env.AUTH_MODE === 'oidc' }, { headers: { 'cache-control': 'no-store' } }); }
