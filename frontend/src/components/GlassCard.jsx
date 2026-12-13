// Reusable frosted-glass surface. Props: hover (lift on hover), shine (animated reflection).
export default function GlassCard({ as: Tag = 'div', hover = false, shine = false, className = '', children, ...rest }) {
  const classes = ['glass', hover && 'glass-hover', shine && 'glass-shine', className].filter(Boolean).join(' ')
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}
