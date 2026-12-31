"use client";
import {httpClient} from '@/services/http-client';
export interface CampaignDefinition {code:string;storeIds:string[];startsAt:string;endsAt:string;globalLimit:number;perCustomerLimit:number;minimumSpend:number;fixedDiscount:number;basisPoints:number;maximumDiscount:number;reservationSeconds:number;enabled:boolean}
export interface Campaign {id:string;version:number;definition:CampaignDefinition;held:number;redeemed:number}
export interface PromotionOffer {campaignId:string;code:string;version:number;discount:number}
export interface PromotionPreview {offer:PromotionOffer;grossAmount:number;total:number;currency:string;expiresAt:string}
export interface PromotionStore {storeId:string;storeNumber:number;isOpen:boolean}
export async function promotionStatus(){return (await httpClient.get<{enabled:boolean}>('/promotions/status')).data;}
export async function checkoutPromotionStatus(){const [promotion,ordering]=await Promise.all([promotionStatus(),httpClient.get<{promotionEnabled:boolean}>('/ordering/orders/capabilities')]);return {enabled:promotion.enabled&&ordering.data.promotionEnabled};}
export async function promotionStores(){return (await httpClient.get<{data:PromotionStore[]}>('/promotions/stores')).data.data;}
export async function campaigns(page=1){return (await httpClient.get<{data:Campaign[]}>('/promotions/campaigns',{params:{page}})).data.data;}
export async function saveCampaign(commandId:string,expectedVersion:number,definition:CampaignDefinition){return (await httpClient.post<{data:Campaign}>('/promotions/campaigns',{commandId,expectedVersion,definition})).data.data;}
export async function previewPromotion(input:{quoteId:string;storeId:string;customerId:string;code:string}){return (await httpClient.post<{data:PromotionPreview}>('/promotions/preview',input)).data.data;}
