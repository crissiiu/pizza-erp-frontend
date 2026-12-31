"use client";
import { useState } from 'react';
import Link from 'next/link';
import { useQuery,useMutation } from '@tanstack/react-query';
import { Alert,App,Button,Card,InputNumber,Modal,Select,Space,Table,Tag,Typography } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { apiError } from '@/services/http-client';
import { kitchenStations,kitchenTickets,kitchenCapacity,setKitchenCapacity,advanceKitchen,type KitchenTicket } from '@/apis/checkout.api';
import { kitchenLabels,fulfillmentLabels } from '@/constants/checkout.constant';
export function KitchenPage(){
 const {message}=App.useApp();const session=useAuthStore(s=>s.session);const [store,setStore]=useState<string>();const [capacity,setCapacity]=useState<number|null>(null);
 const scope=[session?.tenant?.id,session?.user.id];
 const stations=useQuery({queryKey:['kitchen-stations',...scope],queryFn:kitchenStations,enabled:!!session?.tenant&&session.permissions.includes('kitchen.read')});
 const tickets=useQuery({queryKey:['kitchen-tickets',...scope,store],queryFn:()=>kitchenTickets(store!),enabled:!!store,refetchInterval:5000,refetchIntervalInBackground:false});
 const setting=useQuery({queryKey:['kitchen-capacity',...scope,store],queryFn:()=>kitchenCapacity(store!),enabled:!!store});
 const moving=useMutation({mutationFn:({ticket,handOver}:{ticket:KitchenTicket;handOver:boolean})=>advanceKitchen(store!,ticket.orderId,ticket.version,handOver),onSuccess:()=>{void tickets.refetch();},onError:e=>{void message.error(apiError(e));void tickets.refetch();}});
 const saving=useMutation({mutationFn:()=>setKitchenCapacity(store!,capacity??setting.data!.capacity,setting.data!.version),onSuccess:()=>{setCapacity(null);void setting.refetch();void message.success('Đã cập nhật công suất.');},onError:e=>{void message.error(apiError(e));void setting.refetch();}});
 if(!session?.tenant||!session.permissions.includes('kitchen.read'))return <Alert type="warning" title="Bạn chưa có quyền xem bếp."/>;
 return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>Bếp</Typography.Title>
  <Alert type="info" title="Giữ slot chưa phải là bắt đầu nấu. Chỉ chế biến các phiếu có trạng thái Đang chế biến."/>
  <Select style={{minWidth:250}} placeholder="Chọn chi nhánh" value={store} loading={stations.isLoading} options={stations.data?.map(s=>({value:s.storeId,label:`Chi nhánh #${s.storeNumber}${s.isOpen?'':' · Đang đóng'}`}))} onChange={value=>{setStore(value);setCapacity(null);}}/>
  {[stations.error,tickets.error,setting.error].filter(Boolean).map((e,i)=><Alert key={i} type="error" title={apiError(e)}/>)}
  {store&&<Card title="100 phiếu đang xử lý sớm nhất" extra={<Button loading={tickets.isFetching} onClick={()=>tickets.refetch()}>Tải lại</Button>}>
   <Table<KitchenTicket> rowKey="orderId" loading={tickets.isLoading} dataSource={tickets.data} pagination={false} columns={[
    {title:'Đơn',dataIndex:'orderId',render:id=><Space orientation="vertical"><Typography.Text copyable>{id}</Typography.Text>{session.permissions.includes('payment.cod.read')&&<Link href={'/cash-receipts?order='+encodeURIComponent(id)}>Phiếu COD</Link>}</Space>},
    {title:'Món',render:(_,ticket)=><Space orientation="vertical">{ticket.lines.map(line=><span key={line.variantId}>{line.name??`Biến thể #${line.variantId}`} × {line.quantity}</span>)}</Space>},
    {title:'Trạng thái',dataIndex:'state',render:state=><Tag color={state==='Preparing'?'orange':state==='Ready'?'green':'blue'}>{kitchenLabels[state]??state}</Tag>},
    {title:'Phục vụ',dataIndex:'fulfillment',render:value=>fulfillmentLabels[value]??'Chưa xác định'},
    {title:'Thao tác',render:(_,ticket)=>session.permissions.includes('kitchen.operate')&&<Space>
     {ticket.state==='Preparing'&&<Button loading={moving.isPending} onClick={()=>moving.mutate({ticket,handOver:false})}>Đã chế biến xong</Button>}
     {ticket.state==='Ready'&&<Button type="primary" loading={moving.isPending} onClick={()=>Modal.confirm({title:'Xác nhận đã bàn giao món?',onOk:()=>moving.mutateAsync({ticket,handOver:true})})}>Đã bàn giao</Button>}
    </Space>}
   ]}/>
  </Card>}
  {store&&setting.data&&session.permissions.includes('kitchen.manage')&&<Card title="Công suất bếp"><Space>
   <Typography.Text>Đang cấu hình {setting.data.capacity} slot.</Typography.Text><InputNumber min={1} max={500} value={capacity??setting.data.capacity} onChange={v=>setCapacity(v??1)}/>
   <Button disabled={capacity===null||capacity===setting.data.capacity} loading={saving.isPending} onClick={()=>saving.mutate()}>Lưu công suất mới</Button>
  </Space></Card>}
 </Space>;
}
