import { NavLink, useNavigate } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { useTheme } from '../context/ThemeContext'
import { IconHome, IconFilePlus, IconReceipt, IconUsers, IconBox, IconSettings, IconLogOut, IconSun, IconMoon } from './Icons'

const NAV_ITEMS = [
  { to: '/', icon: IconHome, label: 'nav.dashboard', end: true },
  { to: '/create', icon: IconFilePlus, label: 'nav.createInvoice' },
  { to: '/invoices', icon: IconReceipt, label: 'nav.invoices' },
  { to: '/customers', icon: IconUsers, label: 'nav.customers' },
  { to: '/items', icon: IconBox, label: 'nav.items' },
  { to: '/tax-report', icon: IconReceipt, label: 'nav.taxReport' },
  { to: '/settings', icon: IconSettings, label: 'nav.settings' }
]

export default function Sidebar() {
  const { activeBusiness, setActiveBusiness } = useBusiness()
  const { t } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const handleSwitch = () => {
    setActiveBusiness(null)
    navigate('/select')
  }

  return (
    <aside
      style={{
        width: 230,
        flexShrink: 0,
        background: 'var(--color-paper-raised)',
        borderRight: '1px solid var(--color-border-soft)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}
    >
      <div style={{ padding: '32px 20px 16px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, color: 'var(--color-ink)' }}>
            {activeBusiness?.name || 'Invoice App'}
          </div>
          <button
            onClick={handleSwitch}
            className="btn btn-ghost btn-sm"
            style={{ padding: '4px 0', marginTop: 2, color: 'var(--color-ink-faint)', fontSize: 11.5 }}
          >
            {t('nav.switchBusiness')}
          </button>
        </div>
        <button
          onClick={toggleTheme}
          className="btn btn-ghost btn-icon"
          aria-label={t('appearance.toggleTheme')}
          style={{ marginTop: 2 }}
        >
          {theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
        </button>
      </div>

      <nav style={{ flex: 1, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
          >
            <Icon size={17} />
            {t(label)}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: 16, borderTop: '1px solid var(--color-border-soft)' }}>
        <button onClick={handleSwitch} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', gap: 11 }}>
          <IconLogOut size={17} />
          {t('nav.switchBusiness')}
        </button>
      </div>
    </aside>
  )
}
