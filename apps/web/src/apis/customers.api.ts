"use client";
import axios from 'axios';
import { httpClient } from '@/services/http-client';
export interface Customer {id:string;accountId:string|null;name:string;phone:string|null;email:string|null;version:number;anonymized:boolean;balance:number}
export interface CustomerInput {name:string;phone:string|null;email:string|null;expectedVersion?:number}
export interface LoyaltyEntry {id:string;kind:string;points:number;referenceId:string;ruleVersion:number|null;actorId:string|null;reason:string|null;atUtc:string}
export interface LoyaltyRule {version:number;vndPerPoint:number;maximumPointsPerOrder:number}
export async function customers(page=1) { return (await httpClient.get<{data:Customer[]}>('/customers/',{params:{page}})).data.data; }
export async function myCustomer() { try{return (await httpClient.get<{data:Customer}>('/customers/me')).data.data;}catch(e){if(axios.isAxiosError(e)&&e.response?.status===404)return null;throw e;} }
export async function saveCustomer(id:string|null,input:CustomerInput,commandId:string,self=false) { return (await httpClient.request<{data:Customer}>({url:self?'/customers/me':`/customers/${id??''}`,method:id?'put':'post',data:id?input:{commandId,profile:input}})).data.data; }
export async function customerHistory(id:string,page=1,self=false) { return (await httpClient.get<{data:LoyaltyEntry[]}>(self?'/customers/me/history':`/customers/${id}/history`,{params:{page}})).data.data; }
export async function loyaltyRule() { return (await httpClient.get<{data:LoyaltyRule|null;enabled:boolean}>('/customers/loyalty/rule')).data; }
export async function configureLoyaltyRule(input:{expectedVersion:number;vndPerPoint:number;maximumPointsPerOrder:number}) { return (await httpClient.put('/customers/loyalty/rule',input)).data; }
export async function changePoints(id:string,commandId:string,points:number,reason:string,spend:boolean) { return (await httpClient.post(`/customers/${id}/${spend?'spend':'adjust'}`,{commandId,points,reason})).data; }
export async function anonymizeCustomer(id:string,expectedVersion:number) { return (await httpClient.post(`/customers/${id}/anonymize`,{expectedVersion})).data; }
export async function exportCustomer(id:string,page=1) { return (await httpClient.get(`/customers/${id}/export`,{params:{page}})).data.data; }
