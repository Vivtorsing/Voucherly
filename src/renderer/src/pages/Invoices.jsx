import { useEffect, useState, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { formatMoney, formatDate, STATUS_OPTIONS } from '../lib/format'
import SearchInput from '../components/SearchInput'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import Select from '../components/Select'
import { IconReceipt, IconChevronDown, IconCopy, IconEdit, IconTrash, IconEye, IconFilePlus } from '../components/Icons'

function RowMenu({ invoice, onView, onEdit, onDuplicate, onDelete, onSetStatus, t }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const openMenu = () => {
    const rect = triggerRef.current.getBoundingClientRect()
    setCoords({ top: rect.bottom + 6, right: window.innerWidth - rect.right })
    setOpen(true)
  }

  useEffect(() => {
    if(!open) return
    const handler = (e) => {
      if(triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    const handleScroll = () => setOpen(false)
    document.addEventListener('mousedown', handler)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      document.removeEventListener('mousedown', handler)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [open])

  const menuItemStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    width: '100%',
    padding: '9px 12px',
    fontSize: 13,
    fontWeight: 500,
    borderRadius: 'var(--radius-sm)',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-ink)',
    textAlign: 'left'
  }

  return (
    <>
      <button ref={triggerRef} className="btn btn-secondary btn-sm" onClick={() => (open ? setOpen(false) : openMenu())}>
        {open ? t('common.close') : t('common.actions')}
        <IconChevronDown size={13} />
      </button>
      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            className="popover-panel"
            style={{
              position: 'fixed',
              top: coords.top,
              right: coords.right,
              borderRadius: 'var(--radius-md)',
              width: 190,
              zIndex: 1000,
              overflow: 'hidden',
              padding: 6
            }}
          >
            {[
              { icon: IconEye, label: t('common.view'), onClick: onView },
              { icon: IconEdit, label: t('common.edit'), onClick: onEdit },
              { icon: IconCopy, label: t('common.duplicate'), onClick: onDuplicate }
            ].map(({ icon: Icon, label, onClick }) => (
              <button
                key={label}
                className="menu-item"
                onClick={() => {
                  setOpen(false)
                  onClick()
                }}
                style={menuItemStyle}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
            <div style={{ height: 1, background: 'var(--color-border-soft)', margin: '4px 0' }} />
            {STATUS_OPTIONS.filter((s) => s !== invoice.status).map((s) => (
              <button
                key={s}
                className="menu-item"
                onClick={() => {
                  setOpen(false)
                  onSetStatus(s)
                }}
                style={menuItemStyle}
              >
                {t('invoices.markAs', { status: t(`status.${s}`) })}
              </button>
            ))}
            <div style={{ height: 1, background: 'var(--color-border-soft)', margin: '4px 0' }} />
            <button
              className="menu-item menu-item-danger"
              onClick={() => {
                setOpen(false)
                onDelete()
              }}
              style={{ ...menuItemStyle, color: 'var(--color-berry)' }}
            >
              <IconTrash size={14} />
              {t('common.delete')}
            </button>
          </div>,
          document.body
        )}
    </>
  )
}

export default function Invoices() {
  const { activeBusiness, settings, pushToast } = useBusiness()
  const { t } = useI18n()
  const navigate = useNavigate()
  const symbol = settings?.currency_symbol || '$'

  const SORT_OPTIONS = [
    { value: 'issue_date', label: t('invoices.sortIssueDate') },
    { value: 'invoice_number', label: t('invoices.sortNumber') },
    { value: 'total', label: t('invoices.sortAmount') },
    { value: 'status', label: t('invoices.sortStatus') }
  ]

  const STATUS_FILTER_OPTIONS = [
    { value: '', label: t('invoices.allStatuses') },
    ...STATUS_OPTIONS.map((s) => ({ value: s, label: t(`status.${s}`) }))
  ]

  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 200)
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('issue_date')
  const [sortDir, setSortDir] = useState('desc')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    if(!activeBusiness) return
    setLoading(true)
    const list = await window.api.invoices.list(activeBusiness.id, {
      search: debouncedSearch,
      status: statusFilter || null,
      sortBy,
      sortDir
    })
    setInvoices(list)
    setLoading(false)
  }, [activeBusiness, debouncedSearch, statusFilter, sortBy, sortDir])

  useEffect(() => {
    load()
  }, [load])

  const handleDuplicate = async (id) => {
    const dup = await window.api.invoices.duplicate(activeBusiness.id, id)
    pushToast(t('invoice.duplicatedAs', { number: dup.invoice_number }), 'success')
    navigate(`/invoices/${dup.id}/edit`)
  }

  const handleSetStatus = async (id, status) => {
    await window.api.invoices.setStatus(activeBusiness.id, id, status)
    pushToast(t('invoice.statusChanged', { status: t(`status.${status}`) }), 'success')
    load()
  }

  const handleDelete = async () => {
    await window.api.invoices.delete(activeBusiness.id, deleteTarget.id)
    pushToast(t('invoice.deleted'), 'success')
    setDeleteTarget(null)
    load()
  }

  const TABLE_HEADERS = [
    'invoice.numberShort',
    'common.customer',
    'invoice.issueDate',
    'common.status',
    'common.total'
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 26 }}>{t('nav.invoices')}</h1>
        <button className="btn btn-primary" onClick={() => navigate('/create')}>
          <IconFilePlus size={16} />
          {t('invoice.new')}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <SearchInput value={search} onChange={setSearch} placeholder={t('invoices.searchPlaceholder')} />
        <Select value={statusFilter} onChange={setStatusFilter} options={STATUS_FILTER_OPTIONS} width={150} />
        <Select value={sortBy} onChange={setSortBy} options={SORT_OPTIONS} width={180} />
        <button className="btn btn-secondary btn-sm" onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}>
          {sortDir === 'asc' ? `↑ ${t('invoices.sortAsc')}` : `↓ ${t('invoices.sortDesc')}`}
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gap: 10 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 58, borderRadius: 'var(--radius-md)' }} />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <IconReceipt size={26} />
          </div>
          <h3 style={{ fontSize: 16 }}>{t('invoice.empty')}</h3>
          <p style={{ fontSize: 13.5 }}>{t('invoice.emptySubtitle')}</p>
          <button className="btn btn-primary" onClick={() => navigate('/create')} style={{ marginTop: 8 }}>
            <IconFilePlus size={16} />
            {t('invoice.new')}
          </button>
        </div>
      ) : (
        <div className="card" style={{ borderRadius: 'var(--radius-lg)' }}>
          <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-lg)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border-soft)' }}>
                  {TABLE_HEADERS.map((key) => (
                    <th
                      key={key}
                      style={{
                        textAlign: key === 'common.total' ? 'right' : 'left',
                        padding: '12px 16px',
                        fontSize: 11,
                        textTransform: 'uppercase',
                        color: 'var(--color-ink-faint)',
                        fontWeight: 700,
                        letterSpacing: 0.3
                      }}
                    >
                      {t(key)}
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid var(--color-border-soft)' }}>
                    <td
                      style={{ padding: '14px 16px', fontWeight: 600, fontSize: 13.5, fontFamily: 'var(--font-mono)', cursor: 'pointer' }}
                      onClick={() => navigate(`/invoices/${inv.id}`)}
                    >
                      {inv.invoice_number}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13.5, cursor: 'pointer' }} onClick={() => navigate(`/invoices/${inv.id}`)}>
                      {inv.customer_name || '—'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 12.5, color: 'var(--color-ink-faint)' }}>
                      {formatDate(inv.issue_date, settings?.date_format)}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <StatusBadge status={inv.status} />
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 700, fontSize: 13.5 }}>
                      {formatMoney(inv.total, symbol)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <RowMenu
                        invoice={inv}
                        t={t}
                        onView={() => navigate(`/invoices/${inv.id}`)}
                        onEdit={() => navigate(`/invoices/${inv.id}/edit`)}
                        onDuplicate={() => handleDuplicate(inv.id)}
                        onSetStatus={(s) => handleSetStatus(inv.id, s)}
                        onDelete={() => setDeleteTarget(inv)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('invoice.deleteConfirmTitle', { number: deleteTarget?.invoice_number })}
        message={t('invoice.deleteConfirmMessage')}
      />
    </div>
  )
}
