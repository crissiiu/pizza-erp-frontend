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
export function apiError(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const body = error.response?.data;
        const detail = body?.detail ?? body?.notification?.message ?? body?.title ?? error.message;
        const retry = error.response?.headers['retry-after'];
        return `${detail}${retry ? ` · Thử lại sau ${retry} giây.` : ''}${body?.traceId ? ` · Mã hỗ trợ: ${body.traceId}` : ''}`;
    }
    return error instanceof Error ? error.message : 'Không thể xử lý yêu cầu.';
}
