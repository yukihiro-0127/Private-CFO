import { useState } from 'react'
import { useApp } from '../context'
import { calcSnapshotTotal, type AssetSnapshot } from '../types'
import { fmtYen, today, uid, daysSince } from '../utils'
import { FormField } from '../components/FormField'
import { Modal } from '../components/Modal'
import { FreshnessTag } from '../components/FreshnessTag'

function newSnap(): AssetSnapshot {
  return {
    id: uid(), recordedAt: today(),
    cash: 0, bankDeposit: 0, nisaValue: 0, taxableBrokerageValue: 0,
    cryptoValue: 0, employeeStockValue: 0, dryPowder: 0, otherAssets: 0, memo: '',
  }
}

const FIELDS: { key: keyof AssetSnapshot; label: string }[] = [
  { key: 'bankDeposit',          label: '銀行預金（円）' },
  { key: 'cash',                 label: '現金（円）' },
  { key: 'nisaValue',            label: 'NISA評価額（円）' },
  { key: 'taxableBrokerageValue', label: '特定口座評価額（円）' },
  { key: 'cryptoValue',          label: '仮想通貨評価額（円）' },
  { key: 'employeeStockValue',   label: '持株会評価額（円）' },
  { key: 'dryPowder',            label: '投資待機資金（円）' },
  { key: 'otherAssets',          label: 'その他資産（円）' },
]

export function AssetsPage() {
  const { snapshots, setSnapshots } = useApp()
  const sorted = [...snapshots].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<AssetSnapshot>(newSnap())

  const setN = (k: keyof AssetSnapshot, v: string) =>
    setForm(f => ({ ...f, [k]: parseFloat(v) || 0 }))

  function openNew() { setForm(newSnap()); setEditId(null); setShowForm(true) }
  function openEdit(s: AssetSnapshot) { setForm({ ...s }); setEditId(s.id); setShowForm(true) }

  function handleSave() {
    if (editId) setSnapshots(prev => prev.map(s => s.id === editId ? form : s))
    else setSnapshots(prev => [...prev, form])
    setShowForm(false)
  }
  function handleDelete(id: string) {
    if (confirm('削除しますか？')) setSnapshots(prev => prev.filter(s => s.id !== id))
  }

  const latest = sorted[0]
  const prev = sorted[1]
  const diff = latest && prev ? calcSnapshotTotal(latest) - calcSnapshotTotal(prev) : null

  return (
    <div>
      {/* Latest summary */}
      {latest && (
        <div
          className="card mb-3"
          style={{ background: 'linear-gradient(135deg,#1a1d27,#0c1a3a)' }}
        >
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs text-slate-500 mb-1">最新総資産</div>
              <div className="text-3xl font-bold" style={{ color: '#60a5fa' }}>
                {fmtYen(calcSnapshotTotal(latest))}
              </div>
            </div>
            <div className="text-right">
              {diff != null && (
                <div
                  className="text-sm font-semibold"
                  style={{ color: diff >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {diff >= 0 ? '▲' : '▼'}{fmtYen(Math.abs(diff))}
                </div>
              )}
              <div className="text-xs text-slate-500 mt-1">記録日: {latest.recordedAt}</div>
              <FreshnessTag recordedAt={latest.recordedAt} />
            </div>
          </div>
        </div>
      )}

      <button className="btn-primary w-full mb-3" onClick={openNew}>
        ＋ 資産スナップショットを記録
      </button>

      {sorted.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <div className="text-4xl mb-2">🏦</div>
          <div>まだデータがありません</div>
          <div className="text-xs mt-1">上のボタンから最初のスナップショットを記録しましょう</div>
        </div>
      )}

      {sorted.map((s, i) => {
        const total = calcSnapshotTotal(s)
        const prevS = sorted[i + 1]
        const d = prevS ? total - calcSnapshotTotal(prevS) : null
        return (
          <div key={s.id} className="card mb-3">
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="font-bold">{s.recordedAt}</div>
                {s.memo && <div className="text-xs text-slate-500">{s.memo}</div>}
              </div>
              <div className="text-right">
                <div className="text-lg font-bold" style={{ color: '#60a5fa' }}>{fmtYen(total)}</div>
                {d != null && (
                  <div
                    className="text-xs font-semibold"
                    style={{ color: d >= 0 ? '#4ade80' : '#f87171' }}
                  >
                    {d >= 0 ? '▲' : '▼'}{fmtYen(Math.abs(d))}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {FIELDS.map(f => (
                <div key={f.key} className="flex justify-between text-xs">
                  <span className="text-slate-500">{f.label.replace('（円）', '')}</span>
                  <span style={{ color: (s[f.key] as number) > 0 ? '#e2e8f0' : '#3a3f55' }}>
                    {fmtYen(s[f.key] as number)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => openEdit(s)}>編集</button>
              <button className="btn-danger text-xs px-3 py-1.5" onClick={() => handleDelete(s.id)}>削除</button>
            </div>
          </div>
        )
      })}

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="font-bold text-base mb-4">{editId ? 'スナップショット編集' : '新規スナップショット'}</div>
          <div className="form-group">
            <label>記録日</label>
            <input type="date" value={form.recordedAt} onChange={e => setForm(f => ({ ...f, recordedAt: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            {FIELDS.map(f => (
              <FormField
                key={f.key}
                label={f.label}
                value={(form[f.key] as number) || 0}
                onChange={v => setN(f.key, v)}
              />
            ))}
          </div>
          <FormField label="メモ" value={form.memo ?? ''} onChange={v => setForm(f => ({ ...f, memo: v }))} type="text" rows={2} />
          <div
            className="rounded-lg p-2.5 mb-3 flex justify-between text-sm"
            style={{ background: '#252836' }}
          >
            <span className="text-slate-500">合計</span>
            <span className="font-bold" style={{ color: '#60a5fa' }}>{fmtYen(calcSnapshotTotal(form))}</span>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={handleSave}>保存</button>
            <button className="btn-ghost" onClick={() => setShowForm(false)}>キャンセル</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
