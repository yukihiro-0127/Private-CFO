import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useApp } from '../context'
import { type Liability } from '../types'
import { fmtYen, today, uid } from '../utils'
import { FormField } from '../components/FormField'
import { Modal } from '../components/Modal'
import { ProgressBar } from '../components/ProgressBar'

function newLiability(): Liability {
  return {
    id: uid(), name: '',
    originalAmount: 0, currentBalance: 0, monthlyPayment: 0,
    interestRate: 0, startDate: '', expectedPayoffDate: '', memo: '',
  }
}

export function LiabilitiesPage() {
  const { liabilities, setLiabilities } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Liability>(newLiability())

  const setN = (k: keyof Liability, v: string) =>
    setForm(f => ({
      ...f,
      [k]: ['name', 'startDate', 'expectedPayoffDate', 'memo'].includes(k) ? v : (parseFloat(v) || 0),
    }))

  const totalBalance = liabilities.reduce((s, l) => s + (l.currentBalance || 0), 0)
  const totalMonthly = liabilities.reduce((s, l) => s + (l.monthlyPayment || 0), 0)

  function openNew() { setForm(newLiability()); setEditId(null); setShowForm(true) }
  function openEdit(l: Liability) { setForm({ ...l }); setEditId(l.id); setShowForm(true) }
  function handleSave() {
    if (editId) setLiabilities(prev => prev.map(l => l.id === editId ? form : l))
    else setLiabilities(prev => [...prev, form])
    setShowForm(false)
  }
  function handleDelete(id: string) {
    if (confirm('削除しますか？')) setLiabilities(prev => prev.filter(l => l.id !== id))
  }

  const payoffData = useMemo(() =>
    liabilities
      .filter(l => l.currentBalance > 0 && l.monthlyPayment > 0)
      .map(l => ({
        name: l.name,
        months: Math.ceil(l.currentBalance / l.monthlyPayment),
      })),
    [liabilities],
  )

  const tooltipStyle = {
    contentStyle: { background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 8, fontSize: 11 },
  }

  return (
    <div>
      {/* Summary */}
      <div className="card mb-3 flex justify-between items-center">
        <div>
          <div className="text-xs text-slate-500">総負債残高</div>
          <div className="text-3xl font-bold" style={{ color: '#f87171' }}>{fmtYen(totalBalance)}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">月次返済合計</div>
          <div className="text-xl font-bold" style={{ color: '#f59e0b' }}>{fmtYen(totalMonthly)}</div>
        </div>
      </div>

      <button className="btn-primary w-full mb-3" onClick={openNew}>＋ 負債を追加</button>

      {liabilities.map(l => {
        const progress = l.originalAmount > 0
          ? ((l.originalAmount - l.currentBalance) / l.originalAmount) * 100
          : 0
        const remaining = l.monthlyPayment > 0
          ? Math.ceil(l.currentBalance / l.monthlyPayment)
          : null
        return (
          <div key={l.id} className="card mb-3">
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="font-bold text-base">{l.name || '無題'}</div>
                {l.memo && <div className="text-xs text-slate-500">{l.memo}</div>}
              </div>
              <div className="text-right">
                <div className="text-xl font-bold" style={{ color: '#f87171' }}>{fmtYen(l.currentBalance)}</div>
                <div className="text-xs text-slate-500">/ {fmtYen(l.originalAmount)}</div>
              </div>
            </div>
            {l.originalAmount > 0 && (
              <>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>返済進捗</span><span>{progress.toFixed(1)}%</span>
                </div>
                <ProgressBar value={progress} color="#10b981" className="mb-2" />
              </>
            )}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="text-slate-500">月次返済</div>
                <div className="font-semibold">{fmtYen(l.monthlyPayment)}</div>
              </div>
              <div>
                <div className="text-slate-500">残月数</div>
                <div className="font-semibold">{remaining ? `${remaining}ヶ月` : '―'}</div>
              </div>
              <div>
                <div className="text-slate-500">金利</div>
                <div className="font-semibold">{l.interestRate ? `${l.interestRate}%` : '無利子'}</div>
              </div>
            </div>
            {l.expectedPayoffDate && (
              <div className="text-xs text-slate-400 mt-2">完済予定: {l.expectedPayoffDate}</div>
            )}
            <div className="flex gap-2 mt-3">
              <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => openEdit(l)}>編集</button>
              <button className="btn-danger text-xs px-3 py-1.5" onClick={() => handleDelete(l.id)}>削除</button>
            </div>
          </div>
        )
      })}

      {payoffData.length > 0 && (
        <div className="card mt-2">
          <div className="section-title">完済まで（月数）</div>
          <ResponsiveContainer width="100%" height={Math.max(80, payoffData.length * 40)}>
            <BarChart data={payoffData} layout="vertical" margin={{ top: 4, right: 24, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} width={80} tickLine={false} />
              <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v}ヶ月`]} />
              <Bar dataKey="months" name="残月数" fill="#f87171" radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="font-bold text-base mb-4">{editId ? '負債を編集' : '新規負債'}</div>
          <div className="form-group">
            <label>負債名</label>
            <input type="text" value={form.name} onChange={e => setN('name', e.target.value)} placeholder="例: 母への借金" />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <FormField label="借入総額（円）"   value={form.originalAmount}  onChange={v => setN('originalAmount', v)} />
            <FormField label="現在残高（円）"   value={form.currentBalance}  onChange={v => setN('currentBalance', v)} />
            <FormField label="月次返済額（円）" value={form.monthlyPayment}  onChange={v => setN('monthlyPayment', v)} />
            <FormField label="金利（%）"        value={form.interestRate}    onChange={v => setN('interestRate', v)} />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <FormField label="返済開始日" value={form.startDate} onChange={v => setN('startDate', v)} type="date" />
            <FormField label="完済予定日" value={form.expectedPayoffDate ?? ''} onChange={v => setN('expectedPayoffDate', v)} type="date" />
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
