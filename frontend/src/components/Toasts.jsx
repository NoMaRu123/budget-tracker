import { useEffect } from 'react'

const HIDE_AFTER_MS = 5000 // each toast closes itself after 5 seconds

// The stack of small messages in the bottom-right corner. Bootstrap's look, but React state shows and hides them.
export default function Toasts({ toasts, onClose }) {
  return (
    <div className="toast-container position-fixed bottom-0 end-0 p-3">
      {toasts.map((t) => <Toast key={t.id} toast={t} onClose={onClose} />)}
    </div>
  )
}

// One toast: a coloured box with the message, an optional button, and a close button
function Toast({ toast, onClose }) {
  const { id, message, variant, action } = toast

  useEffect(() => {                                        // start a 5 second timer when the toast appears
    const timer = setTimeout(() => onClose(id), HIDE_AFTER_MS)
    return () => clearTimeout(timer)                       // cleanup: no timer left behind if it's closed early
  }, [id, onClose])

  return (
    <div
      className={`toast show align-items-center text-bg-${variant} border-0`} // "show" makes it visible without Bootstrap's JS
      role={variant === 'danger' ? 'alert' : 'status'}       // screen readers announce a danger toast straight away
      aria-atomic="true"
    >
      <div className="d-flex">
        <div className="toast-body">
          {message}
          {action && (                                       // e.g. "View budgets" on the over-budget toast
            <button
              type="button"
              className="btn btn-light btn-sm ms-2"
              onClick={() => { action.onClick(); onClose(id) }} // do the action, then close this toast
            >
              {action.label}
            </button>
          )}
        </div>
        <button type="button" className="btn-close btn-close-white me-2 m-auto" aria-label="Close" onClick={() => onClose(id)}></button>
      </div>
    </div>
  )
}
