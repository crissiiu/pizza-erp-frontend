import { Suspense } from 'react';
import { CheckoutPage } from '@/components/ordering/CheckoutPage';
export default function Page(){return <Suspense fallback={<p>Đang tải đơn hàng…</p>}><CheckoutPage/></Suspense>;}
