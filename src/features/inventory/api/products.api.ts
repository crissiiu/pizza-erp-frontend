import { httpClient } from "@/shared/api";

export type ProductCategory = "ALL" | "PIZZA" | "SIDE" | "DRINK";

export interface ProductListItem {
  productId: number;
  productCode: string;
  productName: string;
  category: Exclude<ProductCategory, "ALL">;
  description: string | null;
  mainImageUrl: string | null;
  isKitchenItem: boolean;
  startingPrice: number | null;
  variants: ProductVariantItem[];
}

export interface ProductVariantItem {
  variantId: number;
  skuCode: string;
  sizeName: string | null;
  crustName: string | null;
  rimName: string | null;
  unitPrice: number;
  isActive: boolean;
}

export interface OffsetPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

interface ProductQuery {
  category: ProductCategory;
}

export async function getProductsOffset(
  query: ProductQuery & { page: number; pageSize: number },
): Promise<OffsetPage<ProductListItem>> {
  const response = await httpClient.get<OffsetPage<ProductListItem>>(
    "/catalog/products/offset",
    {
      params: {
        category: query.category === "ALL" ? undefined : query.category,
        page: query.page,
        pageSize: query.pageSize,
      },
    },
  );
  return response.data;
}

export async function getProductsCursor(
  query: ProductQuery & { cursor?: string; limit: number },
): Promise<CursorPage<ProductListItem>> {
  const response = await httpClient.get<CursorPage<ProductListItem>>(
    "/catalog/products/cursor",
    {
      params: {
        category: query.category === "ALL" ? undefined : query.category,
        cursor: query.cursor,
        limit: query.limit,
      },
    },
  );
  return response.data;
}