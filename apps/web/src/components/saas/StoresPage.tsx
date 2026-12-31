"use client";
import { useState } from 'react';
import { Button, Card, Form, Input, Table } from 'antd';
import { send, type Store } from '@/apis/saas.api';
import { useAuthStore } from '@/stores/auth.store';
import { Editor, ErrorBox, Page, useResource } from './shared';
export function StoresPage() { const readable = useAuthStore(s => s.session?.permissions.includes('catalog.read'));
    const stores = useResource<Store[]>('/tenant/stores', readable); const [open, setOpen] = useState(false); const writable = useAuthStore(s => s.session?.permissions.includes('tenant.stores')); return <Page title="Chi nhánh" actions={<><Button onClick={() => void stores.refetch()}>Làm mới</Button>{writable && <Button type="primary" onClick={() => setOpen(true)}>Thêm chi nhánh</Button>}</>}><ErrorBox error={stores.error}/><Card><Table<Store> rowKey="storeId" loading={stores.isFetching} dataSource={stores.data} columns={[{ title: 'Mã', dataIndex: 'storeCode' }, { title: 'Tên chi nhánh', dataIndex: 'storeName' }]}/></Card>{open && <Editor title="Thêm chi nhánh" initial={{}} onClose={() => setOpen(false)} onSave={async (values) => { await send('/tenant/stores', { ...values, phone: values.phone || null }); await stores.refetch(); }}>{[['storeCode', 'Mã chi nhánh', 20], ['storeName', 'Tên chi nhánh', 150], ['address', 'Địa chỉ', 255], ['phone', 'Điện thoại', 20]].map(([name, label, max]) => <Form.Item key={name} name={String(name)} label={label} rules={[{ required: name !== 'phone', max: Number(max) }]}><Input /></Form.Item>)}</Editor>}</Page>; }
