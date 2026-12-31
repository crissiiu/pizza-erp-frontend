"use client";
import { httpClient } from '@/services/http-client';
import type {PromotionOffer} from '@/apis/promotions.api';
export interface CheckoutStore { id:string; storeNumber:number; isOpen:boolean; definition:{name:string;code:string;capabilities:string[]} }
export interface CatalogQuote { id:string; expiresAt:string; total:number; currency:string; lines:{variantId:number;productName:string;quantity:number;unitPrice:number}[] }
export interface DeliveryContact {recipientName:string;phone:string;address:string}
export interface PlaceOrder { quoteId:string;storeId:string;fulfillment:string;paymentMethod:'cod';delivery?:DeliveryContact;customerId?:string;promotion?:PromotionOffer }
export interface OrderStatus { id:string;storeId:string;state:string;version:number;deadline:string;total:number;grossTotal?:number;discount?:number;promotion?:PromotionOffer|null;promotionExpiresAt?:string|null;currency:string;cashOnDelivery:boolean;fulfillment:string|null;delivery:DeliveryContact|null;customerId:string|null }
export interface CodStatus { orderId:string;storeId:string;status:string;version:number;amount:number;currency:string;receiptId:string|null;refundReceiptId:string|null }
export interface KitchenTicket { orderId:string;storeId:string;state:string;version:number;expiresAt:string;fulfillment:string|null;lines:{variantId:number;name?:string;quantity:number}[] }
export interface KitchenCapacity { storeId:string;storeNumber:number;capacity:number;version:number;isOpen:boolean }
export async function kitchenStations() { return (await httpClient.get<KitchenCapacity[]>('/kitchen/stores')).data; }
export async function checkoutStores() { return (await httpClient.get<{data:CheckoutStore[]}>('/stores/')).data.data; }
export async function quoteOrder(items:{variantId:number;quantity:number}[]) { return (await httpClient.post<{data:CatalogQuote}>('/catalog/quotes',{items})).data.data; }
export async function placeOrder(input:PlaceOrder,key:string) { return (await httpClient.post<OrderStatus>('/ordering/orders/',input,{headers:{'Idempotency-Key':key}})).data; }
export async function abandonOrderAttempt(key:string) { const response=await httpClient.post<OrderStatus>('/ordering/orders/abandon',null,{headers:{'Idempotency-Key':key}});return response.status===204?null:response.data; }
export async function confirmDelivery(id:string,expectedVersion:number) { return (await httpClient.post<OrderStatus>(`/ordering/orders/${id}/delivered`,{expectedVersion})).data; }
export async function orderStatus(id:string,signal?:AbortSignal) { return (await httpClient.get<OrderStatus>(`/ordering/orders/${id}`,{signal})).data; }
export async function cancelOrder(id:string) { return (await httpClient.post<OrderStatus>(`/ordering/orders/${id}/cancel`)).data; }
export async function codStatus(id:string) { return (await httpClient.get<CodStatus>(`/payments/cod/orders/${id}`)).data; }
export async function collectCash(id:string,receiptId:string,expectedVersion:number) { return (await httpClient.post<CodStatus>(`/payments/cod/orders/${id}/collect`,{receiptId,expectedVersion})).data; }
export async function returnCash(id:string,receiptId:string,expectedVersion:number,reason:string) { return (await httpClient.post<CodStatus>(`/payments/cod/orders/${id}/cash-refund`,{receiptId,expectedVersion,reason})).data; }
export async function kitchenTickets(store:string) { return (await httpClient.get<KitchenTicket[]>(`/kitchen/stores/${store}/tickets`)).data; }
export async function kitchenCapacity(store:string) { return (await httpClient.get<KitchenCapacity>(`/kitchen/stores/${store}/capacity`)).data; }
export async function setKitchenCapacity(store:string,capacity:number,expectedVersion:number) { await httpClient.put(`/kitchen/stores/${store}/capacity`,{capacity,expectedVersion}); }
export async function advanceKitchen(store:string,order:string,expectedVersion:number,handOver:boolean) { return (await httpClient.post<KitchenTicket>(`/kitchen/stores/${store}/tickets/${order}/${handOver?'hand-over':'ready'}`,{expectedVersion})).data; }
