import { useRef, useEffect } from 'react'
import { IconTrash } from './Icons'
import { formatMoney } from '../lib/format'
import { useI18n } from '../context/I18nContext'

//grow text box if the user has long description
function useAutoGrow(value) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if(!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return ref
}

export default function LineItemRow({ line, onChange, onRemove, currencySymbol }) {
  const { t } = useI18n()
  const descriptionRef = useAutoGrow(line.description)

  const set = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    onChange({ ...line, [field]: val })
  }

  const lineTotal = (Number(line.price) || 0) * (Number(line.quantity) || 0)

  return (
    <div
      style={{
        padding: '14px 0',
        borderBottom: '1px solid var(--color-border-soft)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 0.8fr 1.4fr 1fr 1.4fr 0.5fr', gap: 10, alignItems: 'start' }}>
        <input
          className="input"
          value={line.name}
          onChange={set('name')}
          placeholder={t('invoice.itemNamePlaceholder')}
          style={{ fontSize: 14.5, fontWeight: 600 }}
        />
        <input
          className="input"
          type="number"
          min="0"
          step="1"
          value={line.quantity}
          onChange={set('quantity')}
          style={{ textAlign: 'center' }}
        />
        <div className="search-box">
          <span style={{ position: 'absolute', left: 10, color: 'var(--color-ink-faint)', fontSize: 13 }}>{currencySymbol}</span>
          <input
            className="input"
            style={{ paddingLeft: 22 }}
            type="number"
            step="0.01"
            value={line.price}
            onChange={set('price')}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
          <input
            className="input"
            type="number"
            step="0.01"
            value={line.tax_rate}
            onChange={set('tax_rate')}
            disabled={!line.taxable}
            style={{ textAlign: 'center', padding: '8px 6px', width: '100%' }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: 'var(--color-ink-faint)' }}>
            <input type="checkbox" checked={line.taxable} onChange={set('taxable')} style={{ margin: 0 }} />
            {t('invoice.taxAbbrev')}
          </label>
        </div>
        <div style={{ fontWeight: 700, fontSize: 14, textAlign: 'right', paddingTop: 10, fontFamily: 'var(--font-mono)' }}>
          {formatMoney(lineTotal, currencySymbol)}
        </div>
        <button
          className="btn btn-ghost btn-icon"
          onClick={onRemove}
          aria-label={t('invoice.removeLine')}
          style={{ color: 'var(--color-berry)', marginTop: 2 }}
        >
          <IconTrash size={15} />
        </button>
      </div>

      <textarea
        ref={descriptionRef}
        className="textarea"
        value={line.description}
        onChange={set('description')}
        placeholder={t('invoice.itemDescriptionPlaceholder')}
        rows={1}
        style={{
          fontSize: 13.5,
          lineHeight: 1.5,
          minHeight: 42,
          resize: 'vertical',
          overflow: 'hidden'
        }}
      />
    </div>
  )
}