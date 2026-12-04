export function ManzoorLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 26 : 32}
        height={compact ? 32 : 38}
        viewBox="0 0 40 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer Mughal Arch */}
        <path
          d="M6 44V21.5C6 13.8 11.8 8.4 20 3C28.2 8.4 34 13.8 34 21.5V44"
          stroke="#d3b46e"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        {/* Inner Arch */}
        <path
          d="M9.5 44V22.2C9.5 16 13.9 11.5 20 7.2C26.1 11.5 30.5 16 30.5 22.2V44"
          stroke="#d3b46e"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />
        {/* Baseline */}
        <line x1="3" y1="44" x2="37" y2="44" stroke="#d3b46e" strokeWidth="1.2" strokeLinecap="round" />
        {/* Top Diamond */}
        <path d="M20 11.5L22.2 14.5L20 17.5L17.8 14.5L20 11.5Z" fill="#e2c47f" />
        {/* Monogram M */}
        <text
          x="20"
          y="35"
          textAnchor="middle"
          fill="#f3eddf"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="18"
          fontWeight="600"
        >
          M
        </text>
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`serif tracking-[.26em] text-[#f3eddf] ${
            compact ? 'text-[19px]' : 'text-[22px] sm:text-[25px]'
          }`}
        >
          MANZOOR
        </span>
        {!compact && (
          <span className="mt-1 text-[8px] font-medium uppercase tracking-[.32em] text-[#d0ae68]">
            Gulshan · Dhaka
          </span>
        )}
      </span>
    </span>
  );
}
