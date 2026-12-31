"use client";
import axios from 'axios';
import { env } from '@/lib/env.config';
export const httpClient = axios.create({ baseURL: '/api', timeout: env.apiTimeout, withCredentials: true, headers: { 'Content-Type': 'application/json' } });
let csrf: Promise<string> | undefined;
export function resetCsrf() { csrf = undefined; }
httpClient.interceptors.request.use(async (config) => {
    if (!['get', 'head', 'options'].includes((config.method ?? 'get').toLowerCase())) {
        csrf ??= httpClient.get('/auth/csrf').then(r => r.data.data.token as string).catch(error => { resetCsrf(); throw error; });
        config.headers.set('X-CSRF-TOKEN', await csrf);
    }
    return config;
});
httpClient.interceptors.response.use(response => response, error => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/'))
        window.dispatchEvent(new Event('session-expired'));
    return Promise.reject(error);
});
const reportingErrors: Record<string, string> = {
  "reporting_bootstrap_required": "Chưa có bản báo cáo đã đối soát. Quản trị viên cần tạo và kích hoạt bản đầu tiên.",
  "reporting_disabled": "Báo cáo đang tắt trong cấu hình.",
  "source_history_not_verified": "Lịch sử nguồn chưa được xác nhận đầy đủ. Cần kiểm tra nguồn trước khi nạp tiếp.",
  "reporting_source_unavailable": "Nguồn dữ liệu chưa sẵn sàng. Bạn có thể tiếp tục nạp khi nguồn phục hồi.",
  "reporting_source_authorization_required": "Phiên đăng nhập chưa có quyền đọc dữ liệu nguồn. Đăng nhập lại sau khi được cấp đủ quyền.",
  "store_read_scope_and_audience_required": "Cần quyền xem chi nhánh để nạp phạm vi báo cáo.",
  "source_reconciliation_incomplete": "Chưa đủ dữ liệu để đối soát. Kiểm tra tiến độ và các nguồn còn thiếu.",
  "reporting_store_snapshot_required": "Chưa đủ phạm vi chi nhánh. Hãy nạp phạm vi rồi đối soát lại.",
  "reporting_order_scope_incomplete": "Chưa xác định được chi nhánh của một số giao dịch. Cần bổ sung dữ liệu đơn.",
  "reporting_projection_conflict": "Có dữ liệu trùng nhưng khác nội dung. Cần đối chiếu nguồn trước khi dùng báo cáo.",
  "reporting_cod_source_mismatch": "Số phải thu COD và tiền đã thu chưa khớp. Cần đối chiếu đơn và giao dịch.",
  "reporting_money_history_incomplete": "Dữ liệu thu và hoàn tiền chưa khớp. Cần kiểm tra lịch sử nguồn.",
  "active_generation_changed": "Bản đang phục vụ đã thay đổi. Tải lại và kiểm tra trước khi chuyển bản.",
  "generation_state_conflict": "Trạng thái bản báo cáo đã thay đổi. Tải lại tiến độ để tiếp tục.",
  "source_snapshot_changed": "Mốc nguồn đã đổi. Dừng bản đang nạp và tạo lại từ mốc đã được kiểm tra.",
  "reporting_source_cursor_changed": "Tiến độ nguồn đã thay đổi. Tải lại rồi tiếp tục.",
  "report_window_too_large_narrow_dates_or_store": "Khoảng báo cáo có quá nhiều dữ liệu. Thu hẹp ngày hoặc chi nhánh.",
  "invalid_reporting_filter": "Bộ lọc không hợp lệ. Chọn tối đa 31 ngày và múi giờ hợp lệ."
};
export function apiError(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const body = error.response?.data;
        const detail = body?.detail ?? body?.notification?.message ?? body?.title ?? error.message;
        const retry = error.response?.headers['retry-after'];
        return `${typeof detail === 'string' ? reportingErrors[detail] ?? detail : detail}${retry ? ` · Thử lại sau ${retry} giây.` : ''}${body?.traceId ? ` · Mã hỗ trợ: ${body.traceId}` : ''}`;
    }
    return error instanceof Error ? error.message : 'Không thể xử lý yêu cầu.';
}
