// eslint-disable-next-line @typescript-eslint/no-unused-vars
import React from 'react'

type Props = {
  value: number   // 0-100
  color?: string
  className?: string
}

export function ProgressBar({ value, color = '#10b981', className }: Props) {
  return (
    <div className={`progress-bar ${className ?? ''}`}>
      <div
        className="progress-fill"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  )
}
