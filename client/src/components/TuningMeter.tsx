import { useEffect, useState } from 'react';

const CX = 130;
const CY = 128;

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const FREQ_LABELS = ['88', '92', '96', '100', '104', '108', '112'];

interface Props {
  coupleId: string;
  matched: boolean;
  /** diferença na escala 1–5 (0 = idêntico) */
  scaleDiff?: number | null;
  missingA?: boolean;
  missingB?: boolean;
}

/**
 * Mostrador de sintonia: duas agulhas (uma por parceiro).
 * Sintonizou → agulhas se encontram e travam. Não bateu → ficam separadas, com chiado.
 */
export function TuningMeter({ coupleId, matched, scaleDiff, missingA, missingB }: Props) {
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    setLanded(false);
    const t = setTimeout(() => setLanded(true), 90);
    return () => clearTimeout(t);
  }, [coupleId, matched]);

  const base = (hash(coupleId) % 51) - 25;
  let gap: number;
  if (matched) {
    gap = scaleDiff && scaleDiff > 0 ? scaleDiff * 8 : 2.6;
  } else if (scaleDiff != null && scaleDiff >= 2) {
    gap = Math.max(scaleDiff * 16, 36);
  } else {
    gap = 58;
  }

  let aTarget = clamp(base - gap / 2, -66, 66);
  let bTarget = clamp(base + gap / 2, -66, 66);
  if (missingA) aTarget = -72;
  if (missingB) bTarget = 72;

  const aAngle = landed ? aTarget : -72;
  const bAngle = landed ? bTarget : 72;

  const ticks = [];
  for (let a = -70; a <= 70; a += 5) {
    const major = a % 20 === 0;
    const rad = (a * Math.PI) / 180;
    const r1 = 104;
    const r2 = major ? 89 : 97;
    ticks.push(
      <line
        key={a}
        x1={CX + r1 * Math.sin(rad)}
        y1={CY - r1 * Math.cos(rad)}
        x2={CX + r2 * Math.sin(rad)}
        y2={CY - r2 * Math.cos(rad)}
        stroke={major ? 'rgba(255,178,63,.9)' : 'rgba(255,178,63,.45)'}
        strokeWidth={major ? 2 : 1.2}
        strokeLinecap="round"
      />
    );
  }

  const labels = FREQ_LABELS.map((txt, i) => {
    const a = -60 + i * 20;
    const rad = (a * Math.PI) / 180;
    return (
      <text
        key={txt}
        x={CX + 76 * Math.sin(rad)}
        y={CY - 76 * Math.cos(rad)}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="rgba(255,178,63,.75)"
        fontSize="9"
        fontFamily="'DM Mono', monospace"
      >
        {txt}
      </text>
    );
  });

  const rot = (deg: number): React.CSSProperties => ({
    transformOrigin: `${CX}px ${CY}px`,
    transform: `rotate(${deg}deg)`,
    transition: 'transform 1100ms cubic-bezier(.2,1.25,.4,1)',
  });

  return (
    <div
      className="lcd relative mx-auto"
      style={{ width: 'min(100%, calc(23vh * 1.88))', aspectRatio: '260 / 138', borderRadius: 18 }}
    >
      <svg viewBox="0 0 260 138" className="absolute inset-0 w-full h-full" aria-hidden="true">
        {ticks}
        {labels}

        {/* agulha do parceiro B */}
        <g style={rot(bAngle)}>
          <g className={matched ? '' : 'jitter'}>
            <line
              x1={CX}
              y1={CY}
              x2={CX}
              y2={CY - 94}
              stroke={missingB ? '#6b5a47' : '#F8F1DF'}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* agulha do parceiro A */}
        <g style={rot(aAngle)}>
          <g className={matched ? '' : 'jitter'}>
            <line
              x1={CX}
              y1={CY}
              x2={CX}
              y2={CY - 98}
              stroke={missingA ? '#6b5a47' : '#E5472B'}
              strokeWidth="3.2"
              strokeLinecap="round"
              style={{ filter: missingA ? undefined : 'drop-shadow(0 0 4px rgba(229,71,43,.9))' }}
            />
          </g>
        </g>

        <circle cx={CX} cy={CY} r="9" fill="#EDE2CB" stroke="#0B0805" strokeWidth="2.5" />
        <circle cx={CX} cy={CY} r="3" fill="#E5472B" />
      </svg>

      {matched && landed && <div key={coupleId} className="absolute inset-0 lock-flash" />}
      {!matched && (
        <div className="static-noise absolute inset-0 opacity-[0.16] pointer-events-none" />
      )}

      <div className="absolute top-2 left-3 t-mono text-[10px] opacity-70">FM</div>
      <div className="absolute top-2 right-3 flex items-center gap-1.5">
        <span className={`led on ${matched ? 'led-lock' : 'led-red'}`} />
        <span className="t-mono text-[10px]">{matched ? 'LOCK' : 'SEM SINAL'}</span>
      </div>
    </div>
  );
}
