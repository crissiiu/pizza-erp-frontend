"use client";

import { useState } from "react";
import { Alert, Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Space, Switch, TreeSelect, Typography } from "antd";
import type { CategoryNode, ProductInput, ProductVersion } from "@/apis/products.api";
import { newProduct, newVariant, validateProduct } from "./product-form.utils";

interface Props {
  version: ProductVersion | null;
  categories: CategoryNode[];
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (input: ProductInput) => Promise<void>;
  onReload: () => void;
}
function categoryOptions(nodes: CategoryNode[]): { value: number; title: string; disabled: boolean; children: ReturnType<typeof categoryOptions> }[] {
  return nodes.map((node) => ({ value: node.categoryId, title: node.categoryName,
    disabled: !node.isActive, children: categoryOptions(node.children ?? []) }));
}
const required = [{ required: true, whitespace: true, message: "Vui lòng nhập giá trị." }];

export function ProductForm({ version, categories, saving, error, onCancel, onSubmit, onReload }: Props) {
  const [form] = Form.useForm<ProductInput>();
  const watchedVariants = Form.useWatch("variants", form);
  const [validationError, setValidationError] = useState<string | null>(null);
  const submit = async (values: ProductInput) => {
    const invalid = validateProduct(values);
    setValidationError(invalid);
    if (!invalid) await onSubmit(values);
  };
  return (
    <Modal open title={version ? "Sửa sản phẩm" : "Thêm sản phẩm"} width={1000}
      mask={{ closable: false }} closable={!saving} keyboard={!saving} onCancel={onCancel}
      footer={<Space><Button disabled={saving} onClick={onCancel}>Huỷ</Button>
        <Button type="primary" loading={saving} onClick={() => form.submit()}>Lưu sản phẩm</Button></Space>}>
      <div className="space-y-4">
        {error && <Alert type="error" showIcon title="Không thể lưu sản phẩm" description={error}
          action={version ? <Popconfirm title="Tải lại sẽ bỏ các thay đổi chưa lưu. Tiếp tục?" onConfirm={onReload}>
            <Button disabled={saving}>Tải lại dữ liệu</Button></Popconfirm> : undefined} />}
        {validationError && <Alert type="error" showIcon title={validationError} />}
        <Form form={form} layout="vertical" disabled={saving} initialValues={version?.product ?? newProduct()} onFinish={submit}>
          <div className="grid gap-x-4 md:grid-cols-2">
            <Form.Item name="productCode" label="Mã sản phẩm" rules={required}><Input maxLength={30} /></Form.Item>
            <Form.Item name="productName" label="Tên sản phẩm" rules={required}><Input maxLength={150} /></Form.Item>
            <Form.Item name="categoryId" label="Danh mục" rules={[{ required: true, message: "Chọn danh mục." }]}>
              <TreeSelect treeData={categoryOptions(categories)} treeDefaultExpandAll placeholder="Chọn danh mục hoạt động" />
            </Form.Item>
            <Form.Item name="mainImageUrl" label="Đường dẫn ảnh"><Input maxLength={500} /></Form.Item>
          </div>
          <Form.Item name="description" label="Mô tả"><Input.TextArea maxLength={500} rows={2} showCount /></Form.Item>
          <Space size="large" wrap>
            <Form.Item name="isKitchenItem" label="Chế biến tại bếp" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="isActive" label="Đang bán" valuePropName="checked"><Switch /></Form.Item>
          </Space>
          <Typography.Title level={5}>Biến thể và công thức</Typography.Title>
          <Typography.Paragraph type="secondary">
            Nhập ID nguyên liệu hợp lệ và định lượng theo đơn vị của nguyên liệu.
            Bỏ biến thể hoặc nguyên liệu khi lưu sẽ xoá chúng khỏi sản phẩm.
          </Typography.Paragraph>
          <Form.List name="variants">
            {(fields, { add, remove }) => <div className="space-y-4">
              {fields.map((field, index) => <Card key={field.key} size="small" title={`Biến thể ${index + 1}`}
                extra={<Popconfirm title="Bỏ biến thể này khi lưu?" disabled={saving} onConfirm={() => remove(field.name)}>
                  <Button danger size="small" disabled={saving}>Bỏ biến thể</Button></Popconfirm>}>
                <Form.Item name={[field.name, "variantId"]} hidden><InputNumber /></Form.Item>
                <div className="grid gap-x-4 md:grid-cols-3">
                  <Form.Item name={[field.name, "skuCode"]} label="SKU" rules={required}><Input maxLength={40} /></Form.Item>
                  <Form.Item name={[field.name, "unitPrice"]} label="Đơn giá (₫)" rules={[{ required: true, message: "Nhập đơn giá." }]}>
                    <InputNumber min={0} max={Number.MAX_SAFE_INTEGER} precision={2} className="!w-full" />
                  </Form.Item>
                  <Form.Item name={[field.name, "isActive"]} label="Hoạt động" valuePropName="checked"><Switch /></Form.Item>
                  <Form.Item name={[field.name, "sizeName"]} label="Kích thước"><Input maxLength={30} /></Form.Item>
                  <Form.Item name={[field.name, "crustName"]} label="Đế"><Input maxLength={50} /></Form.Item>
                  <Form.Item name={[field.name, "rimName"]} label="Viền"><Input maxLength={50} /></Form.Item>
                </div>
                <Form.List name={[field.name, "ingredients"]}>
                  {(ingredients, operations) => <div className="space-y-2">
                    {ingredients.map((ingredient) => {
                      const stored = version?.product.variants.flatMap((variant) => variant.ingredients);
                      const id = watchedVariants?.[field.name]?.ingredients?.[ingredient.name]?.ingredientId;
                      const original = stored?.find((item) => item.ingredientId === id);
                      return <div key={ingredient.key} className="flex flex-wrap items-start gap-3">
                        <Form.Item name={[ingredient.name, "ingredientId"]} label="ID nguyên liệu"
                          rules={[{ required: true, type: "integer", min: 1, message: "Nhập ID nguyên dương." }]}>
                          <InputNumber min={1} precision={0} />
                        </Form.Item>
                        <Form.Item name={[ingredient.name, "quantityRequired"]} label="Định lượng"
                          rules={[{ required: true, type: "number", min: 0.001, message: "Định lượng phải lớn hơn 0." }]}>
                          <InputNumber min={0.001} precision={3} />
                        </Form.Item>
                        <div className="pt-8">{original?.ingredientName} {original?.unitOfMeasure ? `(${original.unitOfMeasure})` : ""}</div>
                        <Button className="mt-8" danger onClick={() => operations.remove(ingredient.name)}>Bỏ nguyên liệu</Button>
                      </div>;
                    })}
                    <Button onClick={() => operations.add({ ingredientId: undefined, quantityRequired: 1 })}>Thêm nguyên liệu</Button>
                  </div>}
                </Form.List>
              </Card>)}
              <Button type="dashed" block onClick={() => add(newVariant())}>Thêm biến thể</Button>
            </div>}
          </Form.List>
        </Form>
      </div>
    </Modal>
  );
}
