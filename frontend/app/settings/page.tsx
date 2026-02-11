'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { SettingsForm } from '@/components/settings/SettingsForm';

export default function SettingsPage() {
    return (
        <DashboardLayout>
            <Header
                title="System Configuration"
                subtitle="Terminal settings, alert thresholds & regional jurisdiction"
                notificationCount={0}
            />

            <div className="p-8 max-w-7xl mx-auto">
                <SettingsForm />

                <div className="mt-12 pt-8 border-t border-navy-800 flex items-center justify-between text-foreground/20 italic text-xs tracking-widest">
                    <span>SECURITY ENCRYPTION: AES-256-GCM ACTIVE</span>
                    <span>TERMINAL ID: RD-0X4F92</span>
                    <span>FIRMWARE VERSION: 4.2.0-STABLE</span>
                </div>
            </div>
        </DashboardLayout>
    );
}
