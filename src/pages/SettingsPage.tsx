import { useState } from 'react'
import { useApp } from '../context'
import { storage } from '../storage'
import { today } from '../utils'
import { NumField, FormField } from '../components/FormField'
import type { AppSettings } from '../types'

export function SettingsPage() {
  const { settings, setSettings, setCashflows, setSnapshots, setLiabilities, setHoldings, setContributions, setWatchlist } = useApp()
  const [form, setForm] = useState<AppSettings>({ ...settings })
  const [saved, setSaved] = useState(false)

  const setN = (k: keyof AppSettings) => (n: number) =>
    setForm(f => ({ ...f, [k]: n }))

  function handleSave() {
    setSettings(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleExport() {
    const data = storage.exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pcfo-backup-${today()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        if (data.cashflows)     setCashflows(data.cashflows)
        if (data.snapshots)     setSnapshots(data.snapshots)
        if (data.liabilities)   setLiabilities(data.liabilities)
        if (data.holdings)      setHoldings(data.holdings)
        if (data.contributions) setContributions(data.contributions)
        if (data.watchlist)     setWatchlist(data.watchlist)
        if (data.settings)      setSettings(data.settings)
        alert('インポートが完了しました')
      } catch {
        alert('ファイルの読み込みに失敗しました')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleClearAll() {
    if (confirm('すべてのデータを削除しますか？この操作は取り消せません。')) {
      storage.clearAll()
      location.reload()
    }
  }

  return (
    <div>
      {/* 開始設定（最優先で表示） */}
      <div className="card mb-3" style={{ border: '1px solid #4f46e5' }}>
        <div className="section-title" style={{ color: '#818cf8' }}>🚀 開始設定</div>
        <p className="text-xs text-slate-400 mb-3">
          アプリを使い始めた月と、その時点の純資産を設定してください。これ以前の月はCF画面で表示されなくなります。
        </p>
        <div className="grid grid-cols-2 gap-x-3">
          <div className="form-group">
            <label>開始月</label>
            <input
              type="month"
              value={form.startMonth ?? ''}
              onChange={e => setForm(f => ({ ...f, startMonth: e.target.value }))}
            />
          </div>
          <NumField
            label="開始時点の純資産（円）"
            value={form.initialNetWorth ?? 0}
            onChange={setN('initialNetWorth')}
          />
        </div>
        <p className="text-xs text-slate-500">
          ※ 純資産グラフの起点になります。資産スナップショットがない月はこの値を参照します。
        </p>
      </div>

      <div className="card mb-3">
        <div className="section-title">収入・支出設定</div>
        <div className="grid grid-cols-2 gap-x-3">
          <NumField label="月次手取り収入（円）"     value={form.monthlyIncome}      onChange={setN('monthlyIncome')} />
          <NumField label="毎月の投資上限（円）"     value={form.monthlyInvestLimit}  onChange={setN('monthlyInvestLimit')} />
          <NumField label="自由消費上限（円）"       value={form.freeSpendLimit}      onChange={setN('freeSpendLimit')} />
          <NumField label="緊急資金最低ライン（円）" value={form.emergencyFundMin}    onChange={setN('emergencyFundMin')} />
        </div>
      </div>

      <div className="card mb-3">
        <div className="section-title">投資設定</div>
        <div className="grid grid-cols-2 gap-x-3">
          <NumField label="NISA年間枠（円）"       value={form.nisaAnnualLimit}  onChange={setN('nisaAnnualLimit')} />
          <NumField label="投資待機資金目標（円）" value={form.dryPowderTarget}   onChange={setN('dryPowderTarget')} />
        </div>
      </div>

      <div className="card mb-3">
        <div className="section-title">クレジットカード名</div>
        <div className="grid grid-cols-2 gap-x-3">
          <div className="form-group">
            <label>クレカ1</label>
            <input
              type="text" value={form.cc1Name}
              onChange={e => setForm(f => ({ ...f, cc1Name: e.target.value }))}
              placeholder="例: 楽天カード"
            />
          </div>
          <div className="form-group">
            <label>クレカ2</label>
            <input
              type="text" value={form.cc2Name}
              onChange={e => setForm(f => ({ ...f, cc2Name: e.target.value }))}
              placeholder="例: PayPayカード"
            />
          </div>
        </div>
      </div>

      <div className="card mb-3">
        <div className="section-title">通知設定</div>
        <NumField
          label="データ更新リマインド（日）"
          value={form.reminderDays}
          onChange={setN('reminderDays')}
        />
      </div>

      <button className="btn-primary w-full mb-3" onClick={handleSave}>
        {saved ? '✓ 設定を保存しました' : '設定を保存'}
      </button>

      <div className="card mb-3">
        <div className="section-title">データ管理</div>
        <div className="space-y-2.5">
          <button className="btn-ghost w-full text-left px-3 py-2" onClick={handleExport}>
            📥 データをエクスポート (JSON)
          </button>
          <label className="block cursor-pointer">
            <div className="px-3 py-2 rounded-lg text-sm text-left"
              style={{ background: 'transparent', border: '1px solid #2d3148', color: '#94a3b8' }}>
              📤 データをインポート (JSON)
            </div>
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
          <div className="h-px" style={{ background: '#2d3148' }} />
          <button className="btn-danger w-full text-left px-3 py-2" onClick={handleClearAll}>
            🗑 すべてのデータを削除
          </button>
        </div>
      </div>

      <div className="card text-xs" style={{ color: '#64748b', lineHeight: 1.9 }}>
        <div className="font-semibold mb-1" style={{ color: '#94a3b8' }}>Personal CFO Dashboard について</div>
        <div>データはすべてブラウザの localStorage に保存されます。</div>
        <div>外部サーバーへの送信は一切行いません。</div>
        <div>定期的にエクスポートしてバックアップすることを推奨します。</div>
        <div className="mt-2" style={{ color: '#3a3f55' }}>
          Phase 1 MVP — Phase 2 でCSVインポート・月次レポートを追加予定
        </div>
      </div>
    </div>
  )
}
