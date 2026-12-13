import { Search } from 'lucide-react'

export default function SearchBar({ value, onChange, placeholder = 'Search events by name, venue or code' }) {
  return (
    <div className="relative">
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-azure" />
      <input
        type="search"
        className="input !py-3.5 !pl-11"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search events"
      />
    </div>
  )
}
