export type DemoScenarioId =
  | 'ctf-last-seat'
  | 'ctf-full'
  | 'clash'
  | 'competition-closed'
  | 'registration-closed'
  | 'deadline-passed'
  | 'submission-failure'
  | 'fee-change'
  | 'demo-coupons';

export interface DemoScenario {
  id: DemoScenarioId;
  title: string;
  description: string;
}

/** Phase 1 demo controls for deterministic walkthroughs. Never shipped in Phase 2. */
export interface DemoControls {
  scenarios: DemoScenario[];
  applyScenario(id: DemoScenarioId): void;
  /** Restores the initial synthetic demo state. */
  reset(): void;
}
