"use client";
import { useRouter,useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Alert,Button,Card,Input,Space,Typography } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { CashPaymentCard } from './CashPaymentCard';
export function CashDeskPage(){
 const session=useAuthStore(s=>s.session);const router=useRouter();const params=useSearchParams();const [lookup,setLookup]=useState('');
 const id=params.get('order');const valid=(value:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
 if(!session?.tenant||!session.permissions.includes('payment.cod.read'))return <Alert type="warning" title="Bạn chưa có quyền xem phiếu COD."/>;
 return <Space orientation="vertical" style={{width:'100%'}}><Typography.Title level={3}>Phiếu tiền mặt COD</Typography.Title>
  <Alert type="info" title="Chỉ ghi nhận đã thu sau khi bàn giao. Quyền thu và ghi nhận trả tiền được kiểm tra theo chi nhánh."/>
  <Card><Space><Input placeholder="Mã đơn" value={lookup} onChange={e=>setLookup(e.target.value)}/><Button disabled={!valid(lookup)} onClick={()=>router.replace('/cash-receipts?order='+encodeURIComponent(lookup))}>Mở phiếu</Button></Space></Card>
  {id&&(valid(id)?<><Typography.Text copyable>{id}</Typography.Text><CashPaymentCard key={id} orderId={id}/></>:<Alert type="error" title="Mã đơn không hợp lệ."/>)}
 </Space>;
}
