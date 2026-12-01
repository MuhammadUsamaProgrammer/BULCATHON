import { PageMeta } from '@/components/layout/PageMeta';
import { Notice } from '@/components/ui/Notice';

export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <PageMeta title="Admin dashboard" />
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <Notice tone="demo" title="Demo data only">
        Registration totals and review tools are coming soon. Phase 1 uses synthetic data only.
      </Notice>
    </div>
  );
}
