import { useI18n } from '../context/I18nContext'

export default function CustomerForm({ value, onChange }) {
  const { t } = useI18n()
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="field">
        <label className="field-label">{t('common.name')}</label>
        <input className="input" value={value.name || ''} onChange={set('name')} autoFocus placeholder={t('customers.namePlaceholder')} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="field">
          <label className="field-label">{t('common.email')}</label>
          <input className="input" value={value.email || ''} onChange={set('email')} placeholder={t('customers.emailPlaceholder')} />
        </div>
        <div className="field">
          <label className="field-label">{t('common.phone')}</label>
          <input className="input" value={value.phone || ''} onChange={set('phone')} placeholder={t('customers.phonePlaceholder')} />
        </div>
      </div>
      <div className="field">
        <label className="field-label">{t('common.address')}</label>
        <textarea
          className="textarea"
          value={value.address || ''}
          onChange={set('address')}
          placeholder={t('customers.addressPlaceholder')}
        />
      </div>
      <div className="field">
        <label className="field-label">{t('common.notes')}</label>
        <textarea className="textarea" value={value.notes || ''} onChange={set('notes')} placeholder={t('customers.notesPlaceholder')} />
      </div>
    </div>
  )
}
