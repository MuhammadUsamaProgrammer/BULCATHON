import type { ReactNode } from 'react';
import type { CompetitionCategory, CompetitionId } from '@/domain/types';
import { cn } from '@/lib/cn';
import { CATEGORY_ART, type CategoryArtPalette } from './palette';

/**
 * Original, decorative compositions — one visual metaphor per competition,
 * built from the festival's shared vocabulary (blocks, circles, angled cuts,
 * sparse linework). They are not logos and carry no information, so they are
 * hidden from assistive technology. Drawn on a 400 × 160 canvas and cropped
 * from the right so the motif survives any card width.
 */
type Motif = (p: CategoryArtPalette) => ReactNode;

const MOTIFS: Record<CompetitionId, Motif> = {
  // Cloud architecture: a cloud wired down to three compute nodes.
  'cloud-quest': (p) => (
    <>
      <path
        d="M262 118V98h46v28M330 98v36M352 98v14h34"
        fill="none"
        stroke={p.accent}
        strokeWidth="3"
      />
      <g fill={p.highlight}>
        <circle cx="300" cy="66" r="26" />
        <circle cx="334" cy="52" r="32" />
        <circle cx="366" cy="70" r="22" />
        <rect x="280" y="66" width="104" height="32" rx="16" />
      </g>
      <rect x="240" y="118" width="44" height="26" rx="5" fill={p.contrast} />
      <rect x="310" y="134" width="40" height="26" rx="5" fill={p.contrast} />
      <rect x="372" y="112" width="40" height="26" rx="5" fill={p.contrast} />
      <g fill={p.accent}>
        <circle cx="250" cy="131" r="3" />
        <circle cx="320" cy="147" r="3" />
        <circle cx="382" cy="125" r="3" />
      </g>
      <circle cx="210" cy="40" r="5" fill="none" stroke={p.accent} strokeWidth="2" />
    </>
  ),

  // Data grid: a heat-map of cells with a trend line running through it.
  'data-hackathon': (p) => {
    const levels = [
      0.18, 0.3, 0.5, 0.25, 0.8, 0.35, 0.6, 0.4, 0.22, 0.7, 0.95, 0.5, 0.3, 0.55, 0.28, 0.85, 0.45,
      0.6, 0.2, 0.75, 0.38, 0.65, 0.3, 0.5, 1, 0.42, 0.7, 0.26,
    ];
    return (
      <>
        {levels.map((level, index) => (
          <rect
            key={index}
            x={196 + (index % 7) * 30}
            y={22 + Math.floor(index / 7) * 30}
            width="24"
            height="24"
            rx="3"
            fill={p.highlight}
            fillOpacity={level}
          />
        ))}
        <polyline
          points="190,128 226,104 256,112 286,70 316,82 346,40 400,30"
          fill="none"
          stroke={p.accent}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <circle cx="346" cy="40" r="7" fill={p.contrast} stroke={p.accent} strokeWidth="3" />
      </>
    );
  },

  // A browser window being written in code, with a prompt cursor.
  'vibe-coding': (p) => (
    <>
      <rect x="196" y="22" width="220" height="132" rx="10" fill={p.contrast} />
      <g fill={p.highlight} fillOpacity="0.35">
        <circle cx="214" cy="38" r="4" />
        <circle cx="228" cy="38" r="4" />
        <circle cx="242" cy="38" r="4" />
      </g>
      <rect x="196" y="52" width="220" height="1.5" fill={p.highlight} fillOpacity="0.15" />
      <rect x="214" y="68" width="54" height="8" rx="4" fill={p.accent} />
      <rect x="274" y="68" width="70" height="8" rx="4" fill={p.highlight} fillOpacity="0.55" />
      <rect x="230" y="86" width="96" height="8" rx="4" fill="#c6b5f4" />
      <rect x="230" y="104" width="62" height="8" rx="4" fill={p.highlight} fillOpacity="0.55" />
      <rect x="298" y="104" width="40" height="8" rx="4" fill={p.accent} />
      <rect x="214" y="122" width="44" height="8" rx="4" fill="#c6b5f4" />
      <rect x="264" y="119" width="9" height="14" fill={p.accent} />
      <path d="M176 40l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill={p.highlight} />
    </>
  ),

  // Capture the flag: a padlock, a pennant and a field of hex targets.
  ctf: (p) => (
    <>
      <g fill="none" stroke={p.highlight} strokeOpacity="0.28" strokeWidth="2">
        <path d="M180 60l16-9 16 9v18l-16 9-16-9z" />
        <path d="M212 112l16-9 16 9v18l-16 9-16-9z" />
        <path d="M376 24l16-9 16 9v18l-16 9-16-9z" />
      </g>
      <path d="M276 84V64a30 30 0 0 1 60 0v20" fill="none" stroke={p.highlight} strokeWidth="12" />
      <rect x="258" y="80" width="96" height="74" rx="10" fill={p.contrast} />
      <circle cx="306" cy="110" r="9" fill={p.accent} />
      <rect x="302" y="112" width="8" height="22" rx="3" fill={p.accent} />
      <rect x="370" y="44" width="4" height="96" fill={p.highlight} />
      <path d="M374 46h34l-10 14 10 14h-34z" fill={p.accent} />
    </>
  ),

  // Layered poster forms with printer's crop marks.
  'graphic-design': (p) => (
    <>
      <g stroke={p.contrast} strokeWidth="2">
        <path d="M206 30h18M216 20v18" />
        <path d="M392 140h18M402 130v18" />
      </g>
      <rect x="236" y="30" width="96" height="112" fill={p.accent} transform="rotate(-8 284 86)" />
      <circle cx="338" cy="70" r="44" fill={p.highlight} fillOpacity="0.9" />
      <path d="M300 152l40-70 40 70z" fill={p.contrast} />
      <circle cx="252" cy="44" r="10" fill={p.contrast} />
    </>
  ),

  // A launch trajectory over rising foundations.
  'launchpad-live': (p) => (
    <>
      <g fill={p.contrast}>
        <rect x="220" y="122" width="22" height="38" />
        <rect x="250" y="104" width="22" height="56" />
        <rect x="280" y="84" width="22" height="76" />
      </g>
      <path
        d="M200 150C260 140 320 100 368 34"
        fill="none"
        stroke={p.accent}
        strokeWidth="4"
        strokeDasharray="2 10"
        strokeLinecap="round"
      />
      <g fill={p.highlight} stroke={p.accent} strokeWidth="3">
        <circle cx="262" cy="134" r="7" />
        <circle cx="322" cy="96" r="7" />
      </g>
      <path d="M352 30l40-14-14 40-6-20z" fill={p.contrast} />
      <circle cx="392" cy="96" r="18" fill={p.highlight} />
    </>
  ),

  // An assembly hemicycle facing a speaker's podium.
  mun: (p) => {
    const seats: ReactNode[] = [];
    [44, 64, 84].forEach((radius, row) => {
      const count = 7 + row * 3;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.PI + (Math.PI * (i + 0.5)) / count;
        seats.push(
          <circle
            key={`${row}-${i}`}
            cx={310 + radius * Math.cos(angle)}
            cy={150 + radius * Math.sin(angle)}
            r="5"
            fill={row === 1 && i % 3 === 0 ? p.highlight : p.contrast}
          />,
        );
      }
    });
    return (
      <>
        {seats}
        <rect x="294" y="122" width="32" height="38" fill={p.contrast} />
        <rect x="286" y="116" width="48" height="8" fill={p.highlight} />
        <path
          d="M206 24h64a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10h-36l-14 14V68h-14a10 10 0 0 1-10-10V34a10 10 0 0 1 10-10z"
          fill={p.highlight}
        />
        <g fill={p.contrast}>
          <rect x="214" y="38" width="44" height="6" rx="3" />
          <rect x="214" y="50" width="28" height="6" rx="3" />
        </g>
      </>
    );
  },

  // A board corner and a pawn.
  chess: (p) => {
    const tiles: ReactNode[] = [];
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        if ((row + col) % 2 === 0) {
          tiles.push(
            <rect
              key={`${row}-${col}`}
              x={216 + col * 32}
              y={32 + row * 32}
              width="32"
              height="32"
              fill={p.accent}
              fillOpacity={0.18 + row * 0.08}
            />,
          );
        }
      }
    }
    return (
      <>
        {tiles}
        <g fill={p.accent}>
          <circle cx="300" cy="62" r="17" />
          <path d="M288 80h24l8 46h-40z" />
          <rect x="270" y="126" width="60" height="14" rx="3" />
        </g>
        <path d="M352 28l12 12-12 12-12-12z" fill={p.highlight} />
      </>
    );
  },

  // Two angled blocks meeting at an impact burst.
  tekken: (p) => (
    <>
      <path d="M196 132l52-96h56l-52 96z" fill={p.contrast} />
      <path d="M420 132l-52-96h-40l52 96z" fill={p.accent} />
      <path
        d="M326 52l8 18 19-6-9 17 17 10-19 4 2 20-15-12-13 15-2-19-19-3 16-11-8-18 19 5z"
        fill={p.highlight}
      />
    </>
  ),

  // A pitch's centre circle and a ball in motion.
  fifa: (p) => (
    <>
      <g fill="none" stroke={p.highlight} strokeOpacity="0.3" strokeWidth="2">
        <rect x="200" y="20" width="230" height="122" />
        <path d="M315 20v122" />
        <circle cx="315" cy="81" r="34" />
      </g>
      <g stroke={p.accent} strokeWidth="5" strokeLinecap="round">
        <path d="M222 98h40" />
        <path d="M236 116h30" />
        <path d="M244 80h20" />
      </g>
      <circle cx="304" cy="102" r="30" fill="#ffffff" />
      <path d="M304 86l14 10-5 17h-18l-5-17z" fill={p.contrast} />
    </>
  ),

  // A squad of four on a map, one inside the scope.
  'pubg-mobile': (p) => (
    <>
      <g fill="none" stroke={p.highlight} strokeOpacity="0.22" strokeWidth="2">
        <path d="M190 120c40-30 70 10 110-20s80-40 120-10" />
        <path d="M200 60c30-20 60 4 90-14s70-24 120-4" />
      </g>
      <circle cx="262" cy="84" r="12" fill={p.accent} />
      <circle cx="302" cy="54" r="12" fill={p.contrast} />
      <circle cx="342" cy="84" r="12" fill={p.highlight} />
      <circle cx="302" cy="116" r="12" fill="#ffffff" />
      <g fill="none" stroke={p.accent} strokeWidth="3">
        <circle cx="342" cy="84" r="28" />
        <path d="M342 46v14M342 108v14M304 84h14M366 84h14" />
      </g>
    </>
  ),
};

export function CompetitionArt({
  competitionId,
  category,
  className,
}: {
  competitionId: CompetitionId;
  category: CompetitionCategory;
  className?: string;
}) {
  const palette = CATEGORY_ART[category];
  const motif = MOTIFS[competitionId];
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 400 160"
      preserveAspectRatio="xMaxYMid slice"
      className={cn('block size-full', className)}
    >
      {motif(palette)}
    </svg>
  );
}
