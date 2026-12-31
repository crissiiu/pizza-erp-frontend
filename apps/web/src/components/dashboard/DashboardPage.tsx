"use client";
import Link from 'next/link';
import { Card, Descriptions, Space, Tag, Typography } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { getMenuItems } from '@/constants/menu.constant';
export function DashboardPage() { const { session } = useAuthStore(); return <div className="space-y-5"><Typography.Title level={2}>{session?.tenant?.name ?? 'Quản trị nền tảng'}</Typography.Title><Card title="Không gian làm việc"><Descriptions column={1} items={[{ key: 'email', label: 'Tài khoản', children: session?.user.email }, { key: 'role', label: 'Vai trò', children: session?.isPlatformAdmin ? 'Platform Admin' : session?.role }, { key: 'scope', label: 'Phạm vi chi nhánh', children: session?.allStores ? 'Tất cả' : session?.storeIds.join(', ') || 'Chưa được cấp' }, { key: 'features', label: 'Module được cấp', children: session?.features.map(f => <Tag key={f}>{f}</Tag>) }]}/></Card><Card title="Truy cập nhanh"><Space wrap>{getMenuItems(session)?.filter(i => i && 'key' in i && i.key !== '/dashboard').map(i => i && 'label' in i && <Link key={String(i.key)} href={String(i.key)}><Card size="small" hoverable>{i.label}</Card></Link>)}</Space></Card></div>; }
