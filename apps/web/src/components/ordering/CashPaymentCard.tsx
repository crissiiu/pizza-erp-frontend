"use client";
import { useRef,useState } from 'react';
import { useQuery,useMutation } from '@tanstack/react-query';
import { Alert,App,Button,Card,Input,Modal,Space,Tag,Typography } from 'antd';
import axios from 'axios';
import { useAuthStore } from '@/stores/auth.store';
import { apiError } from '@/services/http-client';
import { codStatus,collectCash,returnCash } from '@/apis/checkout.api';
import { cashLabels,money } from '@/constants/checkout.constant';
export function CashPaymentCard({orderId}:{orderId:string}){
 const {message}=App.useApp();const session=useAuthStore(s=>s.session);const [reason,setReason]=useState('');
 const attempt=useRef<{action:string;key:string;version:number;reason:string}|null>(null);
 const cash=useQuery({queryKey:['cod',session?.tenant?.id,session?.user.id,orderId],queryFn:()=>codStatus(orderId),
  enabled:!!session?.tenant&&!!session.permissions.includes('payment.cod.read'),retry:1,
  refetchInterval:q=>q.state.error||q.state.data&&['Collected','Refunded','Cancelled'].includes(q.state.data.status)?false:Math.min(1000*2**Math.min(q.state.dataUpdateCount,4),15000),refetchIntervalInBackground:false});
 const recording=useMutation({mutationFn:async(refund:boolean)=>{
  const value=cash.data!;const action=`${orderId}:${refund?'refund':'collect'}`;
  if(!attempt.current||attempt.current.action!==action)attempt.current={action,key:crypto.randomUUID(),version:value.version,reason:reason.trim()};
  const a=attempt.current;
  return refund?returnCash(orderId,a.key,a.version,a.reason):collectCash(orderId,a.key,a.version);
 },onSuccess:()=>{attempt.current=null;void cash.refetch();void message.success('Đã ghi nhận.');},onError:e=>{
  if(axios.isAxiosError(e)&&e.response?.status===412)attempt.current=null;
  void cash.refetch();void message.error(apiError(e));
 }});
 const refundPending=recording.isPending||recording.isError&&recording.variables===true&&!(axios.isAxiosError(recording.error)&&recording.error.response?.status===412);
 if(!session?.permissions.includes('payment.cod.read'))return null;
 return <Card title="Tiền mặt" extra={<Button onClick={()=>cash.refetch()} loading={cash.isFetching}>Cập nhật phiếu</Button>} loading={cash.isLoading}>
  {cash.isError&&<Alert type="warning" title={apiError(cash.error)}/>}
  {cash.data&&<Space orientation="vertical">
   <Tag>{cashLabels[cash.data.status]??cash.data.status}</Tag><Typography.Text>{money(cash.data.amount)}</Typography.Text>
   {cash.data.receiptId&&<Typography.Text copyable>Mã phiếu thu: {cash.data.receiptId}</Typography.Text>}
   {cash.data.refundReceiptId&&<Typography.Text copyable>Mã phiếu trả tiền: {cash.data.refundReceiptId}</Typography.Text>}
   {cash.data.status==='ReadyToCollect'&&session.permissions.includes('payment.cod.collect')&&<Button type="primary" loading={recording.isPending} onClick={()=>Modal.confirm({title:'Xác nhận đã thu đủ tiền mặt?',content:money(cash.data!.amount)+'. Nếu đang thử lại ghi nhận, không thu tiền thêm lần nữa.',onOk:()=>recording.mutateAsync(false)})}>Ghi nhận đã thu tiền</Button>}
   {cash.data.status==='Collected'&&session.permissions.includes('payment.cod.refund')&&<><Input value={reason} onChange={e=>setReason(e.target.value)} maxLength={256} disabled={refundPending} placeholder="Lý do trả lại toàn bộ tiền mặt"/><Button danger disabled={reason.trim().length<3} loading={recording.isPending} onClick={()=>Modal.confirm({title:'Xác nhận đã trả lại tiền mặt?',content:'Chỉ ghi nhận sau khi đã trả đủ '+money(cash.data!.amount)+'. Thao tác không tự chuyển tiền.',onOk:()=>recording.mutateAsync(true)})}>Ghi nhận đã trả tiền mặt</Button></>}
  </Space>}
 </Card>;
}
