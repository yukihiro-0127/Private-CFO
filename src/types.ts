// ─── Data Models ───────────────────────────────────────────────────────────

export type CashflowMonth = {
  id: string
  month: string // YYYY-MM
  takeHomeIncome: number
  extraIncome: number
  creditCard1Spend: number
  creditCard2Spend: number
  cashSpend: number
  fixedCost: number
  variableCost: number
  familyRent: number
  motherDebtPayment: number
  hairRemovalLoanPayment: number
  investmentAmount: number
  dryPowderContribution: number
  memo?: string
  updatedAt: string
}

export type AssetSnapshot = {
  id: string
  recordedAt: string // YYYY-MM-DD
  cash: number
  bankDeposit: number
  nisaValue: number
  taxableBrokerageValue: number
  cryptoValue: number
  employeeStockValue: number
  dryPowder: number
  otherAssets: number
  memo?: string
}

export type Liability = {
  id: string
  name: string
  originalAmount: number
  currentBalance: number
  monthlyPayment: number
  interestRate: number
  startDate: string
  expectedPayoffDate?: string
  memo?: string
}

export type Holding = {
  id: string
  name: string
  ticker?: string
  assetClass: AssetClass
  accountType: AccountType
  quantity: number
  averageCost: number
  currentPrice: number
  targetAllocation?: number
  memo?: string
}

export type ContributionPlan = {
  id: string
  productName: string
  accountType: AccountType
  assetClass: AssetClass
  monthlyAmount: number
  contributionDay: number
  priority: Priority
  isActive: boolean
  memo?: string
}

export type WatchlistItem = {
  id: string
  name: string
  ticker?: string
  assetClass: AssetClass
  currentPrice: number
  watchStartPrice: number
  targetBuyPrice: number
  plannedInvestmentAmount: number
  buyCondition: string
  investmentThesis: string
  disconfirmingEvidence: string
  catalyst?: string
  risk?: string
  priority: Priority
  status: WatchStatus
  memo?: string
}

export type AppSettings = {
  monthlyIncome: number
  cc1Name: string
  cc2Name: string
  nisaAnnualLimit: number
  emergencyFundMin: number
  dryPowderTarget: number
  monthlyInvestLimit: number
  freeSpendLimit: number
  currency: string
  reminderDays: number
  // 開始設定
  startMonth: string        // YYYY-MM（この月以前は非表示）
  initialNetWorth: number   // 開始時点の純資産
}

// ─── Enums / Literals ───────────────────────────────────────────────────────

export const ASSET_CLASSES = [
  '国内株', '米国株', '投資信託', 'ETF', '債券',
  '金', '仮想通貨', '勤務先株', '現金', 'その他',
] as const
export type AssetClass = typeof ASSET_CLASSES[number]

export const ACCOUNT_TYPES = [
  'NISA', '特定口座', '仮想通貨口座', '持株会', 'その他',
] as const
export type AccountType = typeof ACCOUNT_TYPES[number]

export const PRIORITIES = ['高', '中', '低'] as const
export type Priority = typeof PRIORITIES[number]

export const WATCH_STATUSES = ['watching', 'candidate', 'bought', 'passed'] as const
export type WatchStatus = typeof WATCH_STATUSES[number]

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  watching: '監視中',
  candidate: '買付候補',
  bought: '買付済み',
  passed: '見送り',
}

export const CLASS_COLORS: Record<string, string> = {
  '国内株': '#6366f1',
  '米国株': '#3b82f6',
  '投資信託': '#10b981',
  'ETF': '#06b6d4',
  '債券': '#8b5cf6',
  '金': '#f59e0b',
  '仮想通貨': '#ec4899',
  '勤務先株': '#ef4444',
  '現金': '#94a3b8',
  'その他': '#64748b',
}

// ─── Computed helpers ────────────────────────────────────────────────────────

export function calcCFTotals(cf: CashflowMonth) {
  const totalIncome = (cf.takeHomeIncome || 0) + (cf.extraIncome || 0)
  const totalSpend =
    (cf.creditCard1Spend || 0) +
    (cf.creditCard2Spend || 0) +
    (cf.cashSpend || 0) +
    (cf.fixedCost || 0) +
    (cf.variableCost || 0) +
    (cf.familyRent || 0)
  const totalRepayment =
    (cf.motherDebtPayment || 0) + (cf.hairRemovalLoanPayment || 0)
  const totalInvestment = cf.investmentAmount || 0
  const freeSpend =
    (cf.creditCard1Spend || 0) +
    (cf.creditCard2Spend || 0) +
    (cf.cashSpend || 0) +
    (cf.variableCost || 0)
  const balance = totalIncome - totalSpend - totalRepayment - totalInvestment
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalSpend) / totalIncome) * 100 : 0
  const investRate = totalIncome > 0 ? (totalInvestment / totalIncome) * 100 : 0
  const repayRate = totalIncome > 0 ? (totalRepayment / totalIncome) * 100 : 0
  return {
    totalIncome, totalSpend, totalRepayment, totalInvestment,
    freeSpend, balance, savingsRate, investRate, repayRate,
  }
}

export function calcSnapshotTotal(s: AssetSnapshot): number {
  return (
    (s.cash || 0) +
    (s.bankDeposit || 0) +
    (s.nisaValue || 0) +
    (s.taxableBrokerageValue || 0) +
    (s.cryptoValue || 0) +
    (s.employeeStockValue || 0) +
    (s.dryPowder || 0) +
    (s.otherAssets || 0)
  )
}

export function calcHoldingEval(h: Holding): number {
  return (h.quantity || 0) * (h.currentPrice || 0)
}

export function calcHoldingGain(h: Holding): number {
  return (h.quantity || 0) * ((h.currentPrice || 0) - (h.averageCost || 0))
}

export function calcHoldingGainPct(h: Holding): number {
  if (!h.averageCost) return 0
  return ((h.currentPrice / h.averageCost) - 1) * 100
}
