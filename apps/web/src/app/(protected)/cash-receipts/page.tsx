import { Suspense } from 'react';
import { CashDeskPage } from '@/components/ordering/CashDeskPage';
export default function Page(){return <Suspense fallback={<p>Đang tải phiếu…</p>}><CashDeskPage/></Suspense>;}
