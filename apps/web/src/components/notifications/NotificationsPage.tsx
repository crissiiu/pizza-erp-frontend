"use client";
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Alert,Button,Card,Checkbox,Form,Input,Space,Switch,Table,Tag,Typography} from 'antd';
import {useAuthStore} from '@/stores/auth.store';
import {apiError} from '@/services/http-client';
import {Editor} from '@/components/saas/shared';
import {notificationStatus,notificationPreferences,saveNotificationPreferences,notificationInbox,readNotification,notificationDeliveries,replayNotification,notificationTemplates,saveNotificationTemplate,type NotificationPreference,type InboxNotification,type NotificationDelivery,type NotificationTemplate} from '@/apis/notifications.api';
const kinds:Record<string,string>={OrderConfirmed:'Đơn đã xác nhận',OrderReady:'Món đã sẵn sàng',OrderOutForDelivery:'Đang vận chuyển',OrderCompleted:'Đã hoàn tất',OrderCancelled:'Đã hủy'};
const states:Record<string,string>={Pending:'Chờ gửi',RetryPending:'Chờ thử lại',Sending:'Đang xử lý',Delivered:'Đã giao trong ứng dụng',Submitted:'Provider đã nhận',DeadLetter:'Dừng do lỗi',ManualReview:'Cần đối chiếu',Skipped:'Đã bỏ qua'};
export function NotificationsPage(){
 const session=useAuthStore(s=>s.session);const scope=[session?.tenant?.id,session?.user.id];
 const canRead=!!session?.permissions.includes('notification.read'),canManage=!!session?.permissions.includes('notification.manage'),canTemplate=!!session?.permissions.includes('notification.templates');
 const [inboxPage,setInboxPage]=useState(1),[deliveryPage,setDeliveryPage]=useState(1);
 const [preference,setPreference]=useState<NotificationPreference|null>(null),[template,setTemplate]=useState<NotificationTemplate|null>(null);
 const [replay,setReplay]=useState<{value:NotificationDelivery;resend:boolean;commandId:string}|null>(null);
 const [readError,setReadError]=useState<unknown>();const [reading,setReading]=useState<string|null>(null);
 const prefs=useQuery({queryKey:['notification-preferences',...scope],queryFn:notificationPreferences,enabled:!!session?.tenant&&canRead});
 const status=useQuery({queryKey:['notification-status',...scope],queryFn:notificationStatus,enabled:!!session?.tenant&&canRead});
 const inbox=useQuery({queryKey:['notification-inbox',...scope,inboxPage],queryFn:()=>notificationInbox(inboxPage),enabled:!!session?.tenant&&canRead,refetchInterval:15000,refetchIntervalInBackground:false});
 const deliveries=useQuery({queryKey:['notification-deliveries',...scope,deliveryPage],queryFn:()=>notificationDeliveries(deliveryPage),enabled:!!session?.tenant&&canManage,refetchInterval:15000,refetchIntervalInBackground:false});
 const templates=useQuery({queryKey:['notification-templates',...scope],queryFn:notificationTemplates,enabled:!!session?.tenant&&canTemplate});
 if(!session?.tenant||!canRead&&!canManage&&!canTemplate)return <Alert type="warning" title="Bạn chưa có quyền xem thông báo."/>;
 return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>Thông báo</Typography.Title>
  <Alert type="info" title="Thông báo gửi đến tài khoản đã tạo đơn sau khi tài khoản tự bật nhận tin. Email chỉ dùng địa chỉ đã xác minh; trạng thái provider đã nhận chưa xác nhận thư đã đến hộp thư."/>
  {[prefs.error,status.error,inbox.error,deliveries.error,templates.error,readError].filter(Boolean).map((e,i)=><Alert key={i} type="error" title={apiError(e)}/>)}
  {canRead&&<Card title="Tùy chọn nhận tin"><Space orientation="vertical">
   <Typography.Text>Trong ứng dụng: {prefs.data?.inApp?'Đang bật':'Đang tắt'} · Email: {prefs.data?.email?'Đang bật':'Đang tắt'}{prefs.data?.maskedEmail?` (${prefs.data.maskedEmail})`:''}</Typography.Text>
   {status.data&&!status.data.emailDispatchEnabled&&<Alert type="info" title="Gửi email đang tắt trong cấu hình. Bật tùy chọn không tự bật dịch vụ gửi email."/>}
   <Button disabled={!prefs.data} onClick={()=>prefs.data&&setPreference(prefs.data)}>Sửa tùy chọn nhận tin</Button>
  </Space></Card>}
  {canRead&&<Card title="Hộp thư của tôi" extra={<Button onClick={()=>inbox.refetch()}>Tải lại hộp thư</Button>}><Table<InboxNotification> rowKey="id" dataSource={inbox.data} loading={inbox.isLoading} pagination={false} columns={[
   {title:'Thông báo',render:(_,r)=><Space orientation="vertical"><Typography.Text strong={!r.readAt}>{r.subject}</Typography.Text><span>{r.body}</span><Typography.Text type="secondary">{new Date(r.deliveredAt).toLocaleString('vi-VN')}</Typography.Text></Space>},
   {title:'',render:(_,r)=>r.readAt?<Tag>Đã đọc</Tag>:<Button loading={reading===r.id} disabled={!!reading} onClick={async()=>{setReading(r.id);setReadError(undefined);try{await readNotification(r.id);await inbox.refetch();}catch(e){setReadError(e);}finally{setReading(null);}}}>Đánh dấu đã đọc</Button>}
  ]}/><Space><Button disabled={inboxPage===1} onClick={()=>setInboxPage(inboxPage-1)}>Thư trước</Button><span>Trang {inboxPage}</span><Button disabled={inbox.data?.length!==50} onClick={()=>setInboxPage(inboxPage+1)}>Thư sau</Button></Space></Card>}
  {canManage&&<Card title="Theo dõi gửi tin theo chi nhánh" extra={<Button onClick={()=>deliveries.refetch()}>Tải lại lượt gửi</Button>}><Table<NotificationDelivery> rowKey="id" dataSource={deliveries.data} loading={deliveries.isLoading} pagination={false} scroll={{x:1000}} columns={[
   {title:'Đơn / thông báo',render:(_,r)=><span>{r.orderId}<br/>{kinds[r.kind]??r.kind} · {r.channel} · mẫu v{r.templateVersion}</span>},
   {title:'Kết quả',render:(_,r)=><span>{states[r.state]??r.state}<br/>Số lần thử: {r.attempts}<br/>{r.lastCode}</span>},
   {title:'Thao tác',render:(_,r)=><Space>{['DeadLetter','Skipped','ManualReview'].includes(r.state)&&<Button onClick={()=>setReplay({value:r,resend:false,commandId:crypto.randomUUID()})}>Thử lại lượt cũ</Button>}{!['Pending','RetryPending','Sending'].includes(r.state)&&<Button onClick={()=>setReplay({value:r,resend:true,commandId:crypto.randomUUID()})}>Tạo lượt gửi mới</Button>}</Space>}
  ]}/><Space><Button disabled={deliveryPage===1} onClick={()=>setDeliveryPage(deliveryPage-1)}>Lượt trước</Button><span>Trang {deliveryPage}</span><Button disabled={deliveries.data?.length!==50} onClick={()=>setDeliveryPage(deliveryPage+1)}>Lượt sau</Button></Space></Card>}
  {canTemplate&&<Card title="Mẫu thông báo"><Alert type="info" title="Chỉ hỗ trợ biến {orderId}. Mỗi lần sửa tạo phiên bản mới; thông báo cũ giữ nguyên nội dung. Chỉ quản trị có phạm vi toàn tenant được sửa."/><Table<NotificationTemplate> rowKey="kind" dataSource={templates.data} pagination={false} columns={[{title:'Loại',render:(_,r)=>kinds[r.kind]??r.kind},{title:'Phiên bản',dataIndex:'version'},{title:'Tiêu đề',dataIndex:'subject'},{title:'',render:(_,r)=><Button disabled={!session.allStores} onClick={()=>setTemplate(r)}>Sửa mẫu</Button>}]}/></Card>}
  {preference&&<Editor title="Tùy chọn nhận tin" initial={preference} onClose={()=>setPreference(null)} onSave={async v=>{try{await saveNotificationPreferences({inApp:v.inApp===true,email:v.email===true,expectedVersion:preference.version});}finally{await prefs.refetch();}}}>
   <Form.Item name="inApp" label="Nhận trong ứng dụng" valuePropName="checked"><Switch/></Form.Item><Form.Item name="email" label="Nhận email" valuePropName="checked"><Switch disabled={!preference.emailVerified}/></Form.Item>{!preference.emailVerified&&<Alert type="warning" title="Email tài khoản chưa được xác minh. Bạn vẫn có thể nhận thông báo trong ứng dụng."/>}
  </Editor>}
  {replay&&<Editor title={replay.resend?'Tạo lượt gửi mới có chủ đích':'Thử lại lượt gửi cũ'} initial={{reason:'',acknowledgePossibleDuplicate:false}} onClose={()=>setReplay(null)} onSave={async v=>{await replayNotification(replay.value.id,replay.resend,{commandId:replay.commandId,reason:String(v.reason).trim(),acknowledgePossibleDuplicate:v.acknowledgePossibleDuplicate===true});await deliveries.refetch();}}>
   <Alert type="warning" title={replay.resend?'Lượt mới có thể tạo thư trùng. Hệ thống kiểm tra lại đồng ý nhận tin trước khi gửi.':'Thử lại dùng cùng mã delivery. Kết quả email chưa xác định và provider thiếu idempotency cần đối chiếu, không tự thử lại.'}/>
   <Form.Item name="reason" label="Lý do" rules={[{required:true,min:3,max:256}]}><Input.TextArea maxLength={256}/></Form.Item>
   {replay.resend&&['Delivered','Submitted','ManualReview'].includes(replay.value.state)&&<Form.Item name="acknowledgePossibleDuplicate" valuePropName="checked" rules={[{validator:(_,v)=>v?Promise.resolve():Promise.reject(new Error('Cần xác nhận nguy cơ gửi trùng.'))}]}><Checkbox>Tôi đã đối chiếu và chấp nhận khả năng gửi trùng</Checkbox></Form.Item>}
  </Editor>}
  {template&&<Editor title="Tạo phiên bản mẫu mới" initial={template} onClose={()=>setTemplate(null)} onSave={async v=>{await saveNotificationTemplate({kind:template.kind,expectedVersion:template.version,subject:String(v.subject),body:String(v.body)});await templates.refetch();}}><Form.Item name="subject" label="Tiêu đề" rules={[{required:true,max:100}]}><Input maxLength={100}/></Form.Item><Form.Item name="body" label="Nội dung" rules={[{required:true,max:1000}]}><Input.TextArea maxLength={1000}/></Form.Item></Editor>}
 </Space>;
}
