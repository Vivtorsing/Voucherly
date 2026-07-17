import { useI18n } from '../context/I18nContext'

export default function ItemForm({ value, onChange, currencySymbol }) {
  const { t } = useI18n()
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value })
  const setChecked = (field) => (e) => onChange({ ...value, [field]: e.target.checked })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="field">
        <label className="field-label">{t('common.name')}</label>
        <input className="input" value={value.name || ''} onChange={set('name')} autoFocus placeholder={t('items.namePlaceholder')} />
      </div>
      <div className="field">
        <label className="field-label">{t('common.description')}</label>
        <textarea
          className="textarea"
          value={value.description || ''}
          onChange={set('description')}
          placeholder={t('items.descriptionPlaceholder')}
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="field">
          <label className="field-label">{t('common.price')}</label>
          <div className="search-box">
            <span style={{ position: 'absolute', left: 12, color: 'var(--color-ink-faint)', fontSize: 14 }}>
              {currencySymbol}
            </span>
            <input
              className="input"
              style={{ paddingLeft: 26 }}
              type="number"
              step="0.01"
              value={value.price ?? ''}
              onChange={set('price')}
              placeholder="0.00"
            />
          </div>
        </div>
        <div className="field">
          <label className="field-label">{t('items.taxRateOverride')}</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={value.tax_rate ?? ''}
            onChange={set('tax_rate')}
            placeholder={t('items.taxOverridePlaceholder')}
          />
        </div>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
        <input type="checkbox" checked={value.taxable !== false} onChange={setChecked('taxable')} />
        {t('items.taxable')}
      </label>
    </div>
  )
}
