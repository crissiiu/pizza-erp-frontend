"use client";
import { useState } from 'react';
import { Alert, Button, Card, Checkbox, Descriptions, Form, Input, Select, Space, Switch, Table, Tag } from 'antd';
import { get, send, type Tenant, type Configuration, type Invitation } from '@/apis/saas.api';
import { Editor, ErrorBox, Page, useResource } from './shared';
type Edit = {
    kind: 'create';
} | {
    kind: 'subscription';
    tenant: Tenant;
    config: Configuration;
} | {
    kind: 'config';
    config: Configuration;
};
export function PlatformTenantsPage() {
    const tenants = useResource<Tenant[]>('/platform/tenants');
    const [edit, setEdit] = useState<Edit>();
    const [error, setError] = useState<unknown>();
    const [busy, setBusy] = useState(false);
    const [created, setCreated] = useState<{
        host: string;
        invitation: Invitation;
    }>();
    const [usage, setUsage] = useState<{
        tenantId: string;
        sampleJobs: number;
        completedSampleJobs: number;
    }>();
    async function open(t: Tenant, kind: 'config' | 'subscription' | 'usage') { setBusy(true); setError(undefined); try {
        if (kind === 'usage')
            setUsage(await get('/platform/tenants/' + t.id + '/usage'));
        else {
            const config = await get<Configuration>('/platform/tenants/' + t.id + '/configuration');
            setEdit(kind === 'config' ? { kind, config } : { kind, tenant: t, config });
        }
    }
    catch (e) {
        setError(e);
    }
    finally {
        setBusy(false);
    } }
    return <Page title="Quản lý tenant" actions={<><Button onClick={() => void tenants.refetch()}>Làm mới</Button><Button type="primary" onClick={() => setEdit({ kind: 'create' })}>Tạo tenant</Button></>}><ErrorBox error={tenants.error ?? error}/>{created && <Alert type="success" closable onClose={() => setCreated(undefined)} title={`Đã tạo ${created.host} và mời ${created.invitation.email}`} description={created.invitation.developmentToken && <Input.Password readOnly value={created.invitation.developmentToken} addonBefore="Token Development"/>}/>}<Card><Table<Tenant> rowKey="id" loading={tenants.isFetching || busy} dataSource={tenants.data} scroll={{ x: 1000 }} columns={[{ title: 'Tenant', dataIndex: 'name' }, { title: 'Slug', dataIndex: 'slug' }, { title: 'Gói', dataIndex: 'plan' }, { title: 'Placement', dataIndex: 'connectionName' }, { title: 'Trạng thái', dataIndex: 'isActive', render: v => <Tag color={v ? 'green' : 'red'}>{v ? 'Hoạt động' : 'Tạm khóa'}</Tag> }, { title: 'Thao tác', render: (_, t) => <Space wrap><Button onClick={() => void open(t, 'subscription')}>Gói & module</Button><Button onClick={() => void open(t, 'config')}>Cấu hình</Button><Button onClick={() => void open(t, 'usage')}>Usage</Button></Space> }]}/></Card>{usage && <Card title="Usage tác vụ mẫu" extra={<Button onClick={() => setUsage(undefined)}>Đóng</Button>}><Descriptions items={[{ key: 'id', label: 'Tenant', children: usage.tenantId }, { key: 'jobs', label: 'Tổng tác vụ', children: usage.sampleJobs }, { key: 'completed', label: 'Hoàn thành', children: usage.completedSampleJobs }]}/></Card>}{edit && <Editor key={edit.kind} title={edit.kind === 'create' ? 'Tạo tenant' : edit.kind === 'config' ? 'Cấu hình tenant' : 'Gói dịch vụ & module'} onClose={() => setEdit(undefined)} initial={edit.kind === 'create' ? { connectionName: 'PizzaERP' } : edit.kind === 'subscription' ? { ...edit.tenant, features: edit.config.features } : { title: edit.config.theme.title ?? edit.config.name, primaryColor: edit.config.theme.primaryColor ?? '#1677ff', logoUrl: edit.config.theme.logoUrl, sampleUppercase: edit.config.rules.sampleUppercase ?? false }} onSave={async (values) => { if (edit.kind === 'create')
        setCreated(await send('/platform/tenants', values));
    else if (edit.kind === 'subscription')
        await send('/platform/tenants/' + edit.tenant.id + '/subscription', values, 'put');
    else
        await send('/platform/tenants/' + edit.config.tenantId + '/configuration', { version: edit.config.version, theme: { title: values.title, primaryColor: values.primaryColor, logoUrl: values.logoUrl || null }, sampleUppercase: values.sampleUppercase }, 'put'); await tenants.refetch(); }}>{edit.kind === 'create' ? <><Form.Item name="slug" label="Slug" rules={[{ required: true, pattern: /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/ }]}><Input placeholder="domino"/></Form.Item><Form.Item name="name" label="Tên tenant" rules={[{ required: true, max: 150 }]}><Input /></Form.Item><Form.Item name="ownerEmail" label="Email owner" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item><Form.Item name="connectionName" label="Connection name trong allowlist backend" rules={[{ required: true }]}><Input /></Form.Item></> : edit.kind === 'subscription' ? <><Form.Item name="plan" label="Tên gói" rules={[{ required: true, max: 50 }]}><Input /></Form.Item><Form.Item name="features" label="Module"><Select mode="multiple" options={['catalog', 'sample'].map(v => ({ value: v, label: v }))}/></Form.Item><Form.Item name="isActive" valuePropName="checked"><Checkbox>Tenant hoạt động (bỏ chọn để khóa ở request tiếp theo)</Checkbox></Form.Item></> : <><Alert className="mb-4" type="info" title={`Phiên bản ${edit.config.version}. Nếu có xung đột, đóng và mở lại để tải phiên bản mới.`}/><Form.Item name="title" label="Tiêu đề" rules={[{ required: true, max: 100 }]}><Input /></Form.Item><Form.Item name="primaryColor" label="Màu chủ đạo (#RRGGBB)" rules={[{ required: true, pattern: /^#[0-9a-fA-F]{6}$/ }]}><Input /></Form.Item><Form.Item name="logoUrl" label="Đường dẫn logo HTTPS" rules={[{ type: 'url', pattern: /^https:\/\//, max: 500 }]}><Input /></Form.Item><Form.Item name="sampleUppercase" label="Viết hoa kết quả tác vụ mẫu" valuePropName="checked"><Switch /></Form.Item></>}</Editor>}</Page>;
}
