interface Props {
  size?: number;
}

const CX = 32;
const CY = 42; // pivô da agulha
const ticks = Array.from({ length: 11 }, (_, i) => {
  const deg = -60 + i * 12;
  const rad = (deg * Math.PI) / 180;
  const major = i % 5 === 0;
  const r1 = 22;
  const r2 = major ? 17 : 19;
  return {
    x1: CX + r1 * Math.sin(rad),
    y1: CY - r1 * Math.cos(rad),
    x2: CX + r2 * Math.sin(rad),
    y2: CY - r2 * Math.cos(rad),
    major,
  };
});

function needle(deg: number, len: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + len * Math.sin(rad), y: CY - len * Math.cos(rad) };
}

/** Marca: mostrador de rádio com duas agulhas quase sobrepostas (= casal sintonizado). */
export function BrandMark({ size = 56 }: Props) {
  const a = needle(13, 21);
  const b = needle(18, 21);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="30" fill="#EDE2CB" stroke="#0B0805" strokeWidth="3" />
      <circle cx="32" cy="32" r="25" fill="#1A120B" stroke="#8D7A58" strokeWidth="1.5" />
      {ticks.map((t, i) => (
        <line
          key={i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.major ? '#FFB23F' : '#B8741B'}
          strokeWidth={t.major ? 2 : 1.2}
          strokeLinecap="round"
        />
      ))}
      <line x1={CX} y1={CY} x2={b.x} y2={b.y} stroke="#EDE2CB" strokeWidth="2.2" strokeLinecap="round" />
      <line x1={CX} y1={CY} x2={a.x} y2={a.y} stroke="#E5472B" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M32 49C32 49 25 44.6 25 40.2C25 38 26.7 36.6 28.7 36.6C30.1 36.6 31.4 37.4 32 38.5C32.6 37.4 33.9 36.6 35.3 36.6C37.3 36.6 39 38 39 40.2C39 44.6 32 49 32 49Z"
        fill="#E5472B"
        stroke="#0B0805"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
