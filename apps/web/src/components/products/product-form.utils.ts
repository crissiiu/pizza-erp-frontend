import type { ProductInput, ProductVariantInput } from "@/apis/products.api";

export function newVariant(): ProductVariantInput {
  return { variantId: null, skuCode: "", sizeName: null, crustName: null, rimName: null,
    unitPrice: 0, isActive: true, ingredients: [] };
}
export function newProduct(): Omit<ProductInput, "categoryId"> & { categoryId?: number } {
  return { productCode: "", productName: "", categoryId: undefined,
    description: null, mainImageUrl: null, isKitchenItem: true, isActive: true, variants: [newVariant()] };
}
export function validateProduct(input: ProductInput): string | null {
  const ascii = /^[\x20-\x7E]+$/;
  if (!ascii.test(input.productCode.trim())) return "Mã sản phẩm chỉ được dùng ký tự ASCII.";
  if (!input.variants?.length || !input.variants.some((v) => v.isActive)) return "Cần ít nhất một biến thể hoạt động.";
  const skus = new Set<string>();
  for (const [index, variant] of input.variants.entries()) {
    const prefix = `Biến thể ${index + 1}: `;
    const sku = variant.skuCode?.trim() ?? "";
    if (!sku || !ascii.test(sku)) return prefix + "SKU phải có nội dung và chỉ dùng ký tự ASCII.";
    if (skus.has(sku.toUpperCase())) return prefix + "SKU bị trùng.";
    skus.add(sku.toUpperCase());
    if (!Number.isFinite(variant.unitPrice) || variant.unitPrice < 0 || variant.unitPrice >= 1e16 ||
      Math.abs(variant.unitPrice * 100 - Math.round(variant.unitPrice * 100)) > 0.001)
      return prefix + "Giá không hợp lệ (tối đa 2 chữ số thập phân).";
    if (variant.isActive && !variant.ingredients?.length) return prefix + "Biến thể hoạt động cần ít nhất một nguyên liệu.";
    const ids = new Set<number>();
    for (const ingredient of variant.ingredients ?? []) {
      if (!Number.isInteger(ingredient.ingredientId) || ingredient.ingredientId <= 0)
        return prefix + "ID nguyên liệu phải là số nguyên dương.";
      if (ids.has(ingredient.ingredientId)) return prefix + "Nguyên liệu bị trùng.";
      ids.add(ingredient.ingredientId);
      const quantity = ingredient.quantityRequired;
      if (!Number.isFinite(quantity) || quantity <= 0 || quantity >= 1e15 ||
        Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 0.001)
        return prefix + "Định lượng phải lớn hơn 0 và tối đa 3 chữ số thập phân.";
    }
  }
  return null;
}
