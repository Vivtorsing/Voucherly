import { useBusiness } from '../context/BusinessContext'
import { IconCheck, IconAlertTriangle } from './Icons'

export default function ToastStack() {
  const { toasts } = useBusiness()
  if(!toasts.length) return null

  return (
    <div className="toast-stack">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type === 'success' ? 'toast-success' : ''} ${toast.type === 'error' ? 'toast-error' : ''}`}>
          {toast.type === 'success' && <IconCheck size={16} />}
          {toast.type === 'error' && <IconAlertTriangle size={16} />}
          {toast.message}
        </div>
      ))}
    </div>
  )
}
