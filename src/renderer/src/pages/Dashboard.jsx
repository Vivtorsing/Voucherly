import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { formatMoney, formatDate } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import { IconUsers, IconBox, IconFilePlus } from '../components/Icons'

const STAT_CARDS = [
  { key: 'paidTotal', label: 'dashboard.paid', color: 'var(--color-sage)', bg: 'var(--color-sage-soft)' },
  { key: 'pendingTotal', label: 'dashboard.pending', color: 'var(--color-gold)', bg: 'var(--color-gold-soft)' },
  { key: 'draftTotal', label: 'dashboard.draft', color: 'var(--color-ink-soft)', bg: '#ece9f0' },
  { key: 'lossTotal', label: 'dashboard.loss', color: 'var(--color-berry)', bg: 'var(--color-berry-soft)' }
]

export default function Dashboard() {
  const { activeBusiness, settings } = useBusiness()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [data, setData] = useState(null)

  useEffect(() => {
    if(!activeBusiness) return
    window.api.analytics.dashboard(activeBusiness.id).then(setData)
  }, [activeBusiness])

  const symbol = settings?.currency_symbol || '$'

  if(!data) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton" style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />
        ))}
      </div>
    )
  }

  const chartData = data.monthly.map((m) => ({
    month: m.month.slice(5) + '/' + m.month.slice(2, 4),
    paid: m.paid,
    pending: m.pending
  }))

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>{t('dashboard.title')}</h1>
          <p style={{ color: 'var(--color-ink-soft)', marginTop: 4 }}>
            {t('dashboard.subtitle', { name: settings?.name || t('dashboard.yourBusinessFallback') })}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/create')}>
          <IconFilePlus size={16} />
          {t('nav.createInvoice')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
        {STAT_CARDS.map((card) => (
          <div key={card.key} className="card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'inline-flex',
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.4,
                color: card.color,
                background: card.bg,
                padding: '3px 10px',
                borderRadius: 'var(--radius-full)',
                marginBottom: 12
              }}
            >
              {t(card.label)}
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              {formatMoney(data.totals[card.key], symbol)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--color-ink-faint)', marginTop: 4 }}>
              {t('dashboard.invoicesCount', { count: data.totals[card.key.replace('Total', 'Count')] })}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 15, marginBottom: 18 }}>{t('dashboard.revenueOverTime')}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="paidGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5d8266" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#5d8266" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pendingGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c89b3c" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#c89b3c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0ebe1" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#a8a3b3' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#a8a3b3' }} axisLine={false} tickLine={false} width={45} />
              <Tooltip
                formatter={(v) => formatMoney(v, symbol)}
                contentStyle={{ borderRadius: 10, border: '1px solid #e8e2d6', fontSize: 12.5, color: 'black' }}
              />
              <Area type="monotone" dataKey="paid" stroke="#5d8266" strokeWidth={2} fill="url(#paidGradient)" />
              <Area type="monotone" dataKey="pending" stroke="#c89b3c" strokeWidth={2} fill="url(#pendingGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            className="card card-hover"
            style={{ padding: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14 }}
            onClick={() => navigate('/customers')}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'var(--color-sky-soft)',
                color: 'var(--color-sky)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconUsers size={20} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-display)' }}>{data.customerCount}</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-ink-soft)' }}>{t('dashboard.totalCustomers')}</div>
            </div>
          </div>
          <div
            className="card card-hover"
            style={{ padding: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14 }}
            onClick={() => navigate('/items')}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'var(--color-gold-soft)',
                color: 'var(--color-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconBox size={20} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-display)' }}>{data.itemCount}</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-ink-soft)' }}>{t('dashboard.totalItems')}</div>
            </div>
          </div>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontSize: 12.5, color: 'var(--color-ink-soft)', marginBottom: 6 }}>
              {t('dashboard.taxCollected')}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--color-terracotta-deep)' }}>
              {formatMoney(data.totals.taxTotal, symbol)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--color-ink-faint)', marginTop: 4 }}>
              {t('dashboard.fromPaidInvoices', { amount: formatMoney(data.totals.taxCollectedPaid, symbol) })}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ fontSize: 15, marginBottom: 16 }}>{t('dashboard.recentInvoices')}</h3>
        {data.recentInvoices.length === 0 ? (
          <p style={{ color: 'var(--color-ink-faint)', fontSize: 13.5 }}>{t('invoice.empty')}</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {data.recentInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  style={{ cursor: 'pointer', borderBottom: '1px solid var(--color-border-soft)' }}
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                >
                  <td style={{ padding: '12px 8px', fontWeight: 600, fontSize: 13.5, fontFamily: 'var(--font-mono)' }}>
                    {inv.invoice_number}
                  </td>
                  <td style={{ padding: '12px 8px', fontSize: 13.5 }}>{inv.customer_name || '—'}</td>
                  <td style={{ padding: '12px 8px', fontSize: 12.5, color: 'var(--color-ink-faint)' }}>
                    {formatDate(inv.issue_date, settings?.date_format)}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <StatusBadge status={inv.status} />
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 700, fontSize: 13.5 }}>
                    {formatMoney(inv.total, symbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
