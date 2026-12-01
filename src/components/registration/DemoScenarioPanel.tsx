import { FlaskConical, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { DemoControls } from '@/services/contracts';

/**
 * Phase 1 only: deterministic presets for demonstrating edge cases. Changes
 * live in memory and are undone by "Reset demo data" or a page reload.
 */
export function DemoScenarioPanel({ demo }: { demo: DemoControls }) {
  const [message, setMessage] = useState('');

  return (
    <details className="group rounded-[var(--radius-card)] border border-violet/40 bg-violet/5 p-5 print:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-fg">
        <FlaskConical aria-hidden className="size-5 text-[#c9a3ff]" />
        Demo scenarios
        <span className="ml-auto text-sm font-normal text-fg-subtle group-open:hidden">Show</span>
        <span className="ml-auto hidden text-sm font-normal text-fg-subtle group-open:inline">
          Hide
        </span>
      </summary>
      <p className="mt-3 text-sm text-fg-muted">
        Simulate situations organizers may face. These affect only this browser tab’s demo data.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {demo.scenarios.map((scenario) => (
          <li
            key={scenario.id}
            className="flex flex-col gap-2 rounded-xl border border-line bg-surface/60 p-4"
          >
            <p className="font-medium text-fg">{scenario.title}</p>
            <p className="flex-1 text-sm text-fg-muted">{scenario.description}</p>
            <Button
              size="sm"
              variant="secondary"
              aria-label={`Apply: ${scenario.title}`}
              onClick={() => {
                demo.applyScenario(scenario.id);
                setMessage(`Applied: ${scenario.title}.`);
              }}
            >
              Apply
            </Button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant="ghost"
          leadingIcon={<RotateCcw aria-hidden className="size-4" />}
          onClick={() => {
            demo.reset();
            setMessage('Demo data reset.');
          }}
        >
          Reset demo data
        </Button>
        <p role="status" className="text-sm text-fg-muted">
          {message}
        </p>
      </div>
    </details>
  );
}
