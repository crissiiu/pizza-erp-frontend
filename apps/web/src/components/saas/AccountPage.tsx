"use client";
import { useState } from 'react';
import { Alert, App, Button, Card, Form, Input, Popconfirm, QRCode, Space, Table, Typography } from 'antd';
import { get, send, type AccountSession } from '@/apis/saas.api';
import { useAuthStore } from '@/stores/auth.store';
import { resetCsrf, apiError } from '@/services/http-client';
import { Page, ErrorBox, useResource } from './shared';
export function AccountPage() {
    const { session, restoreSession } = useAuthStore();
    const sessions = useResource<AccountSession[]>('/auth/sessions');
    const [setup, setSetup] = useState<{
        sharedKey: string;
        authenticatorUri: string;
    }>();
    const [codes, setCodes] = useState<string[]>();
    const [error, setError] = useState<unknown>();
    const [busy, setBusy] = useState(false);
    const { message } = App.useApp();
    async function act(work: () => Promise<void>) { setBusy(true); setError(undefined); try {
        await work();
    }
    catch (e) {
        setError(e);
    }
    finally {
        setBusy(false);
    } }
    return <Page title="Tài khoản & bảo mật"><ErrorBox error={error}/>{session?.mfaEnrollmentRequired && <Alert type="warning" showIcon title="Cần đăng ký MFA để truy cập quản trị nền tảng"/>}<Card title={session?.user.email}><Typography.Paragraph>MFA: {session?.user.twoFactorEnabled ? 'Đã bật' : 'Chưa bật'}</Typography.Paragraph>{!session?.user.twoFactorEnabled && <Button loading={busy} onClick={() => void act(async () => setSetup(await send('/auth/mfa/setup')))}>Thiết lập ứng dụng xác thực</Button>}{setup && <div className="mt-4 space-y-4"><QRCode value={setup.authenticatorUri}/><Typography.Paragraph copyable>{setup.sharedKey}</Typography.Paragraph><Typography.Paragraph>Quét mã hoặc nhập khóa trên ứng dụng xác thực, sau đó điền mã 6 chữ số.</Typography.Paragraph><Form layout="inline" onFinish={values => void act(async () => { await send('/auth/mfa/confirm', values); resetCsrf(); setSetup(undefined); await restoreSession(true); await sessions.refetch(); void message.success('Đã bật MFA.'); })}><Form.Item name="code" rules={[{ required: true, pattern: /^\d{6}$/ }]}><Input autoComplete="one-time-code" maxLength={6}/></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Xác nhận</Button></Form></div>}{session?.user.twoFactorEnabled && <Popconfirm title="Tạo mã mới sẽ vô hiệu hóa toàn bộ mã khôi phục cũ?" onConfirm={() => act(async () => { const result = await send<{
        recoveryCodes: string[];
    }>('/auth/mfa/recovery-codes'); setCodes(result.recoveryCodes); })}><Button loading={busy}>Tạo mã khôi phục mới</Button></Popconfirm>}{codes && <Alert className="mt-4" type="warning" title="Lưu các mã này ở nơi an toàn. Chỉ hiển thị một lần." description={<><Typography.Paragraph copyable>{codes.join('\n')}</Typography.Paragraph><Button onClick={() => setCodes(undefined)}>Đã lưu, ẩn mã</Button></>}/>}</Card><Card title="Phiên đăng nhập"><ErrorBox error={sessions.error}/><Space className="mb-4"><Button onClick={() => void sessions.refetch()}>Làm mới</Button></Space><Table<AccountSession> rowKey="id" loading={sessions.isFetching} dataSource={sessions.data} scroll={{ x: 700 }} columns={[{ title: 'Tenant', dataIndex: 'tenantId', render: v => v ?? 'Nền tảng' }, { title: 'Tạo lúc', dataIndex: 'createdAt', render: v => new Date(v).toLocaleString('vi-VN') }, { title: 'Hết hạn', dataIndex: 'expiresAt', render: v => new Date(v).toLocaleString('vi-VN') }, { title: 'Thao tác', render: (_, row) => <Popconfirm title="Thu hồi phiên này? Nếu là phiên hiện tại, bạn cần đăng nhập lại." onConfirm={() => act(async () => { await send('/auth/sessions/' + row.id, {}, 'delete'); await get('/auth/me').catch(async (e) => { await restoreSession(true); throw new Error(apiError(e)); }); await sessions.refetch(); })}><Button danger disabled={busy}>Thu hồi</Button></Popconfirm> }]}/></Card></Page>;
}
