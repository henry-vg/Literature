import type { ReactNode } from "react";

function Icon({
  children,
  className,
  size = 18,
}: {
  children: ReactNode;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function ChevronIcon({ className }: { className?: string }) {
  return (
    <Icon className={className} size={16}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

export function ArrowOutIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M7 17 17 7M8 7h9v9" />
    </Icon>
  );
}

export function ArrowRightIcon() {
  return (
    <Icon size={16}>
      <path d="M5 12h14m-5-5 5 5-5 5" />
    </Icon>
  );
}

export function ArrowLeftIcon() {
  return (
    <Icon size={16}>
      <path d="M19 12H5m5-5-5 5 5 5" />
    </Icon>
  );
}

export function ArrowUpIcon() {
  return (
    <Icon size={16}>
      <path d="M12 19V5m-5 5 5-5 5 5" />
    </Icon>
  );
}

export function SearchIcon() {
  return (
    <Icon size={20}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </Icon>
  );
}

export function SunIcon() {
  return (
    <Icon size={20}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </Icon>
  );
}

export function MoonIcon() {
  return (
    <Icon size={20}>
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
    </Icon>
  );
}
