import {
  Cloud,
  Crosshair,
  Crown,
  Database,
  GraduationCap,
  HeartHandshake,
  Landmark,
  type LucideIcon,
  Mic,
  Palette,
  Rocket,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { IconKey } from '@/domain/types';

/** Maps content icon keys to the shared Lucide icon set. */
export const EVENT_ICONS: Record<IconKey, LucideIcon> = {
  cloud: Cloud,
  database: Database,
  sparkles: Sparkles,
  shield: Shield,
  palette: Palette,
  rocket: Rocket,
  landmark: Landmark,
  crown: Crown,
  swords: Swords,
  trophy: Trophy,
  crosshair: Crosshair,
  'graduation-cap': GraduationCap,
  mic: Mic,
  'heart-handshake': HeartHandshake,
};
