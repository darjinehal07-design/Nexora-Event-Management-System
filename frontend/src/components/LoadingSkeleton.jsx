import GlassCard from './GlassCard'

export function EventCardSkeleton() {
  return (
    <GlassCard className="overflow-hidden" aria-hidden="true">
      <div className="skeleton aspect-[16/10] w-full !rounded-none" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-6 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-4 w-1/3" />
        <div className="grid grid-cols-2 gap-2.5 pt-3">
          <div className="skeleton h-9" />
          <div className="skeleton h-9" />
        </div>
      </div>
    </GlassCard>
  )
}

export default function LoadingSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading events">
      {Array.from({ length: count }, (_, i) => <EventCardSkeleton key={i} />)}
    </div>
  )
}
