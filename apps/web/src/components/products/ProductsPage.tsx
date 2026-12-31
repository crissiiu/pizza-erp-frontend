"use client";

import { useAuthStore } from "@/stores/auth.store";
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Modal, TreeSelect, Space, Table, Tag, Typography } from "antd";
import type { TableProps } from "antd";
import {
  createProduct, deleteProduct, getCategories, getProduct, getProductError, getProductsOffset, updateProduct,
  type CategoryNode, type ProductInput, type ProductListItem, type ProductVersion,
} from "@/apis/products.api";
import { ProductForm } from "./ProductForm";

const categories = [
  { value: "ALL", label: "Tất cả danh mục" },
  { value: "PIZZA", label: "Pizza" },
  { value: "SIDE", label: "Món ăn kèm" },
  { value: "DRINK", label: "Thức uống" },
];
const categoryNames = Object.fromEntries(categories.map(({ value, label }) => [value, label]));
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function ProductsPage() {
  const { message } = App.useApp();
  const writable = useAuthStore(state => state.session?.permissions.includes("catalog.write"));
  const queryClient = useQueryClient();
  const [categoryId, setCategoryId] = useState<number>();
  const [detail, setDetail] = useState<ProductVersion | null>(null);
  function treeOptions(nodes: CategoryNode[]): {value:number;title:string;children:ReturnType<typeof treeOptions>}[] { return nodes.map(n => ({value:n.categoryId,title:n.categoryName,children:treeOptions(n.children ?? [])})); }
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [version, setVersion] = useState<ProductVersion | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [deleteVersion, setDeleteVersion] = useState<ProductVersion | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const products = useQuery({
    queryKey: ["catalog", "products", "offset", categoryId, page, pageSize],
    queryFn: () => getProductsOffset({ category: "ALL", categoryId, page, pageSize }),
    placeholderData: keepPreviousData,
  });
  const categoryQuery = useQuery({ queryKey: ["catalog", "categories"], queryFn: getCategories });
  const refreshProducts = () => queryClient.invalidateQueries({ queryKey: ["catalog", "products"] });

  const openCreate = () => {
    setVersion(null); setFormError(null); setFormKey((key) => key + 1); setFormOpen(true);
  };
  const loadProduct = async (id: number, action: "edit" | "delete" | "view") => {
    setLoadingId(id);
    try {
      const loaded = await getProduct(id);
      if (action === "view") { setDetail(loaded); } else if (action === "edit") {
        setVersion(loaded); setFormError(null); setFormKey((key) => key + 1); setFormOpen(true);
      } else {
        setDeleteVersion(loaded); setDeleteError(null);
      }
    } catch (error) { void message.error(getProductError(error)); }
    finally { setLoadingId(null); }
  };
  const reloadForm = async () => {
    if (!version) return;
    setSaving(true);
    try {
      const loaded = await getProduct(version.product.productId);
      setVersion(loaded); setFormError(null); setFormKey((key) => key + 1);
    } catch (error) { setFormError(getProductError(error)); }
    finally { setSaving(false); }
  };
  const save = async (input: ProductInput) => {
    setSaving(true); setFormError(null);
    try {
      const response = version
        ? await updateProduct(version.product.productId, input, version.etag)
        : await createProduct(input);
      setFormOpen(false); setPage(1);
      void message.success(response.notification.message);
      await refreshProducts();
    } catch (error) { setFormError(getProductError(error)); }
    finally { setSaving(false); }
  };
  const confirmDelete = async () => {
    if (!deleteVersion) return;
    setDeleting(true); setDeleteError(null);
    try {
      const response = await deleteProduct(deleteVersion.product.productId, deleteVersion.etag);
      setDeleteVersion(null);
      // Offset pages can become empty after removing the last item.
      const remaining = Math.max(0, (products.data?.totalCount ?? 1) - 1);
      setPage(Math.min(page, Math.max(1, Math.ceil(remaining / pageSize))));
      void message.success(response.notification.message);
      await refreshProducts();
    } catch (error) { setDeleteError(getProductError(error)); }
    finally { setDeleting(false); }
  };
  const columns: TableProps<ProductListItem>["columns"] = [
    { title: "Mã sản phẩm", dataIndex: "productCode", width: 190 },
    { title: "Tên sản phẩm", dataIndex: "productName", width: 300,
      render: (name: string, product) => <div><Typography.Text strong>{name}</Typography.Text>
        {product.description && <div className="mt-1 text-sm text-stone-500">{product.description}</div>}</div> },
    { title: "Danh mục", dataIndex: "category", width: 150,
      render: (value: string) => <Tag>{categoryNames[value] ?? value}</Tag> },
    { title: "Giá từ", dataIndex: "startingPrice", width: 150, align: "right",
      render: (value: number | null) => value === null ? "Chưa có giá" : money.format(value) },
    { title: "Chế biến tại bếp", dataIndex: "isKitchenItem", width: 150,
      render: (value: boolean) => value ? "Có" : "Không" },
    { title: "Thao tác", key: "actions", width: 230, fixed: "right",
      render: (_, product) => <Space>
        <Button size="small" disabled={loadingId !== null} onClick={() => void loadProduct(product.productId, "view")}>Xem</Button>
        <Button size="small" disabled={!writable || loadingId !== null || products.isPlaceholderData || saving || deleting}
          loading={loadingId === product.productId} onClick={() => void loadProduct(product.productId, "edit")}>Sửa</Button>
        <Button danger size="small" disabled={!writable || loadingId !== null || products.isPlaceholderData || saving || deleting}
          onClick={() => void loadProduct(product.productId, "delete")}>Xoá</Button>
      </Space> },
  ];

  return (
    <main className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><Typography.Title level={2} className="!mb-1">Quản lý sản phẩm</Typography.Title>
          <Typography.Text type="secondary">Quản lý thông tin, biến thể và công thức sản phẩm.</Typography.Text></div>
        <Button type="primary" onClick={openCreate} disabled={loadingId !== null}>Thêm sản phẩm</Button>
      </div>
      {categoryQuery.error && <Alert type="error" showIcon title="Không tải được danh mục"
        description={getProductError(categoryQuery.error)}
        action={<Button onClick={() => void categoryQuery.refetch()}>Thử lại</Button>} />}
      {products.error && <Alert type="error" showIcon title="Không tải được danh sách sản phẩm"
        description={getProductError(products.error)}
        action={<Button onClick={() => void products.refetch()}>Thử lại</Button>} />}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <TreeSelect aria-label="Lọc theo danh mục" className="min-w-52" allowClear placeholder="Tất cả danh mục" value={categoryId}
            treeData={treeOptions(categoryQuery.data ?? [])} onChange={(value: number | undefined) => { setCategoryId(value); setPage(1); }} />
          <Button loading={products.isFetching} onClick={() => void refreshProducts()}>Làm mới</Button>
        </div>
        <Typography.Paragraph type="secondary">Danh sách chỉ hiển thị sản phẩm đang bán, chưa xoá.</Typography.Paragraph>
        <Table<ProductListItem> rowKey="productId" columns={columns} dataSource={products.data?.items ?? []}
          loading={products.isFetching} scroll={{ x: 1100 }} locale={{ emptyText: "Chưa có sản phẩm trong danh mục này" }}
          pagination={{ current: page, pageSize, total: products.data?.totalCount ?? 0,
            showSizeChanger: true, pageSizeOptions: [5, 10, 20],
            showTotal: (total) => `Tổng ${total} sản phẩm`,
            onChange: (nextPage, nextSize) => { setPage(nextSize !== pageSize ? 1 : nextPage); setPageSize(nextSize); } }} />
      </Card>
      <Modal open={detail !== null} title={detail?.product.productName} onCancel={() => setDetail(null)} footer={<Button onClick={() => setDetail(null)}>Đóng</Button>} width={850}>
        <Typography.Paragraph>{detail?.product.description}</Typography.Paragraph>
        <Typography.Paragraph>Mã sản phẩm: {detail?.product.productCode}</Typography.Paragraph>
        <Table rowKey="skuCode" dataSource={detail?.product.variants} pagination={false} scroll={{x:600}} columns={[
          {title:'SKU',dataIndex:'skuCode'}, {title:'Kích cỡ',dataIndex:'sizeName'}, {title:'Giá',dataIndex:'unitPrice',render:v=>money.format(v)},
          {title:'Hoạt động',dataIndex:'isActive',render:v=>v?'Có':'Không'},
          {title:'Công thức',render:(_,v)=>v.ingredients.map(i=>`${i.ingredientName ?? i.ingredientId}: ${i.quantityRequired} ${i.unitOfMeasure ?? ''}`).join(', ')}
        ]}/>
      </Modal>
      {formOpen && <ProductForm key={formKey} version={version} categories={categoryQuery.data ?? []}
        saving={saving} error={formError} onCancel={() => { if (!saving) setFormOpen(false); }}
        onSubmit={save} onReload={() => void reloadForm()} />}
      <Modal open={deleteVersion !== null} title="Xoá sản phẩm" okText="Xoá sản phẩm" cancelText="Huỷ"
        okButtonProps={{ danger: true }} confirmLoading={deleting} mask={{ closable: false }}
        closable={!deleting} keyboard={!deleting} cancelButtonProps={{ disabled: deleting }}
        onCancel={() => { if (!deleting) setDeleteVersion(null); }} onOk={() => void confirmDelete()}>
        <Typography.Paragraph>Bạn muốn xoá sản phẩm <strong>{deleteVersion?.product.productName}</strong>?
          Sản phẩm sẽ không còn xuất hiện trong danh sách.</Typography.Paragraph>
        {deleteError && <Alert type="error" showIcon title="Không thể xoá sản phẩm" description={deleteError}
          action={<Button disabled={deleting} onClick={() => { setDeleteVersion(null); void refreshProducts(); }}>Đóng và tải lại</Button>} />}
      </Modal>
    </main>
  );
}
