import { useParams } from 'react-router';
import { PageMeta } from '@/components/layout/PageMeta';
import { Notice } from '@/components/ui/Notice';

export function AdminRegistrationPage() {
  const { id } = useParams();

  return (
    <div className="space-y-6">
      <PageMeta title="Registration review" />
      <h1 className="text-3xl font-bold">Registration review</h1>
      <p className="font-mono text-sm text-fg-muted">{id}</p>
      <Notice tone="demo" title="Demo data only">
        Payment review tools are coming soon.
      </Notice>
    </div>
  );
}
