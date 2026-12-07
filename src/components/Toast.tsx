interface ToastProps {
  message: string | null
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      className={`toast${message ? ' is-visible' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="toast-dot" aria-hidden="true" />
      <span>{message ?? ''}</span>
    </div>
  )
}
