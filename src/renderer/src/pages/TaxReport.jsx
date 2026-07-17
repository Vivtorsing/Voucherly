import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { formatMoney, formatDate, todayIso } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import DatePicker from '../components/DatePicker'
import Select from '../components/Select'

function firstDayOfYear() {
  const d = new Date()
  return `${d.getFullYear()}-01-01`
}

function firstDayOfQuarter() {
  const d = new Date()
  const q = Math.floor(d.getMonth() / 3)
  const m = String(q * 3 + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}-01`
}

export default function TaxReport() {
  const { activeBusiness, settings } = useBusiness()
  const { t } = useI18n()
  const navigate = useNavigate()
  const symbol = settings?.currency_symbol || '$'

  const PRESETS = [
    { labelKey: 'taxReport.presetYear', getFrom: firstDayOfYear },
    { labelKey: 'taxReport.presetQuarter', getFrom: firstDayOfQuarter },
    { labelKey: 'taxReport.presetLast30', getFrom: () => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10) },
    { labelKey: 'taxReport.presetAllTime', getFrom: () => '2000-01-01' }
  ]

  const TABLE_HEADERS = [
    { key: 'invoice.numberShort', align: 'left' },
    { key: 'common.customer', align: 'left' },
    { key: 'common.date', align: 'left' },
    { key: 'common.status', align: 'left' },
    { key: 'common.subtotal', align: 'right' },
    { key: 'common.tax', align: 'right' },
    { key: 'common.total', align: 'right' }
  ]

  const [customers, setCustomers] = useState([])
  const [dateFrom, setDateFrom] = useState(firstDayOfYear())
  const [dateTo, setDateTo] = useState(todayIso())
  const [customerId, setCustomerId] = useState('')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if(!activeBusiness) return
    window.api.customers.list(activeBusiness.id, {}).then(setCustomers)
  }, [activeBusiness])

  const load = useCallback(async () => {
    if(!activeBusiness) return
    setLoading(true)
    const result = await window.api.analytics.taxReport(activeBusiness.id, {
      dateFrom,
      dateTo,
      customerId: customerId || null
    })
    setReport(result)
    setLoading(false)
  }, [activeBusiness, dateFrom, dateTo, customerId])

  useEffect(() => {
    load()
  }, [load])

  const handlePreset = (preset) => {
    setDateFrom(preset.getFrom())
    setDateTo(todayIso())
  }

  const customerOptions = useMemo(
    () => [{ value: '', label: t('taxReport.allCustomers') }, ...customers.map((c) => ({ value: c.id, label: c.name }))],
    [customers, t]
  )

  return (
    <div>
      <h1 style={{ fontSize: 26, marginBottom: 4 }}>{t('taxReport.title')}</h1>
      <p style={{ color: 'var(--color-ink-soft)', fontSize: 13.5, marginBottom: 24 }}>{t('taxReport.subtitle')}</p>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'end' }}>
          <div className="field" style={{ width: 170 }}>
            <label className="field-label">{t('taxReport.from')}</label>
            <DatePicker value={dateFrom} onChange={setDateFrom} />
          </div>
          <div className="field" style={{ width: 170 }}>
            <label className="field-label">{t('taxReport.to')}</label>
            <DatePicker value={dateTo} onChange={setDateTo} />
          </div>
          <div className="field" style={{ width: 220 }}>
            <label className="field-label">{t('taxReport.customer')}</label>
            <Select value={customerId} onChange={setCustomerId} options={customerOptions} />
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 1 }}>
            {PRESETS.map((p) => (
              <button key={p.labelKey} className="btn btn-secondary btn-sm" onClick={() => handlePreset(p)}>
                {t(p.labelKey)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading || !report ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 90, borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
            <SummaryCard label={t('taxReport.totalInvoiced')} value={formatMoney(report.summary.totalInvoiced, symbol)} accent="terracotta" />
            <SummaryCard label={t('dashboard.paid')} value={formatMoney(report.summary.paidTotal, symbol)} accent="sage" />
            <SummaryCard
              label={t('taxReport.taxCollected')}
              value={formatMoney(report.summary.taxTotal, symbol)}
              accent="gold"
              secondaryLabel={t('taxReport.fromPaidInvoices')}
              secondaryValue={formatMoney(report.summary.taxCollectedPaid, symbol)}
            />
            <SummaryCard label={t('dashboard.pending')} value={formatMoney(report.summary.pendingTotal, symbol)} accent="sky" />
          </div>

          <div className="card" style={{ overflow: 'hidden' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                borderBottom: '1px solid var(--color-border-soft)'
              }}
            >
              <h3 style={{ fontSize: 15 }}>{t('taxReport.invoicesInRange', { count: report.invoices.length })}</h3>
            </div>
            {report.invoices.length === 0 ? (
              <div className="empty-state">
                <p style={{ fontSize: 13.5 }}>{t('common.noResults')}</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border-soft)' }}>
                    {TABLE_HEADERS.map((h) => (
                      <th
                        key={h.key}
                        style={{
                          textAlign: h.align,
                          padding: '10px 16px',
                          fontSize: 11,
                          color: 'var(--color-ink-faint)',
                          fontWeight: 700,
                          textTransform: 'uppercase'
                        }}
                      >
                        {t(h.key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.invoices.map((inv) => (
                    <tr
                      key={inv.id}
                      style={{ borderBottom: '1px solid var(--color-border-soft)', cursor: 'pointer' }}
                      onClick={() => navigate(`/invoices/${inv.id}`)}
                    >
                      <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: 13 }}>{inv.invoice_number}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13 }}>{inv.customer_name || '—'}</td>
                      <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--color-ink-faint)' }}>
                        {formatDate(inv.issue_date, settings?.date_format)}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusBadge status={inv.status} />
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: 13 }}>{formatMoney(inv.subtotal, symbol)}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: 13 }}>{formatMoney(inv.tax_total, symbol)}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: 13, fontWeight: 700 }}>
                        {formatMoney(inv.total, symbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function SummaryCard({ label, value, accent, secondaryLabel, secondaryValue }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: `var(--color-${accent})`, textTransform: 'uppercase', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-display)' }}>{value}</div>
      {secondaryLabel && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 8,
            marginTop: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--color-border-soft)'
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>{secondaryLabel}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-ink-soft)' }}>{secondaryValue}</span>
        </div>
      )}
    </div>
  )
}
