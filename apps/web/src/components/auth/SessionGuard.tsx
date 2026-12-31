"use client";
import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import axios from 'axios';
import { Alert, Button, Result, Spin } from 'antd';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';
import { apiError, resetCsrf } from '@/services/http-client';
export function SessionGuard({ children }: {
    children: ReactNode;
}) {
    const { session, ready, error, restoreSession } = useAuthStore();
    const router = useRouter();
    const path = usePathname();
    const cache = useQueryClient();
    useEffect(() => { const expire = () => { cache.clear(); resetCsrf(); void restoreSession(); }; window.addEventListener('session-expired', expire); return () => window.removeEventListener('session-expired', expire); }, [cache, restoreSession]);
    const unauthenticated = ready && !session && axios.isAxiosError(error) && error.response?.status === 401;
    useEffect(() => { if (unauthenticated)
        router.replace('/login'); if (session?.mfaEnrollmentRequired && path !== '/account')
        router.replace('/account'); }, [unauthenticated, session, path, router]);
    if (!ready || unauthenticated)
        return <div className="p-12 text-center"><Spin /></div>;
    if (!session)
        return <div className="p-8"><Alert type="error" title="Không thể tải phiên đăng nhập" description={apiError(error)} action={<Button onClick={() => void restoreSession()}>Thử lại</Button>}/></div>;
    if (session.mfaEnrollmentRequired && path !== '/account')
        return <Spin />;
    const rules: Record<string, [
        string,
        string?
    ]> = { '/products': ['catalog.read', 'catalog'], '/categories': ['catalog.read', 'catalog'], '/members': ['tenant.users'], '/sample-jobs': ['sample.read', 'sample'], '/checkout':['ordering.checkout','catalog'], '/kitchen':['kitchen.read'], '/cash-receipts':['payment.cod.read'] };
    const rule = rules[path];
    if ((path === '/reports' && !session.permissions.some(p=>p.startsWith('reporting.'))) || (path === '/notifications' && !session.permissions.some(p=>p.startsWith('notification.'))) || (path === '/promotions' && !session.permissions.some(p=>['promotion.read','promotion.manage'].includes(p))) || (path === '/customers' && !session.permissions.some(p=>['customer.read','customer.self'].includes(p))) || (path === '/stores' && !session.permissions.some(p => ['catalog.read', 'tenant.stores'].includes(p))) || (path.startsWith('/platform') && !session.isPlatformAdmin) || (rule && (session.isPlatformAdmin || !session.permissions.includes(rule[0]) || (rule[1] && !session.features.includes(rule[1])))) || (path === '/configuration' && !session.tenant))
        return <Result status="403" title="Bạn không có quyền truy cập màn hình này"/>;
    return children;
}
