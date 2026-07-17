import { useI18n } from '../context/I18nContext'

export default function StatusBadge({ status }) {
  const { t } = useI18n()
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" />
      {t(`status.${status}`, status)}
    </span>
  )
}
