import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

/**
 * Equalizer bar heights (percent). Fixed values, so the band is identical on
 * every render; under reduced motion the bars stand still at full height.
 */
const BARS = [
  38, 62, 46, 80, 54, 92, 66, 44, 72, 58, 86, 50, 68, 40, 76, 60, 94, 52, 70, 42, 84, 56, 64, 48,
  78, 36, 88, 58, 66, 44, 74, 52,
];

export function Equalizer({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex items-end gap-1.5 sm:gap-2.5', className)}>
      {BARS.map((height, index) => (
        <span
          key={index}
          style={
            {
              height: `${height}%`,
              animationDelay: `${(index % 7) * -180}ms`,
              animationDuration: `${1300 + (index % 5) * 220}ms`,
            } as CSSProperties
          }
          className={cn(
            'block flex-1 origin-bottom animate-eq rounded-t-sm',
            index % 6 === 0
              ? 'bg-brand-cyan'
              : index % 9 === 0
                ? 'bg-brand-magenta'
                : 'bg-white/70',
          )}
        />
      ))}
    </div>
  );
}

/** Light fixtures on the truss: x position, beam colour and opacity. */
const FIXTURES = [
  { x: 170, color: '#ffffff', opacity: 0.05, phase: 0 },
  { x: 430, color: '#00d8ed', opacity: 0.08, phase: 1 },
  { x: 720, color: '#9b7cf0', opacity: 0.09, phase: 0 },
  { x: 1010, color: '#f414bd', opacity: 0.07, phase: 1 },
  { x: 1270, color: '#00d8ed', opacity: 0.06, phase: 0 },
];

function SpeakerStack({ x }: { x: number }) {
  return (
    <g stroke="#ffffff" strokeOpacity="0.16" strokeWidth="2" fill="none">
      <rect x={x} y="690" width="170" height="230" rx="10" />
      <circle cx={x + 85} cy="740" r="18" />
      <circle cx={x + 85} cy="830" r="58" />
      <circle cx={x + 85} cy="830" r="34" />
      <circle cx={x + 85} cy="830" r="12" />
    </g>
  );
}

/**
 * Full stage backdrop for the DJ Night page: a lighting truss whose beams
 * sweep slowly, speaker stacks drawn as linework, sound waves and a stage
 * floor. Original, flat artwork with no performer imagery, glow or
 * gradients; every motion stops under reduced motion.
 */
export function StageBackdrop({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)}
    >
      <svg
        focusable="false"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        {/* Speaker-cone rings behind the headline */}
        <g fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1.5">
          {[90, 170, 250, 330, 410].map((r) => (
            <circle key={r} cx="1060" cy="430" r={r} />
          ))}
        </g>

        {/* Beams, pivoting on their fixtures */}
        {FIXTURES.map(({ x, color, opacity, phase }) => (
          <g
            key={x}
            className={cn('animate-sweep', phase === 1 && '[animation-direction:reverse]')}
            style={{ transformOrigin: `${x}px 58px`, transformBox: 'view-box' }}
          >
            <polygon
              points={`${x - 14},58 ${x + 14},58 ${x + 230},900 ${x - 230},900`}
              fill={color}
              fillOpacity={opacity}
            />
          </g>
        ))}

        {/* Truss and fixtures */}
        <rect x="0" y="34" width="1440" height="16" fill="#1a1e45" />
        <path
          d={Array.from(
            { length: 48 },
            (_, i) => `M${i * 30} 34l30 16M${i * 30 + 30} 34l-30 16`,
          ).join('')}
          stroke="#ffffff"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
        {FIXTURES.map(({ x }) => (
          <rect key={x} x={x - 18} y="46" width="36" height="16" rx="4" fill="#c2c6da" />
        ))}

        {/* Stage floor */}
        <g stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1.5">
          <path d="M0 760H1440" />
          {[-600, -360, -120, 120, 360, 600].map((dx) => (
            <path key={dx} d={`M720 760L${720 + dx * 2.4} 900`} />
          ))}
        </g>

        {/* Sound waves rolling from the speakers along the stage */}
        <g fill="none" strokeWidth="2" strokeLinecap="round">
          <path
            d="M150 790c50-30 100 30 150 0s100 30 150 0 100 30 150 0"
            stroke="#00d8ed"
            strokeOpacity="0.4"
          />
          <path
            d="M150 820c40-22 80 22 120 0s80 22 120 0 80 22 120 0"
            stroke="#9b7cf0"
            strokeOpacity="0.35"
          />
          <path
            d="M1290 790c-50-30-100 30-150 0s-100 30-150 0-100 30-150 0"
            stroke="#f414bd"
            strokeOpacity="0.38"
          />
          <path
            d="M1290 820c-40-22-80 22-120 0s-80 22-120 0-80 22-120 0"
            stroke="#00d8ed"
            strokeOpacity="0.3"
          />
        </g>

        <SpeakerStack x={-20} />
        <SpeakerStack x={1290} />
      </svg>
      <Equalizer className="absolute inset-x-0 bottom-0 h-14 px-4 opacity-25 sm:h-20" />
    </div>
  );
}
