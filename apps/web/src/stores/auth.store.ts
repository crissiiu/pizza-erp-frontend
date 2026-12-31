"use client";
import { create } from 'zustand';
import { get, send, type Session, type Configuration } from '@/apis/saas.api';
import { resetCsrf } from '@/services/http-client';
interface AuthState {
 session: Session | null;
 configuration: Configuration | null;
 ready: boolean;
 error: unknown;
 restoreSession: (force?: boolean) => Promise<void>;
 logout: () => Promise<void>;
}
let restoring: Promise<void> | undefined;
let revision = 0;
export const useAuthStore = create<AuthState>((set) => ({
 session: null, configuration: null, ready: false, error: null,
 restoreSession: (force = false) => {
  if (restoring && !force) return restoring;
  const current = ++revision;
  const task = (async () => {
   try {
    const session = await get<Session>('/auth/me');
    if (current !== revision) return;
    set({ session, configuration: null, ready: true, error: null });
    if (session.tenant) {
     try {
      const configuration = await get<Configuration>('/tenant/configuration');
      if (current === revision) set({ configuration });
     } catch { if (current === revision) set({ configuration: null }); }
    }
   } catch (error) {
    if (current === revision) set({ session: null, configuration: null, ready: true, error });
   }
  })().finally(() => { if (current === revision) restoring = undefined; });
  restoring = task;
  return task;
 },
 logout: async () => {
  await send('/auth/logout');
  ++revision;
  restoring = undefined;
  resetCsrf();
  set({ session: null, configuration: null, ready: true, error: null });
 },
}));
