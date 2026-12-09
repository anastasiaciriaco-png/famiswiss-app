/** Logo A, «Kreuznadel»: the map pin carries the Swiss cross. */
export function LogoMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path d="M32 3C17.6 3 8 13.4 8 26.6 8 42.8 32 61 32 61s24-18.2 24-34.4C56 13.4 46.4 3 32 3Z" fill="#DA291C" />
      <path d="M28 14.5h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff" />
    </svg>
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <LogoMark size={26} />
      <span className="font-display text-[19px] font-bold tracking-[-0.03em]">famiswiss</span>
    </span>
  );
}
