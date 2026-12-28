export function MovieRowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-label="Loading movies">
      <div className="h-6 w-48 animate-pulse rounded bg-[#1f1f1f]" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <div className="aspect-[2/3] w-full animate-pulse rounded-lg bg-[#171717]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[#1f1f1f]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[#1a1a1a]" />
          </div>
        ))}
      </div>
    </div>
  );
}
