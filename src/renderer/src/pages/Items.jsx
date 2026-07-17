import { useEffect, useState, useCallback } from 'react'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { formatMoney } from '../lib/format'
import SearchInput from '../components/SearchInput'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import ItemForm from '../components/ItemForm'
import { IconPlus, IconBox, IconEdit, IconTrash } from '../components/Icons'

const EMPTY = { name: '', description: '', price: '', taxable: true, tax_rate: '' }

export default function Items() {
  const { activeBusiness, settings, pushToast } = useBusiness()
  const { t } = useI18n()
  const symbol = settings?.currency_symbol || '$'

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 200)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [formValue, setFormValue] = useState(EMPTY)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    if(!activeBusiness) return
    setLoading(true)
    const list = await window.api.items.list(activeBusiness.id, { search: debouncedSearch })
    setItems(list)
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

  const openEdit = (item) => {
    setEditing(item)
    setFormValue({ ...item, taxable: !!item.taxable })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if(!formValue.name?.trim()) return
    const payload = {
      ...formValue,
      tax_rate: formValue.tax_rate === '' ? null : Number(formValue.tax_rate)
    }
    if(editing) {
      await window.api.items.update(activeBusiness.id, editing.id, payload)
      pushToast(t('items.updated'), 'success')
    } else {
      await window.api.items.create(activeBusiness.id, payload)
      pushToast(t('items.created'), 'success')
    }
    setModalOpen(false)
    load()
  }

  const handleDelete = async () => {
    await window.api.items.delete(activeBusiness.id, deleteTarget.id)
    pushToast(t('items.deleted'), 'success')
    setDeleteTarget(null)
    load()
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 26 }}>{t('items.title')}</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          <IconPlus size={16} />
          {t('items.new')}
        </button>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder={t('items.searchPlaceholder')} />

      <div style={{ marginTop: 20 }}>
        {loading ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 64, borderRadius: 'var(--radius-md)' }} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <IconBox size={26} />
            </div>
            <h3 style={{ fontSize: 16 }}>{t('items.empty')}</h3>
            <p style={{ fontSize: 13.5 }}>{t('items.emptySubtitle')}</p>
            <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: 8 }}>
              <IconPlus size={16} />
              {t('items.new')}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {items.map((item) => (
              <div
                key={item.id}
                className="card card-hover"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</span>
                    {!!item.taxable && (
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: 'var(--color-sky)',
                          background: 'var(--color-sky-soft)',
                          padding: '2px 7px',
                          borderRadius: 'var(--radius-full)'
                        }}
                      >
                        {t('items.taxable')}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <div
                      style={{
                        fontSize: 12.5,
                        color: 'var(--color-ink-faint)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: 420
                      }}
                    >
                      {item.description}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexShrink: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, fontFamily: 'var(--font-mono)' }}>
                    {formatMoney(item.price, symbol)}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-icon" onClick={() => openEdit(item)} aria-label={t('common.edit')}>
                      <IconEdit size={15} />
                    </button>
                    <button className="btn btn-ghost btn-icon" onClick={() => setDeleteTarget(item)} aria-label={t('common.delete')}>
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? t('common.edit') : t('items.new')}>
        <ItemForm value={formValue} onChange={setFormValue} currencySymbol={symbol} />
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
        title={t('items.deleteConfirmTitle', { name: deleteTarget?.name })}
        message={t('items.deleteMessage')}
      />
    </div>
  )
}
