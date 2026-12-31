"use client";
import { App, Button, Dropdown } from 'antd';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';
import { apiError } from '@/services/http-client';
export function UserMenu() { const { session, logout } = useAuthStore(); const router = useRouter(); const cache = useQueryClient(); const { message } = App.useApp(); return <Dropdown menu={{ items: [{ key: 'profile', label: 'Tài khoản & bảo mật' }, { key: 'logout', label: 'Đăng xuất', danger: true }], onClick: async ({ key }) => { if (key === 'profile')
        router.push('/account');
    else
        try {
            await logout();
            cache.clear();
            router.replace('/login');
        }
        catch (e) {
            void message.error(apiError(e));
        } } }}><Button type="text">{session?.user.email ?? 'Tài khoản'}</Button></Dropdown>; }
