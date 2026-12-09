import { useRef, useState } from 'react'
import { supabase } from '../supabase'

export default function DiscardItemModal({ item, characterId, onClose, onDiscarded }) {
  const [quantity, setQuantity] = useState(1)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const request = useRef(null)
  const [uncertain, setUncertain] = useState(false)
  const available = Number(item.quantity ?? item.amount ?? 0)
  const valid = Number.isInteger(quantity) && quantity > 0 && quantity <= available

  async function submit(event) {
    event.preventDefault()
    if (!valid || !confirmed || pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    request.current ??= crypto.randomUUID()
    let completed = false
    try {
      const result = await supabase.rpc('discard_player_item', {
        p_character_id: characterId,
        p_inventory_id: item.inventory_id ?? item.id,
        p_quantity: quantity,
        p_request_id: request.current,
      })
      if (result.error) {
        setUncertain(true)
        setError(result.error.code === 'PGRST202'
          ? 'ระบบทิ้งของยังไม่เปิดใช้งาน กรุณาติดต่อสต๊าฟ'
          : result.error.message?.includes('Insufficient')
            ? 'จำนวนในคลังเปลี่ยนไป กรุณาปิดหน้าต่างและรีเฟรช'
            : 'ยังยืนยันผลไม่ได้ กดลองอีกครั้งได้โดยไม่ทิ้งซ้ำ หรือปิดแล้วรีเฟรชเพื่อตรวจคลัง')
      } else completed = true
    } catch {
      setUncertain(true)
      setError('เชื่อมต่อไม่ได้ กดลองอีกครั้งได้โดยไม่ทิ้งซ้ำ หรือปิดแล้วรีเฟรชเพื่อตรวจคลัง')
    } finally {
      pending.current = false
      setBusy(false)
    }
    if (completed) onDiscarded()
  }

  return (
    <div className="modal-backdrop" onMouseDown={() => !busy && onClose()}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="discard-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="dialog-close" type="button" aria-label="ปิด" disabled={busy} onClick={onClose}>×</button>
        <span className="eyebrow">จัดการคลัง</span>
        <h2 id="discard-title">ทิ้ง {item.item_name ?? item.name}</h2>
        <p className="dialog-intro">มี {available} ชิ้น · ของที่ทิ้งจะหายจากคลัง ไม่ได้รับแต้มคืนและเรียกคืนเองไม่ได้</p>
        <form onSubmit={submit}>
          <label>จำนวนที่ต้องการทิ้ง
            <input type="number" min="1" max={available} step="1" required value={quantity} disabled={busy || uncertain}
              onChange={(event) => { setQuantity(Number(event.target.value)); setConfirmed(false); request.current = null }} />
          </label>
          <label className="discard-confirmation">
            <input type="checkbox" checked={confirmed} disabled={busy} onChange={(event) => setConfirmed(event.target.checked)} />
            <span>ยืนยันว่าต้องการทิ้ง {quantity || 0} ชิ้น</span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="secondary-button" type="button" disabled={busy} onClick={onClose}>ยกเลิก</button>
            <button className="primary-button discard-button" type="submit" disabled={busy || !valid || !confirmed}>{busy ? 'กำลังทิ้ง…' : 'ยืนยันทิ้งของ'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
