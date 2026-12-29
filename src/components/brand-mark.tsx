export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 40 36" fill="none">
        <path d="M2 12.5 20 3l18 9.5H2Z" fill="currentColor" />
        <path
          d="M7 16h26v3H7zm2 5h22v3H9zm3 5h16v3H12z"
          fill="currentColor"
        />
        <path d="M16 11.5h8V16h-8z" fill="#dbeafe" />
      </svg>
    </span>
  );
}
