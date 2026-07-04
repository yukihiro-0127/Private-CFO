import { useState } from 'react'
import { AppProvider } from './context'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { CashflowPage } from './pages/CashflowPage'
import { AssetsPage } from './pages/AssetsPage'
import { LiabilitiesPage } from './pages/LiabilitiesPage'
import { PortfolioPage } from './pages/PortfolioPage'
import { WatchlistPage } from './pages/WatchlistPage'
import { ContributionsPage } from './pages/ContributionsPage'
import { SubscriptionsPage } from './pages/SubscriptionsPage'
import { SettingsPage } from './pages/SettingsPage'

export type Page =
  | 'dashboard' | 'cashflow' | 'assets' | 'liabilities'
  | 'portfolio' | 'watchlist' | 'contributions' | 'subscriptions' | 'settings'

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  return (
    <AppProvider>
      <Layout page={page} setPage={setPage}>
        {page === 'dashboard'      && <Dashboard />}
        {page === 'cashflow'       && <CashflowPage />}
        {page === 'assets'         && <AssetsPage />}
        {page === 'liabilities'    && <LiabilitiesPage />}
        {page === 'portfolio'      && <PortfolioPage />}
        {page === 'watchlist'      && <WatchlistPage />}
        {page === 'contributions'  && <ContributionsPage />}
        {page === 'subscriptions'  && <SubscriptionsPage />}
        {page === 'settings'       && <SettingsPage />}
      </Layout>
    </AppProvider>
  )
}
