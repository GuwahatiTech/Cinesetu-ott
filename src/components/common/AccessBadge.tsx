import type { AccessType } from '../../types';

export function AccessBadge({
  accessType,
  className = '',
}: {
  accessType: AccessType;
  className?: string;
}) {
  if (accessType === 'FREE') {
    return (
      <span
        className={`inline-flex items-center text-[10px] font-semibold tracking-[0.08em] uppercase px-1.5 py-0.5 rounded-sm bg-[#171717]/90 text-[#f5f5f5] border border-white/20 ${className}`}
      >
        Free
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center text-[10px] font-semibold tracking-[0.08em] uppercase px-1.5 py-0.5 rounded-sm bg-[#dc2626] text-white ${className}`}
    >
      Premium
    </span>
  );
}
