import React from 'react'

type Props = {
  children: React.ReactNode
  onClose: () => void
}

export function Modal({ children, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-5"
        style={{ background: '#1a1d27', border: '1px solid #2d3148' }}
      >
        {children}
      </div>
    </div>
  )
}
