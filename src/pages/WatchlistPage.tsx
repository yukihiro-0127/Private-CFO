import { useState } from 'react'
import { useApp } from '../context'
import {
  ASSET_CLASSES, WATCH_STATUSES, WATCH_STATUS_LABELS, PRIORITIES,
  type WatchlistItem, type WatchStatus,
} from '../types'
import { fmtYen, uid } from '../utils'
import { FormField, SelectField } from '../components/FormField'
import { Modal } from '../components/Modal'
import { ProgressBar } from '../components/ProgressBar'

function newWatch(): WatchlistItem {
  return {
    id: uid(), name: '', ticker: '', assetClass: '米国株',
    currentPrice: 0, watchStartPrice: 0, targetBuyPrice: 0,
    plannedInvestmentAmount: 0,
    buyCondition: '', investmentThesis: '', disconfirmingEvidence: '',
    catalyst: '', risk: '', priority: '中', status: 'watching', memo: '',
  }
}

const STATUS_STYLE: Record<WatchStatus, { background: string; color: string }> = {
  watching:  { background: '#0c1a3a', color: '#60a5fa' },
  candidate: { background: '#052e16', color: '#4ade80' },
  bought:    { background: '#2e1065', color: '#c084fc' },
  passed:    { background: '#1e2130', color: '#94a3b8' },
}

export function WatchlistPage() {
  const { watchlist, setWatchlist, latestSnapshot } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<WatchStatus | 'all'>('all')
  const [form, setForm] = useState<WatchlistItem>(newWatch())

  const setT = (k: keyof WatchlistItem, v: string) =>
    setForm(f => ({
      ...f,
      [k]: ['name','ticker','assetClass','buyCondition','investmentThesis','disconfirmingEvidence',
             'catalyst','risk','priority','status','memo'].includes(k)
        ? v : (parseFloat(v) || 0),
    }))

  function proximity(w: WatchlistItem): number | null {
    if (!w.currentPrice || !w.targetBuyPrice || !w.watchStartPrice) return null
    if (w.watchStartPrice <= w.targetBuyPrice) return null
    const range = w.watchStartPrice - w.targetBuyPrice
    const moved = w.watchStartPrice - w.currentPrice
    return Math.min(100, Math.max(0, (moved / range) * 100))
  }

  const filtered = statusFilter === 'all'
    ? watchlist
    : watchlist.filter(w => w.status === statusFilter)

  const totalNeeded = watchlist
    .filter(w => w.status === 'candidate')
    .reduce((s, w) => s + (w.plannedInvestmentAmount || 0), 0)

  const dryPowder = latestSnapshot?.dryPowder ?? 0

  function openNew() { setForm(newWatch()); setEditId(null); setShowForm(true) }
  function openEdit(w: WatchlistItem) { setForm({ ...w }); setEditId(w.id); setShowForm(true) }
  function handleSave() {
    if (editId) setWatchlist(prev => prev.map(w => w.id === editId ? form : w))
    else setWatchlist(prev => [...prev, form])
    setShowForm(false)
  }
  function handleDelete(id: string) {
    if (confirm('削除しますか？')) setWatchlist(prev => prev.filter(w => w.id !== id))
  }
  function quickStatus(id: string, s: WatchStatus) {
    setWatchlist(prev => prev.map(w => w.id === id ? { ...w, status: s } : w))
  }

  return (
    <div>
      {/* Dry powder vs needed */}
      {totalNeeded > 0 && (
        <div className="card mb-3">
          <div className="flex justify-between items-center mb-1.5">
            <div className="text-xs text-slate-400">投資待機資金</div>
            <div className="text-xs text-slate-400">買付候補合計</div>
          </div>
          <div className="flex justify-between items-center">
            <div className="text-xl font-bold" style={{ color: '#06b6d4' }}>{fmtYen(dryPowder)}</div>
            <div className="text-sm text-slate-500">vs</div>
            <div className="text-xl font-bold" style={{ color: '#f59e0b' }}>{fmtYen(totalNeeded)}</div>
          </div>
          <ProgressBar
            value={totalNeeded > 0 ? dryPowder / totalNeeded * 100 : 0}
            color={dryPowder >= totalNeeded ? '#10b981' : '#f59e0b'}
            className="mt-2"
          />
          <div className="text-xs text-slate-500 mt-1">
            {dryPowder >= totalNeeded ? '買付候補すべて実行可能' : '資金が不足しています'}
          </div>
        </div>
      )}

      {/* Status filter */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {(['all', ...WATCH_STATUSES] as const).map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className="text-xs px-3 py-1 rounded-full border-0 cursor-pointer transition-colors"
            style={{
              background: statusFilter === s ? '#312e81' : '#252836',
              color: statusFilter === s ? '#a5b4fc' : '#94a3b8',
            }}
          >
            {s === 'all' ? 'すべて' : WATCH_STATUS_LABELS[s]}
            <span className="ml-1 opacity-60">
              {s === 'all' ? watchlist.length : watchlist.filter(w => w.status === s).length}
            </span>
          </button>
        ))}
      </div>

      <button className="btn-primary w-full mb-3" onClick={openNew}>＋ 銘柄を追加</button>

      {filtered.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <div className="text-4xl mb-2">👁</div>
          <div>ウォッチリストが空です</div>
        </div>
      )}

      {filtered.map(w => {
        const p = proximity(w)
        const fallPct = w.watchStartPrice > 0 && w.currentPrice > 0
          ? ((w.watchStartPrice - w.currentPrice) / w.watchStartPrice * 100)
          : null
        return (
          <div key={w.id} className="card mb-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-sm">
                  {w.name}
                  {w.ticker && <span className="text-xs text-slate-500 ml-1.5">{w.ticker}</span>}
                </div>
                <div className="flex gap-1.5 mt-1 flex-wrap">
                  <span className="badge text-xs" style={STATUS_STYLE[w.status]}>
                    {WATCH_STATUS_LABELS[w.status]}
                  </span>
                  <span className="badge text-xs" style={{ background: '#1e1a2e', color: '#a78bfa' }}>
                    {w.assetClass}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#252836', color: '#94a3b8' }}>
                    優先: {w.priority}
                  </span>
                </div>
              </div>
              <div className="text-right">
                {w.currentPrice > 0 && (
                  <div className="text-sm font-semibold">{w.currentPrice.toLocaleString('ja-JP')}円</div>
                )}
                {w.targetBuyPrice > 0 && (
                  <div className="text-xs text-slate-500">目標: {w.targetBuyPrice.toLocaleString('ja-JP')}円</div>
                )}
                {fallPct != null && fallPct > 0 && (
                  <div className="text-xs" style={{ color: '#f87171' }}>-{fallPct.toFixed(1)}%</div>
                )}
              </div>
            </div>

            {p != null && (
              <div className="mt-2">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>目標価格への接近度</span>
                  <span>{p.toFixed(0)}%</span>
                </div>
                <ProgressBar
                  value={p}
                  color={p > 80 ? '#10b981' : p > 50 ? '#f59e0b' : '#6366f1'}
                />
              </div>
            )}

            {(w.investmentThesis || w.buyCondition) && (
              <details className="mt-2">
                <summary
                  className="text-xs cursor-pointer flex justify-between"
                  style={{ color: '#64748b' }}
                >
                  <span>投資仮説・買付条件を見る</span>
                  <span>▼</span>
                </summary>
                <div className="pt-2 space-y-1.5 text-xs">
                  {w.buyCondition && (
                    <div><span className="text-slate-500">買付条件: </span>{w.buyCondition}</div>
                  )}
                  {w.investmentThesis && (
                    <div><span className="text-slate-500">投資仮説: </span>{w.investmentThesis}</div>
                  )}
                  {w.disconfirmingEvidence && (
                    <div><span style={{ color: '#f87171' }}>反証条件: </span>{w.disconfirmingEvidence}</div>
                  )}
                  {w.catalyst && (
                    <div><span style={{ color: '#10b981' }}>カタリスト: </span>{w.catalyst}</div>
                  )}
                  {w.risk && (
                    <div><span style={{ color: '#f59e0b' }}>リスク: </span>{w.risk}</div>
                  )}
                </div>
              </details>
            )}

            <div className="flex gap-1.5 mt-2.5 flex-wrap">
              <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => openEdit(w)}>編集</button>
              {w.status === 'watching' && (
                <button
                  className="text-xs px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                  style={{ background: '#052e16', color: '#4ade80', border: '1px solid #065f46' }}
                  onClick={() => quickStatus(w.id, 'candidate')}
                >
                  買付候補に
                </button>
              )}
              {w.status === 'candidate' && (
                <button
                  className="text-xs px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                  style={{ background: '#2e1065', color: '#c084fc', border: '1px solid #4c1d95' }}
                  onClick={() => quickStatus(w.id, 'bought')}
                >
                  買付済みに
                </button>
              )}
              <button className="btn-danger text-xs px-3 py-1.5" onClick={() => handleDelete(w.id)}>削除</button>
            </div>
          </div>
        )
      })}

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="font-bold text-base mb-3">{editId ? '銘柄編集' : '銘柄追加'}</div>
          <div className="form-group">
            <label>銘柄名</label>
            <input type="text" value={form.name} onChange={e => setT('name', e.target.value)} placeholder="例: Apple" />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <div className="form-group">
              <label>ティッカー</label>
              <input type="text" value={form.ticker ?? ''} onChange={e => setT('ticker', e.target.value)} />
            </div>
            <SelectField label="資産クラス" value={form.assetClass} onChange={v => setT('assetClass', v)} options={ASSET_CLASSES} />
            <FormField label="現在価格（円）"      value={form.currentPrice}           onChange={v => setT('currentPrice', v)} />
            <FormField label="監視開始価格（円）"  value={form.watchStartPrice}        onChange={v => setT('watchStartPrice', v)} />
            <FormField label="目標買付価格（円）"  value={form.targetBuyPrice}         onChange={v => setT('targetBuyPrice', v)} />
            <FormField label="買付予定額（円）"    value={form.plannedInvestmentAmount} onChange={v => setT('plannedInvestmentAmount', v)} />
            <SelectField label="ステータス" value={form.status}   onChange={v => setT('status', v)}   options={[...WATCH_STATUSES]} />
            <SelectField label="優先度"     value={form.priority} onChange={v => setT('priority', v)} options={[...PRIORITIES]} />
          </div>
          <FormField label="買付条件" value={form.buyCondition} onChange={v => setForm(f => ({ ...f, buyCondition: v }))} type="text" rows={2} />
          <FormField label="投資仮説" value={form.investmentThesis} onChange={v => setForm(f => ({ ...f, investmentThesis: v }))} type="text" rows={2} />
          <details>
            <summary className="text-xs cursor-pointer py-2" style={{ color: '#64748b' }}>
              詳細（反証・カタリスト・リスク）
            </summary>
            <div className="pt-1">
              <FormField label="反証条件"   value={form.disconfirmingEvidence} onChange={v => setForm(f => ({ ...f, disconfirmingEvidence: v }))} type="text" rows={2} />
              <FormField label="カタリスト" value={form.catalyst ?? ''}        onChange={v => setForm(f => ({ ...f, catalyst: v }))}              type="text" rows={2} />
              <FormField label="リスク"     value={form.risk ?? ''}            onChange={v => setForm(f => ({ ...f, risk: v }))}                  type="text" rows={2} />
            </div>
          </details>
          <FormField label="メモ" value={form.memo ?? ''} onChange={v => setForm(f => ({ ...f, memo: v }))} type="text" rows={2} />
          <div className="flex gap-2 mt-1">
            <button className="btn-primary flex-1" onClick={handleSave}>保存</button>
            <button className="btn-ghost" onClick={() => setShowForm(false)}>キャンセル</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
