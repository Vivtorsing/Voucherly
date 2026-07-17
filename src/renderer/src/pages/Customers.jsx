import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import SearchInput from '../components/SearchInput'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import CustomerForm from '../components/CustomerForm'
import { IconPlus, IconUsers, IconEdit, IconTrash, IconFilePlus } from '../components/Icons'

const EMPTY = { name: '', email: '', phone: '', address: '', notes: '' }

export default function Customers() {
  const { activeBusiness, pushToast } = useBusiness()
  const { t } = useI18n()
  const navigate = useNavigate()

  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 200)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [formValue, setFormValue] = useState(EMPTY)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteInvoiceCount, setDeleteInvoiceCount] = useState(0)

  const load = useCallback(async () => {
    if(!activeBusiness) return
    setLoading(true)
    const list = await window.api.customers.list(activeBusiness.id, { search: debouncedSearch })
    setCustomers(list)
    setLoading(false)
  }, [activeBusiness, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setFormValue(EMPTY)
    setModalOpen(true)
  }

  const openEdit = (customer) => {
    setEditing(customer)
    setFormValue(customer)
    setModalOpen(true)
  }

  const handleSave = async () => {
    if(!formValue.name?.trim()) return
    if(editing) {
      await window.api.customers.update(activeBusiness.id, editing.id, formValue)
      pushToast(t('customers.updated'), 'success')
    } else {
      await window.api.customers.create(activeBusiness.id, formValue)
      pushToast(t('customers.created'), 'success')
    }
    setModalOpen(false)
    load()
  }

  const handleDelete = async () => {
    await window.api.customers.delete(activeBusiness.id, deleteTarget.id)
    pushToast(t('customers.deleted'), 'success')
    setDeleteTarget(null)
    load()
  }

  const openDeleteConfirm = async (customer) => {
    const count = await window.api.customers.invoiceCount(activeBusiness.id, customer.id)
    setDeleteInvoiceCount(count)
    setDeleteTarget(customer)
  }

  const handleCreateInvoiceFor = (customer) => {
    navigate('/create', { state: { prefillCustomerId: customer.id } })
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 26 }}>{t('customers.title')}</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          <IconPlus size={16} />
          {t('customers.new')}
        </button>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder={t('customers.searchPlaceholder')} />

      <div style={{ marginTop: 20 }}>
        {loading ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 64, borderRadius: 'var(--radius-md)' }} />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <IconUsers size={26} />
            </div>
            <h3 style={{ fontSize: 16 }}>{t('customers.empty')}</h3>
            <p style={{ fontSize: 13.5 }}>{t('customers.emptySubtitle')}</p>
            <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: 8 }}>
              <IconPlus size={16} />
              {t('customers.new')}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {customers.map((c) => (
              <div
                key={c.id}
                className="card card-hover"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: 'var(--color-sky-soft)',
                      color: 'var(--color-sky)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 14,
                      flexShrink: 0
                    }}
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--color-ink-faint)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {[c.email, c.phone].filter(Boolean).join(' · ') || t('customers.noContactInfo')}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleCreateInvoiceFor(c)}>
                    <IconFilePlus size={14} />
                    {t('customers.createInvoiceFor')}
                  </button>
                  <button className="btn btn-ghost btn-icon" onClick={() => openEdit(c)} aria-label={t('common.edit')}>
                    <IconEdit size={15} />
                  </button>
                  <button className="btn btn-ghost btn-icon" onClick={() => openDeleteConfirm(c)} aria-label={t('common.delete')}>
                    <IconTrash size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? t('common.edit') : t('customers.new')}>
        <CustomerForm value={formValue} onChange={setFormValue} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
            {t('common.cancel')}
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!formValue.name?.trim()}>
            {t('common.save')}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('customers.deleteConfirmTitle', { name: deleteTarget?.name })}
        message={
          deleteInvoiceCount > 0
            ? t('customers.deleteMessageWithInvoices', { count: deleteInvoiceCount })
            : t('customers.deleteMessage')
        }
      />
    </div>
  )
}
