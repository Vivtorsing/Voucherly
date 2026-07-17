import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { formatMoney, formatDate, STATUS_OPTIONS } from '../lib/format'
import { useLogoDataUrl } from '../hooks/useLogoDataUrl'
import { buildInvoiceHtml } from '../lib/invoiceTemplate'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { IconChevronLeft, IconEdit, IconCopy, IconDownload, IconTrash } from '../components/Icons'

export default function InvoiceDetail() {
  const { activeBusiness, settings, pushToast } = useBusiness()
  const { t, locale } = useI18n()
  const navigate = useNavigate()
  const { id } = useParams()
  const symbol = settings?.currency_symbol || '$'
  const logoDataUrl = useLogoDataUrl(activeBusiness?.id, settings?.logo_path)

  const [invoice, setInvoice] = useState(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const load = async () => {
    const inv = await window.api.invoices.get(activeBusiness.id, id)
    setInvoice(inv)
  }

  useEffect(() => {
    if(activeBusiness) load()
  }, [activeBusiness, id])

  const previewHtml = useMemo(() => {
    if(!invoice || !settings) return null
    return buildInvoiceHtml({ invoice, business: settings, logoDataUrl, locale: locale.strings })
  }, [invoice, settings, logoDataUrl, locale])

  const handleDuplicate = async () => {
    const dup = await window.api.invoices.duplicate(activeBusiness.id, id)
    pushToast(t('invoice.duplicatedAs', { number: dup.invoice_number }), 'success')
    navigate(`/invoices/${dup.id}/edit`)
  }

  const handleSetStatus = async (status) => {
    await window.api.invoices.setStatus(activeBusiness.id, id, status)
    pushToast(t('invoice.statusChanged', { status: t(`status.${status}`) }), 'success')
    load()
  }

  const handleDownload = async () => {
    if(!previewHtml) return
    setDownloading(true)
    try {
      const path = await window.api.pdf.saveHtmlAsPdf(previewHtml, `${invoice.invoice_number}.pdf`)
      if(path) pushToast(t('invoice.pdfSaved'), 'success')
    } finally {
      setDownloading(false)
    }
  }

  const handleDelete = async () => {
    await window.api.invoices.delete(activeBusiness.id, id)
    pushToast(t('invoice.deleted'), 'success')
    navigate('/invoices')
  }

  if(!invoice) {
    return <div className="skeleton" style={{ height: 500, borderRadius: 'var(--radius-lg)' }} />
  }

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate('/invoices')} style={{ marginBottom: 16 }}>
        <IconChevronLeft size={15} />
        {t('common.back')}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <h1 style={{ fontSize: 26, fontFamily: 'var(--font-mono)' }}>{invoice.invoice_number}</h1>
          <StatusBadge status={invoice.status} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/invoices/${id}/edit`)}>
            <IconEdit size={15} />
            {t('common.edit')}
          </button>
          <button className="btn btn-secondary" onClick={handleDuplicate}>
            <IconCopy size={15} />
            {t('common.duplicate')}
          </button>
          <button className="btn btn-primary" onClick={handleDownload} disabled={downloading}>
            <IconDownload size={15} />
            {downloading ? t('common.loading') : t('invoice.downloadPdf')}
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => setDeleteOpen(true)} aria-label={t('common.delete')}>
            <IconTrash size={15} />
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 24 }}>
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                onClick={() => handleSetStatus(s)}
                className={`btn btn-sm ${invoice.status === s ? 'btn-primary' : 'btn-secondary'}`}
              >
                {t(`status.${s}`)}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13.5 }}>
            <Row label={t('invoice.billTo')} value={invoice.customerSnapshot?.name || '—'} />
            <Row label={t('invoice.issueDate')} value={formatDate(invoice.issue_date, settings?.date_format)} />
            <Row label={t('invoice.dueDate')} value={invoice.due_date ? formatDate(invoice.due_date, settings?.date_format) : '—'} />
            <Row label={t('common.subtotal')} value={formatMoney(invoice.subtotal, symbol)} />
            <Row label={t('common.tax')} value={formatMoney(invoice.tax_total, symbol)} />
            <div style={{ borderTop: '1px solid var(--color-border-soft)', paddingTop: 12 }}>
              <Row label={t('common.total')} value={formatMoney(invoice.total, symbol)} big />
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            <div className="field-label" style={{ marginBottom: 10 }}>
              {t('invoiceDetail.lineItems')}
            </div>
            {invoice.lineItems.map((li) => (
              <div
                key={li.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: '1px solid var(--color-border-soft)',
                  fontSize: 13
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{li.name}</div>
                  {li.description && <div style={{ fontSize: 11.5, color: 'var(--color-ink-faint)' }}>{li.description}</div>}
                  <div style={{ fontSize: 11.5, color: 'var(--color-ink-faint)' }}>
                    {li.quantity} × {formatMoney(li.price, symbol)}
                  </div>
                </div>
                <div style={{ fontWeight: 700 }}>{formatMoney(li.line_total, symbol)}</div>
              </div>
            ))}
          </div>

          {invoice.notes && (
            <div style={{ marginTop: 20 }}>
              <div className="field-label" style={{ marginBottom: 6 }}>
                {t('common.notes')}
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--color-ink-soft)', fontStyle: 'italic' }}>{invoice.notes}</p>
            </div>
          )}
        </div>

        <div
          style={{
            height: 'calc(100vh - 200px)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            border: '1px solid var(--color-border-soft)'
          }}
        >
          {previewHtml ? (
            <iframe
              title={t('invoice.previewIframeTitle')}
              srcDoc={previewHtml}
              style={{ width: '100%', height: '100%', border: 'none', background: 'white' }}
            />
          ) : (
            <div className="skeleton" style={{ width: '100%', height: '100%' }} />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title={t('invoice.deleteConfirmTitle', { number: invoice.invoice_number })}
        message={t('invoice.deleteConfirmMessage')}
      />
    </div>
  )
}

function Row({ label, value, big }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ color: 'var(--color-ink-soft)' }}>{label}</span>
      <span
        style={{
          fontWeight: 700,
          fontSize: big ? 17 : 13.5,
          fontFamily: big ? 'var(--font-display)' : 'inherit',
          color: big ? 'var(--color-terracotta-deep)' : 'var(--color-ink)'
        }}
      >
        {value}
      </span>
    </div>
  )
}
