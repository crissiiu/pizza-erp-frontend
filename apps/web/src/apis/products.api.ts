"use client";

import axios from "axios";
import { httpClient } from "@/services/http-client";

export type ProductCategory = "ALL" | "PIZZA" | "SIDE" | "DRINK";
export interface ProductListItem {
  productId: number; productCode: string; productName: string;
  category: Exclude<ProductCategory, "ALL">;
  description: string | null; mainImageUrl: string | null;
  isKitchenItem: boolean; startingPrice: number | null;
}
export interface OffsetPage<T> {
  items: T[]; page: number; pageSize: number; totalCount: number; totalPages: number;
}
export interface IngredientInput {
  ingredientId: number; quantityRequired: number;
  ingredientName?: string; unitOfMeasure?: string;
}
export interface ProductVariantInput {
  variantId: number | null; skuCode: string; sizeName: string | null;
  crustName: string | null; rimName: string | null; unitPrice: number;
  isActive: boolean; ingredients: IngredientInput[];
}
export interface ProductInput {
  productCode: string; productName: string; categoryId: number;
  description: string | null; mainImageUrl: string | null;
  isKitchenItem: boolean; isActive: boolean; variants: ProductVariantInput[];
}
export interface ProductDetail extends ProductInput {
  productId: number; createdAt: string; updatedAt: string;
}
export interface ProductVersion { product: ProductDetail; etag: string }
export interface CategoryNode {
  categoryId: number; categoryName: string; isActive: boolean; children: CategoryNode[];
}
interface ApiResponse<T> { data: T; notification: { message: string } }

export async function getProductsOffset(query: { category: ProductCategory; page: number; pageSize: number; categoryId?: number }) {
  const response = await httpClient.get<ApiResponse<OffsetPage<ProductListItem>>>("/catalog/products/offset", {
    params: { ...query, category: query.categoryId || query.category === "ALL" ? undefined : query.category },
  });
  return response.data.data;
}
export async function getCategories() {
  const response = await httpClient.get<ApiResponse<CategoryNode[]>>("/catalog/categories/tree");
  return response.data.data;
}
export async function getProduct(id: number): Promise<ProductVersion> {
  const response = await httpClient.get<ApiResponse<ProductDetail>>(`/catalog/products/${id}`);
  const etag = response.headers.etag;
  if (typeof etag !== "string" || !etag) {
    throw new Error("Không đọc được phiên bản sản phẩm. Hãy kiểm tra proxy API rồi tải lại.");
  }
  return { product: response.data.data, etag };
}
// PUT replaces the whole aggregate. Preserve existing variant IDs and strip display fields.
export function toProductInput(product: ProductInput): ProductInput {
  const nullable = (value: string | null | undefined) => value?.trim() || null;
  return {
    productCode: product.productCode.trim(), productName: product.productName.trim(),
    categoryId: product.categoryId, description: nullable(product.description),
    mainImageUrl: nullable(product.mainImageUrl), isKitchenItem: product.isKitchenItem,
    isActive: product.isActive,
    variants: product.variants.map((variant) => ({
      variantId: variant.variantId ?? null, skuCode: variant.skuCode.trim(),
      sizeName: nullable(variant.sizeName), crustName: nullable(variant.crustName),
      rimName: nullable(variant.rimName), unitPrice: variant.unitPrice, isActive: variant.isActive,
      ingredients: variant.ingredients.map(({ ingredientId, quantityRequired }) => ({ ingredientId, quantityRequired })),
    })),
  };
}
export async function createProduct(input: ProductInput) {
  const response = await httpClient.post<ApiResponse<ProductDetail>>("/catalog/products", toProductInput(input));
  return response.data;
}
export async function updateProduct(id: number, input: ProductInput, etag: string) {
  const response = await httpClient.put<ApiResponse<ProductDetail>>(`/catalog/products/${id}`, toProductInput(input), {
    headers: { "If-Match": etag },
  });
  return response.data;
}
export async function deleteProduct(id: number, etag: string) {
  const response = await httpClient.delete<ApiResponse<null>>(`/catalog/products/${id}`, { headers: { "If-Match": etag } });
  return response.data;
}
export function getProductError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 412) return "Sản phẩm đã được thay đổi bởi người khác. Hãy tải lại dữ liệu và đối chiếu trước khi lưu lại.";
    return error.response?.data?.notification?.message ?? error.response?.data?.detail ?? error.message;
  }
  return error instanceof Error ? error.message : "Không thể xử lý yêu cầu. Vui lòng thử lại.";
}
