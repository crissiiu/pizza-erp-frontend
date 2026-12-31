"use client";
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { send } from '@/apis/saas.api';
import { apiError, resetCsrf } from '@/services/http-client';
import { useAuthStore } from '@/stores/auth.store';
export function LoginPage() {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [oidc, setOidc] = useState<boolean | null>(null);
    useEffect(() => { fetch('/api/auth/mode').then(r => r.json()).then(v => setOidc(v.oidc === true)).catch(() => setOidc(false)); }, []);
    const router = useRouter();
    const cache = useQueryClient();
    async function login(values: object) { setBusy(true); setError(''); try {
        const result = await send<{
            mfaEnrollmentRequired: boolean;
        }>('/auth/login', values);
        resetCsrf();
        cache.clear();
        await useAuthStore.getState().restoreSession(true);
        router.replace(result.mfaEnrollmentRequired ? '/account' : '/dashboard');
    }
    catch (e) {
        setError(apiError(e));
    }
    finally {
        setBusy(false);
    } }
    if (oidc !== false) return <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4"><Card className="w-full max-w-md"><Typography.Title level={2}>PizzaERP</Typography.Title><Typography.Paragraph>Đăng nhập vào không gian làm việc trên hostname hiện tại.</Typography.Paragraph><Button block type="primary" href={oidc ? '/api/bff/login' : undefined} loading={oidc === null}>Đăng nhập</Button></Card></div>;
    return <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4"><Card className="w-full max-w-md"><Typography.Title level={2}>PizzaERP</Typography.Title><Typography.Paragraph type="secondary">Đăng nhập vào không gian làm việc trên hostname hiện tại. Mỗi tenant có phiên đăng nhập riêng.</Typography.Paragraph>{error && <Alert type="error" showIcon title={error} className="mb-4"/>}<Form layout="vertical" onFinish={login}><Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input autoComplete="username"/></Form.Item><Form.Item name="password" label="Mật khẩu" rules={[{ required: true }]}><Input.Password autoComplete="current-password"/></Form.Item><Form.Item name="totpCode" label="Mã xác thực MFA (nếu đã bật)"><Input autoComplete="one-time-code"/></Form.Item><Form.Item name="recoveryCode" label="Hoặc mã khôi phục"><Input.Password autoComplete="off"/></Form.Item><Button block type="primary" htmlType="submit" loading={busy}>Đăng nhập</Button></Form><div className="mt-4"><Link href="/forgot-password">Quên mật khẩu?</Link></div></Card></div>;
}
