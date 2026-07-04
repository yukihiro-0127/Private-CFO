import type {
  CashflowMonth, AssetSnapshot, Liability,
  Holding, ContributionPlan, WatchlistItem, AppSettings,
} from './types'

const KEYS = {
  cashflows: 'pcfo_cashflows',
  snapshots: 'pcfo_snapshots',
  liabilities: 'pcfo_liabilities',
  holdings: 'pcfo_holdings',
  contributions: 'pcfo_contributions',
  watchlist: 'pcfo_watchlist',
  settings: 'pcfo_settings',
} as const

function load<T>(key: string, defaultVal: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : defaultVal
  } catch {
    return defaultVal
  }
}

function save<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch { /* quota exceeded — ignore */ }
}

// ─── Default data ────────────────────────────────────────────────────────────

const defaultSettings: AppSettings = {
  monthlyIncome: 300000,
  cc1Name: 'クレカ1',
  cc2Name: 'クレカ2',
  nisaAnnualLimit: 1800000,
  emergencyFundMin: 500000,
  dryPowderTarget: 1000000,
  monthlyInvestLimit: 50000,
  freeSpendLimit: 80000,
  currency: 'JPY',
  reminderDays: 14,
  startMonth: new Date().toISOString().slice(0, 7),
  initialNetWorth: 0,
}

const defaultLiabilities: Liability[] = [
  {
    id: 'l1',
    name: '母への借金',
    originalAmount: 600000,
    currentBalance: 600000,
    monthlyPayment: 20000,
    interestRate: 0,
    startDate: '2024-01-01',
    expectedPayoffDate: '2026-07-01',
    memo: '毎月20,000円返済',
  },
  {
    id: 'l2',
    name: '脱毛ローン',
    originalAmount: 0,
    currentBalance: 0,
    monthlyPayment: 0,
    interestRate: 0,
    startDate: '',
    expectedPayoffDate: '',
    memo: '金額は後から入力',
  },
]

// ─── Public API ──────────────────────────────────────────────────────────────

export const storage = {
  cashflows: {
    load: () => load<CashflowMonth[]>(KEYS.cashflows, []),
    save: (v: CashflowMonth[]) => save(KEYS.cashflows, v),
  },
  snapshots: {
    load: () => load<AssetSnapshot[]>(KEYS.snapshots, []),
    save: (v: AssetSnapshot[]) => save(KEYS.snapshots, v),
  },
  liabilities: {
    load: () => load<Liability[]>(KEYS.liabilities, defaultLiabilities),
    save: (v: Liability[]) => save(KEYS.liabilities, v),
  },
  holdings: {
    load: () => load<Holding[]>(KEYS.holdings, []),
    save: (v: Holding[]) => save(KEYS.holdings, v),
  },
  contributions: {
    load: () => load<ContributionPlan[]>(KEYS.contributions, []),
    save: (v: ContributionPlan[]) => save(KEYS.contributions, v),
  },
  watchlist: {
    load: () => load<WatchlistItem[]>(KEYS.watchlist, []),
    save: (v: WatchlistItem[]) => save(KEYS.watchlist, v),
  },
  settings: {
    load: () => load<AppSettings>(KEYS.settings, defaultSettings),
    save: (v: AppSettings) => save(KEYS.settings, v),
  },
  exportAll: () => ({
    cashflows: load<CashflowMonth[]>(KEYS.cashflows, []),
    snapshots: load<AssetSnapshot[]>(KEYS.snapshots, []),
    liabilities: load<Liability[]>(KEYS.liabilities, defaultLiabilities),
    holdings: load<Holding[]>(KEYS.holdings, []),
    contributions: load<ContributionPlan[]>(KEYS.contributions, []),
    watchlist: load<WatchlistItem[]>(KEYS.watchlist, []),
    settings: load<AppSettings>(KEYS.settings, defaultSettings),
    exportedAt: new Date().toISOString(),
  }),
  clearAll: () => Object.values(KEYS).forEach(k => localStorage.removeItem(k)),
}
