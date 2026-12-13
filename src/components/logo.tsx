export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-sidebar-primary" />
      <path
        d="M10 34h11l5-13 9 24 6-15 3 4h10"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-sidebar-primary-foreground"
      />
    </svg>
  );
}
