"use client";
import {useState} from 'react';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {Alert,App,Button,Card,Form,Input,InputNumber,Modal,Space,Table,Tag,Typography} from 'antd';
import {useAuthStore} from '@/stores/auth.store';
import {apiError} from '@/services/http-client';
import {customers,myCustomer,saveCustomer,customerHistory,loyaltyRule,configureLoyaltyRule,changePoints,anonymizeCustomer,exportCustomer,type Customer,type LoyaltyEntry} from '@/apis/customers.api';
import {Editor} from '@/components/saas/shared';

export function CustomersPage(){
 const {message}=App.useApp();const session=useAuthStore(s=>s.session);const cache=useQueryClient();const permissions=session?.permissions??[];
 const staff=permissions.includes('customer.read');const self=!staff&&permissions.includes('customer.self');const canWrite=permissions.includes('customer.write')||self;
 const scope=[session?.tenant?.id,session?.user.id];const [page,setPage]=useState(1);const [selected,setSelected]=useState<Customer|null>(null);const [historyPage,setHistoryPage]=useState(1);
 const [editing,setEditing]=useState<{profile:Customer|null;commandId:string}|null>(null);const [points,setPoints]=useState<{spend:boolean;commandId:string}|null>(null);const [ruleEditing,setRuleEditing]=useState<{expectedVersion:number;initial:{vndPerPoint:number|null;maximumPointsPerOrder:number|null}}|null>(null);
 const list=useQuery({queryKey:['customers',...scope,page,self],queryFn:async()=>self?[await myCustomer()].filter((x):x is Customer=>!!x):customers(page),enabled:!!session?.tenant&&(staff||self)});
 const history=useQuery({queryKey:['customer-history',...scope,selected?.id,historyPage],queryFn:()=>customerHistory(selected!.id,historyPage,self),enabled:!!selected});
 const rule=useQuery({queryKey:['customer-rule',...scope],queryFn:loyaltyRule,enabled:!!session?.tenant&&staff});
 const deleting=useMutation({mutationFn:(value:Customer)=>anonymizeCustomer(value.id,value.version),onSuccess:()=>{setSelected(null);void cache.invalidateQueries({queryKey:['customers']});void message.success('Đã ẩn danh hồ sơ; ledger và tham chiếu kiểm toán vẫn được giữ.');},onError:e=>message.error(apiError(e))});
 async function refreshed(){await cache.invalidateQueries({queryKey:['customers']});if(selected)await history.refetch();}
 if(!session?.tenant||!staff&&!self)return <Alert type="warning" title="Bạn chưa có quyền xem khách hàng."/>;
 return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>{self?'Hồ sơ khách hàng của tôi':'Khách hàng & điểm tích lũy'}</Typography.Title>
  <Alert type="info" title="Khách hàng được chọn riêng với nhân viên tạo đơn. Điểm chỉ phát sinh từ đơn hoàn thành và khoản tiền đã được xác nhận; hoàn tiền ghi thêm bút toán đảo."/>
  {rule.data&&!rule.data.enabled&&<Alert type="warning" title="Tích lũy/tiêu/điều chỉnh điểm đang tắt. Cấu hình quy tắc không tự bật tính năng."/>}
  {[list.error,history.error,rule.error].filter(Boolean).map((e,i)=><Alert key={i} type="error" title={apiError(e)}/>)}
  <Space wrap><Button onClick={()=>list.refetch()} loading={list.isFetching}>Tải lại danh sách</Button>{canWrite&&(!self||!list.data?.length)&&<Button type="primary" onClick={()=>setEditing({profile:null,commandId:crypto.randomUUID()})}>Thêm hồ sơ</Button>}{permissions.includes('customer.loyalty')&&<Button disabled={rule.isLoading||rule.isError} onClick={()=>setRuleEditing({expectedVersion:rule.data?.data?.version??0,initial:rule.data?.data??{vndPerPoint:null,maximumPointsPerOrder:null}})}>Cấu hình quy tắc điểm</Button>}</Space>
  <Table<Customer> rowKey="id" loading={list.isLoading} dataSource={list.data} pagination={false} scroll={{x:850}} columns={[
   {title:'Khách hàng',dataIndex:'name'},{title:'Liên hệ',render:(_,row)=><span>{row.phone}<br/>{row.email}</span>},{title:'Số dư điểm',dataIndex:'balance',render:value=><Tag color={value<0?'red':'blue'}>{value}</Tag>},
   {title:'Thao tác',render:(_,row)=><Space wrap><Button onClick={()=>{setSelected(row);setHistoryPage(1);}}>Xem lịch sử</Button>{canWrite&&<Button onClick={()=>setEditing({profile:row,commandId:crypto.randomUUID()})}>Sửa</Button>}{permissions.includes('customer.anonymize')&&<Button danger loading={deleting.isPending} onClick={()=>Modal.confirm({title:'Ẩn danh hồ sơ khách hàng?',content:'Tên, điện thoại và email sẽ được xóa khỏi hồ sơ. Điểm và lịch sử tài chính được giữ để đối chiếu.',onOk:()=>deleting.mutateAsync(row)})}>Ẩn danh</Button>}</Space>}
  ]}/>
  {!self&&<Space><Button disabled={page===1} onClick={()=>{setPage(page-1);setSelected(null);}}>Trang trước</Button><span>Trang {page}</span><Button disabled={list.isFetching||list.data?.length!==50} onClick={()=>{setPage(page+1);setSelected(null);}}>Trang sau</Button></Space>}
  {selected&&<Card title={'Lịch sử điểm · '+selected.name} extra={<Button onClick={()=>setSelected(null)}>Đóng</Button>}>
   {selected.balance<0&&<Alert type="warning" title="Điểm đã tiêu trước khi hoàn tiền. Số dư nợ được giữ; không tiếp tục tiêu khi chưa đủ điểm."/>}
   <Space wrap>{permissions.includes('customer.loyalty')&&<><Button disabled={!rule.data?.enabled} onClick={()=>setPoints({spend:true,commandId:crypto.randomUUID()})}>Tiêu điểm</Button><Button disabled={!rule.data?.enabled} onClick={()=>setPoints({spend:false,commandId:crypto.randomUUID()})}>Điều chỉnh điểm</Button></>}
    {permissions.includes('customer.export')&&<Button onClick={async()=>{try{const data=await exportCustomer(selected.id,historyPage);const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`customer-${selected.id}-page-${historyPage}.json`;a.click();URL.revokeObjectURL(url);}catch(e){void message.error(apiError(e));}}}>Xuất hồ sơ và trang lịch sử này</Button>}
   </Space>
   <Table<LoyaltyEntry> rowKey="id" dataSource={history.data} loading={history.isLoading} pagination={false} scroll={{x:850}} columns={[{title:'Thời gian',dataIndex:'atUtc',render:value=>new Date(value).toLocaleString('vi-VN')},{title:'Loại',dataIndex:'kind'},{title:'Điểm',dataIndex:'points'},{title:'Quy tắc',dataIndex:'ruleVersion'},{title:'Tham chiếu',dataIndex:'referenceId'},{title:'Lý do',dataIndex:'reason'}]}/>
   <Space><Button disabled={historyPage===1} onClick={()=>setHistoryPage(historyPage-1)}>Lịch sử trước</Button><span>Trang {historyPage} · tối đa 200 bút toán/trang</span><Button disabled={history.data?.length!==200} onClick={()=>setHistoryPage(historyPage+1)}>Lịch sử sau</Button></Space>
  </Card>}
  {editing&&<Editor title={editing.profile?'Sửa hồ sơ':'Thêm hồ sơ'} initial={editing.profile??{name:'',phone:'',email:''}} onClose={()=>setEditing(null)} onSave={async values=>{
   try{await saveCustomer(editing.profile?.id??null,{name:String(values.name),phone:values.phone?String(values.phone):null,email:values.email?String(values.email):null,expectedVersion:editing.profile?.version},editing.commandId,self);await refreshed();setSelected(null);}catch(e){await list.refetch();throw e;}
  }}><Form.Item name="name" label="Tên khách hàng" rules={[{required:true,whitespace:true}]}><Input maxLength={100}/></Form.Item><Form.Item name="phone" label="Điện thoại"><Input maxLength={32}/></Form.Item><Form.Item name="email" label="Email" rules={[{type:'email'}]}><Input maxLength={254}/></Form.Item></Editor>}
  {points&&selected&&<Editor title={points.spend?'Ghi nhận tiêu điểm':'Điều chỉnh điểm có kiểm toán'} initial={{points:null,reason:''}} onClose={()=>setPoints(null)} onSave={async values=>{try{await changePoints(selected.id,points.commandId,Number(values.points),String(values.reason),points.spend);await refreshed();setSelected(null);}catch(e){await refreshed();throw e;}}}>
   <Alert type="warning" title="Nếu mất phản hồi, thử lại cùng yêu cầu trong cửa sổ này. Kiểm tra lịch sử trước khi tạo yêu cầu mới."/>
   <Form.Item name="points" label={points.spend?'Số điểm tiêu (dương)':'Điểm điều chỉnh (có thể âm)'} rules={[{required:true}]}><InputNumber precision={0} min={points.spend?1:-1000000000} max={1000000000}/></Form.Item><Form.Item name="reason" label="Lý do / tham chiếu nghiệp vụ" rules={[{required:true,min:3}]}><Input.TextArea maxLength={256}/></Form.Item>
  </Editor>}
  {ruleEditing&&<Editor title="Quy tắc điểm cho đơn mới" initial={ruleEditing.initial} onClose={()=>setRuleEditing(null)} onSave={async values=>{await configureLoyaltyRule({expectedVersion:ruleEditing.expectedVersion,vndPerPoint:Number(values.vndPerPoint),maximumPointsPerOrder:Number(values.maximumPointsPerOrder)});await rule.refetch();}}>
   <Alert type="info" title="Đơn đã xử lý giữ phiên bản cũ. Đơn không có quy tắc lúc hoàn thành không tự được cộng bù khi đổi quy tắc."/>
   <Form.Item name="vndPerPoint" label="Số VND để được 1 điểm" rules={[{required:true}]}><InputNumber precision={0} min={1} max={1000000000000}/></Form.Item><Form.Item name="maximumPointsPerOrder" label="Trần điểm mỗi đơn" rules={[{required:true}]}><InputNumber precision={0} min={1} max={1000000000}/></Form.Item>
  </Editor>}
 </Space>;
}
