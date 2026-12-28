export function Logo({ className = '', showText = true }: { className?: string; showText?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="6" fill="#dc2626" />
        {/* Stylized cinema bridge ("Setu") arch + play triangle */}
        <path
          d="M6 21C8.8 14.2 13.1 11 16 11C18.9 11 23.2 14.2 26 21"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M5 21H27" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M14 14.5L19.5 17.5L14 20.5V14.5Z" fill="#090909" />
      </svg>
      {showText && (
        <span className="font-display text-[19px] font-bold tracking-tight text-white">
          Cine<span className="text-[#dc2626]">Setu</span>
        </span>
      )}
    </span>
  );
}
