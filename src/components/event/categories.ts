import { Cpu, Gamepad2, LayoutGrid, type LucideIcon, Mic2, PenTool, Rocket } from 'lucide-react';
import type { BadgeTone } from '@/components/ui/Badge';
import type { CompetitionCategory } from '@/domain/types';

export const CATEGORY_TONES: Record<CompetitionCategory, BadgeTone> = {
  tech: 'cyan',
  creative: 'magenta',
  startup: 'violet',
  debate: 'blue',
  gaming: 'emerald',
};

export const CATEGORY_ICONS: Record<CompetitionCategory | 'all', LucideIcon> = {
  all: LayoutGrid,
  tech: Cpu,
  creative: PenTool,
  startup: Rocket,
  debate: Mic2,
  gaming: Gamepad2,
};
