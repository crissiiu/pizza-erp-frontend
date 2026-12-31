import {httpClient} from '@/services/http-client';
export interface NotificationPreference {inApp:boolean;email:boolean;version:number;maskedEmail:string|null;emailVerified:boolean}
export interface InboxNotification {id:string;orderId:string;kind:string;subject:string;body:string;deliveredAt:string;readAt:string|null}
export interface NotificationDelivery {id:string;orderId:string;storeId:string;actorId:string;kind:string;channel:string;state:string;templateVersion:number;attempts:number;createdAt:string;deadline:string;nextAttempt:string|null;lastCode:string|null;version:number}
export interface NotificationTemplate {kind:string;version:number;subject:string;body:string}
export async function notificationStatus(){return (await httpClient.get<{dispatchEnabled:boolean;emailDispatchEnabled:boolean;providerSupportsIdempotency:boolean}>('/notifications/status')).data;}
export async function notificationPreferences(){return (await httpClient.get<{data:NotificationPreference}>('/notifications/preferences')).data.data;}
export async function saveNotificationPreferences(input:{inApp:boolean;email:boolean;expectedVersion:number}){return (await httpClient.put<{data:NotificationPreference}>('/notifications/preferences',input)).data.data;}
export async function notificationInbox(page:number){return (await httpClient.get<{data:InboxNotification[]}>('/notifications/inbox',{params:{page}})).data.data;}
export async function readNotification(id:string){await httpClient.post(`/notifications/inbox/${encodeURIComponent(id)}/read`);}
export async function notificationDeliveries(page:number){return (await httpClient.get<{data:NotificationDelivery[]}>('/notifications/deliveries',{params:{page}})).data.data;}
export async function replayNotification(id:string,resend:boolean,input:{commandId:string;reason:string;acknowledgePossibleDuplicate?:boolean}){return (await httpClient.post<{data:NotificationDelivery}>(`/notifications/deliveries/${encodeURIComponent(id)}/${resend?'resend':'retry'}`,input)).data.data;}
export async function notificationTemplates(){return (await httpClient.get<{data:NotificationTemplate[]}>('/notifications/templates')).data.data;}
export async function saveNotificationTemplate(input:{kind:string;expectedVersion:number;subject:string;body:string}){return (await httpClient.put<{data:NotificationTemplate}>('/notifications/templates',input)).data.data;}
