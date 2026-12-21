# PizzaERP web

Chạy các lệnh npm từ thư mục gốc repository; xem [hướng dẫn chung](../../README.md).

Luồng danh sách sản phẩm: app/(protected)/products/page.tsx → components/products/ProductsPage.tsx → apis/products.api.ts → services/http-client.ts → backend .NET.

Root layout đăng ký AntdRegistry và Providers. QueryClient được tạo riêng cho mỗi provider. Route group (protected) kế thừa MainLayout, chưa kiểm tra đăng nhập.
