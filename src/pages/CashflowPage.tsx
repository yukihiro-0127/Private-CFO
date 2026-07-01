import { useState, useEffect } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { useApp } from '../context'
import { calcCFTotals, type CashflowMonth } from '../types'
import { fmtYen, fmtPct, today, thisMonth, monthLabel, uid, prevMonthStr, nextMonthStr } from '../utils'
import { FormField } from '../components/FormField'
import { StatCard, PctCard } from '../components/StatCard'

function newCF(month: string, income: number): CashflowMonth {
  return {
    id: uid(), month,
    takeHomeIncome: income, extraIncome: 0,
    creditCard1Spend: 0, creditCard2Spend: 0, cashSpend: 0,
    fixedCost: 0, variableCost: 0,
    familyRent: 50000, motherDebtPayment: 20000, hairRemovalLoanPayment: 0,
    investmentAmount: 0, dryPowderContribution: 0,
    memo: '', updatedAt: today(),
  }
}

export function CashflowPage() {
  const { cashflows, setCashflows, settings, cfHistory } = useApp()
  const [month, setMonth] = useState(thisMonth())
  const existing = cashflows.find(c => c.month === month)
  const [form, setForm] = useState<CashflowMonth>(existing ?? newCF(month, settings.monthlyIncome))
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const ex = cashflows.find(c => c.month === month)
    setForm(ex ?? newCF(month, settings.monthlyIncome))
    setSaved(false)
  }, [month, cashflows, settings.monthlyIncome])

  const setN = (k: keyof CashflowMonth, v: string) =>
    setForm(f => ({ ...f, [k]: parseFloat(v) || 0 }))

  const totals = calcCFTotals(form)

  const spendPie = [
    { name: settings.cc1Name || 'クレカ1', value: form.creditCard1Spend, color: '#6366f1' },
    { name: settings.cc2Name || 'クレカ2', value: form.creditCard2Spend, color: '#8b5cf6' },
    { name: '現金',     value: form.cashSpend,   color: '#06b6d4' },
    { name: '固定費',   value: form.fixedCost,   color: '#3b82f6' },
    { name: '変動費',   value: form.variableCost, color: '#f59e0b' },
    { name: '実家家賃', value: form.familyRent,  color: '#ec4899' },
    { name: '返済',     value: (form.motherDebtPayment ?? 0) + (form.hairRemovalLoanPayment ?? 0), color: '#ef4444' },
    { name: '投資',     value: form.investmentAmount, color: '#10b981' },
  ].filter(i => i.value > 0)

  function handleSave() {
    const updated = { ...form, updatedAt: today() }
    setCashflows(prev => {
      const filtered = prev.filter(c => c.month !== month)
      return [...filtered, updated].sort((a, b) => a.month.localeCompare(b.month))
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleDelete() {
    if (!existing) return
    if (confirm('このデータを削除しますか？')) {
      setCashflows(prev => prev.filter(c => c.month !== month))
    }
  }

  const tooltipStyle = {
    contentStyle: { background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 8, fontSize: 11 },
    formatter: (v: number) => [fmtYen(v)],
  }

  return (
    <div>
      {/* Month navigator */}
      <div className="card mb-3 flex items-center justify-between">
        <button className="btn-ghost text-sm px-3 py-1.5" onClick={() => setMonth(prevMonthStr(month))}>◀</button>
        <div className="font-bold text-base">{monthLabel(month)}</div>
        <button className="btn-ghost text-sm px-3 py-1.5" onClick={() => setMonth(nextMonthStr(month))}>▶</button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <StatCard label="総収入"   value={totals.totalIncome}    color="#10b981" />
        <StatCard label="総支出"   value={totals.totalSpend}     color="#ef4444" />
        <StatCard label="収支残高" value={totals.balance}        color={totals.balance >= 0 ? '#4ade80' : '#f87171'} bold />
        <StatCard label="自由消費" value={totals.freeSpend}      color="#ec4899" />
        <PctCard label="貯蓄率" value={totals.savingsRate} color="#6366f1" />
        <PctCard label="投資率" value={totals.investRate}  color="#10b981" />
      </div>

      {/* Spend pie */}
      {spendPie.length > 0 && (
        <div className="card mb-3">
          <div className="section-title">支出内訳</div>
          <ResponsiveContainer width="100%" height={130}>
            <PieChart>
              <Pie data={spendPie} cx="50%" cy="50%" outerRadius={58} dataKey="value" paddingAngle={2}>
                {spendPie.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip {...tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {spendPie.map(e => (
              <div key={e.name} className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-sm" style={{ background: e.color }} />
                <span style={{ fontSize: 9, color: '#94a3b8' }}>{e.name} {fmtYen(e.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input form */}
      <div className="card mb-3">
        {/* 収入 */}
        <div className="section-title">収入</div>
        <div className="grid grid-cols-2 gap-x-3">
          <FormField label="手取り収入（円）" value={form.takeHomeIncome} onChange={v => setN('takeHomeIncome', v)} />
          <FormField label="臨時収入（円）"   value={form.extraIncome}    onChange={v => setN('extraIncome', v)} />
        </div>

        <div className="h-px my-3" style={{ background: '#2d3148' }} />
        <div className="section-title">支出</div>
        <div className="grid grid-cols-2 gap-x-3">
          <FormField label={`${settings.cc1Name || 'クレカ1'}（円）`} value={form.creditCard1Spend} onChange={v => setN('creditCard1Spend', v)} />
          <FormField label={`${settings.cc2Name || 'クレカ2'}（円）`} value={form.creditCard2Spend} onChange={v => setN('creditCard2Spend', v)} />
          <FormField label="現金支出（円）" value={form.cashSpend}    onChange={v => setN('cashSpend', v)} />
          <FormField label="固定費（円）"   value={form.fixedCost}    onChange={v => setN('fixedCost', v)} />
          <FormField label="変動費（円）"   value={form.variableCost} onChange={v => setN('variableCost', v)} />
          <FormField label="実家家賃（円）" value={form.familyRent}   onChange={v => setN('familyRent', v)} />
        </div>

        <div className="h-px my-3" style={{ background: '#2d3148' }} />
        <div className="section-title">返済</div>
        <div className="grid grid-cols-2 gap-x-3">
          <FormField label="母への返済（円）" value={form.motherDebtPayment}     onChange={v => setN('motherDebtPayment', v)} />
          <FormField label="脱毛ローン（円）" value={form.hairRemovalLoanPayment} onChange={v => setN('hairRemovalLoanPayment', v)} />
        </div>

        <div className="h-px my-3" style={{ background: '#2d3148' }} />
        <div className="section-title">投資・待機資金</div>
        <div className="grid grid-cols-2 gap-x-3">
          <FormField label="投資額（円）"          value={form.investmentAmount}      onChange={v => setN('investmentAmount', v)} />
          <FormField label="投資待機資金追加（円）" value={form.dryPowderContribution} onChange={v => setN('dryPowderContribution', v)} />
        </div>

        <FormField label="メモ" value={form.memo ?? ''} onChange={v => setForm(f => ({ ...f, memo: v }))} type="text" rows={2} />

        <div className="flex gap-2 mt-1">
          <button className="btn-primary flex-1" onClick={handleSave}>
            {saved ? '✓ 保存済み' : '保存する'}
          </button>
          {existing && (
            <button className="btn-danger text-sm px-3" onClick={handleDelete}>削除</button>
          )}
        </div>
      </div>

      {/* History chart */}
      {cfHistory.length > 1 && (
        <div className="card">
          <div className="section-title">月次履歴</div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={cfHistory} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 9 }} tickLine={false} />
              <YAxis
                tickFormatter={v => (v / 10000).toFixed(0) + '万'}
                tick={{ fill: '#64748b', fontSize: 9 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip {...tooltipStyle} />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="income" name="収入"  fill="#10b981" radius={[3,3,0,0]} />
              <Bar dataKey="spend"  name="支出"  fill="#ef4444" radius={[3,3,0,0]} />
              <Bar dataKey="invest" name="投資"  fill="#6366f1" radius={[3,3,0,0]} />
              <Bar dataKey="repay"  name="返済"  fill="#f59e0b" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
