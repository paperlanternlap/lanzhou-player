import { useRef, useState } from 'react'
import { supabase } from '../supabase'

export default function DiscardItemModal({ item, characterId, onClose, onDiscarded }) {
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const request = useRef(null)
  const [uncertain, setUncertain] = useState(false)
  const available = Number(item.quantity ?? item.amount ?? 0)
  const valid = Number.isInteger(quantity) && quantity > 0 && quantity <= available

  async function submit(event) {
    event.preventDefault()
    if (!valid || pending.current) return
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
          ? 'ขออภัย ยังไม่อาจทิ้งสิ่งของได้ในยามนี้ โปรดแจ้งทีมงาน'
          : result.error.message?.includes('Insufficient')
            ? 'จำนวนสิ่งของเปลี่ยนไปแล้ว โปรดปิดหน้าต่างแล้วรีเฟรช'
            : 'ยังไม่ทราบว่าทิ้งแล้วหรือไม่ กดซ้ำได้โดยไม่ถูกทิ้งสองครา')
      } else completed = true
    } catch {
      setUncertain(true)
      setError('ขออภัย การติดต่อขัดข้อง กดซ้ำได้โดยไม่ถูกทิ้งสองครา')
    } finally {
      pending.current = false
      setBusy(false)
    }
    if (completed) onDiscarded()
  }

  return (
    <div className="modal-backdrop" onMouseDown={() => !busy && onClose()}>
      <section className="dialog pv-legacy pv-confirm" role="dialog" aria-modal="true" aria-labelledby="discard-title" onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="discard-title">ทิ้ง {item.item_name ?? item.name}?</h2>
        <p className="dialog-intro">ทิ้งแล้วเรียกคืนไม่ได้</p>
        <form onSubmit={submit}>
          {available > 1 && (
            <div className="pv-stepper" role="group" aria-label="จำนวนที่จะทิ้ง">
              <button type="button" aria-label="ลด" disabled={busy || uncertain || quantity <= 1} onClick={() => { setQuantity(quantity - 1); request.current = null }}>−</button>
              <b>{quantity}</b>
              <button type="button" aria-label="เพิ่ม" disabled={busy || uncertain || quantity >= available} onClick={() => { setQuantity(quantity + 1); request.current = null }}>+</button>
              <button type="button" className={`pv-stepper__all${quantity === available ? ' on' : ''}`} disabled={busy || uncertain} onClick={() => { setQuantity(available); request.current = null }}>ทั้งหมด ({available})</button>
            </div>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="secondary-button" type="button" disabled={busy} onClick={onClose}>ยกเลิก</button>
            <button className="primary-button discard-button" type="submit" disabled={busy || !valid}>{busy ? 'กำลังทิ้ง…' : available > 1 ? `ทิ้ง ${quantity} ชิ้น` : 'ทิ้ง'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
