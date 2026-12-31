"use client";
import { useRef,useState } from 'react';
import { useRouter,useSearchParams } from 'next/navigation';
import { useQuery,useMutation,useInfiniteQuery } from '@tanstack/react-query';
import { Alert,App,Button,Card,Input,InputNumber,Modal,Select,Space,Table,Tag,Typography } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { apiError } from '@/services/http-client';
import { getProduct,getProductsOffset } from '@/apis/products.api';
import { checkoutStores,quoteOrder,placeOrder,abandonOrderAttempt,cancelOrder,confirmDelivery,type CatalogQuote,type PlaceOrder } from '@/apis/checkout.api';
import { orderLabels,money,fulfillmentLabels } from '@/constants/checkout.constant';
import { useOrderStatus } from '@/hooks/use-order-status';
import { CashPaymentCard } from './CashPaymentCard';
import { customers,myCustomer } from '@/apis/customers.api';
import {checkoutPromotionStatus,previewPromotion,type PromotionPreview} from '@/apis/promotions.api';
type CartLine={variantId:number;name:string;quantity:number};
type Pending={key:string;input:PlaceOrder};
export function CheckoutPage(){
 const {message}=App.useApp();const router=useRouter();const params=useSearchParams();
 const session=useAuthStore(s=>s.session);const tenant=session?.tenant?.id;const user=session?.user.id;
 const rawId=params.get('order');const id=rawId&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId)?rawId:null;const scope=[tenant,user];const storage=`pizza:pending-checkout:${tenant}:${user}`;
 const [store,setStore]=useState<string>();const [product,setProduct]=useState<number>();const [variant,setVariant]=useState<number>();
 const [customerId,setCustomerId]=useState<string>();
 const [quantity,setQuantity]=useState(1);const [fulfillment,setFulfillment]=useState('carryout');
 const [recipientName,setRecipientName]=useState('');const [phone,setPhone]=useState('');const [address,setAddress]=useState('');
 const [cart,setCart]=useState<CartLine[]>([]);const [quote,setQuote]=useState<CatalogQuote|null>(null);
 const [voucherCode,setVoucherCode]=useState('');const [voucher,setVoucher]=useState<{quoteId:string;storeId:string;customerId:string;value:PromotionPreview}|null>(null);
 const [uncertain,setUncertain]=useState(false);const [lookup,setLookup]=useState('');
 const attempt=useRef<Pending|null>(null);
 const stores=useQuery({queryKey:['checkout-stores',...scope],queryFn:checkoutStores,enabled:!!tenant});
 const customerList=useInfiniteQuery({queryKey:['checkout-customers',...scope],initialPageParam:1,queryFn:({pageParam})=>customers(pageParam),getNextPageParam:(last,pages)=>last.length===50?pages.length+1:undefined,enabled:!!tenant&&!!session?.permissions.includes('customer.read')});
 const ownCustomer=useQuery({queryKey:['checkout-own-customer',...scope],queryFn:myCustomer,enabled:!!tenant&&!session?.permissions.includes('customer.read')&&!!session?.permissions.includes('customer.self')});
 const products=useInfiniteQuery({queryKey:['checkout-products',...scope],initialPageParam:1,queryFn:({pageParam})=>getProductsOffset({category:'ALL',page:pageParam,pageSize:100}),getNextPageParam:last=>last.page<last.totalPages?last.page+1:undefined,enabled:!!tenant});
 const detail=useQuery({queryKey:['checkout-product',...scope,product],queryFn:()=>getProduct(product!),enabled:!!product&&!!tenant});
 const order=useOrderStatus(tenant,user,id);
 const promotionConfig=useQuery({queryKey:['checkout-promotion-config',...scope],queryFn:checkoutPromotionStatus,enabled:!!tenant&&!!session?.permissions.includes('promotion.use'),retry:false});
 const quoting=useMutation({mutationFn:()=>quoteOrder(cart.map(({variantId,quantity})=>({variantId,quantity}))),onSuccess:data=>{setQuote(data);setVoucher(null);},onError:e=>message.error(apiError(e))});
 const applyingVoucher=useMutation({mutationFn:async()=>{
  if(!quote||!store||!customerId)throw new Error('Chọn khách hàng và lấy báo giá trước khi xác nhận voucher.');
  const value=await previewPromotion({quoteId:quote.id,storeId:store,customerId,code:voucherCode.trim().toUpperCase()});
  if(value.grossAmount!==quote.total||value.currency!==quote.currency||value.total!==quote.total-value.offer.discount||!Number.isSafeInteger(value.total)||value.total<=0)throw new Error('Báo giá đã thay đổi. Hãy lấy lại báo giá và xác nhận tổng tiền.');
  return {quoteId:quote.id,storeId:store,customerId,value};
 },onSuccess:setVoucher,onError:e=>{setVoucher(null);void message.error(apiError(e));}});
 const placing=useMutation({mutationFn:(pending:Pending)=>placeOrder(pending.input,pending.key),onSuccess:data=>{
  try{sessionStorage.removeItem(storage);}catch{/* The server's accepted OrderId remains authoritative. */}attempt.current=null;setUncertain(false);router.replace(`/checkout?order=${encodeURIComponent(data.id)}`);
 },onError:e=>{
  setUncertain(true);
  void message.error('Chưa xác định được kết quả. Hãy khôi phục hoặc đóng yêu cầu cũ trước khi tạo đơn khác. '+apiError(e));
 }});
 const abandoning=useMutation({mutationFn:(pending:{key:string})=>abandonOrderAttempt(pending.key),onSuccess:existing=>{
  try{sessionStorage.removeItem(storage);}catch{/* The abandoned key is already fenced on the server. */}attempt.current=null;setUncertain(false);setQuote(null);
  if(existing)router.replace(`/checkout?order=${encodeURIComponent(existing.id)}`);else void message.success('Yêu cầu cũ đã đóng; có thể lấy báo giá mới.');
 },onError:e=>message.error(apiError(e))});
 const cancelling=useMutation({mutationFn:()=>cancelOrder(id!),onSuccess:()=>order.refetch(),onError:e=>message.error(apiError(e))});
 const delivering=useMutation({mutationFn:()=>confirmDelivery(id!,order.data!.version),onSuccess:()=>order.refetch(),onError:e=>{void message.error(apiError(e));void order.refetch();}});
 const busy=uncertain||placing.isPending||quoting.isPending||abandoning.isPending||applyingVoucher.isPending;
 const currentVoucher=voucher&&voucher.quoteId===quote?.id&&voucher.storeId===store&&voucher.customerId===customerId&&voucher.value.offer.code===voucherCode.trim().toUpperCase()?voucher.value:null;
 function submit(){
  if(!quote||!store)return;
  try{
   if(!attempt.current&&sessionStorage.getItem(storage)){setUncertain(true);void message.warning('Có yêu cầu cũ chưa xác định kết quả. Hãy khôi phục hoặc đóng yêu cầu đó trước.');return;}
   if(fulfillment==='delivery'&&(!recipientName.trim()||!address.trim()||!/^[-+0-9 ()]{7,20}$/.test(phone.trim()))){void message.warning('Nhập đầy đủ người nhận, số điện thoại và địa chỉ giao hàng.');return;}
   if(voucherCode.trim()&&(!currentVoucher||!promotionConfig.data?.enabled||Date.now()>=Date.parse(currentVoucher.expiresAt))){void message.warning('Hãy xác nhận lại voucher và tổng tiền, hoặc xóa mã nếu muốn đặt theo giá gốc.');return;}
   const input:PlaceOrder={quoteId:quote.id,storeId:store,fulfillment,paymentMethod:'cod',...(customerId?{customerId}:{}),...(currentVoucher&&voucherCode.trim()?{promotion:currentVoucher.offer}:{}),...(fulfillment==='delivery'?{delivery:{recipientName:recipientName.trim(),phone:phone.trim(),address:address.trim()}}:{})};
   if(!attempt.current)attempt.current={key:crypto.randomUUID(),input};
   sessionStorage.setItem(storage,JSON.stringify({key:attempt.current.key}));placing.mutate(attempt.current);
  }catch{attempt.current=null;void message.error('Trình duyệt chưa lưu được yêu cầu. Chưa gửi đơn để tránh tạo trùng khi tải lại.');}
 }
 function recover(){
  try{if(attempt.current){placing.mutate(attempt.current);return;}const saved=JSON.parse(sessionStorage.getItem(storage)??'null') as {key:string}|null;
   if(!saved?.key)throw new Error('Không có yêu cầu đang chờ khôi phục.');
   abandoning.mutate(saved);
  }catch(e){void message.error(apiError(e));}
 }
 function abandon(){
  try{const saved=JSON.parse(sessionStorage.getItem(storage)??'null') as {key:string}|null;
   if(!saved?.key)throw new Error('Không có yêu cầu cũ.');
   Modal.confirm({title:'Đóng yêu cầu chưa nhận được kết quả?',content:'Nếu đơn đã được tạo, hệ thống sẽ mở lại đơn đó thay vì bỏ qua.',onOk:()=>abandoning.mutateAsync(saved)});
  }catch(e){void message.error(apiError(e));}
 }
 function add(){
  const item=detail.data?.product.variants.find(v=>v.variantId===variant);
  if(!item||!variant||quantity<1||quantity>100)return;
  const previous=cart.find(v=>v.variantId===variant);
  if((previous?.quantity??0)+quantity>100||!previous&&cart.length>=100){void message.error('Mỗi biến thể tối đa 100 phần, mỗi đơn tối đa 100 biến thể.');return;}
  setCart(previous?cart.map(v=>v.variantId===variant?{...v,quantity:v.quantity+quantity}:v):[...cart,{variantId:variant,name:detail.data!.product.productName+' · '+[item.sizeName,item.crustName,item.rimName].filter(Boolean).join(' / '),quantity}]);setQuote(null);
 }
 if(!tenant||!session?.permissions.includes('ordering.checkout'))return <Alert type="warning" title="Bạn chưa có quyền đặt đơn trong không gian này."/>;
 if(rawId&&!id)return <Alert type="error" title="Mã đơn không hợp lệ." action={<Button onClick={()=>router.replace('/checkout')}>Quay lại</Button>}/>;
 if(id)return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>Theo dõi đơn COD</Typography.Title>
  <Typography.Text copyable>{id}</Typography.Text>
  {order.isError&&<Alert type="error" title={apiError(order.error)} action={<Button onClick={()=>order.refetch()}>Tải lại</Button>}/>}
  <Card loading={order.isLoading}><Space orientation="vertical">
   <Tag color={order.data?.state==='Completed'?'green':'blue'}>{order.data?.state==='AwaitingPayment'&&!order.data.cashOnDelivery?'Chờ thanh toán · đơn cũ':orderLabels[order.data?.state??'']??'Đang tải trạng thái'}</Tag>
   {order.data&&<Typography.Text>{order.data.state==='ReservingPromotion'&&order.data.promotion?`Dự kiến sau voucher: ${money((order.data.grossTotal??order.data.total)-order.data.promotion.discount)} · chờ xác nhận voucher`:money(order.data.total)} · {order.data.cashOnDelivery?'Thanh toán tiền mặt khi nhận hàng':'Đơn thanh toán trực tuyến đã tạo trước đây'}</Typography.Text>}
   {!!order.data?.discount&&<Typography.Text>Đã áp dụng {order.data.promotion?.code}: giảm {money(order.data.discount)}.</Typography.Text>}
   {order.data?.fulfillment&&<Tag>{fulfillmentLabels[order.data.fulfillment]??order.data.fulfillment}</Tag>}
   {order.data?.customerId&&<Typography.Text copyable>Mã khách: {order.data.customerId}</Typography.Text>}
   {order.data&&!order.data.cashOnDelivery&&<Alert type="warning" title="Thanh toán trực tuyến đang tạm hoãn. Liên hệ nhân viên để đối chiếu đơn cũ; không đặt lại hoặc tự đổi sang COD."/>}
   {order.data?.delivery&&<Typography.Paragraph>{order.data.delivery.recipientName} · {order.data.delivery.phone}<br/>{order.data.delivery.address}</Typography.Paragraph>}
   {order.data?.state==='ManualReview'&&<Alert type="warning" title="Đơn cần nhân viên kiểm tra. Không đặt lại đơn hoặc ghi nhận tiền khi chưa đối chiếu."/>}
   <Button onClick={()=>order.refetch()} loading={order.isFetching}>Cập nhật trạng thái</Button>
   {order.data?.state==='OutForDelivery'&&session.permissions.includes('ordering.delivery')&&<Button type="primary" loading={delivering.isPending} onClick={()=>Modal.confirm({title:'Xác nhận khách đã nhận hàng?',content:'Chỉ xác nhận sau khi có đối chiếu với người giao/khách nhận.',onOk:()=>delivering.mutateAsync()})}>Khách đã nhận hàng</Button>}
   {order.data&&['ReservingPromotion','Reserving','AcceptingKitchen','AwaitingPayment','Committing'].includes(order.data.state)&&<Button danger loading={cancelling.isPending} onClick={()=>Modal.confirm({title:'Yêu cầu hủy đơn này?',content:'Trạng thái sẽ được cập nhật sau khi các tài nguyên được xử lý.',onOk:()=>cancelling.mutateAsync()})}>Yêu cầu hủy</Button>}
  </Space></Card>
  {order.data?.cashOnDelivery&&<CashPaymentCard key={id} orderId={id}/>}
  <Button onClick={()=>{setQuote(null);setCart([]);setCustomerId(undefined);setVoucher(null);setVoucherCode('');setRecipientName('');setPhone('');setAddress('');router.replace('/checkout');}}>Đơn mới</Button>
 </Space>;
 return <Space orientation="vertical" style={{width:'100%'}}>
  <Typography.Title level={3}>Đặt đơn COD</Typography.Title>
  <Alert type="info" title="Thanh toán tiền mặt khi nhận hàng. Đơn chỉ được xác nhận khi đã đủ nguyên liệu và bếp tiếp nhận."/>
  {[stores.error,products.error,detail.error,customerList.error,ownCustomer.error].filter(Boolean).map((e,i)=><Alert key={i} type="error" title={apiError(e)}/>)}
  {uncertain&&<Alert type="warning" title="Yêu cầu cũ chưa xác định kết quả. Dùng nút khôi phục để thử lại cùng yêu cầu."/>}
  <Card title="Chọn món"><Space wrap>
   <Select style={{minWidth:220}} placeholder="Chi nhánh" value={store} disabled={busy} loading={stores.isLoading} options={stores.data?.filter(s=>s.isOpen).map(s=>({value:s.id,label:s.definition.name}))} onChange={value=>{setStore(value);setQuote(null);}}/>
   <Select aria-label="Hình thức phục vụ" value={fulfillment} disabled={busy} options={Object.entries(fulfillmentLabels).map(([value,label])=>({value,label,disabled:!!store&&!stores.data?.find(s=>s.id===store)?.definition.capabilities.includes(value)}))} onChange={value=>{setFulfillment(value);setQuote(null);}}/>
   <Select showSearch optionFilterProp="label" style={{minWidth:220}} placeholder="Sản phẩm" value={product} disabled={busy} loading={products.isLoading} options={products.data?.pages.flatMap(p=>p.items).map(p=>({value:p.productId,label:p.productName}))} onChange={value=>{setProduct(value);setVariant(undefined);}}/>
   <Select style={{minWidth:200}} placeholder="Biến thể" value={variant} disabled={busy} loading={detail.isLoading} options={detail.data?.product.variants.filter(v=>v.isActive&&v.variantId).map(v=>({value:v.variantId!,label:[v.sizeName,v.crustName,v.rimName].filter(Boolean).join(' / ')||v.skuCode}))} onChange={setVariant}/>
   <InputNumber min={1} max={100} value={quantity} onChange={value=>setQuantity(value??1)} disabled={busy}/>
   <Button onClick={()=>products.fetchNextPage()} loading={products.isFetchingNextPage} disabled={!products.hasNextPage||busy}>Tải thêm sản phẩm</Button><Button onClick={add} disabled={!variant||busy}>Thêm món</Button>
  </Space></Card>
  {(session.permissions.includes('customer.read')||session.permissions.includes('customer.self'))&&<Card title="Khách hàng (không bắt buộc)"><Space wrap><Select aria-label="Khách hàng" style={{minWidth:250}} allowClear showSearch optionFilterProp="label" placeholder="Khách vãng lai · không cộng điểm" value={customerId} disabled={busy} loading={customerList.isLoading||ownCustomer.isLoading} options={(customerList.data?.pages.flat()??(ownCustomer.data?[ownCustomer.data]:[])).map(c=>({value:c.id,label:c.name}))} onChange={value=>{setCustomerId(value);setQuote(null);}}/>{session.permissions.includes('customer.read')&&<Button disabled={!customerList.hasNextPage||busy} loading={customerList.isFetchingNextPage} onClick={()=>customerList.fetchNextPage()}>Tải thêm khách hàng</Button>}<Typography.Text>Không tự lấy nhân viên đang đăng nhập làm khách hàng.</Typography.Text></Space></Card>}
  {session.permissions.includes('promotion.use')&&<Card title="Voucher (không bắt buộc)"><Space orientation="vertical" style={{width:'100%'}}>
   {promotionConfig.isError&&<Alert type="warning" title="Voucher chưa sẵn sàng. Bạn vẫn có thể đặt theo giá gốc khi không nhập mã."/>}
   {promotionConfig.data&&!promotionConfig.data.enabled&&<Alert type="info" title="Áp dụng voucher đang tắt. Bạn vẫn có thể đặt đơn không dùng voucher."/>}
   <Space><Input value={voucherCode} maxLength={32} disabled={busy||!promotionConfig.data?.enabled} placeholder="Mã voucher" onChange={e=>{setVoucherCode(e.target.value);setVoucher(null);}}/><Button disabled={busy||!promotionConfig.data?.enabled||!quote||!customerId||!voucherCode.trim()} loading={applyingVoucher.isPending} onClick={()=>applyingVoucher.mutate()}>Xác nhận voucher</Button>{voucherCode&&<Button disabled={busy} onClick={()=>{setVoucherCode('');setVoucher(null);}}>Bỏ voucher</Button>}</Space>
   {!customerId&&<Typography.Text>Chọn khách hàng để kiểm tra giới hạn lượt dùng voucher.</Typography.Text>}
  </Space></Card>}
  {fulfillment==='delivery'&&<Card title="Thông tin giao hàng"><Space orientation="vertical" style={{width:'100%'}}><Input value={recipientName} onChange={e=>setRecipientName(e.target.value)} maxLength={100} disabled={busy} placeholder="Người nhận"/><Input value={phone} onChange={e=>setPhone(e.target.value)} maxLength={20} disabled={busy} placeholder="Số điện thoại"/><Input.TextArea value={address} onChange={e=>setAddress(e.target.value)} maxLength={500} disabled={busy} placeholder="Địa chỉ giao hàng"/></Space></Card>}
  <Table rowKey="variantId" dataSource={cart} pagination={false} columns={[{title:'Món',dataIndex:'name'},{title:'Số lượng',dataIndex:'quantity'},{title:'',render:(_,row:CartLine)=><Button danger disabled={busy} onClick={()=>{setCart(cart.filter(v=>v.variantId!==row.variantId));setQuote(null);}}>Xóa</Button>}]}/>
  <Space><Button loading={quoting.isPending} disabled={!cart.length||!store||busy} onClick={()=>quoting.mutate()}>Lấy báo giá</Button><Button loading={placing.isPending} disabled={abandoning.isPending} onClick={recover}>Khôi phục yêu cầu đang chờ</Button><Button danger disabled={placing.isPending} loading={abandoning.isPending} onClick={abandon}>Đóng yêu cầu cũ</Button></Space>
  {quote&&<Card title="Xác nhận báo giá"><Space orientation="vertical">{currentVoucher&&<Typography.Text>Tạm tính {money(quote.total)} · voucher {currentVoucher.offer.code} giảm {money(currentVoucher.offer.discount)}.</Typography.Text>}<Typography.Title level={4}>{money(currentVoucher?.total??quote.total)}</Typography.Title><Typography.Text>Báo giá có hiệu lực đến {new Date(quote.expiresAt).toLocaleTimeString('vi-VN')}{currentVoucher?`; voucher đến ${new Date(currentVoucher.expiresAt).toLocaleTimeString('vi-VN')}`:''}.</Typography.Text><Button type="primary" loading={placing.isPending} disabled={!store||uncertain||applyingVoucher.isPending||!!voucherCode.trim()&&!currentVoucher} onClick={submit}>Xác nhận đặt COD</Button></Space></Card>}
  <Card title="Mở lại đơn"><Space><Input value={lookup} onChange={e=>setLookup(e.target.value)} placeholder="Mã đơn"/><Button disabled={!/^[0-9a-f-]{36}$/i.test(lookup)} onClick={()=>router.replace('/checkout?order='+encodeURIComponent(lookup))}>Theo dõi</Button></Space></Card>
 </Space>;
}
