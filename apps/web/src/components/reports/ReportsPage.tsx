"use client";
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Alert,Button,Card,Form,Input,Popconfirm,Select,Space,Table,Tag,Typography} from 'antd';
import {useAuthStore} from '@/stores/auth.store';
import {apiError} from '@/services/http-client';
import {Editor} from '@/components/saas/shared';
import {reportingStatus,syncReportStores,reportStores,dailyReport,reportGenerations,reportGeneration,startReportGeneration,pullReportSource,reconcileReport,activateReport,abortReport,type ReportGeneration,type ReportRow,type ReportSource,type ReportFilter} from '@/apis/reports.api';
const sourceNames:Record<string,string>={ordering:'Đơn hàng',payment:'Thu / hoàn tiền',inventory:'Kho',customer:'Điểm khách hàng',promotion:'Ưu đãi'};
const metricNames:Record<string,string>={orders_confirmed:'Đơn đã xác nhận',orders_ready:'Đơn đã sẵn sàng',orders_out_for_delivery:'Đơn đang vận chuyển',orders_completed:'Đơn hoàn tất',orders_cancelled:'Đơn đã hủy',cod_due:'COD phát sinh phải thu',cod_outstanding:'COD còn phải thu',cash_collected:'Tiền mặt đã thu',online_captured:'Thanh toán online đã thu',refunded:'Tiền đã hoàn',net_collected:'Thực thu ròng',stock_received:'Nguyên liệu đã nhập',stock_consumed:'Nguyên liệu đã dùng',loyalty_earn:'Điểm đã tích',loyalty_reversal:'Điểm đã đảo',loyalty_spend:'Điểm đã dùng',loyalty_adjustment:'Điều chỉnh điểm',vouchers_redeemed:'Voucher đã dùng',vouchers_reserved:'Lượt voucher đã giữ',vouchers_released:'Lượt voucher đã nhả',vouchers_expired:'Lượt voucher đã hết hạn',promotion_discount:'Giảm giá đã xác nhận'};
const generationNames:Record<string,string>={Building:'Đang nạp dữ liệu',Reconciled:'Đã đối soát',Active:'Đang phục vụ',Inactive:'Bản giữ lại',Aborted:'Đã dừng'};
function exactNumber(value:string){
 if(!/^-?\d+(?:\.\d{1,4})?$/.test(value))return 'Giá trị cần kiểm tra';
 const [integer,fraction='']=value.split('.'),digits=fraction.replace(/0+$/,'');
 const whole=new Intl.NumberFormat('vi-VN').format(BigInt(integer));
 return (integer.startsWith('-')&&BigInt(integer)===0n?'-':'')+whole+(digits?','+digits:'');
}
export function ReportsPage(){const session=useAuthStore(s=>s.session);if(!session?.tenant)return <Alert type="warning" title="Chọn tenant để xem báo cáo."/>;return <ReportWorkspace key={`${session.tenant.id}:${session.user.id}:${session.allStores}:${session.storeIds.join(',')}:${session.permissions.join(',')}`}/>;}
function ReportWorkspace(){
 const session=useAuthStore(s=>s.session)!;const scope=[session.tenant?.id,session.user.id,session.allStores,session.storeIds.join(',')];
 const canRead=session.permissions.includes('reporting.read'),canRebuild=session.permissions.includes('reporting.rebuild')&&session.allStores;
 const [{today,week}]=useState(()=>{const now=Date.now();return {today:new Date(now).toISOString().slice(0,10),week:new Date(now-6*86400000).toISOString().slice(0,10)};});
 const [filter,setFilter]=useState<ReportFilter>({from:week,to:today}),[page,setPage]=useState(1),[selected,setSelected]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>();
 const [creating,setCreating]=useState<{commandId:string;expectedActive:string|null}|null>(null),[switching,setSwitching]=useState<{generation:ReportGeneration;commandId:string;expectedActive:string|null}|null>(null);
 const status=useQuery({queryKey:['report-status',...scope],queryFn:reportingStatus,enabled:canRead||canRebuild});
 const enabled=status.data?.enabled===true;
 const stores=useQuery({queryKey:['report-stores',...scope],queryFn:reportStores,enabled:canRead&&status.data?.enabled===true});
 const report=useQuery({queryKey:['daily-report',...scope,filter,page],queryFn:()=>dailyReport(filter,page),enabled:canRead&&status.data?.enabled===true,refetchInterval:15000,refetchIntervalInBackground:false,retry:false});
 const generations=useQuery({queryKey:['report-generations',...scope],queryFn:reportGenerations,enabled:canRebuild&&enabled,refetchInterval:15000,refetchIntervalInBackground:false});
 const current=useQuery({queryKey:['report-generation',...scope,selected],queryFn:()=>reportGeneration(selected!),enabled:canRebuild&&enabled&&!!selected,refetchInterval:15000,refetchIntervalInBackground:false});
 const active=generations.data?.find(g=>g.state==='Active')?.id??null;
 async function action(work:()=>Promise<unknown>){setBusy(true);setError(undefined);try{await work();}catch(e){setError(e);}finally{await Promise.all([generations.refetch(),selected?current.refetch():Promise.resolve(),canRead?report.refetch():Promise.resolve()]);setBusy(false);}}
 if(!canRead&&!canRebuild)return <Alert type="warning" title="Bạn chưa có quyền báo cáo phù hợp."/>;
 return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>Báo cáo</Typography.Title>
  <Alert type="info" title="Thực thu dựa trên tiền đã thu và đã hoàn. COD còn phải thu tách riêng. Mỗi dòng giữ nguyên tiền tệ, đơn vị và nguyên liệu; ngày nghiệp vụ được tính theo múi giờ đã chọn."/>
  {status.data&&!status.data.enabled&&<Alert type="warning" title="Reporting đang tắt trong cấu hình. Chưa thể nạp hoặc đọc báo cáo."/>}
  {[status.error,stores.error,report.error,generations.error,current.error,error].filter(Boolean).map((e,i)=><Alert key={i} type="error" title={apiError(e)}/>)}
  {canRead&&<Card title="Bộ lọc báo cáo"><Form layout="inline" initialValues={{from:week,to:today}} onFinish={v=>{setPage(1);setFilter({from:String(v.from),to:String(v.to),...(v.storeId?{storeId:String(v.storeId)}:{}),...(v.timeZone?{timeZone:String(v.timeZone).trim()}:{})});}}>
   <Form.Item name="from" label="Từ ngày" rules={[{required:true}]}><Input type="date"/></Form.Item><Form.Item name="to" label="Đến ngày" rules={[{required:true}]}><Input type="date"/></Form.Item><Form.Item name="storeId" label="Chi nhánh"><Select allowClear placeholder="Trong phạm vi được cấp" style={{width:220}} options={stores.data?.map(s=>({value:s.storeId,label:`Chi nhánh #${s.storeNumber}`}))}/></Form.Item><Form.Item name="timeZone" label="Múi giờ"><Input placeholder="Theo chi nhánh hoặc mặc định"/></Form.Item><Form.Item><Button type="primary" htmlType="submit">Xem báo cáo</Button></Form.Item>
  </Form><Typography.Text type="secondary">Tối đa 31 ngày; nếu dữ liệu quá lớn hãy thu hẹp ngày hoặc chi nhánh.</Typography.Text></Card>}
  {report.data&&enabled&&<Card title={`Báo cáo theo ${report.data.timeZone}`} extra={<Button onClick={()=>report.refetch()}>Tải lại báo cáo</Button>}>
   <Space orientation="vertical" style={{width:'100%'}}><Tag color={report.data.freshness==='SnapshotVerified'?'green':'orange'}>{report.data.freshness==='SnapshotVerified'?'Đã đối soát theo mốc nguồn':report.data.freshness==='Stale'?'Mốc đối soát đã cũ':'Cần kiểm tra nguồn'}</Tag><Typography.Text>Bản đang phục vụ: {report.data.generationId}</Typography.Text>
   {!!report.data.unreconciledLiveFacts&&<Alert type="warning" title={`Có ${report.data.unreconciledLiveFacts} thay đổi mới ngoài mốc đối soát. Cần xây dựng bản mới để xác nhận mốc.`}/>}
   <Table<ReportRow> rowKey={r=>`${r.day}:${r.storeId}:${r.metric}:${r.unit}:${r.dimension}`} dataSource={report.data.data} pagination={false} scroll={{x:900}} columns={[
    {title:'Ngày',dataIndex:'day'},{title:'Chi nhánh',render:(_,r)=>r.storeId?`#${stores.data?.find(s=>s.storeId===r.storeId)?.storeNumber??r.storeId}`:r.unit==='POINTS'?'Toàn tenant':'Chưa xác định chi nhánh'},
    {title:'Chỉ tiêu',render:(_,r)=>metricNames[r.metric]??r.metric},{title:'Giá trị',render:(_,r)=>exactNumber(r.total)},{title:'Đơn vị',dataIndex:'unit'},{title:'Nguyên liệu / phân loại',dataIndex:'dimension'}
   ]}/><Space><Button disabled={page===1} onClick={()=>setPage(page-1)}>Trang trước</Button><span>Trang {page}</span><Button disabled={report.data.data.length!==50} onClick={()=>setPage(page+1)}>Trang sau</Button></Space>
   <Table<ReportSource> rowKey="source" size="small" pagination={false} dataSource={report.data.sources} columns={[{title:'Nguồn',render:(_,s)=>sourceNames[s.source]??s.source},{title:'Mốc đối soát của nguồn',render:(_,s)=>s.capturedAt?new Date(s.capturedAt).toLocaleString('vi-VN'):'Chưa xác minh'},{title:'Lịch sử',render:(_,s)=>s.historyVerified&&s.complete?'Đã xác nhận tại mốc':'Chưa đủ / chưa xác nhận'}]}/>
  </Space></Card>}
  {canRebuild&&enabled&&<Card title="Xây dựng và chuyển bản báo cáo" extra={<Space><Button disabled={busy||!enabled} onClick={()=>action(async()=>{await syncReportStores();if(canRead)await stores.refetch();})}>Nạp phạm vi chi nhánh</Button><Button disabled={busy||!enabled} onClick={()=>setCreating({commandId:crypto.randomUUID(),expectedActive:active})}>Tạo bản báo cáo mới</Button></Space>}>
   <Alert type="info" title="Nạp từng trang từ export API của từng nguồn. Lịch sử chưa được xác nhận hoặc đối soát lệch sẽ chặn kích hoạt. Bản cũ tiếp tục phục vụ trong lúc nạp."/>
   <Table<ReportGeneration> rowKey="id" dataSource={generations.data} loading={generations.isLoading} pagination={false} scroll={{x:900}} columns={[{title:'Bản báo cáo',dataIndex:'id'},{title:'Trạng thái',render:(_,g)=>generationNames[g.state]},{title:'Thao tác',render:(_,g)=><Space><Button disabled={busy||!enabled} onClick={()=>setSelected(g.id)}>Xem tiến độ</Button>{['Reconciled','Inactive'].includes(g.state)&&<Button disabled={busy||!enabled} onClick={()=>setSwitching({generation:g,commandId:crypto.randomUUID(),expectedActive:active})}>{g.state==='Inactive'?'Khôi phục bản này':'Kích hoạt'}</Button>}{['Building','Reconciled'].includes(g.state)&&<Popconfirm title="Dừng bản đang xây dựng?" onConfirm={()=>action(()=>abortReport(g.id))}><Button disabled={busy||!enabled}>Dừng bản</Button></Popconfirm>}</Space>}]}/>
  </Card>}
  {canRebuild&&enabled&&current.data&&<Card title={`Tiến độ ${current.data.id}`}><Space orientation="vertical" style={{width:'100%'}}><Tag>{generationNames[current.data.state]}</Tag><Table<ReportSource> rowKey="source" pagination={false} dataSource={current.data.sources} columns={[
   {title:'Nguồn',render:(_,s)=>sourceNames[s.source]},{title:'Tiến độ',render:(_,s)=><span>{s.next} / {s.cutoff??'chưa chốt'} · {s.facts} bản ghi<br/>{s.complete&&s.historyVerified?'Đã nạp đủ mốc':'Chưa đủ lịch sử'} · lệch: {s.mismatches}<br/>{s.error}</span>},{title:'',render:(_,s)=>current.data?.state==='Building'&&!s.complete&&<Button aria-label={`Nạp trang ${sourceNames[s.source]}`} disabled={busy||!enabled} loading={busy} onClick={()=>action(()=>pullReportSource(current.data!.id,s.source))}>Nạp trang {sourceNames[s.source]}</Button>}
  ]}/>{current.data.state==='Building'&&<Button disabled={busy||!enabled||!current.data.sources.every(s=>s.complete&&s.historyVerified&&!s.error&&s.mismatches===0)} onClick={()=>action(()=>reconcileReport(current.data!.id))}>Đối soát bản đã nạp</Button>}<Typography.Text type="secondary">Mỗi thao tác nạp tối đa 100 bản ghi, có thể tiếp tục sau khi đóng trang. Việc nạp dữ liệu không sửa nguồn nghiệp vụ.</Typography.Text></Space></Card>}
  {creating&&<Editor title="Tạo bản rebuild riêng" initial={{}} onClose={()=>setCreating(null)} onSave={async()=>{const g=await startReportGeneration(creating);setSelected(g.id);await generations.refetch();}}><Alert type="info" title="Bản mới chỉ được kích hoạt sau khi đủ năm nguồn và đã đối soát. Bạn có thể tạm dừng rồi tiếp tục nạp từng trang."/></Editor>}
  {switching&&<Editor title={switching.generation.state==='Inactive'?'Khôi phục bản báo cáo cũ':'Kích hoạt bản đã đối soát'} initial={{reason:''}} onClose={()=>setSwitching(null)} onSave={async v=>{await activateReport(switching.generation.id,{commandId:switching.commandId,expectedActive:switching.expectedActive,reason:String(v.reason).trim()});await Promise.all([generations.refetch(),report.refetch()]);}}><Alert type="warning" title="Thao tác đổi bản đang phục vụ được ghi audit. Bản cũ khi khôi phục sẽ nhận bù sự kiện live đã lưu; mốc đối soát cũ vẫn hiển thị để bạn đánh giá độ mới."/><Form.Item name="reason" label="Lý do chuyển bản" rules={[{required:true,min:3,max:256}]}><Input.TextArea maxLength={256}/></Form.Item></Editor>}
 </Space>;
}
