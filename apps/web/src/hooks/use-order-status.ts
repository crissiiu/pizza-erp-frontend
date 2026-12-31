"use client";
import { useQuery } from '@tanstack/react-query';
import { orderStatus } from '@/apis/checkout.api';
import { finalOrderStates } from '@/constants/checkout.constant';
export function useOrderStatus(tenant:string|undefined,user:string|undefined,id:string|null){
 return useQuery({queryKey:['checkout',tenant,user,id],queryFn:({signal})=>orderStatus(id!,signal),enabled:!!tenant&&!!user&&!!id,
  retry:1,refetchInterval:query=>{
   if(query.state.data&&finalOrderStates.has(query.state.data.state))return false;
   if(!query.state.data&&query.state.errorUpdateCount>=12)return false;
   if(query.state.data&&Date.now()>Date.parse(query.state.data.deadline)+15*60_000)return false;
   return Math.min(1000*2**Math.min(query.state.dataUpdateCount+query.state.errorUpdateCount,4)*(0.8+Math.random()*0.4),15_000);
  },refetchIntervalInBackground:false});
}
