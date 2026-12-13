import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// Label + input + error message. type="password" automatically gets a show/hide toggle.
export default function Field({ label, name, error, type = 'text', as = 'input', children, hint, ...rest }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const Tag = as
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-snow/90">{label}</label>
      <div className="relative">
        <Tag
          id={name}
          name={name}
          type={as === 'input' ? (isPassword && visible ? 'text' : type) : undefined}
          className={`input ${isPassword ? '!pr-11' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          {...rest}
        >
          {children}
        </Tag>
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${name}-error`} className="field-error" role="alert">{error}</p>}
    </div>
  )
}
