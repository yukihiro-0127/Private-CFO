import { useState, useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { useApp } from '../context'
import {
  calcHoldingEval, calcHoldingGain, calcHoldingGainPct,
  ASSET_CLASSES, ACCOUNT_TYPES, CLASS_COLORS, type Holding,
} from '../types'
import { fmtYen, fmtPct, uid } from '../utils'
import { FormField, SelectField } from '../components/FormField'
import { Modal } from '../components/Modal'

function newHolding(): Holding {
  return {
    id: uid(), name: '', ticker: '',
    assetClass: '米国株', accountType: '特定口座',
    quantity: 0, averageCost: 0, currentPrice: 0,
    targetAllocation: 0, memo: '',
  }
}

export function PortfolioPage() {
  const { holdings, setHoldings } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('all')
  const [form, setForm] = useState<Holding>(newHolding())

  const setN = (k: keyof Holding, v: string) =>
    setForm(f => ({
      ...f,
      [k]: ['name','ticker','assetClass','accountType','memo'].includes(k) ? v : (parseFloat(v) || 0),
    }))

  const totalEval = holdings.reduce((s, h) => s + calcHoldingEval(h), 0)
  const totalGain = holdings.reduce((s, h) => s + calcHoldingGain(h), 0)

  const classPie = useMemo(() => {
    const map: Record<string, number> = {}
    for (const h of holdings) {
      map[h.assetClass] = (map[h.assetClass] ?? 0) + calcHoldingEval(h)
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value, color: CLASS_COLORS[name] ?? '#64748b' }))
      .filter(x => x.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [holdings])

  const filtered = filter === 'all' ? holdings : holdings.filter(h => h.assetClass === filter)
  const sorted = [...filtered].sort((a, b) => calcHoldingEval(b) - calcHoldingEval(a))

  function openNew() { setForm(newHolding()); setEditId(null); setShowForm(true) }
  function openEdit(h: Holding) { setForm({ ...h }); setEditId(h.id); setShowForm(true) }
  function handleSave() {
    if (editId) setHoldings(prev => prev.map(h => h.id === editId ? form : h))
    else setHoldings(prev => [...prev, form])
    setShowForm(false)
  }
  function handleDelete(id: string) {
    if (confirm('削除しますか？')) setHoldings(prev => prev.filter(h => h.id !== id))
  }

  const tooltipStyle = {
    contentStyle: { background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 8, fontSize: 11 },
    formatter: (v: number) => [fmtYen(v)],
  }

  return (
    <div>
      {/* Summary */}
      <div className="card mb-3 flex justify-between items-center">
        <div>
          <div className="text-xs text-slate-500">評価額合計</div>
          <div className="text-3xl font-bold" style={{ color: '#10b981' }}>{fmtYen(totalEval)}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">評価損益</div>
          <div
            className="text-xl font-bold"
            style={{ color: totalGain >= 0 ? '#4ade80' : '#f87171' }}
          >
            {totalGain >= 0 ? '▲' : '▼'}{fmtYen(Math.abs(totalGain))}
          </div>
          <div className="text-xs text-slate-500">銘柄数: {holdings.length}</div>
        </div>
      </div>

      {/* Pie */}
      {classPie.length > 0 && (
        <div className="card mb-3">
          <div className="section-title">資産クラス別</div>
          <div className="flex gap-2 items-center">
            <ResponsiveContainer width="50%" height={140}>
              <PieChart>
                <Pie
                  data={classPie} cx="50%" cy="50%"
                  innerRadius={35} outerRadius={58}
                  paddingAngle={2} dataKey="value"
                >
                  {classPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-1.5">
              {classPie.map(e => (
                <div key={e.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-sm" style={{ background: e.color }} />
                    <span className="text-xs text-slate-400">{e.name}</span>
                  </div>
                  <span className="text-xs font-semibold">
                    {totalEval > 0 ? (e.value / totalEval * 100).toFixed(1) : '0'}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filter chips */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {['all', ...Array.from(new Set(holdings.map(h => h.assetClass)))].map(c => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className="text-xs px-3 py-1 rounded-full border-0 cursor-pointer transition-colors"
            style={{
              background: filter === c ? '#312e81' : '#252836',
              color: filter === c ? '#a5b4fc' : '#94a3b8',
            }}
          >
            {c === 'all' ? 'すべて' : c}
          </button>
        ))}
      </div>

      <button className="btn-primary w-full mb-3" onClick={openNew}>＋ 銘柄を追加</button>

      {sorted.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <div className="text-4xl mb-2">📈</div>
          <div>保有銘柄がありません</div>
        </div>
      )}

      {sorted.map(h => {
        const ev = calcHoldingEval(h)
        const g  = calcHoldingGain(h)
        const gp = calcHoldingGainPct(h)
        return (
          <div key={h.id} className="card mb-2">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold">
                  {h.name}
                  {h.ticker && <span className="text-xs text-slate-500 ml-1.5">{h.ticker}</span>}
                </div>
                <div className="flex gap-1.5 mt-1 flex-wrap">
                  <span
                    className="badge text-xs"
                    style={{ background: '#0c1a3a', color: '#60a5fa' }}
                  >
                    {h.assetClass}
                  </span>
                  <span
                    className="badge text-xs"
                    style={{ background: '#2e1065', color: '#c084fc' }}
                  >
                    {h.accountType}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold" style={{ color: '#10b981' }}>{fmtYen(ev)}</div>
                <div
                  className="text-xs font-semibold"
                  style={{ color: g >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {g >= 0 ? '▲' : '▼'}{fmtYen(Math.abs(g))} ({fmtPct(gp)})
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
              <div><div className="text-slate-500">保有数量</div><div className="font-semibold">{h.quantity.toLocaleString()}</div></div>
              <div><div className="text-slate-500">取得単価</div><div className="font-semibold">{h.averageCost.toLocaleString()}円</div></div>
              <div><div className="text-slate-500">現在価格</div><div className="font-semibold">{h.currentPrice.toLocaleString()}円</div></div>
            </div>
            {h.memo && <div className="text-xs text-slate-500 mt-2">{h.memo}</div>}
            <div className="flex gap-2 mt-2.5">
              <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => openEdit(h)}>編集</button>
              <button className="btn-danger text-xs px-3 py-1.5" onClick={() => handleDelete(h.id)}>削除</button>
            </div>
          </div>
        )
      })}

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="font-bold text-base mb-3">{editId ? '銘柄編集' : '銘柄追加'}</div>
          <div className="form-group">
            <label>銘柄名</label>
            <input
              type="text" value={form.name}
              onChange={e => setN('name', e.target.value)}
              placeholder="例: eMAXIS Slim 全世界株式"
            />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <div className="form-group">
              <label>ティッカー</label>
              <input type="text" value={form.ticker ?? ''} onChange={e => setN('ticker', e.target.value)} placeholder="例: VT" />
            </div>
            <SelectField label="資産クラス" value={form.assetClass} onChange={v => setN('assetClass', v)} options={ASSET_CLASSES} />
            <SelectField label="口座区分"   value={form.accountType} onChange={v => setN('accountType', v)} options={ACCOUNT_TYPES} />
            <FormField label="保有数量"         value={form.quantity}    onChange={v => setN('quantity', v)} />
            <FormField label="平均取得単価（円）" value={form.averageCost}  onChange={v => setN('averageCost', v)} />
            <FormField label="現在価格（円）"    value={form.currentPrice} onChange={v => setN('currentPrice', v)} />
            <FormField label="目標配分（%）"     value={form.targetAllocation ?? 0} onChange={v => setN('targetAllocation', v)} />
          </div>
          <FormField label="メモ" value={form.memo ?? ''} onChange={v => setForm(f => ({ ...f, memo: v }))} type="text" rows={2} />
          {form.quantity > 0 && form.currentPrice > 0 && (
            <div className="rounded-lg p-2.5 mb-3 space-y-1" style={{ background: '#252836' }}>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">評価額</span>
                <span className="font-bold" style={{ color: '#10b981' }}>
                  {fmtYen(form.quantity * form.currentPrice)}
                </span>
              </div>
              {form.averageCost > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">評価損益</span>
                  <span
                    className="font-bold"
                    style={{ color: form.currentPrice >= form.averageCost ? '#4ade80' : '#f87171' }}
                  >
                    {fmtYen(form.quantity * (form.currentPrice - form.averageCost))}
                  </span>
                </div>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={handleSave}>保存</button>
            <button className="btn-ghost" onClick={() => setShowForm(false)}>キャンセル</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
