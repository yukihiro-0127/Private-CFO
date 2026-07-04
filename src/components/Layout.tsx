import type { Page } from '../App'

const NAV: { id: Page; label: string; icon: string }[] = [
  { id: 'dashboard',     label: 'ホーム',  icon: '⬡' },
  { id: 'cashflow',      label: 'CF',      icon: '💴' },
  { id: 'assets',        label: '資産',    icon: '🏦' },
  { id: 'liabilities',   label: '負債',    icon: '📋' },
  { id: 'portfolio',     label: '投資',    icon: '📈' },
  { id: 'watchlist',     label: '銘柄',    icon: '👁' },
  { id: 'contributions', label: '積立',    icon: '🔄' },
  { id: 'subscriptions', label: 'サブスク', icon: '📦' },
  { id: 'settings',      label: '設定',    icon: '⚙️' },
]

const PAGE_TITLE: Record<Page, string> = {
  dashboard:     'ダッシュボード',
  cashflow:      '月次キャッシュフロー',
  assets:        '資産スナップショット',
  liabilities:   '負債管理',
  portfolio:     '投資ポートフォリオ',
  watchlist:     'ウォッチリスト',
  contributions: '積立計画',
  subscriptions: 'サブスク管理',
  settings:      '設定',
}

type Props = {
  page: Page
  setPage: (p: Page) => void
  children: React.ReactNode
}

export function Layout({ page, setPage, children }: Props) {
  return (
    <div
      className="flex flex-col min-h-screen mx-auto"
      style={{ maxWidth: 900 }}
    >
      {/* Header */}
      <header
        className="sticky top-0 z-10 flex items-center justify-between px-4 pt-3 pb-2"
        style={{ background: '#0f1117', borderBottom: '1px solid #2d3148' }}
      >
        <div>
          <div className="text-xs font-bold tracking-widest uppercase" style={{ color: '#6366f1' }}>
            Personal CFO
          </div>
          <div className="font-bold text-slate-100 text-base leading-tight mt-0.5">
            {PAGE_TITLE[page]}
          </div>
        </div>
        <div className="text-xs text-slate-500">
          {new Date().toLocaleDateString('ja-JP')}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 overflow-y-auto px-3 pt-3 pb-20">
        {children}
      </main>

      {/* Bottom nav */}
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full flex justify-around py-1.5 z-20"
        style={{ maxWidth: 900, background: '#0f1117', borderTop: '1px solid #2d3148' }}
      >
        {NAV.map(n => (
          <button
            key={n.id}
            onClick={() => setPage(n.id)}
            className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-xs transition-colors min-w-[48px] border-0"
            style={{
              background: page === n.id ? '#1e2130' : 'transparent',
              color: page === n.id ? '#6366f1' : '#64748b',
              cursor: 'pointer',
            }}
          >
            <span className="text-lg leading-none">{n.icon}</span>
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
