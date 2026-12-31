export const orderLabels:Record<string,string>={Reserving:'Đang giữ nguyên liệu',AcceptingKitchen:'Đang chờ bếp tiếp nhận',AwaitingPayment:'Đang xác nhận đơn COD',Committing:'Đang xác nhận tồn kho',Confirmed:'Đã xác nhận đơn',Preparing:'Đang chế biến',Ready:'Sẵn sàng bàn giao',Completed:'Đã bàn giao',Compensating:'Đang xử lý hủy',RefundPending:'Đang chờ hoàn tiền',Cancelled:'Đã hủy',ManualReview:'Cần nhân viên kiểm tra'};
export const cashLabels:Record<string,string>={Pending:'Chưa thu tiền',Confirmed:'Chưa thu tiền',ReadyToCollect:'Đã giao · chờ thu tiền mặt',Collected:'Đã thu tiền mặt',Refunded:'Đã ghi nhận trả lại tiền mặt',Cancelled:'Khoản phải thu đã hủy'};
export const kitchenLabels:Record<string,string>={Accepted:'Giữ slot · chưa nấu',Preparing:'Đang chế biến',Ready:'Sẵn sàng bàn giao',HandedOver:'Đã bàn giao',Cancelled:'Đã hủy',Expired:'Hết hạn',Rejected:'Không tiếp nhận'};
export const finalOrderStates=new Set(['Completed','Cancelled','ManualReview','RefundPending']);
orderLabels.OutForDelivery='Đã giao cho người vận chuyển · chờ xác nhận khách nhận';
cashLabels.ReadyToCollect='Đã bàn giao/khách nhận · chờ ghi nhận tiền mặt';
export const money=(amount:number)=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(amount);
export const fulfillmentLabels:Record<string,string>={carryout:'Mang đi',dinein:'Ăn tại chỗ',delivery:'Giao hàng'};

orderLabels.ReservingPromotion='Đang giữ lượt voucher';
orderLabels.ConfirmingPromotion='Đang xác nhận voucher sau khi chốt kho';
