'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { ReportGenerator } from '@/components/reports/ReportGenerator';
import { ReportTable } from '@/components/reports/ReportTable';

export default function ReportsPage() {
    return (
        <DashboardLayout>
            <Header
                title="Historical Intelligence Reports"
                subtitle="Cross-referenced data analysis and incident auditing"
                notificationCount={12}
            />

            <div className="p-8 space-y-8 max-w-7xl mx-auto">
                <ReportGenerator />

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                            Event Archive
                            <span className="text-xs bg-navy-800 text-blue-400 px-2 py-0.5 rounded border border-navy-700">128 Total Record Set</span>
                        </h3>
                    </div>
                    <ReportTable />
                </div>
            </div>
        </DashboardLayout>
    );
}
