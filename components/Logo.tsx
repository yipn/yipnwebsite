export default function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-[var(--color-tan)] text-[var(--color-cream)] font-bold shadow-md shadow-[rgba(102,55,27,0.18)]">
        YP
      </div>
      <div className="hidden min-w-0 flex-col sm:flex">
        <p className="truncate text-base font-semibold text-[var(--color-dark)]">Yoga in the Park</p>
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--color-muted)]">Nairobi</p>
      </div>
    </div>
  );
}
