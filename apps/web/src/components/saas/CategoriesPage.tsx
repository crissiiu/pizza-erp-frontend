"use client";
import { useState } from 'react';
import { Button, Card, Form, Input, InputNumber, Popconfirm, Space, Switch, Table, TreeSelect } from 'antd';
import type { CategoryNode } from '@/apis/products.api';
import { httpClient } from '@/services/http-client';
import { useAuthStore } from '@/stores/auth.store';
import { Editor, ErrorBox, Page, useResource } from './shared';
interface Category extends CategoryNode {
    categoryCode: string;
    parentCategoryId: number | null;
    sortOrder: number;
}
interface Version {
    category: Category;
    etag: string;
}
export function CategoriesPage() {
    const tree = useResource<Category[]>('/catalog/categories/tree');
    const writable = useAuthStore(s => s.session?.permissions.includes('catalog.write'));
    const [editing, setEditing] = useState<Version | null | undefined>();
    const [error, setError] = useState<unknown>();
    const [busy, setBusy] = useState(false);
    async function load(id: number) { const response = await httpClient.get<{
        data: Category;
    }>('/catalog/categories/' + id); if (!response.headers.etag)
        throw new Error('Không đọc được ETag danh mục.'); return { category: response.data.data, etag: String(response.headers.etag) }; }
    async function act(work: () => Promise<void>) { setBusy(true); setError(undefined); try {
        await work();
    }
    catch (e) {
        setError(e);
    }
    finally {
        setBusy(false);
    } }
    function options(nodes: CategoryNode[]): {
        value: number;
        title: string;
        children: ReturnType<typeof options>;
    }[] { return nodes.map(n => ({ value: n.categoryId, title: n.categoryName, children: options(n.children ?? []) })); }
    return <Page title="Cây danh mục" actions={<><Button onClick={() => void tree.refetch()}>Làm mới</Button>{writable && <Button type="primary" onClick={() => setEditing(null)}>Thêm danh mục</Button>}</>}><ErrorBox error={error ?? tree.error}/><Card><Table<Category> rowKey="categoryId" loading={tree.isFetching || busy} dataSource={tree.data} pagination={false} scroll={{ x: 650 }} columns={[{ title: 'Tên danh mục', dataIndex: 'categoryName' }, { title: 'Mã', dataIndex: 'categoryCode' }, { title: 'Trạng thái', dataIndex: 'isActive', render: v => v ? 'Hoạt động' : 'Ngừng hoạt động' }, { title: 'Thao tác', render: (_, c) => writable && <Space><Button disabled={busy} onClick={() => void act(async () => setEditing(await load(c.categoryId)))}>Sửa</Button><Popconfirm title="Xóa danh mục? Danh mục còn sản phẩm hoặc danh mục con sẽ bị từ chối." onConfirm={() => act(async () => { const version = await load(c.categoryId); await httpClient.delete('/catalog/categories/' + c.categoryId, { headers: { 'If-Match': version.etag } }); await tree.refetch(); })}><Button danger disabled={busy}>Xóa</Button></Popconfirm></Space> }]}/></Card>{editing !== undefined && <Editor title={editing ? 'Sửa danh mục' : 'Thêm danh mục'} initial={editing?.category ?? { isActive: true, parentCategoryId: null, sortOrder: 0 }} onClose={() => setEditing(undefined)} onSave={async (values) => { const body = { ...values, parentCategoryId: values.parentCategoryId ?? null }; if (editing)
        await httpClient.put('/catalog/categories/' + editing.category.categoryId, body, { headers: { 'If-Match': editing.etag } });
    else
        await httpClient.post('/catalog/categories', body); await tree.refetch(); }}><Form.Item name="categoryCode" label="Mã danh mục" rules={[{ required: true, max: 20 }]}><Input /></Form.Item><Form.Item name="categoryName" label="Tên danh mục" rules={[{ required: true, max: 150 }]}><Input /></Form.Item><Form.Item name="parentCategoryId" label="Danh mục cha"><TreeSelect allowClear treeData={options(tree.data ?? [])} placeholder="Danh mục gốc"/></Form.Item><Form.Item name="sortOrder" label="Thứ tự" rules={[{ required: true }]}><InputNumber precision={0}/></Form.Item><Form.Item name="isActive" label="Hoạt động" valuePropName="checked"><Switch /></Form.Item></Editor>}</Page>;
}
