import { PageMeta } from '@/components/layout/PageMeta';
import { Notice } from '@/components/ui/Notice';

export function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <PageMeta title="Registration settings" />
      <h1 className="text-3xl font-bold">Settings</h1>
      <Notice tone="demo" title="Demo settings">
        Registration toggles, deadline and capacity controls are coming soon.
      </Notice>
    </div>
  );
}
