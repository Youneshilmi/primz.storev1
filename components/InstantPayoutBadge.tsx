export function InstantPayoutBadge() {
  return (
    <span
      aria-label="Versement instantané"
      className="inline-flex items-center gap-2 rounded-full border-2 border-holiday-gold bg-voltage-violet px-4 py-2.5 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_6px_16px_rgba(155,43,61,0.24)] ring-2 ring-holiday-gold/40"
    >
      <svg aria-hidden="true" className="h-4 w-4 text-sunburst" viewBox="0 0 16 16" fill="currentColor">
        <path d="M9.3 0 2.8 9h4.1L6.3 16l6.9-9.4H9.1L9.3 0Z" />
      </svg>
      Instantanée
    </span>
  );
}
