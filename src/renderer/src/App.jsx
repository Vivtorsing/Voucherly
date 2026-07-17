import { useEffect } from 'react'
import { useLocation, HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { BusinessProvider, useBusiness } from './context/BusinessContext'
import { I18nProvider } from './context/I18nContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { applyAccentColor, DEFAULT_ACCENT } from './lib/colorUtils'
import AppShell from './components/AppShell'
import ToastStack from './components/ToastStack'
import BusinessSelect from './pages/BusinessSelect'
import Dashboard from './pages/Dashboard'
import CreateInvoice from './pages/CreateInvoice'
import Invoices from './pages/Invoices'
import InvoiceDetail from './pages/InvoiceDetail'
import Customers from './pages/Customers'
import Items from './pages/Items'
import TaxReport from './pages/TaxReport'
import Settings from './pages/Settings'

function RequireBusiness({ children }) {
  const { activeBusiness } = useBusiness()
  if(!activeBusiness) return <Navigate to="/select" replace />
  return children
}

function AccentApplier() {
  const { settings } = useBusiness()
  const { theme } = useTheme()
  const location = useLocation()

  useEffect(() => {
    applyAccentColor(settings?.accent_color || DEFAULT_ACCENT, theme)
  }, [settings?.accent_color, theme, location.pathname])

  return null
}

function AppRoutes() {
  const { activeBusiness } = useBusiness()

  return (
    <Routes>
      <Route path="/select" element={<BusinessSelect />} />
      <Route
        path="/"
        element={
          <RequireBusiness>
            <AppShell />
          </RequireBusiness>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="create" element={<CreateInvoice />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="invoices/:id" element={<InvoiceDetail />} />
        <Route path="invoices/:id/edit" element={<CreateInvoice />} />
        <Route path="customers" element={<Customers />} />
        <Route path="items" element={<Items />} />
        <Route path="tax-report" element={<TaxReport />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to={activeBusiness ? '/' : '/select'} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BusinessProvider>
        <I18nProvider>
          <HashRouter>
            <AccentApplier />
            <AppRoutes />
          </HashRouter>
          <ToastStack />
        </I18nProvider>
      </BusinessProvider>
    </ThemeProvider>
  )
}
