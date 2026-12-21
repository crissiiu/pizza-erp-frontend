# PizzaERP — Next.js + TypeScript

Ứng dụng nằm trong `apps/web`, sử dụng Next.js App Router, Ant Design, Tailwind CSS, React Query và Zustand.

## Chạy dự án

Chạy từ thư mục gốc:

`npm install`

`npm run dev` — mở http://localhost:3000.

`npm run build` rồi `npm start` để chạy production.

Kiểm tra mã nguồn: `npm run lint` và `npm run typecheck`.

Biến môi trường nằm trong `apps/web/.env`; xem mẫu `apps/web/.env.example`. Dùng tiền tố `NEXT_PUBLIC_` cho cấu hình client và khởi động lại khi thay đổi. Frontend gọi /api qua proxy Next.js. Đặt API_BASE_URL=http://localhost:5383/api trong apps/web/.env để chọn backend; proxy vẫn hỗ trợ NEXT_PUBLIC_API_BASE_URL cũ. Xem [quản lý sản phẩm admin](docs/admin-products.md).

## Cấu trúc source trong apps/web/src

- `app`: routes và layouts cho login, dashboard, products, reports và trang 404.
- `apis`: API theo domain; `services`: Axios dùng chung.
- `components`: giao diện theo màn hình; `layouts`: khung trang, sidebar và header.
- `contexts`: providers; `lib`: cấu hình môi trường và QueryClient.
- `constants`, `hooks`, `stores`, `types`, `styles`: mã dùng chung theo trách nhiệm.

Route group `(protected)` dùng MainLayout. Đăng nhập hiện dùng development-token và chưa xác thực với backend.
