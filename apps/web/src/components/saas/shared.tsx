"use client";
import { useState, type ReactNode } from 'react';
import { Alert, Button, Card, Form, Modal, Space, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { get } from '@/apis/saas.api';
import { apiError } from '@/services/http-client';
export function useResource<T>(path: string, enabled = true) { return useQuery({ queryKey: ['saas', path], queryFn: () => get<T>(path), enabled, retry: false }); }
export function Page({ title, children, actions }: {
    title: string;
    children: ReactNode;
    actions?: ReactNode;
}) { return <div className="space-y-5 pb-8"><div className="flex flex-wrap justify-between gap-3"><Typography.Title level={2}>{title}</Typography.Title><Space wrap>{actions}</Space></div>{children}</div>; }
export function ErrorBox({ error }: {
    error: unknown;
}) { return error ? <Alert className="mb-4" type="error" showIcon title={apiError(error)}/> : null; }
export function Editor({ title, initial, onSave, onClose, children }: {
    title: string;
    initial: object;
    onSave: (values: Record<string, unknown>) => Promise<void>;
    onClose: () => void;
    children: ReactNode;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [form] = Form.useForm();
    return <Modal open title={title} footer={null} onCancel={() => { if (!busy)
        onClose(); }} mask={{ closable: false }} closable={!busy} keyboard={!busy}><ErrorBox error={error}/><Form form={form} layout="vertical" initialValues={initial} onFinish={async (values) => { setBusy(true); setError(undefined); try {
        await onSave(values);
        onClose();
    }
    catch (e) {
        setError(e);
    }
    finally {
        setBusy(false);
    } }}>{children}<Space><Button htmlType="submit" type="primary" loading={busy}>Lưu</Button><Button onClick={onClose} disabled={busy}>Hủy</Button></Space></Form></Modal>;
}
export function JsonData({ value }: {
    value: unknown;
}) { return <Card><pre className="whitespace-pre-wrap break-all text-sm">{JSON.stringify(value, null, 2)}</pre></Card>; }
