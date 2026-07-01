import { fmtYen, fmtPct } from '../utils'

type Props = {
  label: string
  value: number | null | undefined
  icon?: string
  color?: string
  bold?: boolean
  sub?: string
}

export function StatCard({ label, value, icon, color, bold, sub }: Props) {
  return (
    <div className="card-sm flex items-center gap-3">
      {icon && <div className="text-xl w-7 text-center">{icon}</div>}
      <div>
        <div className="text-xs text-slate-500">{label}</div>
        <div
          className="font-semibold leading-tight mt-0.5"
          style={{
            fontSize: bold ? 18 : 15,
            fontWeight: bold ? 700 : 600,
            color: color ?? '#e2e8f0',
          }}
        >
          {fmtYen(value ?? undefined)}
        </div>
        {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
      </div>
    </div>
  )
}

type PctCardProps = { label: string; value: number | null | undefined; color?: string }

export function PctCard({ label, value, color }: PctCardProps) {
  return (
    <div className="card-sm">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-lg font-bold mt-0.5" style={{ color: color ?? '#e2e8f0' }}>
        {fmtPct(value ?? undefined)}
      </div>
    </div>
  )
}
