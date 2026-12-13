import { RotateCcw } from 'lucide-react'
import { CATEGORIES, SORT_OPTIONS } from '../utils/constants'
import GlassCard from './GlassCard'

// Controlled filter form. `filters` is an object; onChange receives a partial update.
export default function FilterPanel({ filters, onChange, onReset }) {
  const set = (name) => (e) => onChange({ [name]: e.target.value })

  return (
    <GlassCard className="space-y-5 p-5" role="search" aria-label="Filter events">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Filters</h2>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-sm text-azure hover:underline">
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div>
        <label className="mb-1.5 block text-sm text-muted" htmlFor="sort">Sort by</label>
        <select id="sort" className="input" value={filters.ordering} onChange={set('ordering')}>
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div>
        <p className="mb-2 text-sm text-muted">Category</p>
        <div className="flex flex-wrap gap-2">
          {[{ value: '', label: 'All' }, ...CATEGORIES].map((c) => {
            const active = filters.category === c.value
            return (
              <button
                key={c.value || 'all'}
                type="button"
                onClick={() => onChange({ category: c.value })}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1.5 text-sm transition ${active ? 'border-azure bg-cobalt text-white shadow-[0_0_18px_rgba(23,63,173,0.7)]' : 'border-white/15 bg-white/5 text-snow/80 hover:border-azure/60'}`}
              >
                {c.label}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm text-muted" htmlFor="venue">Venue</label>
        <input id="venue" className="input" placeholder="e.g. Mumbai" value={filters.venue} onChange={set('venue')} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-sm text-muted" htmlFor="date_from">From date</label>
          <input id="date_from" type="date" className="input" value={filters.date_from} onChange={set('date_from')} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-muted" htmlFor="date_to">To date</label>
          <input id="date_to" type="date" className="input" value={filters.date_to} onChange={set('date_to')} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-sm text-muted" htmlFor="min_price">Min price</label>
          <input id="min_price" type="number" min="0" className="input" placeholder="0" value={filters.min_price} onChange={set('min_price')} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-muted" htmlFor="max_price">Max price</label>
          <input id="max_price" type="number" min="0" className="input" placeholder="Any" value={filters.max_price} onChange={set('max_price')} />
        </div>
      </div>
    </GlassCard>
  )
}
