import { useMemo } from 'react'
import { buildInvoiceHtml } from '../lib/invoiceTemplate'
import { useI18n } from '../context/I18nContext'

//render the invoice
export default function InvoicePreviewPanel({ businessId, invoice, business, logoDataUrl }) {
  const { locale, t } = useI18n()

  const html = useMemo(() => {
    if(!invoice || !business) return null
    return buildInvoiceHtml({ invoice, business, logoDataUrl, locale: locale.strings })
  }, [invoice, business, logoDataUrl, locale])

  return (
    <div
      style={{
        position: 'relative',
        height: '100%',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: '1px solid var(--color-border-soft)',
        background: '#f4f1ea'
      }}
    >
      {html ? (
        <iframe title={t('invoice.previewIframeTitle')} srcDoc={html} style={{ width: '100%', height: '100%', border: 'none', background: 'white' }} />
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'var(--color-ink-faint)',
            fontSize: 13
          }}
        >
          {t('invoice.previewPlaceholder')}
        </div>
      )}
    </div>
  )
}
