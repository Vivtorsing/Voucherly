import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../context/BusinessContext'
import { useI18n } from '../context/I18nContext'
import { useTheme } from '../context/ThemeContext'
import { useLogoDataUrl } from '../hooks/useLogoDataUrl'
import { availableLocales } from '../locales'
import { applyAccentColor, ACCENT_PRESETS, DEFAULT_ACCENT } from '../lib/colorUtils'
import ConfirmDialog from '../components/ConfirmDialog'
import Select from '../components/Select'
import { IconUpload, IconBuilding, IconSun, IconMoon, IconCheck } from '../components/Icons'

export default function Settings() {
  const { activeBusiness, settings, refreshSettings, pushToast, setActiveBusiness } = useBusiness()
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const logoDataUrl = useLogoDataUrl(activeBusiness?.id, form?.logo_path)

  useEffect(() => {
    if(settings) setForm(settings)
  }, [settings])

  if(!form) {
    return <div className="skeleton" style={{ height: 400, borderRadius: 'var(--radius-lg)' }} />
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSave = async () => {
    setSaving(true)
    try {
      await window.api.settings.update(activeBusiness.id, form)
      await refreshSettings()
      pushToast(t('settings.saved'), 'success')
    } finally {
      setSaving(false)
    }
  }

  const handleUploadLogo = async () => {
    const result = await window.api.settings.pickLogo(activeBusiness.id)
    if(result) {
      await refreshSettings()
      setForm((f) => ({ ...f, logo_path: result.path }))
      pushToast(t('settings.logoUpdated'), 'success')
    }
  }

  const handleAccentChange = (hex) => {
    setForm((f) => ({ ...f, accent_color: hex }))
    //live preview but if user does not save then the app level AccentApplier will reset it
    applyAccentColor(hex, theme)
  }

  const handleDeleteBusiness = async () => {
    await window.api.businesses.delete(activeBusiness.id)
    setActiveBusiness(null)
    navigate('/select')
  }

  const languageOptions = availableLocales.map((l) => ({ value: l.code, label: l.nativeName }))

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 26, marginBottom: 24 }}>{t('settings.title')}</h1>

      <div className="card" style={{ padding: 28, marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 20 }}>{t('appearance.title')}</h3>
        <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
          <button
            className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTheme('light')}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            <IconSun size={15} />
            {t('appearance.light')}
          </button>
          <button
            className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTheme('dark')}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            <IconMoon size={15} />
            {t('appearance.dark')}
          </button>
        </div>

        <label className="field-label" style={{ display: 'block', marginBottom: 10 }}>
          {t('appearance.accentColor')}
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          {ACCENT_PRESETS.map((preset) => {
            const isSelected = (form.accent_color || DEFAULT_ACCENT).toLowerCase() === preset.value.toLowerCase()
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => handleAccentChange(preset.value)}
                aria-label={preset.label}
                title={preset.label}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: preset.value,
                  border: isSelected ? '2px solid var(--color-ink)' : '2px solid transparent',
                  boxShadow: isSelected ? '0 0 0 2px var(--color-paper-raised), 0 0 0 4px var(--color-ink)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'transform var(--duration-fast) var(--ease-out)'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.1)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                {isSelected && <IconCheck size={15} />}
              </button>
            )
          })}

          <label
            title={t('appearance.customColor')}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              overflow: 'hidden',
              border: '2px solid var(--color-border)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              background:
                'conic-gradient(from 180deg, #fc6600, #c99a2e, #4f7a52, #3d7ea6, #7d5ba6, #c2477a, #b53d3d, #fc6600)'
            }}
          >
            <input
              type="color"
              value={form.accent_color || DEFAULT_ACCENT}
              onChange={(e) => handleAccentChange(e.target.value)}
              style={{
                opacity: 0,
                width: '100%',
                height: '100%',
                cursor: 'pointer',
                border: 'none',
                padding: 0
              }}
            />
          </label>

          <span style={{ fontSize: 12, color: 'var(--color-ink-faint)', fontFamily: 'var(--font-mono)', marginLeft: 4 }}>
            {(form.accent_color || DEFAULT_ACCENT).toUpperCase()}
          </span>
        </div>
        <p style={{ fontSize: 11.5, color: 'var(--color-ink-faint)', marginTop: 10 }}>
          {t('appearance.accentHelp')}
        </p>
      </div>

      <div className="card" style={{ padding: 28, marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 20 }}>{t('settings.businessInfo')}</h3>

        <div style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-border-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              overflow: 'hidden'
            }}
          >
            {logoDataUrl ? (
              <img src={logoDataUrl} alt={t('settings.logo')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <IconBuilding size={28} />
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={handleUploadLogo}>
              <IconUpload size={14} />
              {t('settings.uploadLogo')}
            </button>
            <p style={{ fontSize: 11.5, color: 'var(--color-ink-faint)' }}>{t('settings.logoHelp')}</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="field-label">{t('settings.businessName')}</label>
            <input className="input" value={form.name || ''} onChange={set('name')} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="field">
              <label className="field-label">{t('common.email')}</label>
              <input className="input" value={form.email || ''} onChange={set('email')} />
            </div>
            <div className="field">
              <label className="field-label">{t('common.phone')}</label>
              <input className="input" value={form.phone || ''} onChange={set('phone')} />
            </div>
          </div>
          <div className="field">
            <label className="field-label">{t('common.address')}</label>
            <textarea className="textarea" value={form.address || ''} onChange={set('address')} />
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 28, marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 20 }}>{t('settings.invoicing')}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div className="field">
            <label className="field-label">{t('settings.currencySymbol')}</label>
            <input className="input" value={form.currency_symbol || ''} onChange={set('currency_symbol')} maxLength={3} />
          </div>
          <div className="field">
            <label className="field-label">{t('settings.defaultTaxRate')}</label>
            <input className="input" type="number" step="0.01" value={form.default_tax_rate ?? ''} onChange={set('default_tax_rate')} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="field">
            <label className="field-label">{t('settings.invoicePrefix')}</label>
            <input className="input" value={form.invoice_prefix || ''} onChange={set('invoice_prefix')} placeholder="INV-" />
          </div>
          <div className="field">
            <label className="field-label">{t('settings.language')}</label>
            <Select
              value={form.language || 'en'}
              onChange={(value) => setForm({ ...form, language: value })}
              options={languageOptions}
            />
          </div>
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <label className="field-label">{t('settings.defaultNotes')}</label>
          <textarea
            className="textarea"
            value={form.invoice_notes_default || ''}
            onChange={set('invoice_notes_default')}
            placeholder={t('settings.defaultNotesPlaceholder')}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 32 }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? t('common.loading') : t('common.save')}
        </button>
      </div>

      <div className="card" style={{ padding: 28, borderColor: 'var(--color-berry-soft)' }}>
        <h3 style={{ fontSize: 15, marginBottom: 6, color: 'var(--color-berry)' }}>{t('settings.dangerZone')}</h3>
        <p style={{ fontSize: 13, color: 'var(--color-ink-soft)', marginBottom: 16 }}>
          {t('business.deleteWarning')}
        </p>
        <button className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
          {t('settings.deleteBusinessButton')}
        </button>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteBusiness}
        title={t('business.deleteConfirmTitle', { name: activeBusiness?.name })}
        message={t('business.deleteWarning')}
      />
    </div>
  )
}
