import { useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useApp } from '../context'
import { calcCFTotals, calcSnapshotTotal, WATCH_STATUS_LABELS, type WatchlistItem } from '../types'
import { fmtYen, daysSince } from '../utils'
import { StatCard } from '../components/StatCard'
import { ProgressBar } from '../components/ProgressBar'

export function Dashboard() {
  const {
    netWorth, totalAssets, totalLiabilities,
    thisMonthCF, latestSnapshot, prevSnapshot,
    netWorthHistory, cfHistory, settings, watchlist, liabilities,
  } = useApp()

  const cf = thisMonthCF ? calcCFTotals(thisMonthCF) : null
  const snapshotAge = daysSince(latestSnapshot?.recordedAt)
  const prevNW = netWorthHistory.length >= 2
    ? netWorthHistory[netWorthHistory.length - 2]?.netWorth
    : null
  const nwChange = prevNW != null ? netWorth - prevNW : null

  const assetPie = useMemo(() => {
    if (!latestSnapshot) return []
    const s = latestSnapshot
    return [
      { name: '銀行預金', value: s.bankDeposit, color: '#6366f1' },
      { name: '現金',     value: s.cash,         color: '#8b5cf6' },
      { name: 'NISA',     value: s.nisaValue,     color: '#10b981' },
      { name: '特定口座', value: s.taxableBrokerageValue, color: '#3b82f6' },
      { name: '仮想通貨', value: s.cryptoValue,   color: '#ec4899' },
      { name: '持株会',   value: s.employeeStockValue, color: '#f59e0b' },
      { name: '投資待機', value: s.dryPowder,     color: '#06b6d4' },
      { name: 'その他',   value: s.otherAssets,   color: '#94a3b8' },
    ].filter(i => (i.value ?? 0) > 0)
  }, [latestSnapshot])

  const topWatch = watchlist
    .filter(w => w.status === 'candidate' || w.status === 'watching')
    .slice(0, 3)

  const tooltipStyle = {
    contentStyle: {
      background: '#1a1d27', border: '1px solid #2d3148',
      borderRadius: 8, fontSize: 11,
    },
    formatter: (v: number) => [fmtYen(v)],
  }

  return (
    <div>
      {/* Warnings */}
      {snapshotAge > 14 && (
        <WarnBanner
          title="資産データ要更新"
          body={`最終更新から ${snapshotAge} 日が経過しています`}
        />
      )}
      {!thisMonthCF && (
        <WarnBanner
          title="今月のCFが未入力です"
          body="キャッシュフロー画面から今月のデータを入力してください"
        />
      )}

      {/* Hero */}
      <div
        className="card mb-3"
        style={{ background: 'linear-gradient(135deg,#1a1d27,#1e1b3a)' }}
      >
        <div className="text-xs text-slate-500 mb-1">純資産</div>
        <div
          className="font-extrabold leading-tight"
          style={{
            fontSize: 40, letterSpacing: -1,
            color: netWorth >= 0 ? '#a5b4fc' : '#f87171',
          }}
        >
          {fmtYen(netWorth)}
        </div>
        {nwChange != null && (
          <div className="flex items-center gap-2 mt-1.5">
            <span
              className="text-sm font-semibold"
              style={{ color: nwChange >= 0 ? '#4ade80' : '#f87171' }}
            >
              {nwChange >= 0 ? '▲' : '▼'} {fmtYen(Math.abs(nwChange))}
            </span>
            <span className="text-xs text-slate-500">前回スナップショット比</span>
          </div>
        )}
        <div className="flex gap-4 mt-2">
          <div>
            <div className="text-xs text-slate-500">総資産</div>
            <div className="text-sm font-semibold">{fmtYen(totalAssets)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">総負債</div>
            <div className="text-sm font-semibold" style={{ color: '#f87171' }}>
              {fmtYen(totalLiabilities)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">最終更新</div>
            <div
              className="text-sm"
              style={{ color: snapshotAge > 14 ? '#fbbf24' : '#94a3b8' }}
            >
              {latestSnapshot?.recordedAt ?? '未入力'}
            </div>
          </div>
        </div>
      </div>

      {/* This month summary */}
      <div className="section-title mt-3">今月のキャッシュフロー</div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <StatCard label="手取り収入" value={cf?.totalIncome}    icon="💴" color="#10b981" />
        <StatCard label="支出合計"   value={cf?.totalSpend}     icon="💸" color="#ef4444" />
        <StatCard label="投資額"     value={cf?.totalInvestment} icon="📈" color="#6366f1" />
        <StatCard label="返済額"     value={cf?.totalRepayment} icon="📋" color="#f59e0b" />
        <StatCard label="自由消費"   value={cf?.freeSpend}      icon="🛒" color="#ec4899" />
        <StatCard
          label="収支残高"
          value={cf?.balance}
          icon="💰"
          color={cf && cf.balance >= 0 ? '#4ade80' : '#f87171'}
          bold
        />
      </div>

      {/* Net worth chart */}
      {netWorthHistory.length > 0 && (
        <div className="card mb-3">
          <div className="section-title">純資産推移</div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={netWorthHistory} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" />
              <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} />
              <YAxis
                tickFormatter={v => v >= 10000 ? (v / 10000).toFixed(0) + '万' : String(v)}
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip {...tooltipStyle} />
              <Line
                type="monotone" dataKey="netWorth" name="純資産"
                stroke="#6366f1" strokeWidth={2.5}
                dot={{ r: 3, fill: '#6366f1' }} activeDot={{ r: 5 }}
              />
              <Line
                type="monotone" dataKey="totalAssets" name="総資産"
                stroke="#10b981" strokeWidth={1.5}
                dot={false} strokeDasharray="4 2"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Asset pie + CF bar */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        {assetPie.length > 0 ? (
          <div className="card">
            <div className="section-title">資産構成</div>
            <ResponsiveContainer width="100%" height={130}>
              <PieChart>
                <Pie
                  data={assetPie} cx="50%" cy="50%"
                  innerRadius={35} outerRadius={58}
                  paddingAngle={2} dataKey="value"
                >
                  {assetPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-1 mt-1">
              {assetPie.map(e => (
                <div key={e.name} className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-sm" style={{ background: e.color }} />
                  <span className="text-xs" style={{ color: '#94a3b8', fontSize: 9 }}>{e.name}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card flex items-center justify-center text-slate-500 text-xs text-center">
            資産を入力すると<br />グラフが表示されます
          </div>
        )}

        {cfHistory.length > 0 ? (
          <div className="card">
            <div className="section-title">月次CF</div>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={cfHistory.slice(-4)} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 9 }} tickLine={false} />
                <YAxis hide />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="income" name="収入"  fill="#10b981" radius={[3,3,0,0]} />
                <Bar dataKey="spend"  name="支出"  fill="#ef4444" radius={[3,3,0,0]} />
                <Bar dataKey="invest" name="投資"  fill="#6366f1" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="card flex items-center justify-center text-slate-500 text-xs text-center">
            CFを入力すると<br />グラフが表示されます
          </div>
        )}
      </div>

      {/* Dry powder & Liabilities */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="card">
          <div className="text-xs font-semibold mb-1" style={{ color: '#06b6d4' }}>💧 投資待機資金</div>
          <div className="text-2xl font-bold">{fmtYen(latestSnapshot?.dryPowder)}</div>
          {settings.dryPowderTarget > 0 && (
            <>
              <div className="text-xs text-slate-500 mt-1">
                目標: {fmtYen(settings.dryPowderTarget)}
              </div>
              <ProgressBar
                value={(latestSnapshot?.dryPowder ?? 0) / settings.dryPowderTarget * 100}
                color="#06b6d4"
                className="mt-1"
              />
            </>
          )}
        </div>
        <div className="card">
          <div className="text-xs font-semibold mb-1" style={{ color: '#f87171' }}>📋 負債残高</div>
          <div className="text-2xl font-bold" style={{ color: '#f87171' }}>{fmtYen(totalLiabilities)}</div>
          <div className="mt-2 space-y-0.5">
            {liabilities.filter(l => l.currentBalance > 0).map(l => (
              <div key={l.id} className="flex justify-between text-xs text-slate-400">
                <span>{l.name}</span>
                <span>{fmtYen(l.currentBalance)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top watchlist */}
      {topWatch.length > 0 && (
        <div className="card mb-3">
          <div className="section-title">👁 買付候補・ウォッチ上位</div>
          {topWatch.map(w => <WatchMini key={w.id} w={w} />)}
        </div>
      )}
    </div>
  )
}

function WarnBanner({ title, body }: { title: string; body: string }) {
  return (
    <div
      className="flex items-start gap-2 rounded-lg px-3 py-2.5 mb-3 text-sm"
      style={{ background: '#1c1506', border: '1px solid #854d0e' }}
    >
      <span>⚠️</span>
      <div>
        <div className="font-semibold text-xs" style={{ color: '#fbbf24' }}>{title}</div>
        <div className="text-xs text-slate-400">{body}</div>
      </div>
    </div>
  )
}

function WatchMini({ w }: { w: WatchlistItem }) {
  return (
    <div
      className="flex justify-between items-center py-2"
      style={{ borderBottom: '1px solid #2d3148' }}
    >
      <div>
        <span className="font-semibold text-sm">{w.name}</span>
        {w.ticker && <span className="text-xs text-slate-500 ml-1.5">{w.ticker}</span>}
        <div className="text-xs text-slate-400 mt-0.5">{w.buyCondition?.slice(0, 40) || '条件未設定'}</div>
      </div>
      <div className="text-right">
        {w.currentPrice > 0 && (
          <div className="text-sm font-semibold">{w.currentPrice.toLocaleString('ja-JP')}円</div>
        )}
        {w.targetBuyPrice > 0 && (
          <div className="text-xs text-slate-500">目標: {w.targetBuyPrice.toLocaleString('ja-JP')}円</div>
        )}
        <span
          className="badge text-xs mt-0.5"
          style={
            w.status === 'candidate'
              ? { background: '#052e16', color: '#4ade80' }
              : { background: '#0c1a3a', color: '#60a5fa' }
          }
        >
          {WATCH_STATUS_LABELS[w.status]}
        </span>
      </div>
    </div>
  )
}
