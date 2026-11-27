import { useEffect } from 'react'

const LABELS = {
  available: 'Bo\'sh',
  on_trip: 'Yo\'lda',
  maintenance: 'Ta\'mirlashda',
  pending: 'Kutilmoqda',
  in_transit: 'Yo\'lda',
  delivered: 'Yetkazilgan',
}

export function Badge({ status }) {
  return <span className={`badge badge--${status}`}>{LABELS[status] || status}</span>
}

export function LoadingState() {
  return (
    <div className="state" role="status">
      <span className="spinner" />
      Ma\'lumotlar yuklanmoqda...
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <strong>Xatolik yuz berdi</strong>
      <span>{message}</span>
      <button type="button" className="btn btn--ghost" onClick={onRetry}>Qayta urinish</button>
    </div>
  )
}

export function EmptyState({ title, text }) {
  return (
    <div className="state state--empty">
      <span className="state__icon">▤</span>
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Yopish">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
