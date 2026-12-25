// What a page looks like while its data loads: the same shapes, shimmering.

function Bar({ className }: { className: string }) {
  return <div className={`shimmer rounded-lg ${className}`} />;
}

function Loading({ children }: { children: React.ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="space-y-4">
        {children}
      </div>
    </div>
  );
}

function Row() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
      <div className="shimmer h-10 w-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Bar className="h-4 w-3/5" />
        <Bar className="h-3 w-2/5" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Loading>
      <Bar className="h-7 w-32" />
      {Array.from({ length: rows }, (_, i) => (
        <Row key={i} />
      ))}
    </Loading>
  );
}

export function JobSkeleton() {
  return (
    <Loading>
      <Bar className="h-4 w-20" />
      {["h-44", "h-28", "h-28"].map((h, i) => (
        <div key={i} className={`space-y-3 rounded-2xl border border-slate-200 bg-white p-4 ${h}`}>
          <Bar className="h-5 w-1/2" />
          <Bar className="h-4 w-4/5" />
          <Bar className="h-4 w-3/5" />
        </div>
      ))}
    </Loading>
  );
}
