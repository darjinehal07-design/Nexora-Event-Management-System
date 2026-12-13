// Must match Event.Category in the Django backend.
export const CATEGORIES = [
  { value: 'music', label: 'Music' },
  { value: 'tech', label: 'Tech' },
  { value: 'sports', label: 'Sports' },
  { value: 'arts', label: 'Arts & Theatre' },
  { value: 'food', label: 'Food & Drink' },
  { value: 'business', label: 'Business' },
  { value: 'comedy', label: 'Comedy' },
]

export const categoryLabel = (value) => CATEGORIES.find((c) => c.value === value)?.label ?? value

export const SORT_OPTIONS = [
  { value: 'date', label: 'Soonest first' },
  { value: '-date', label: 'Latest first' },
  { value: 'ticket_price', label: 'Price: low to high' },
  { value: '-ticket_price', label: 'Price: high to low' },
  { value: 'name', label: 'Name A to Z' },
]
