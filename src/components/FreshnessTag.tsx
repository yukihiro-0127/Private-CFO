import { daysSince } from '../utils'

type Props = { recordedAt: string | null | undefined; threshold?: number }

export function FreshnessTag({ recordedAt, threshold = 14 }: Props) {
  const days = daysSince(recordedAt ?? undefined)
  if (days > threshold) {
    return (
      <span className="badge" style={{ background: '#422006', color: '#fbbf24' }}>
        要更新（{days}日前）
      </span>
    )
  }
  return (
    <span className="badge" style={{ background: '#052e16', color: '#4ade80' }}>
      最新
    </span>
  )
}
