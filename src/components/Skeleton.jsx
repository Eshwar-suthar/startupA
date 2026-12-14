export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800 ${className}`} />
}

export function Shimmer({ className = '' }) {
  return <div className={`shimmer rounded-lg ${className}`} />
}

export function CardSkeleton() {
  return (
    <div className="card space-y-3 p-5" aria-hidden="true">
      <Shimmer className="h-4 w-24" />
      <Shimmer className="h-4 w-3/4" />
      <Shimmer className="h-3 w-1/2" />
      <div className="flex gap-2">
        <Shimmer className="h-6 w-16 rounded-full" />
        <Shimmer className="h-6 w-16 rounded-full" />
      </div>
      <div className="flex justify-between pt-2">
        <Shimmer className="h-8 w-20" />
        <Shimmer className="h-8 w-24" />
      </div>
    </div>
  )
}

export function CardGridSkeleton({ count = 6 }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      role="status"
      aria-label="काम लोड हो रहे हैं"
    >
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  )
}

export function RowSkeleton({ count = 6 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card flex items-center gap-4 p-4" aria-hidden="true">
          <Shimmer className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Shimmer className="h-3 w-1/3" />
            <Shimmer className="h-3 w-1/2" />
          </div>
          <Shimmer className="h-8 w-20" />
        </div>
      ))}
    </div>
  )
}

export function WorkerCardSkeleton() {
  return (
    <div className="card flex h-full flex-col items-center p-6 text-center" aria-hidden="true">
      <Shimmer className="h-16 w-16 rounded-full" />
      <Shimmer className="mt-4 h-4 w-28" />
      <Shimmer className="mt-2 h-3 w-20 rounded-full" />
      <div className="mt-4 w-full space-y-2">
        <Shimmer className="mx-auto h-3 w-4/5" />
        <Shimmer className="mx-auto h-3 w-3/5" />
      </div>
      <Shimmer className="mt-4 h-6 w-20 rounded-full" />
      <div className="mt-4 flex w-full gap-2">
        <Shimmer className="h-8 flex-1 rounded-xl" />
        <Shimmer className="h-8 flex-1 rounded-xl" />
      </div>
    </div>
  )
}

export function WorkerGridSkeleton({ count = 6 }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      role="status"
      aria-label="मज़दूर लोड हो रहे हैं"
    >
      {Array.from({ length: count }).map((_, i) => (
        <WorkerCardSkeleton key={i} />
      ))}
    </div>
  )
}