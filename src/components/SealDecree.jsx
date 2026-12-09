import { useEffect, useRef } from 'react'
import './seal-decree.css'

/*
 * A red seal stamps down, then the decree reads out.
 * Seal glyphs in use: 准 (approved), 陞 (promoted), 賜 (granted).
 * index.html loads Noto Serif TC for exactly these glyphs; add any new
 * glyph to the `text=` list there too, or it falls back to a system font.
 */
export function Seal({ glyph, round = false, size }) {
  return (
    <span className="seal-stamp" style={size ? { '--seal-size': `${size}px` } : undefined}>
      <span className={`seal${round ? ' seal--round' : ''}`} aria-hidden="true">{glyph}</span>
      <span className="seal-ink-ring" aria-hidden="true" />
    </span>
  )
}

export default function SealDecree({ glyph, eyebrow, title, actionLabel = 'รับทราบ', onClose, children }) {
  const actionRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Runs once per opening: focus the action and close on Escape.
  useEffect(() => {
    actionRef.current?.focus()
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="dialog seal-decree"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seal-decree-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <Seal glyph={glyph} />
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 id="seal-decree-title">{title}</h2>
        <div className="seal-decree__body">{children}</div>
        <button ref={actionRef} type="button" className="seal-decree__action" onClick={onClose}>
          {actionLabel}
        </button>
      </section>
    </div>
  )
}
