"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { send } from '@/apis/saas.api';
import { apiError, resetCsrf } from '@/services/http-client';
export function AccountActionPage({ mode }: {
    mode: 'forgot-password' | 'reset-password' | 'accept-invitation';
}) {
    const [form] = Form.useForm();
    const readLink = useRef(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);
    useEffect(() => { if (readLink.current) return; readLink.current = true; const query = new URLSearchParams(window.location.search); form.setFieldsValue({ token: query.get('token') ?? '', email: query.get('email') ?? '' }); if (query.has('token')) {
        query.delete('token');
        window.history.replaceState(null, '', window.location.pathname + (query.size ? '?' + query.toString() : ''));
    } }, [form]);
    const title = mode === 'forgot-password' ? 'Quên mật khẩu' : mode === 'reset-password' ? 'Đặt lại mật khẩu' : 'Nhận lời mời';
    return <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4"><Card className="w-full max-w-lg"><Typography.Title level={2}>{title}</Typography.Title>{error && <Alert type="error" title={error} className="mb-4"/>}{done ? <Alert type="success" title={mode === 'forgot-password' ? 'Nếu tài khoản hợp lệ, email hướng dẫn sẽ được gửi.' : 'Thành công. Bạn có thể đăng nhập.'}/> : <Form form={form} layout="vertical" onFinish={async (values) => { setBusy(true); setError(''); try {
        await send('/auth/' + mode, values);
        resetCsrf();
        setDone(true);
    }
    catch (e) {
        setError(apiError(e));
    }
    finally {
        setBusy(false);
    } }}>{mode !== 'accept-invitation' && <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input autoComplete="email"/></Form.Item>}{mode !== 'forgot-password' && <><Form.Item name="token" label="Token từ email" rules={[{ required: true }]}><Input.Password autoComplete="off"/></Form.Item><Form.Item name={mode === 'reset-password' ? 'newPassword' : 'password'} label={mode === 'reset-password' ? 'Mật khẩu mới' : 'Mật khẩu (tài khoản đã tồn tại: nhập mật khẩu hiện tại)'} rules={[{ required: true }, ...(mode === 'reset-password' ? [{ min: 12 }] : [])]}><Input.Password autoComplete="new-password"/></Form.Item>{mode === 'accept-invitation' && <Form.Item name="totpCode" label="Mã MFA nếu đã bật"><Input autoComplete="one-time-code"/></Form.Item>}<Typography.Paragraph type="secondary">Mật khẩu mới cần ít nhất 12 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.</Typography.Paragraph></>}<Button type="primary" htmlType="submit" loading={busy}>{title}</Button></Form>}<div className="mt-4"><Link href="/login">Về đăng nhập</Link></div></Card></div>;
}
