import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SearchX, SlidersHorizontal } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import FilterPanel from '../components/FilterPanel'
import LoadingSkeleton from '../components/LoadingSkeleton'
import EventCard from '../components/EventCard'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import { useDebounce } from '../hooks/useDebounce'
import { eventService } from '../services/eventService'
import { getErrorMessage } from '../utils/format'

const PAGE_SIZE = 9
const EMPTY_FILTERS = { category: '', venue: '', date_from: '', date_to: '', min_price: '', max_price: '', ordering: 'date' }

export default function Events() {
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, category: searchParams.get('category') || '' })
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Wait until the user stops typing before calling the API.
  const debouncedSearch = useDebounce(search)
  const debouncedFilters = useDebounce(filters, 300)

  useEffect(() => {
    let ignore = false   // ignore results from outdated requests
    setLoading(true)
    setError('')
    eventService
      .list({ ...debouncedFilters, search: debouncedSearch, page, page_size: PAGE_SIZE, upcoming: true })
      .then((result) => !ignore && setData(result))
      .catch((err) => !ignore && setError(getErrorMessage(err, 'Could not load events.')))
      .finally(() => !ignore && setLoading(false))
    return () => { ignore = true }
  }, [debouncedSearch, debouncedFilters, page])

  const updateFilters = (partial) => { setFilters((f) => ({ ...f, ...partial })); setPage(1) }
  const reset = () => { setFilters(EMPTY_FILTERS); setSearch(''); setPage(1) }
  const totalPages = Math.ceil(data.count / PAGE_SIZE)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="section-title text-white" style={{ fontSize: 'clamp(2rem, 4.6vw, 3.3rem)' }}>Explore events</h1>
        <p className="mt-2 max-w-xl text-muted">Search live events by name, venue, date or price, then book in a few taps.</p>
      </header>

      <div className="mb-6 flex gap-3">
        <div className="flex-1"><SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1) }} /></div>
        <button className="btn btn-ghost lg:hidden" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}><SlidersHorizontal size={18} /> Filters</button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <div className="lg:sticky lg:top-28"><FilterPanel filters={filters} onChange={updateFilters} onReset={reset} /></div>
        </aside>

        <section aria-live="polite">
          {error && <p className="mb-4 rounded-xl border border-vermilion/50 bg-vermilion/10 p-4 text-[#ff9a85]" role="alert">{error}</p>}
          {!loading && !error && <p className="mb-4 text-sm text-muted">{data.count} event{data.count === 1 ? '' : 's'} found</p>}

          {loading ? (
            <LoadingSkeleton count={6} />
          ) : data.results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No events match"
              message="Try a different search or remove some filters to see more events."
              action={<button className="btn btn-primary" onClick={reset}>Clear all filters</button>}
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {data.results.map((event) => <EventCard key={event.id} event={event} />)}
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
        </section>
      </div>
    </div>
  )
}
