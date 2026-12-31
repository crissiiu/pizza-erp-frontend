import type { ReactNode } from 'react';
import { MainLayout } from '@/layouts/MainLayout';
import { SessionGuard } from '@/components/auth/SessionGuard';
export default function ProtectedLayout({children}: {children:ReactNode}) { return <SessionGuard><MainLayout>{children}</MainLayout></SessionGuard>; }
