import { httpClient } from '@/services/http-client';
export interface Session {
    user: {
        id: string;
        email: string;
        twoFactorEnabled: boolean;
    };
    tenant: {
        id: string;
        name: string;
        slug: string;
    } | null;
    isPlatformAdmin: boolean;
    mfaEnrollmentRequired: boolean;
    role: string | null;
    permissions: string[];
    features: string[];
    allStores: boolean;
    storeIds: number[];
}
export interface Configuration {
    tenantId: string;
    name: string;
    slug: string;
    version: number;
    theme: {
        title?: string;
        primaryColor?: string;
        logoUrl?: string | null;
    };
    rules: {
        sampleUppercase?: boolean;
    };
    features: string[];
}
export interface Tenant {
    id: string;
    slug: string;
    name: string;
    isActive: boolean;
    plan: string;
    connectionName: string;
    configVersion: number;
}
export interface Member {
    id: string;
    email: string;
    role: string;
    isActive: boolean;
    allStores: boolean;
    storeIdsJson: string;
    permissionsJson: string;
}
export interface Store {
    storeId: number;
    storeCode: string;
    storeName: string;
}
export interface Invitation {
    email: string;
    expiresInHours: number;
    developmentToken?: string | null;
}
export interface AccountSession {
    id: string;
    tenantId: string | null;
    createdAt: string;
    expiresAt: string;
}
export interface Audit {
    id: number;
    tenantId: string | null;
    actor: string;
    action: string;
    detail: string;
    createdAt: string;
}
export interface Job {
    id: string;
    value: string;
    state: string;
    result: string | null;
    createdAt: string;
    completedAt: string | null;
}
export async function get<T>(path: string, params?: object): Promise<T> { return (await httpClient.get<{
    data: T;
}>(path, { params })).data.data; }
export async function send<T = unknown>(path: string, body: unknown = {}, method: 'post' | 'put' | 'delete' = 'post', headers?: Record<string, string>): Promise<T> { return (await httpClient.request<{
    data: T;
}>({ url: path, method, data: body, headers })).data.data; }
export const permissions = ['catalog.read', 'catalog.write', 'tenant.users', 'tenant.stores', 'tenant.config', 'sample.read', 'sample.write', 'store.read', 'store.write', 'inventory.read', 'inventory.write', 'ordering.checkout', 'ordering.delivery', 'payment.cod.read', 'payment.cod.read.all', 'payment.cod.collect', 'payment.cod.refund', 'kitchen.read', 'kitchen.operate', 'kitchen.manage', 'customer.self', 'customer.read', 'customer.write', 'customer.loyalty', 'customer.export', 'customer.anonymize', 'promotion.use', 'promotion.read', 'promotion.manage', 'notification.read', 'notification.manage', 'notification.templates', 'reporting.read', 'reporting.rebuild'];
