"use client";
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Alert,Button,Card,Form,Input,InputNumber,Select,Space,Switch,Table,Tag,Typography} from 'antd';
import {useAuthStore} from '@/stores/auth.store';
import {apiError} from '@/services/http-client';
import {Editor} from '@/components/saas/shared';
import {campaigns,promotionStatus,promotionStores,saveCampaign,type Campaign} from '@/apis/promotions.api';
import {money} from '@/constants/checkout.constant';

export function PromotionsPage(){
 const session=useAuthStore(s=>s.session);const scope=[session?.tenant?.id,session?.user.id];const canRead=!!session?.permissions.includes('promotion.read'),canManage=!!session?.permissions.includes('promotion.manage');
 const [page,setPage]=useState(1);const [editing,setEditing]=useState<{value:Campaign|null;commandId:string}|null>(null);
 const list=useQuery({queryKey:['campaigns',...scope,page],queryFn:()=>campaigns(page),enabled:!!session?.tenant&&canRead,refetchInterval:10000,refetchIntervalInBackground:false});
 const stores=useQuery({queryKey:['promotion-stores',...scope],queryFn:promotionStores,enabled:!!session?.tenant&&(canRead||canManage)});
 const status=useQuery({queryKey:['promotion-status',...scope],queryFn:promotionStatus,enabled:!!session?.tenant&&(canRead||canManage)});
 if(!session?.tenant||!canRead&&!canManage)return <Alert type="warning" title="Bạn chưa có quyền quản lý ưu đãi."/>;
 return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>Voucher & ưu đãi</Typography.Title>
  <Alert type="info" title="Mỗi lần sửa tạo phiên bản mới. Lượt đang giữ và đã sử dụng không được đặt lại khi thay đổi quy tắc; voucher đã xác nhận không được tái sử dụng bằng thao tác hủy giữ chỗ."/>
  {status.data&&!status.data.enabled&&<Alert type="warning" title="Voucher đang tắt. Lưu chương trình không tự bật áp dụng vào checkout."/>}
  {[list.error,stores.error,status.error].filter(Boolean).map((e,i)=><Alert key={i} type="error" title={apiError(e)}/>)}
  <Space>{canManage&&<Button type="primary" onClick={()=>setEditing({value:null,commandId:crypto.randomUUID()})}>Thêm chương trình</Button>}{canRead&&<Button loading={list.isFetching} onClick={()=>list.refetch()}>Tải lại chương trình</Button>}</Space>
  <Card><Table<Campaign> rowKey="id" dataSource={list.data} loading={list.isLoading} pagination={false} scroll={{x:950}} columns={[
   {title:'Mã',render:(_,row)=><Space orientation="vertical"><Typography.Text strong>{row.definition.code}</Typography.Text><Tag>Phiên bản {row.version}</Tag></Space>},
   {title:'Ưu đãi',render:(_,row)=>row.definition.fixedDiscount>0?money(row.definition.fixedDiscount):`${row.definition.basisPoints/100}% · tối đa ${money(row.definition.maximumDiscount)}`},
   {title:'Thời hạn',render:(_,row)=><span>{new Date(row.definition.startsAt).toLocaleString('vi-VN')}<br/>{new Date(row.definition.endsAt).toLocaleString('vi-VN')}</span>},
   {title:'Lượt',render:(_,row)=><span>Đang giữ: {row.held}<br/>Đã dùng: {row.redeemed}<br/>Giới hạn: {row.definition.globalLimit} · {row.definition.perCustomerLimit}/khách</span>},
   {title:'Trạng thái',render:(_,row)=><Tag color={row.definition.enabled?'green':'default'}>{row.definition.enabled?'Đang cho phép':'Đang tắt'}</Tag>},
   {title:'',render:(_,row)=>canManage&&<Button onClick={()=>setEditing({value:row,commandId:crypto.randomUUID()})}>Sửa chương trình</Button>}
  ]}/></Card>
  {canRead&&<Space><Button disabled={page===1} onClick={()=>setPage(page-1)}>Trang trước</Button><span>Trang {page}</span><Button disabled={list.data?.length!==50} onClick={()=>setPage(page+1)}>Trang sau</Button></Space>}
  {editing&&<Editor title={editing.value?'Tạo phiên bản chương trình mới':'Thêm chương trình'} initial={editing.value?{...editing.value.definition,kind:editing.value.definition.fixedDiscount>0?'fixed':'percent',percent:editing.value.definition.basisPoints/100}:{code:'',storeIds:[],startsAt:'',endsAt:'',globalLimit:null,perCustomerLimit:null,minimumSpend:0,fixedDiscount:null,percent:null,maximumDiscount:null,reservationSeconds:null,enabled:false,kind:'fixed'}} onClose={()=>setEditing(null)} onSave={async values=>{
   const definition={code:String(values.code).trim().toUpperCase(),storeIds:values.storeIds as string[],startsAt:new Date(String(values.startsAt)).toISOString(),endsAt:new Date(String(values.endsAt)).toISOString(),globalLimit:Number(values.globalLimit),perCustomerLimit:Number(values.perCustomerLimit),minimumSpend:Number(values.minimumSpend),fixedDiscount:values.kind==='fixed'?Number(values.fixedDiscount):0,basisPoints:values.kind==='percent'?Math.round(Number(values.percent)*100):0,maximumDiscount:Number(values.maximumDiscount),reservationSeconds:Number(values.reservationSeconds),enabled:values.enabled===true};
   try{await saveCampaign(editing.commandId,editing.value?.version??0,definition);await list.refetch();}catch(e){if(canRead)await list.refetch();throw e;}
  }}>
   <Form.Item name="code" label="Mã voucher" rules={[{required:true,pattern:/^[a-zA-Z0-9_-]{3,32}$/}]}><Input maxLength={32} disabled={!!editing.value}/></Form.Item>
   <Form.Item name="storeIds" label="Chi nhánh áp dụng" rules={[{required:true,type:'array',min:1}]}><Select mode="multiple" loading={stores.isLoading} options={stores.data?.map(s=>({value:s.storeId,label:`Chi nhánh #${s.storeNumber}`}))}/></Form.Item>
   <Form.Item name="startsAt" label="Bắt đầu (ISO, có múi giờ)" rules={[{required:true}]}><Input placeholder="2026-12-31T08:00:00+07:00"/></Form.Item><Form.Item name="endsAt" label="Kết thúc (ISO, có múi giờ)" rules={[{required:true}]}><Input placeholder="2027-01-31T23:59:00+07:00"/></Form.Item>
   <Form.Item name="globalLimit" label="Tổng lượt tối đa" rules={[{required:true}]}><InputNumber precision={0} min={1} max={1000000000}/></Form.Item><Form.Item name="perCustomerLimit" label="Lượt tối đa mỗi khách" rules={[{required:true}]}><InputNumber precision={0} min={1} max={1000000000}/></Form.Item>
   <Form.Item name="minimumSpend" label="Giá trị đơn tối thiểu (VND)" rules={[{required:true}]}><InputNumber precision={0} min={0}/></Form.Item><Form.Item name="kind" label="Hình thức giảm" rules={[{required:true}]}><Select options={[{value:'fixed',label:'Số tiền cố định'},{value:'percent',label:'Phần trăm'}]}/></Form.Item>
   <Form.Item noStyle shouldUpdate>{({getFieldValue})=>getFieldValue('kind')==='fixed'?<Form.Item name="fixedDiscount" label="Số tiền giảm (VND)" rules={[{required:true}]}><InputNumber precision={0} min={1}/></Form.Item>:<Form.Item name="percent" label="Tỷ lệ giảm (%)" rules={[{required:true}]}><InputNumber precision={2} min={0.01} max={100}/></Form.Item>}</Form.Item>
   <Form.Item name="maximumDiscount" label="Trần giảm mỗi đơn (VND)" rules={[{required:true}]}><InputNumber precision={0} min={1}/></Form.Item><Form.Item name="reservationSeconds" label="Thời gian giữ lượt (10–600 giây)" rules={[{required:true}]}><InputNumber precision={0} min={10} max={600}/></Form.Item>
   <Alert type="info" title="Luồng COD hiện giữ lại tối thiểu 1 VND phải thu. Xem tổng tiền thực tế ở bước xác nhận voucher."/><Form.Item name="enabled" label="Cho phép áp dụng chương trình" valuePropName="checked"><Switch/></Form.Item>
  </Editor>}
 </Space>;
}
