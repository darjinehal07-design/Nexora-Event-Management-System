import GlassCard from './GlassCard'

export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <GlassCard className="mx-auto flex max-w-xl flex-col items-center px-6 py-14 text-center">
      {Icon && <Icon size={42} className="mb-4 text-azure" />}
      <h3 className="text-3xl font-bold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-muted">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </GlassCard>
  )
}
