const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadSource(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, "..", "src", file), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const exports = {};
  new Function("require", "exports", compiled)((name) => {
    if (!(name in dependencies)) throw new Error("Unexpected dependency: " + name);
    return dependencies[name];
  }, exports);
  return exports;
}
function setup() {
  const calls = [];
  const client = Object.fromEntries(["get", "post", "put", "delete"].map((method) => [method, async (...args) => {
    calls.push({ method, args });
    return { data: { data: { productId: 7, items: [], totalCount: 0 }, notification: { message: "OK" } }, headers: { etag: '"AAAAAAAABAE="' } };
  }]));
  const api = loadSource("apis/products.api.ts", { axios: { isAxiosError: (error) => !!error.isAxiosError },
    "@/services/http-client": { httpClient: client } });
  return { api, client, calls };
}
const utils = loadSource("components/products/product-form.utils.ts");
const sample = () => ({
  productCode: " PZ_TEST ", productName: " Pizza test ", categoryId: 1, description: " ",
  mainImageUrl: null, isKitchenItem: true, isActive: true,
  productId: 7, createdAt: "ignored",
  variants: [{ variantId: 11, skuCode: " SKU_TEST ", sizeName: "", crustName: null, rimName: null,
    unitPrice: 99000, isActive: true,
    ingredients: [{ ingredientId: 5, quantityRequired: 1.125, ingredientName: "Flour", unitOfMeasure: "kg" }] },
    { variantId: 12, skuCode: "SKU_INACTIVE", sizeName: null, crustName: null, rimName: null,
      unitPrice: 0, isActive: false, ingredients: [] }],
});

test("offset unwraps data and omits ALL filter", async () => {
  const { api, calls } = setup();
  const result = await api.getProductsOffset({ category: "ALL", page: 2, pageSize: 20 });
  assert.deepEqual(result.items, []);
  assert.deepEqual(calls[0].args[1].params, { category: undefined, page: 2, pageSize: 20 });
});
test("PUT keeps variant IDs, inactive variants and recipe quantities; removes response-only fields", async () => {
  const { api, calls } = setup();
  await api.updateProduct(7, sample(), '"AAAAAAAABAE="');
  const [url, body, config] = calls[0].args;
  assert.equal(url, "/catalog/products/7");
  assert.equal(config.headers["If-Match"], '"AAAAAAAABAE="');
  assert.equal(body.productCode, "PZ_TEST");
  assert.equal(body.description, null);
  assert.equal(body.productId, undefined);
  assert.deepEqual(body.variants.map((variant) => variant.variantId), [11, 12]);
  assert.equal(body.variants[1].isActive, false);
  assert.deepEqual(body.variants[0].ingredients, [{ ingredientId: 5, quantityRequired: 1.125 }]);
});
test("new variants send null ID; DELETE sends the exact version", async () => {
  const { api, calls } = setup();
  const input = sample();
  delete input.variants[0].variantId;
  await api.createProduct(input);
  assert.equal(calls[0].args[1].variants[0].variantId, null);
  await api.deleteProduct(7, '"AAAAAAAABAE="');
  assert.equal(calls[1].method, "delete");
  assert.equal(calls[1].args[1].headers["If-Match"], '"AAAAAAAABAE="');
});
test("detail preserves ETag and refuses missing version", async () => {
  const { api, client } = setup();
  assert.equal((await api.getProduct(7)).etag, '"AAAAAAAABAE="');
  client.get = async () => ({ data: { data: {} }, headers: {} });
  await assert.rejects(() => api.getProduct(7), /phiên bản/);
});
test("validation rejects duplicate SKU, duplicate ingredient and missing active recipe", () => {
  const input = sample();
  assert.equal(utils.validateProduct(input), null);
  input.variants[1].skuCode = "sku_test";
  assert.match(utils.validateProduct(input), /SKU bị trùng/);
  input.variants.pop();
  input.variants[0].ingredients.push({ ingredientId: 5, quantityRequired: 1 });
  assert.match(utils.validateProduct(input), /Nguyên liệu bị trùng/);
  input.variants[0].ingredients = [];
  assert.match(utils.validateProduct(input), /ít nhất một nguyên liệu/);
});
test("validation rejects no active variant and fractional ingredient ID", () => {
  const input = sample();
  input.variants[0].isActive = false;
  assert.match(utils.validateProduct(input), /ít nhất một biến thể/);
  input.variants[0].isActive = true;
  input.variants[0].ingredients[0].ingredientId = 1.5;
  assert.match(utils.validateProduct(input), /số nguyên dương/);
});
test("412 explains conflict and API business errors retain their message", () => {
  const { api } = setup();
  assert.match(api.getProductError({ isAxiosError: true, response: { status: 412 } }), /đối chiếu/);
  assert.equal(api.getProductError({ isAxiosError: true, response: { status: 409,
    data: { notification: { message: "SKU đã tồn tại" } } } }), "SKU đã tồn tại");
});
