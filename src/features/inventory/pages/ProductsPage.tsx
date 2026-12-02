import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Empty, Pagination, Spin, Tag, Typography } from "antd";
import {
  getProductsCursor,
  getProductsOffset,
  type ProductCategory,
  type ProductListItem,
} from "@/features/inventory/api/products.api";

const PAGE_SIZE = 8;
const CURSOR_LIMIT = 8;

const categories: { value: ProductCategory; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PIZZA", label: "Pizza" },
  { value: "SIDE", label: "Món ăn kèm" },
  { value: "DRINK", label: "Thức uống" },
];

const categoryNames: Record<Exclude<ProductCategory, "ALL">, string> = {
  PIZZA: "Pizza",
  SIDE: "Món ăn kèm",
  DRINK: "Thức uống",
};

export function ProductsPage() {
  const [category, setCategory] = useState<ProductCategory>("ALL");
  const [mode, setMode] = useState<"page" | "scroll">("page");
  const [page, setPage] = useState(1);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const offsetQuery = useQuery({
    queryKey: ["catalog", "products", "offset", category, page],
    queryFn: () => getProductsOffset({ category, page, pageSize: PAGE_SIZE }),
    enabled: mode === "page",
  });

  const cursorQuery = useInfiniteQuery({
    queryKey: ["catalog", "products", "cursor", category],
    initialPageParam: "",
    queryFn: ({ pageParam }) =>
      getProductsCursor({
        category,
        limit: CURSOR_LIMIT,
        cursor: pageParam || undefined,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.nextCursor ?? undefined) : undefined,
    enabled: mode === "scroll",
  });

  const {
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = cursorQuery;
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (
      mode !== "scroll" ||
      !sentinel ||
      !hasNextPage ||
      isFetchingNextPage
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { rootMargin: "240px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    mode,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  ]);

  const products =
    mode === "page"
      ? (offsetQuery.data?.items ?? [])
      : (cursorQuery.data?.pages.flatMap((result) => result.items) ?? []);
  const isLoading =
    mode === "page" ? offsetQuery.isLoading : cursorQuery.isLoading;
  const error =
    mode === "page" ? offsetQuery.error : cursorQuery.error;

  const selectCategory = (value: ProductCategory) => {
    setCategory(value);
    setPage(1);
  };

  return (
    <main className="mx-auto max-w-7xl space-y-7 pb-12">
      <section className="overflow-hidden rounded-3xl bg-[#a8131b] px-7 py-8 text-white shadow-sm md:px-10 md:py-10">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.24em] text-red-100">
          PizzaERP · Catalog
        </p>
        <Typography.Title level={1} className="!mb-2 !text-white">
          Khám phá thực đơn
        </Typography.Title>
        <p className="m-0 max-w-2xl text-sm leading-6 text-red-50 md:text-base">
          Danh mục sản phẩm của cửa hàng. Chọn nhóm món và cách tải danh sách
          phù hợp.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Lọc theo danh mục">
          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={category === item.value}
              onClick={() => selectCategory(item.value)}
              className={
                "rounded-full px-4 py-2 text-sm font-semibold transition " +
                (category === item.value
                  ? "bg-[#a8131b] text-white shadow-sm"
                  : "bg-stone-100 text-stone-600 hover:bg-red-50 hover:text-red-800")
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl bg-stone-100 p-1 md:self-auto">
          <button
            type="button"
            aria-pressed={mode === "page"}
            onClick={() => setMode("page")}
            className={
              "rounded-lg px-3 py-2 text-sm font-medium " +
              (mode === "page" ? "bg-white text-stone-900 shadow-sm" : "text-stone-500")
            }
          >
            Phân trang
          </button>
          <button
            type="button"
            aria-pressed={mode === "scroll"}
            onClick={() => setMode("scroll")}
            className={
              "rounded-lg px-3 py-2 text-sm font-medium " +
              (mode === "scroll" ? "bg-white text-stone-900 shadow-sm" : "text-stone-500")
            }
          >
            Tải khi cuộn
          </button>
        </div>
      </section>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Không tải được danh sách sản phẩm"
          description={error.message}
          action={
            <Button
              danger
              size="small"
              onClick={() =>
                mode === "page"
                  ? void offsetQuery.refetch()
                  : void cursorQuery.refetch()
              }
            >
              Thử lại
            </Button>
          }
        />
      )}

      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Spin size="large" tip="Đang tải thực đơn..." />
        </div>
      ) : products.length === 0 ? (
        <Card className="rounded-2xl">
          <Empty description="Chưa có sản phẩm trong danh mục này" />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>

          {mode === "page" && offsetQuery.data && (
            <div className="flex justify-center pt-2">
              <Pagination
                current={offsetQuery.data.page}
                pageSize={offsetQuery.data.pageSize}
                total={offsetQuery.data.totalCount}
                showSizeChanger={false}
                onChange={(nextPage) => setPage(nextPage)}
              />
            </div>
          )}

          {mode === "scroll" && (
            <div ref={sentinelRef} className="flex min-h-16 items-center justify-center">
              {isFetchingNextPage && <Spin tip="Đang tải thêm..." />}
              {!hasNextPage && (
                <Typography.Text type="secondary">
                  Bạn đã xem hết danh sách
                </Typography.Text>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

function ProductCard({ product }: { product: ProductListItem }) {
  const category = categoryNames[product.category];
  const activePrices = product.variants
    .filter((variant) => variant.isActive)
    .map((variant) => variant.unitPrice);
  const lowestPrice = product.startingPrice ?? (activePrices.length > 0 ? Math.min(...activePrices) : null);

  return (
    <Card
      hoverable
      className="h-full overflow-hidden rounded-2xl border-stone-200 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
      styles={{ body: { padding: 18 } }}
      cover={
        <div className="relative h-48 overflow-hidden bg-gradient-to-br from-orange-100 via-amber-50 to-red-100">
          <div className="absolute inset-0 flex items-center justify-center text-7xl" aria-hidden="true">
            {product.category === "DRINK" ? "🥤" : product.category === "SIDE" ? "🍟" : "🍕"}
          </div>
          {product.mainImageUrl && (
            <img
              src={product.mainImageUrl}
              alt={product.productName}
              loading="lazy"
              className="relative h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          )}
          <Tag color="red" className="absolute left-3 top-3 m-0 rounded-full border-0 px-3 py-1 font-semibold">
            {category}
          </Tag>
        </div>
      }
    >
      <div className="flex min-h-36 flex-col">
        <Typography.Text className="text-xs font-semibold uppercase tracking-wider text-stone-400">
          {product.productCode}
        </Typography.Text>
        <Typography.Title level={4} className="!mb-2 !mt-1 !leading-snug">
          {product.productName}
        </Typography.Title>
        <Typography.Paragraph
          ellipsis={{ rows: 2 }}
          className="!mb-4 min-h-11 text-sm text-stone-500"
        >
          {product.description || "Thông tin sản phẩm đang được cập nhật."}
        </Typography.Paragraph>
        <div className="mt-auto flex items-center justify-between border-t border-stone-100 pt-3">
          <Typography.Text strong className="text-[#a8131b]">
            {lowestPrice === null
              ? "Giá đang cập nhật"
              : "Từ " + new Intl.NumberFormat("vi-VN").format(lowestPrice) + " ₫"}
          </Typography.Text>
          <Typography.Text type="secondary" className="text-xs">
            {product.variants.length > 0
              ? product.variants.length + " lựa chọn"
              : "Đang bán"}
          </Typography.Text>
        </div>
      </div>
    </Card>
  );
}