interface BrandMarkProps {
  className?: string;
}

/** Monogram arsitektural datar berdasar lengkung meunasah Aceh dengan warna solid merek. */
export function BrandMark({ className = 'w-7 h-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <rect width="28" height="28" rx="7" fill="#14532D" />
      <path
        d="M7.5 21V13.25C7.5 9.8 10.4 7 14 7C17.6 7 20.5 9.8 20.5 13.25V21"
        stroke="#FAF8F4"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 21V14.2C11 12.6 12.35 11.4 14 11.4C15.65 11.4 17 12.6 17 14.2V21"
        stroke="#FAF8F4"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 21H21.5"
        stroke="#FAF8F4"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
