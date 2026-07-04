import { useState, useMemo } from 'react'
import { uid } from '../utils'
import { Modal } from '../components/Modal'
import { NumField, FormField, SelectField } from '../components/FormField'

// ─── 型定義 ──────────────────────────────────────────────────────────────────

export type Subscription = {
  id: string
  name: string           // サービス名
  amount: number         // 月額（円）
  billingCycle: 'monthly' | 'yearly'  // 月次 or 年次
  billingDay: number     // 引き落とし日
  category: SubCategory
  paymentMethod: string  // クレカ1 / クレカ2 / 口座 / その他
  isActive: boolean
  url?: string
  memo?: string
}

const SUB_CATEGORIES = [
  '動画', '音楽', 'ゲーム', 'ソフト', 'クラウド',
  '学習', 'ニュース', 'フィットネス', 'その他',
] as const
export type SubCategory = typeof SUB_CATEGORIES[number]

const CATEGORY_COLORS: Record<SubCategory, string> = {
  '動画':       '#ef4444',
  '音楽':       '#10b981',
  'ゲーム':     '#6366f1',
  'ソフト':     '#3b82f6',
  'クラウド':   '#06b6d4',
  '学習':       '#f59e0b',
  'ニュース':   '#8b5cf6',
  'フィットネス': '#ec4899',
  'その他':     '#64748b',
}

function newSub(): Subscription {
  return {
    id: uid(), name: '', amount: 0,
    billingCycle: 'monthly', billingDay: 1,
    category: 'その他', paymentMethod: 'クレカ1',
    isActive: true, url: '', memo: '',
  }
}

// ─── localStorage キー ────────────────────────────────────────────────────────

const SUBS_KEY = 'pcfo_subscriptions'

function loadSubs(): Subscription[] {
  try { return JSON.parse(localStorage.getItem(SUBS_KEY) || '[]') } catch { return [] }
}
function saveSubs(v: Subscription[]) {
  try { localStorage.setItem(SUBS_KEY, JSON.stringify(v)) } catch {}
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function SubscriptionsPage() {
  const [subs, setSubs] = useState<Subscription[]>(loadSubs)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<Subscription>(newSub())
  const [filterCat, setFilterCat] = useState<string>('all')

  function saveTo(next: Subscription[]) { setSubs(next); saveSubs(next) }
  const setN = (k: keyof Subscription) => (n: number) => setForm(f => ({ ...f, [k]: n }))

  function openNew() { setForm(newSub()); setEditId(null); setShowForm(true) }
  function openEdit(s: Subscription) { setForm({ ...s }); setEditId(s.id); setShowForm(true) }
  function handleSave() {
    if (editId) saveTo(subs.map(s => s.id === editId ? form : s))
    else saveTo([...subs, form])
    setShowForm(false)
  }
  function handleDelete(id: string) {
    if (confirm('削除しますか？')) saveTo(subs.filter(s => s.id !== id))
  }
  function toggleActive(id: string) {
    saveTo(subs.map(s => s.id === id ? { ...s, isActive: !s.isActive } : s))
  }

  // 月額換算（年次は÷12）
  const monthlyOf = (s: Subscription) =>
    s.billingCycle === 'yearly' ? s.amount / 12 : s.amount

  const activeSubs = subs.filter(s => s.isActive)
  const totalMonthly = activeSubs.reduce((sum, s) => sum + monthlyOf(s), 0)
  const totalYearly  = totalMonthly * 12

  // カテゴリ別集計
  const byCategory = useMemo(() => {
    const map: Record<string, number> = {}
    for (const s of activeSubs) {
      map[s.category] = (map[s.category] ?? 0) + monthlyOf(s)
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [subs])

  // 支払い方法別集計
  const byPayment = useMemo(() => {
    const map: Record<string, number> = {}
    for (const s of activeSubs) {
      map[s.paymentMethod] = (map[s.paymentMethod] ?? 0) + monthlyOf(s)
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [subs])

  const filtered = filterCat === 'all' ? subs : subs.filter(s => s.category === filterCat)
  const sorted = [...filtered].sort((a, b) => monthlyOf(b) - monthlyOf(a))

  const fmtYen = (n: number) => {
    const abs = Math.abs(n)
    if (abs >= 10000) return (n < 0 ? '-' : '') + (abs / 10000).toFixed(1) + '万円'
    return (n < 0 ? '-' : '') + abs.toLocaleString('ja-JP') + '円'
  }

  return (
    <div>
      {/* サマリー */}
      <div className="card mb-3" style={{ background: 'linear-gradient(135deg,#1a1d27,#1a0f2e)' }}>
        <div className="flex justify-between items-start">
          <div>
            <div className="text-xs text-slate-500 mb-1">月額合計（アクティブ）</div>
            <div className="text-3xl font-bold" style={{ color: '#c084fc' }}>{fmtYen(totalMonthly)}</div>
            <div className="text-xs text-slate-500 mt-1">年間 {fmtYen(totalYearly)}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">件数</div>
            <div className="text-xl font-bold">{activeSubs.length}<span className="text-xs text-slate-500 ml-1">件</span></div>
            <div className="text-xs text-slate-500 mt-1">停止中: {subs.filter(s => !s.isActive).length}件</div>
          </div>
        </div>
      </div>

      {/* カテゴリ別・支払い別 */}
      {byCategory.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="card">
            <div className="section-title">カテゴリ別</div>
            {byCategory.map(([cat, amt]) => (
              <div key={cat} className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-sm" style={{ background: CATEGORY_COLORS[cat as SubCategory] ?? '#64748b' }} />
                  <span className="text-xs text-slate-400">{cat}</span>
                </div>
                <span className="text-xs font-semibold">{fmtYen(amt)}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <div className="section-title">支払い方法別</div>
            {byPayment.map(([method, amt]) => (
              <div key={method} className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-slate-400">{method}</span>
                <span className="text-xs font-semibold">{fmtYen(amt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 引き落とし日カレンダー風サマリー */}
      {activeSubs.length > 0 && (
        <div className="card mb-3">
          <div className="section-title">今月の引き落とし予定</div>
          <div className="space-y-1">
            {[...activeSubs]
              .filter(s => s.billingCycle === 'monthly')
              .sort((a, b) => a.billingDay - b.billingDay)
              .map(s => (
                <div key={s.id} className="flex items-center justify-between text-xs py-1" style={{ borderBottom: '1px solid #2d3148' }}>
                  <div className="flex items-center gap-2">
                    <span className="font-bold w-6 text-right" style={{ color: '#818cf8' }}>{s.billingDay}日</span>
                    <div className="w-1.5 h-1.5 rounded-sm" style={{ background: CATEGORY_COLORS[s.category] ?? '#64748b' }} />
                    <span>{s.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">{s.paymentMethod}</span>
                    <span className="font-semibold">{fmtYen(s.amount)}</span>
                  </div>
                </div>
              ))}
            {activeSubs.filter(s => s.billingCycle === 'yearly').length > 0 && (
              <div className="text-xs text-slate-500 pt-1">
                年次: {activeSubs.filter(s => s.billingCycle === 'yearly').map(s => s.name).join('、')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* フィルター */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {['all', ...Array.from(new Set(subs.map(s => s.category)))].map(c => (
          <button
            key={c}
            onClick={() => setFilterCat(c)}
            className="text-xs px-3 py-1 rounded-full border-0 cursor-pointer"
            style={{
              background: filterCat === c ? '#312e81' : '#252836',
              color: filterCat === c ? '#a5b4fc' : '#94a3b8',
            }}
          >
            {c === 'all' ? 'すべて' : c}
          </button>
        ))}
      </div>

      <button className="btn-primary w-full mb-3" onClick={openNew}>＋ サブスクを追加</button>

      {sorted.length === 0 && (
        <div className="text-center py-10 text-slate-500">
          <div className="text-4xl mb-2">📦</div>
          <div>サブスクがありません</div>
        </div>
      )}

      {sorted.map(s => {
        const monthly = monthlyOf(s)
        return (
          <div key={s.id} className="card mb-2" style={{ opacity: s.isActive ? 1 : 0.55 }}>
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold flex items-center gap-2">
                  <div className="w-2 h-2 rounded-sm" style={{ background: CATEGORY_COLORS[s.category] ?? '#64748b' }} />
                  {s.name}
                  {!s.isActive && <span className="badge text-xs" style={{ background: '#1e2130', color: '#64748b' }}>停止中</span>}
                </div>
                <div className="flex gap-1.5 mt-1 flex-wrap">
                  <span className="badge text-xs" style={{ background: '#1e1a2e', color: '#a78bfa' }}>{s.category}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#252836', color: '#94a3b8' }}>
                    {s.billingCycle === 'yearly' ? '年次' : `毎月${s.billingDay}日`}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#252836', color: '#94a3b8' }}>{s.paymentMethod}</span>
                </div>
                {s.memo && <div className="text-xs text-slate-500 mt-1">{s.memo}</div>}
              </div>
              <div className="text-right">
                <div className="text-base font-bold" style={{ color: '#c084fc' }}>
                  {fmtYen(s.amount)}
                  <span className="text-xs text-slate-500 ml-1">{s.billingCycle === 'yearly' ? '/年' : '/月'}</span>
                </div>
                {s.billingCycle === 'yearly' && (
                  <div className="text-xs text-slate-500">月割 {fmtYen(monthly)}</div>
                )}
              </div>
            </div>
            <div className="flex gap-2 mt-2.5">
              <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => openEdit(s)}>編集</button>
              <button
                className="text-xs px-3 py-1.5 rounded-lg border-0 cursor-pointer"
                style={s.isActive
                  ? { background: '#422006', color: '#fbbf24', border: '1px solid #854d0e' }
                  : { background: '#052e16', color: '#4ade80', border: '1px solid #065f46' }}
                onClick={() => toggleActive(s.id)}
              >{s.isActive ? '停止' : '再開'}</button>
              <button className="btn-danger text-xs px-3 py-1.5" onClick={() => handleDelete(s.id)}>削除</button>
            </div>
          </div>
        )
      })}

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="font-bold text-base mb-3">{editId ? 'サブスク編集' : 'サブスク追加'}</div>
          <div className="form-group">
            <label>サービス名</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="例: Netflix" />
          </div>
          <div className="grid grid-cols-2 gap-x-3">
            <NumField label="金額（円）" value={form.amount} onChange={setN('amount')} />
            <div className="form-group">
              <label>請求サイクル</label>
              <select value={form.billingCycle} onChange={e => setForm(f => ({ ...f, billingCycle: e.target.value as Subscription['billingCycle'] }))}>
                <option value="monthly">月次</option>
                <option value="yearly">年次</option>
              </select>
            </div>
            {form.billingCycle === 'monthly' && (
              <NumField label="引き落とし日（日）" value={form.billingDay} onChange={setN('billingDay')} />
            )}
            <SelectField label="カテゴリ" value={form.category} onChange={v => setForm(f => ({ ...f, category: v as SubCategory }))} options={SUB_CATEGORIES} />
            <div className="form-group">
              <label>支払い方法</label>
              <input type="text" value={form.paymentMethod} onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value }))} placeholder="例: クレカ1" />
            </div>
            <div className="form-group">
              <label>ステータス</label>
              <select value={form.isActive ? 'true' : 'false'} onChange={e => setForm(f => ({ ...f, isActive: e.target.value === 'true' }))}>
                <option value="true">アクティブ</option>
                <option value="false">停止中</option>
              </select>
            </div>
          </div>
          <FormField label="URL（任意）" value={form.url ?? ''} onChange={v => setForm(f => ({ ...f, url: v }))} />
          <FormField label="メモ" value={form.memo ?? ''} onChange={v => setForm(f => ({ ...f, memo: v }))} rows={2} />
          {form.amount > 0 && (
            <div className="rounded-lg p-2.5 mb-3 space-y-1 text-sm" style={{ background: '#252836' }}>
              <div className="flex justify-between">
                <span className="text-slate-500">月額換算</span>
                <span className="font-bold" style={{ color: '#c084fc' }}>{fmtYen(monthlyOf(form))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">年間コスト</span>
                <span className="font-bold">{fmtYen(monthlyOf(form) * 12)}</span>
              </div>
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
