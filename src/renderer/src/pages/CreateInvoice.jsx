import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { formatMoney, todayIso, addDaysIso } from '../lib/format'
import { useLogoDataUrl } from '../hooks/useLogoDataUrl'
import Combobox from '../components/Combobox'
import LineItemRow from '../components/LineItemRow'
import InvoicePreviewPanel from '../components/InvoicePreviewPanel'
import DatePicker from '../components/DatePicker'
import { IconPlus } from '../components/Icons'

function emptyLine() {
  return {
    localId: crypto.randomUUID(),
    item_id: null,
    name: '',
    description: '',
    price: 0,
    quantity: 1,
    taxable: true,
    tax_rate: 0
  }
}

export default function CreateInvoice() {
  const { activeBusiness, settings, pushToast } = useBusiness()
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()

  const editInvoiceId = params.id || null
  const duplicateFromId = location.state?.duplicateFromId || null
  const prefillCustomerId = location.state?.prefillCustomerId || null

  const symbol = settings?.currency_symbol || '$'
  const logoDataUrl = useLogoDataUrl(activeBusiness?.id, settings?.logo_path)

  const [customers, setCustomers] = useState([])
  const [items, setItems] = useState([])
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [customer, setCustomer] = useState(null)
  const [status, setStatus] = useState('draft')
  const [issueDate, setIssueDate] = useState(todayIso())
  const [dueDate, setDueDate] = useState(addDaysIso(todayIso(), 14))
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState([emptyLine()])
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  //load customers and items
  useEffect(() => {
    if(!activeBusiness) return
    window.api.customers.list(activeBusiness.id, {}).then(setCustomers)
    window.api.items.list(activeBusiness.id, {}).then(setItems)
  }, [activeBusiness])

  //load existing invoices
  useEffect(() => {
    if(!activeBusiness) return
    let cancelled = false

    async function load() {
      if(editInvoiceId) {
        const inv = await window.api.invoices.get(activeBusiness.id, editInvoiceId)
        if(cancelled || !inv) return
        setInvoiceNumber(inv.invoice_number)
        setCustomer(inv.customer_id ? { id: inv.customer_id, ...inv.customerSnapshot } : null)
        setStatus(inv.status)
        setIssueDate(inv.issue_date)
        setDueDate(inv.due_date || '')
        setNotes(inv.notes || '')
        setLines(
          inv.lineItems.length
            ? inv.lineItems.map((li) => ({ localId: crypto.randomUUID(), ...li, taxable: !!li.taxable }))
            : [emptyLine()]
        )
      } else if(duplicateFromId) {
        const dup = await window.api.invoices.duplicate(activeBusiness.id, duplicateFromId)
        if(cancelled || !dup) return
        navigate(`/invoices/${dup.id}/edit`, { replace: true })
        return
      } else {
        const num = await window.api.invoices.nextNumber(activeBusiness.id)
        if(cancelled) return
        setInvoiceNumber(num)
        if(prefillCustomerId) {
          const c = await window.api.customers.get(activeBusiness.id, prefillCustomerId)
          if(!cancelled && c) setCustomer(c)
        }
      }
      if(!cancelled) setLoaded(true)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [activeBusiness, editInvoiceId, duplicateFromId])

  const handleSelectCustomer = (c) => setCustomer(c)

  const handleAddLine = () => setLines((prev) => [...prev, emptyLine()])

  const handleAddItemLine = (item) => {
    setLines((prev) => [
      ...prev,
      {
        localId: crypto.randomUUID(),
        item_id: item.id,
        name: item.name,
        description: item.description || '',
        price: item.price,
        quantity: 1,
        taxable: !!item.taxable,
        tax_rate: item.tax_rate ?? settings?.default_tax_rate ?? 0
      }
    ])
  }

  const handleLineChange = (localId, updated) => {
    setLines((prev) => prev.map((l) => (l.localId === localId ? updated : l)))
  }

  const handleRemoveLine = (localId) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.localId !== localId) : prev))
  }

  const totals = useMemo(() => {
    let subtotal = 0
    let tax = 0
    for(const l of lines) {
      const lineSub = (Number(l.price) || 0) * (Number(l.quantity) || 0)
      subtotal += lineSub
      if(l.taxable) tax += lineSub * ((Number(l.tax_rate) || 0) / 100)
    }
    return { subtotal, tax, total: subtotal + tax }
  }, [lines])

  const buildPayload = useCallback(
    (overrideStatus) => ({
      invoice_number: invoiceNumber,
      customer_id: customer?.id || null,
      customerSnapshot: customer || {},
      status: overrideStatus || status,
      issue_date: issueDate,
      due_date: dueDate || null,
      notes,
      lineItems: lines
        .filter((l) => l.name.trim())
        .map((l) => ({
          item_id: l.item_id,
          name: l.name,
          description: l.description,
          price: Number(l.price) || 0,
          quantity: Number(l.quantity) || 0,
          taxable: !!l.taxable,
          tax_rate: Number(l.tax_rate) || 0
        }))
    }),
    [invoiceNumber, customer, status, issueDate, dueDate, notes, lines]
  )

  const handleSave = async (overrideStatus) => {
    if(lines.every((l) => !l.name.trim())) {
      pushToast(t('invoice.addLeastOneLine'), 'error')
      return
    }
    setSaving(true)
    try {
      const payload = buildPayload(overrideStatus)
      let result
      if(editInvoiceId) {
        result = await window.api.invoices.update(activeBusiness.id, editInvoiceId, payload)
        pushToast(t('invoice.updated'), 'success')
      } else {
        result = await window.api.invoices.create(activeBusiness.id, payload)
        pushToast(t('invoice.created'), 'success')
      }
      navigate(`/invoices/${result.id}`)
    } finally {
      setSaving(false)
    }
  }

  const draftForPreview = useMemo(() => {
    const lineItems = lines
      .filter((l) => l.name.trim())
      .map((l) => {
        const price = Number(l.price) || 0
        const quantity = Number(l.quantity) || 0
        const taxRate = Number(l.tax_rate) || 0
        const lineTotal = Math.round(price * quantity * 100) / 100
        return {
          name: l.name,
          description: l.description,
          price,
          quantity,
          taxable: !!l.taxable,
          tax_rate: taxRate,
          line_total: lineTotal
        }
      })
    return {
      invoice_number: invoiceNumber || 'DRAFT',
      status,
      issue_date: issueDate,
      due_date: dueDate || null,
      notes,
      customerSnapshot: customer || {},
      lineItems,
      subtotal: Math.round(totals.subtotal * 100) / 100,
      tax_total: Math.round(totals.tax * 100) / 100,
      total: Math.round(totals.total * 100) / 100
    }
  }, [invoiceNumber, status, issueDate, dueDate, notes, customer, lines, totals])

  if(!loaded) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="skeleton" style={{ height: 60, borderRadius: 'var(--radius-lg)' }} />
        <div className="skeleton" style={{ height: 300, borderRadius: 'var(--radius-lg)' }} />
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26 }}>{editInvoiceId ? t('invoice.editTitle', { number: invoiceNumber }) : t('invoice.new')}</h1>
          <p style={{ color: 'var(--color-ink-faint)', fontSize: 13, fontFamily: 'var(--font-mono)', marginTop: 2 }}>
            {invoiceNumber}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            {t('common.cancel')}
          </button>
          {status !== 'draft' || editInvoiceId ? (
            <button className="btn btn-secondary" onClick={() => handleSave('draft')} disabled={saving}>
              {t('invoice.saveAsDraft')}
            </button>
          ) : null}
          <button className="btn btn-primary" onClick={() => handleSave(status === 'draft' ? 'pending' : status)} disabled={saving}>
            {saving ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 24, alignItems: 'start' }}>
        <div className="card" style={{ padding: 28 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div className="field">
              <label className="field-label">{t('invoice.billTo')}</label>
              <Combobox
                items={customers}
                value={customer}
                onSelect={handleSelectCustomer}
                getLabel={(c) => c.name}
                getSubLabel={(c) => c.email || c.phone || ''}
                placeholder={t('invoice.selectCustomer')}
                renderEmpty={() => <span>{t('invoice.noCustomersYet')}</span>}
              />
              {customer && (
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    className="input"
                    value={customer.address || ''}
                    onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                    placeholder={t('invoice.customerAddressPlaceholder')}
                    style={{ fontSize: 12.5 }}
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      value={customer.email || ''}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      placeholder={t('invoice.customerEmailPlaceholder')}
                      style={{ fontSize: 12.5 }}
                    />
                    <input
                      className="input"
                      value={customer.phone || ''}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      placeholder={t('invoice.customerPhonePlaceholder')}
                      style={{ fontSize: 12.5 }}
                    />
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--color-ink-faint)' }}>
                    {t('invoice.editNoteOnly')}
                  </p>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="field">
                <label className="field-label">{t('invoice.issueDate')}</label>
                <DatePicker value={issueDate} onChange={setIssueDate} />
              </div>
              <div className="field">
                <label className="field-label">{t('invoice.dueDate')}</label>
                <DatePicker value={dueDate} onChange={setDueDate} clearable />
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="field-label" style={{ marginBottom: 8, display: 'block' }}>
              {t('invoice.quickAddItem')}
            </label>
            <Combobox
              items={items}
              value={null}
              onSelect={handleAddItemLine}
              getLabel={(i) => i.name}
              getSubLabel={(i) => formatMoney(i.price, symbol)}
              placeholder={t('invoice.searchItemsPlaceholder')}
              renderEmpty={() => <span>{t('invoice.noItemsYet')}</span>}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 0.8fr 1.4fr 1fr 1.4fr 0.5fr',
              gap: 10,
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--color-ink-faint)',
              textTransform: 'uppercase',
              letterSpacing: 0.3,
              paddingBottom: 8,
              borderBottom: '2px solid var(--color-border)'
            }}
          >
            <div>{t('invoice.lineItem.item')}</div>
            <div style={{ textAlign: 'center' }}>{t('invoice.lineItem.qty')}</div>
            <div>{t('invoice.lineItem.price')}</div>
            <div style={{ textAlign: 'center' }}>{t('invoice.lineItem.tax')}</div>
            <div style={{ textAlign: 'right' }}>{t('invoice.lineItem.amount')}</div>
            <div />
          </div>
          {lines.map((line) => (
            <LineItemRow
              key={line.localId}
              line={line}
              currencySymbol={symbol}
              onChange={(updated) => handleLineChange(line.localId, updated)}
              onRemove={() => handleRemoveLine(line.localId)}
            />
          ))}
          <button className="btn btn-ghost btn-sm" onClick={handleAddLine} style={{ marginTop: 14 }}>
            <IconPlus size={14} />
            {t('invoice.addItem')}
          </button>

          <div className="field" style={{ marginTop: 24 }}>
            <label className="field-label">{t('common.notes')}</label>
            <textarea
              className="textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('invoice.notesPlaceholder')}
            />
          </div>

          <div
            style={{
              marginTop: 24,
              paddingTop: 20,
              borderTop: '1px solid var(--color-border-soft)',
              display: 'flex',
              justifyContent: 'flex-end'
            }}
          >
            <div style={{ width: 240, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--color-ink-soft)' }}>
                <span>{t('common.subtotal')}</span>
                <span>{formatMoney(totals.subtotal, symbol)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--color-ink-soft)' }}>
                <span>{t('common.tax')}</span>
                <span>{formatMoney(totals.tax, symbol)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  paddingTop: 8,
                  borderTop: '1px solid var(--color-border-soft)',
                  color: 'var(--color-terracotta-deep)'
                }}
              >
                <span>{t('common.total')}</span>
                <span>{formatMoney(totals.total, symbol)}</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ position: 'sticky', top: 0, height: 'calc(100vh - 120px)' }}>
          <InvoicePreviewPanel
            businessId={activeBusiness?.id}
            invoice={draftForPreview}
            business={settings}
            logoDataUrl={logoDataUrl}
          />
        </div>
      </div>
    </div>
  )
}