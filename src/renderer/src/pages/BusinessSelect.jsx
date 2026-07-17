import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useTheme } from '../context/ThemeContext'
import { useI18n } from '../context/I18nContext'
import { deriveAccentShades, DEFAULT_ACCENT } from '../lib/colorUtils'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { IconPlus, IconTrash, IconEdit, IconSun, IconMoon } from '../components/Icons'
import appIcon from '../../../../resources/icon.png'

function BusinessCard({ business, theme, onOpen, onRename, onDelete, t }) {
  const shades = deriveAccentShades(business.accentColor || DEFAULT_ACCENT, theme)

  return (
    <div className="card card-hover" style={{ padding: 22, cursor: 'pointer', position: 'relative' }} onClick={() => onOpen(business)}>
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          background: business.logoDataUrl ? 'transparent' : shades.soft,
          color: shades.deep,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: 18,
          overflow: 'hidden'
        }}
      >
        {business.logoDataUrl ? (
          <img src={business.logoDataUrl} alt={business.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        ) : (
          business.name.charAt(0).toUpperCase()
        )}
      </div>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{business.name}</div>
      <div style={{ fontSize: 12, color: 'var(--color-ink-faint)' }}>
        {t('business.createdOn', { date: new Date(business.createdAt).toLocaleDateString() })}
      </div>
      <div style={{ position: 'absolute', top: 14, right: 14, display: 'flex', gap: 4 }}>
        <button
          className="btn btn-ghost btn-icon"
          onClick={(e) => {
            e.stopPropagation()
            onRename(business)
          }}
          aria-label={t('business.renameAria')}
        >
          <IconEdit size={14} />
        </button>
        <button
          className="btn btn-ghost btn-icon"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(business)
          }}
          aria-label={t('business.deleteAria')}
        >
          <IconTrash size={14} />
        </button>
      </div>
    </div>
  )
}

export default function BusinessSelect() {
  const navigate = useNavigate()
  const { setActiveBusiness, pushToast } = useBusiness()
  const { theme, toggleTheme } = useTheme()
  const { t } = useI18n()
  const [businesses, setBusinesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = async () => {
    setLoading(true)
    const list = await window.api.businesses.list()
    setBusinesses(list)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async () => {
    if(!newName.trim()) return
    const entry = await window.api.businesses.create(newName)
    setShowCreate(false)
    setNewName('')
    pushToast(t('business.created', { name: entry.name }), 'success')
    await load()
    handleOpen(entry)
  }

  const handleOpen = async (entry) => {
    await setActiveBusiness(entry)
    navigate('/')
  }

  const handleRename = async () => {
    if(!renameValue.trim() || !renameTarget) return
    await window.api.businesses.rename(renameTarget.id, renameValue)
    setRenameTarget(null)
    pushToast(t('business.renamed'), 'success')
    await load()
  }

  const handleDelete = async () => {
    if(!deleteTarget) return
    await window.api.businesses.delete(deleteTarget.id)
    setDeleteTarget(null)
    pushToast(t('business.deleted', { name: deleteTarget.name }), 'success')
    await load()
  }

  return (
    <div
      className="business-select-bg"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        position: 'relative'
      }}
    >
      <button
        onClick={toggleTheme}
        className="btn btn-secondary btn-icon"
        aria-label={t('appearance.toggleTheme')}
        style={{ position: 'absolute', top: 24, right: 24 }}
      >
        {theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
      </button>

      <div style={{ width: '100%', maxWidth: 760 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <img
            src={appIcon}
            alt=""
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              margin: '0 auto 18px',
              display: 'block',
              boxShadow: 'var(--shadow-md)'
            }}
          />
          <h1 style={{ fontSize: 32, marginBottom: 8 }}>{t('business.welcomeTitle')}</h1>
          <p style={{ color: 'var(--color-ink-soft)', fontSize: 15 }}>{t('business.welcomeSubtitle')}</p>
        </div>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 120, borderRadius: 'var(--radius-lg)' }} />
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {businesses.map((b) => (
              <BusinessCard
                key={b.id}
                business={b}
                theme={theme}
                t={t}
                onOpen={handleOpen}
                onRename={(business) => {
                  setRenameTarget(business)
                  setRenameValue(business.name)
                }}
                onDelete={setDeleteTarget}
              />
            ))}

            <button
              onClick={() => setShowCreate(true)}
              className="card"
              style={{
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                border: '1.5px dashed var(--color-border)',
                color: 'var(--color-ink-soft)',
                minHeight: 120,
                background: 'transparent',
                boxShadow: 'none'
              }}
            >
              <IconPlus size={22} />
              <span style={{ fontWeight: 600, fontSize: 13.5 }}>{t('business.newCard')}</span>
            </button>
          </div>
        )}
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title={t('business.create')}>
        <div className="field">
          <label className="field-label">{t('business.nameLabel')}</label>
          <input
            className="input"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('business.namePlaceholder')}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>
            {t('common.cancel')}
          </button>
          <button className="btn btn-primary" onClick={handleCreate} disabled={!newName.trim()}>
            {t('common.create')}
          </button>
        </div>
      </Modal>

      <Modal open={!!renameTarget} onClose={() => setRenameTarget(null)} title={t('business.rename')}>
        <div className="field">
          <label className="field-label">{t('business.nameLabel')}</label>
          <input
            className="input"
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button className="btn btn-secondary" onClick={() => setRenameTarget(null)}>
            {t('common.cancel')}
          </button>
          <button className="btn btn-primary" onClick={handleRename}>
            {t('common.save')}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('business.deleteConfirmTitle', { name: deleteTarget?.name })}
        message={t('business.deleteWarning')}
      />
    </div>
  )
}
