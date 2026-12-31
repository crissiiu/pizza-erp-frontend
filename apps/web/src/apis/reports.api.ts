import {httpClient} from '@/services/http-client';
export interface ReportSource {source:string;epoch:string|null;cutoff:number|null;next:number;complete:boolean;historyVerified:boolean;capturedAt:string|null;facts:number;mismatches:number;error:string|null}
export interface ReportGeneration {id:string;state:'Building'|'Reconciled'|'Active'|'Inactive'|'Aborted';previous:string|null;actorId:string;createdAt:string;version:number;sources:ReportSource[]}
export interface ReportRow {day:string;storeId:string|null;metric:string;unit:string;dimension:string;total:string;count:number}
export interface DailyReport {generationId:string;timeZone:string;from:string;to:string;page:number;data:ReportRow[];sources:ReportSource[];freshness:string;unreconciledLiveFacts:number|null}
export interface ReportFilter {from:string;to:string;storeId?:string;timeZone?:string}
export async function reportingStatus(){return (await httpClient.get<{enabled:boolean;businessTimeZone:string}>('/reports/status')).data;}
export async function reportStores(){return (await httpClient.get<{data:{storeId:string;storeNumber:number;timeZone:string}[]}>('/reports/stores')).data.data;}
export async function dailyReport(filter:ReportFilter,page:number){return (await httpClient.get<{data:DailyReport}>('/reports/daily',{params:{...filter,page}})).data.data;}
export async function reportGenerations(){return (await httpClient.get<{data:ReportGeneration[]}>('/reports/generations')).data.data;}
export async function reportGeneration(id:string){return (await httpClient.get<{data:ReportGeneration}>(`/reports/generations/${encodeURIComponent(id)}`)).data.data;}
export async function startReportGeneration(input:{commandId:string;expectedActive:string|null}){return (await httpClient.post<{data:ReportGeneration}>('/reports/generations',input)).data.data;}
export async function pullReportSource(id:string,source:string){return (await httpClient.post<{data:ReportGeneration}>(`/reports/generations/${encodeURIComponent(id)}/sources/${encodeURIComponent(source)}/pull`)).data.data;}
export async function reconcileReport(id:string){return (await httpClient.post<{data:ReportGeneration}>(`/reports/generations/${encodeURIComponent(id)}/reconcile`)).data.data;}
export async function activateReport(id:string,input:{commandId:string;expectedActive:string|null;reason:string}){return (await httpClient.post<{data:ReportGeneration}>(`/reports/generations/${encodeURIComponent(id)}/activate`,input)).data.data;}
export async function abortReport(id:string){await httpClient.post(`/reports/generations/${encodeURIComponent(id)}/abort`);}

export async function syncReportStores(){await httpClient.post('/reports/store-scopes/sync');}
