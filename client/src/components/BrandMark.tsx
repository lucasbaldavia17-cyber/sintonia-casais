interface Props {
  size?: number;
}

export function BrandMark({ size = 56 }: Props) {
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
      {/* Carta traseira (Azul Cobalto inclinada) */}
      <g transform="rotate(-12 24 34)">
        <rect
          x="10"
          y="10"
          width="30"
          height="42"
          rx="6"
          fill="#2563EB"
          stroke="#181311"
          strokeWidth="3"
        />
        <rect
          x="15"
          y="15"
          width="20"
          height="32"
          rx="3"
          fill="none"
          stroke="#FFFDF7"
          strokeWidth="2"
          strokeDasharray="3 3"
        />
      </g>

      {/* Sombra dura da carta principal */}
      <g transform="rotate(8 38 32)">
        <rect
          x="26"
          y="13"
          width="30"
          height="42"
          rx="6"
          fill="#181311"
        />
        {/* Carta frontal (Marfim) */}
        <rect
          x="23"
          y="10"
          width="30"
          height="42"
          rx="6"
          fill="#FFFDF7"
          stroke="#181311"
          strokeWidth="3"
        />
        {/* Coração central Cereja */}
        <path
          d="M38 37.5C38 37.5 30.5 32.6 30.5 27.6C30.5 25.1 32.4 23.4 34.7 23.4C36.2 23.4 37.4 24.2 38 25.3C38.6 24.2 39.8 23.4 41.3 23.4C43.6 23.4 45.5 25.1 45.5 27.6C45.5 32.6 38 37.5 38 37.5Z"
          fill="#E63946"
          stroke="#181311"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Pips nos cantos */}
        <circle cx="28" cy="15" r="2" fill="#E63946" />
        <circle cx="48" cy="47" r="2" fill="#E63946" />
      </g>
    </svg>
  );
}
