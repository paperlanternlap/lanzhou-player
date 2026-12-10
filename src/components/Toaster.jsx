import { useEffect, useState } from 'react'

export default function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => {
    const add = (event) => {
      const item = event.detail
      setItems((current) => [...current.slice(-2), item])
      setTimeout(() => setItems((current) => current.filter((entry) => entry.id !== item.id)), item.kind === 'error' ? 5000 : 3200)
    }
    window.addEventListener('pv-toast', add)
    return () => window.removeEventListener('pv-toast', add)
  }, [])
  if (!items.length) return null
  return (
    <div className="pv-toaster" role="status" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className={`pv-toast ${item.kind}`}>
          <span className="pv-toast__dot" aria-hidden="true">{item.kind === 'error' ? '!' : '✓'}</span>
          <span className="pv-toast__text">{item.text}</span>
          <button type="button" aria-label="ปิด" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}>×</button>
        </div>
      ))}
    </div>
  )
}
