import Modal from './Modal'
import { useI18n } from '../context/I18nContext'
import { IconAlertTriangle } from './Icons'

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel, danger = true }) {
  const { t } = useI18n()
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth={400}>
      <div style={{ display: 'flex', gap: 14, marginBottom: 20 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: 'var(--color-berry-soft)',
            color: 'var(--color-berry)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <IconAlertTriangle size={20} />
        </div>
        <p style={{ color: 'var(--color-ink-soft)', fontSize: 14, lineHeight: 1.6 }}>{message}</p>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn btn-secondary" onClick={onClose}>
          {t('common.cancel')}
        </button>
        <button className={danger ? 'btn btn-danger' : 'btn btn-primary'} onClick={onConfirm}>
          {confirmLabel || t('common.delete')}
        </button>
      </div>
    </Modal>
  )
}
