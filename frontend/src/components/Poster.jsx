// Event poster image with a branded gradient fallback when no image was uploaded.
export default function Poster({ event, className = '' }) {
  if (event.poster) {
    return <img src={event.poster} alt={`${event.name} poster`} loading="lazy" className={`h-full w-full object-cover ${className}`} />
  }
  return (
    <div aria-hidden="true" className={`grid h-full w-full place-items-center bg-gradient-to-br from-ink-2 via-deep to-cobalt p-4 text-center ${className}`}>
      <span className="font-display text-2xl font-extrabold text-white/90">{event.name}</span>
    </div>
  )
}
