"use client";
import type { MenuProps } from 'antd';
import type { Session } from '@/apis/saas.api';
export function getMenuItems(session: Session | null): MenuProps['items'] {
    const items = [{ key: '/dashboard', label: 'Tổng quan' }];
    if (session?.isPlatformAdmin && !session.mfaEnrollmentRequired)
        items.push({ key: '/platform/tenants', label: 'Quản lý tenant' }, { key: '/platform/audit', label: 'Nhật ký hoạt động' });
    if (session?.tenant) {
        if(session.permissions.some(p=>p.startsWith('reporting.')))items.push({key:'/reports',label:'Báo cáo'});
        if(session.permissions.some(p=>p.startsWith('notification.')))items.push({key:'/notifications',label:'Thông báo'});
        if(session.permissions.some(p=>['promotion.read','promotion.manage'].includes(p)))items.push({key:'/promotions',label:'Voucher & ưu đãi'});
        if(session.permissions.some(p=>['customer.read','customer.self'].includes(p)))items.push({key:'/customers',label:'Khách hàng & điểm'});
        if(session.features.includes('catalog')&&session.permissions.includes('ordering.checkout'))items.push({key:'/checkout',label:'Đặt đơn COD'});
        if(session.permissions.includes('kitchen.read'))items.push({key:'/kitchen',label:'Bếp'});
        if(session.permissions.includes('payment.cod.read'))items.push({key:'/cash-receipts',label:'Phiếu tiền mặt COD'});
        if (session.features.includes('catalog') && session.permissions.includes('catalog.read'))
            items.push({ key: '/products', label: 'Sản phẩm' }, { key: '/categories', label: 'Cây danh mục' });
        if (session.permissions.includes('tenant.users'))
            items.push({ key: '/members', label: 'Nhân viên & phân quyền' });
        if (session.permissions.includes('catalog.read') || session.permissions.includes('tenant.stores'))
            items.push({ key: '/stores', label: 'Chi nhánh' });
        items.push({ key: '/configuration', label: 'Cấu hình không gian' });
        if (session.features.includes('sample') && session.permissions.includes('sample.read'))
            items.push({ key: '/sample-jobs', label: 'Tác vụ mẫu' });
    }
    items.push({ key: '/account', label: 'Tài khoản & bảo mật' });
    return items;
}
