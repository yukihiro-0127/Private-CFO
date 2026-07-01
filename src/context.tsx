import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import { storage } from './storage'
import {
  calcCFTotals, calcSnapshotTotal,
  type CashflowMonth, type AssetSnapshot, type Liability,
  type Holding, type ContributionPlan, type WatchlistItem, type AppSettings,
} from './types'

// ─── Types ────────────────────────────────────────────────────────────────────

type NetWorthPoint = {
  month: string
  label: string
  netWorth: number
  totalAssets: number
}

type CFHistoryPoint = {
  month: string
  label: string
  income: number
  spend: number
  invest: number
  repay: number
}

type AppContextValue = {
  cashflows: CashflowMonth[]
  setCashflows: React.Dispatch<React.SetStateAction<CashflowMonth[]>>
  snapshots: AssetSnapshot[]
  setSnapshots: React.Dispatch<React.SetStateAction<AssetSnapshot[]>>
  liabilities: Liability[]
  setLiabilities: React.Dispatch<React.SetStateAction<Liability[]>>
  holdings: Holding[]
  setHoldings: React.Dispatch<React.SetStateAction<Holding[]>>
  contributions: ContributionPlan[]
  setContributions: React.Dispatch<React.SetStateAction<ContributionPlan[]>>
  watchlist: WatchlistItem[]
  setWatchlist: React.Dispatch<React.SetStateAction<WatchlistItem[]>>
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  // computed
  latestSnapshot: AssetSnapshot | null
  prevSnapshot: AssetSnapshot | null
  totalAssets: number
  totalLiabilities: number
  netWorth: number
  thisMonthCF: CashflowMonth | null
  netWorthHistory: NetWorthPoint[]
  cfHistory: CFHistoryPoint[]
}

const AppCtx = createContext<AppContextValue | null>(null)

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cashflows, setCashflows] = useState<CashflowMonth[]>(() => storage.cashflows.load())
  const [snapshots, setSnapshots] = useState<AssetSnapshot[]>(() => storage.snapshots.load())
  const [liabilities, setLiabilities] = useState<Liability[]>(() => storage.liabilities.load())
  const [holdings, setHoldings] = useState<Holding[]>(() => storage.holdings.load())
  const [contributions, setContributions] = useState<ContributionPlan[]>(() => storage.contributions.load())
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => storage.watchlist.load())
  const [settings, setSettings] = useState<AppSettings>(() => storage.settings.load())

  useEffect(() => storage.cashflows.save(cashflows), [cashflows])
  useEffect(() => storage.snapshots.save(snapshots), [snapshots])
  useEffect(() => storage.liabilities.save(liabilities), [liabilities])
  useEffect(() => storage.holdings.save(holdings), [holdings])
  useEffect(() => storage.contributions.save(contributions), [contributions])
  useEffect(() => storage.watchlist.save(watchlist), [watchlist])
  useEffect(() => storage.settings.save(settings), [settings])

  const latestSnapshot = useMemo(() => {
    if (!snapshots.length) return null
    return [...snapshots].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0]
  }, [snapshots])

  const prevSnapshot = useMemo(() => {
    if (snapshots.length < 2) return null
    return [...snapshots].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[1]
  }, [snapshots])

  const totalAssets = useMemo(
    () => latestSnapshot ? calcSnapshotTotal(latestSnapshot) : 0,
    [latestSnapshot],
  )

  const totalLiabilities = useMemo(
    () => liabilities.reduce((s, l) => s + (l.currentBalance || 0), 0),
    [liabilities],
  )

  const netWorth = totalAssets - totalLiabilities

  const thisMonthCF = useMemo(() => {
    const m = new Date().toISOString().slice(0, 7)
    return cashflows.find(c => c.month === m) ?? null
  }, [cashflows])

  const netWorthHistory = useMemo<NetWorthPoint[]>(() => {
    const byMonth: Record<string, AssetSnapshot> = {}
    for (const s of snapshots) {
      const m = s.recordedAt.slice(0, 7)
      if (!byMonth[m] || s.recordedAt > byMonth[m].recordedAt) byMonth[m] = s
    }
    const tl = liabilities.reduce((s, l) => s + (l.currentBalance || 0), 0)
    return Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([m, s]) => {
        const ta = calcSnapshotTotal(s)
        const [y, mo] = m.split('-')
        return { month: m, label: `${y}/${parseInt(mo)}`, netWorth: ta - tl, totalAssets: ta }
      })
  }, [snapshots, liabilities])

  const cfHistory = useMemo<CFHistoryPoint[]>(() => {
    return [...cashflows]
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12)
      .map(cf => {
        const t = calcCFTotals(cf)
        const [y, mo] = cf.month.split('-')
        return {
          month: cf.month,
          label: `${y}/${parseInt(mo)}`,
          income: t.totalIncome,
          spend: t.totalSpend,
          invest: t.totalInvestment,
          repay: t.totalRepayment,
        }
      })
  }, [cashflows])

  return (
    <AppCtx.Provider value={{
      cashflows, setCashflows,
      snapshots, setSnapshots,
      liabilities, setLiabilities,
      holdings, setHoldings,
      contributions, setContributions,
      watchlist, setWatchlist,
      settings, setSettings,
      latestSnapshot, prevSnapshot,
      totalAssets, totalLiabilities, netWorth,
      thisMonthCF, netWorthHistory, cfHistory,
    }}>
      {children}
    </AppCtx.Provider>
  )
}
