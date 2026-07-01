import { useState } from 'react'
import { useApp } from '../context'
import { ASSET_CLASSES, ACCOUNT_TYPES, PRIORITIES, type ContributionPlan } from '../types'
import { fmtYen, uid } from '../utils'
import { FormField, SelectField } from '../components/FormField'
import { Modal } from '../components/Modal'
import { ProgressBar } from '../components/ProgressBar'

function newContrib(): ContributionPlan {
  return {
    id: uid(), productName: '',
    accountType: 'NISA', assetClass: '投資信託',
    monthlyAmount: 0, contributionDay: 1,
    priority: '中', isActive: true, memo: '',
  }
}

export function ContributionsPage() {
  const { contributions, setContributions, settings } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<ContributionPlan>(newContrib())

  const setN = (k: keyof ContributionPlan, v: string) =>
    setForm(f => ({
      ...f,
      [k]: ['productName','accountType','assetClass','priority','memo'].includes(k)
        ? v : k === 'isActive' ? v === 'true' : (parseFloat(v) || 0),
    }))

  const active = contributions.filter(c => c.isActive)
  const totalMonthly = active.reduce((s, c) => s + (c.monthlyAmount || 0), 0)
  const totalAnnual  = totalMonthly * 12
  const nisaAnnual   = active
    .filter(c => c.accountType === 'NISA')
    .reduce((s, c) => s + (c.monthlyAmount || 0) * 12, 0)
  const nisaLimit = settings.nisaAnnualLimit || 1_800_000
  const investRate = settings.monthlyIncome > 0 ? (totalMonthly / settings.monthlyIncome * 100) : 0

  function openNew() { setForm(newContrib()); setEditId(null); setShowForm(true) }
  function openEdit(c: ContributionPlan) { setForm({ ...c }); setEditId(c.id); setShowForm(true) }
  function handleSave() {
    if (editId) setContributions(prev => prev.map(c => c.id === editId ? form : c))
    else setContributions(prev => [...prev, form])
    setShowForm(false)
  }
  function handleDelete(id: string) {
    if (confirm('削除しますか？')) setContributions(prev => prev.filter(c => c.id !== id))
  }
  function toggleActive(id: string) {
    setContributions(prev => prev.map(c => c.id === id ? { ...c, isActive: !c.isActive } : c))
  }

  return (
    <div>
      {/* Summary */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="card-sm">
          <div className="text-xs text-slate-500">月間積立合計</div>
          <div className="text-2xl font-bold" style={{ color: '#10b981' }}>{fmtYen(totalMonthly)}</div>
          <div className="text-xs text-slate-500 mt-0.5">収入比 {investRate.toFixed(1)}%</div>
        </div>
        <div className="card-sm">
          <div className="text-xs text-slate-500">年間積立予定</div>
          <div className="text-2xl font-bold" style={{ color: '#6366f1' }}>{fmtYen(totalAnnual)}</div>
        </div>
      </div>

      {/* NISA枠 */}
      <div className="card mb-3">
        <div className="flex justify-between mb-1">
          <div className="text-xs text-slate-400">NISA年間枠 使用予定</div>
          <div className="text-xs font-bold">{fmtYen(nisaAnnual)} / {fmtYen(nisaLimit)}</div>
        </div>
        <ProgressBar
          value={nisaLimit > 0 ? nisaAnnual / nisaLimit * 100 : 0}
          color={nisaAnnual > nisaLimit ? '#ef4444' : '#10b981'}
        />
        <div className="text-xs text-slate-500 mt-1">
          残枠: {fmtYen(Math.max(0, nisaLimit - nisaAnnual))}
        </div>
      </div>

      <button className="btn-primary w-full mb-3" onClick={openNew}>＋ 積立を追加</button>

      {contributions.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <div className="text-4xl mb-2">🔄</div>
          <div>積立計画がありません</div>
        </div>
      )}

      {contributions.map(c => (
        <div key={c.id} className="card mb-2" style={{ opacity: c.isActive ? 1 : 0.6 }}>
          <div className="flex justify-between items-center">
            <div>
              <div className="font-bold">{c.productName || '無題'}</div>
              <div className="flex gap-1.5 mt-1 flex-wrap">
                <span className="badge text-xs" style={{ background: '#0c1a3a', color: '#60a5fa' }}>{c.assetClass}</span>
                <span className="badge text-xs" style={{ background: '#2e1065', color: '#c084fc' }}>{c.accountType}</span>
                <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#252836', color: '#94a3b8' }}>
                  毎月{c.contributionDay}日
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#252836', color: '#94a3b8' }}>
                  優先: {c.priority}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div
                className="text-lg font-bold"
                style={{ color: c.isActive ? '#10b981' : '#64748b' }}
              >
                {fmtYen(c.monthlyAmount)}
              </div>
              <div className="text-xs text-slate-500">年間 {fmtYen((c.monthlyAmount || 0) * 12)}</div>
            </div>
          </div>
          {c.memo && <div className="text-xs text-slate-500 mt-1.5">{c.memo}</div>}
          <div className="flex gap-2 mt-2.5">
            <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => openEdit(c)}>編集</button>
            <button
              className="text-xs px-3 py-1.5 rounded-lg border-0 cursor-pointer"
              style={
                c.isActive
                  ? { background: '#422006', color: '#fbbf24', border: '1px solid #854d0e' }
                  : { background: '#052e16', color: '#4ade80', border: '1px solid #065f46' }
              }
              onClick={() => toggleActive(c.id)}
            >
              {c.isActive ? '停止' : '再開'}
            </button>
            <button className="btn-danger text-xs px-3 py-1.5" onClick={() => handleDelete(c.id)}>削除</button>
          </div>
        </div>
      ))}

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="font-bold text-base mb-3">{editId ? '積立編集' : '積立追加'}</div>
          <div className="form-group">
            <label>投資商品名</label>
            <input
              type="text" value={form.productName}
              onChange={e => setN('productName', e.target.value)}
              placeholder="例: eMAXIS Slim 全世界株式"
            />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <SelectField label="口座区分"   value={form.accountType} onChange={v => setN('accountType', v)} options={ACCOUNT_TYPES} />
            <SelectField label="資産クラス" value={form.assetClass}  onChange={v => setN('assetClass', v)}  options={ASSET_CLASSES} />
            <FormField label="毎月積立額（円）" value={form.monthlyAmount}   onChange={v => setN('monthlyAmount', v)} />
            <FormField label="積立日（日）"     value={form.contributionDay} onChange={v => setN('contributionDay', v)} />
            <SelectField label="優先度" value={form.priority} onChange={v => setN('priority', v)} options={[...PRIORITIES]} />
            <div className="form-group">
              <label>ステータス</label>
              <select
                value={form.isActive ? 'true' : 'false'}
                onChange={e => setForm(f => ({ ...f, isActive: e.target.value === 'true' }))}
              >
                <option value="true">継続中</option>
                <option value="false">停止中</option>
              </select>
            </div>
          </div>
          <FormField label="メモ" value={form.memo ?? ''} onChange={v => setForm(f => ({ ...f, memo: v }))} type="text" rows={2} />
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={handleSave}>保存</button>
            <button className="btn-ghost" onClick={() => setShowForm(false)}>キャンセル</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
