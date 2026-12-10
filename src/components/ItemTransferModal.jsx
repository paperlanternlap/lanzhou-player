import { useEffect, useState } from 'react'
import { toast } from '../utils/toast'
import {
  searchTransferRecipients,
  transferCharacterItem,
} from '../services/itemTransferService'

export default function ItemTransferModal({
  item,
  currentCharacterId,
  onClose,
  onTransferred,
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [searching, setSearching] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const cleanQuery = query.trim()
    if (cleanQuery.length < 2) {
      return undefined
    }

    const timer = window.setTimeout(async () => {
      setSearching(true)
      const { data, error: searchError } = await searchTransferRecipients(
        currentCharacterId,
        cleanQuery,
      )
      setSearching(false)
      if (searchError) {
        setError('ขออภัย ค้นหาไม่สำเร็จ โปรดลองใหม่อีกคราเถิด')
        setResults([])
        return
      }
      setResults(data || [])
    }, 300)

    return () => window.clearTimeout(timer)
  }, [currentCharacterId, query])

  async function submit(event) {
    event.preventDefault()
    if (!selected || quantity < 1 || quantity > item.quantity) return

    setSubmitting(true)
    setError('')
    const { data: transferResult, error: transferError } = await transferCharacterItem({
      senderId: currentCharacterId,
      recipientId: selected.id,
      itemId: item.item_id,
      quantity,
    })
    setSubmitting(false)

    if (transferError) {
      setError(
        transferError.message?.includes('Insufficient')
          ? 'สิ่งของในคลังไม่พอ โปรดรีเฟรชหน้า'
          : transferError.message?.includes('not transferable')
            ? 'ขออภัย สิ่งของชิ้นนี้ไม่อาจมอบแก่ผู้อื่น'
            : 'ขออภัย มอบสิ่งของไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      )
      return
    }

    if (transferResult?.rumor) toast(`มอบแล้ว แต่มีคนเห็น (ทอยได้ ${transferResult.roll}) · ข่าวลือ: ${transferResult.rumor}`)
    else if (transferResult?.roll) toast(`มอบแล้ว ไม่มีใครเห็น (ทอยได้ ${transferResult.roll})`)
    await onTransferred?.()
  }

  const available = Number(item.quantity || 0)
  const avatar = (character) => (
    <span className="recipient-avatar">
      {character.avatar_url ? <img src={character.avatar_url} alt="" loading="lazy" decoding="async" /> : character.character_name?.slice(0, 1)}
    </span>
  )

  return (
    <div className="modal-backdrop transfer-backdrop" onMouseDown={onClose}>
      <section className="dialog pv-legacy pv-confirm pv-give" role="dialog" aria-modal="true" aria-labelledby="transfer-title"
        onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="transfer-title">มอบ {item.item_name ?? item.name}</h2>
        <p className="dialog-intro">มอบแล้วเรียกคืนไม่ได้</p>

        <form onSubmit={submit}>
          {selected ? (
            <div className="pv-give__picked">
              {avatar(selected)}
              <span><strong>{selected.character_name}</strong>{selected.position && <small>{selected.position}</small>}</span>
              <button type="button" onClick={() => setSelected(null)}>เปลี่ยน</button>
            </div>
          ) : (
            <div className="pv-give__search">
              <input autoFocus value={query} placeholder="ค้นหาชื่อตัวละครผู้รับ…" aria-label="ค้นหาผู้รับ"
                onChange={(event) => { setQuery(event.target.value); setResults([]); setError('') }} />
              {(searching || query.trim().length >= 2) && (
                <div className="pv-give__results">
                  {searching && <p>กำลังค้นหา…</p>}
                  {!searching && !results.length && <p>ไม่พบตัวละครนี้</p>}
                  {results.map((character) => (
                    <button key={character.id} type="button" onClick={() => setSelected(character)}>
                      {avatar(character)}
                      <span><strong>{character.character_name}</strong>{character.position && <small>{character.position}</small>}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {available > 1 && (
            <div className="pv-stepper" role="group" aria-label="จำนวนที่จะมอบ">
              <button type="button" aria-label="ลด" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>−</button>
              <b>{quantity}</b>
              <button type="button" aria-label="เพิ่ม" disabled={quantity >= available} onClick={() => setQuantity(quantity + 1)}>+</button>
              <button type="button" className={`pv-stepper__all${quantity === available ? ' on' : ''}`} onClick={() => setQuantity(available)}>ทั้งหมด ({available})</button>
            </div>
          )}

          {item.use_category === 'secret' && <p className="pv-give__note">ของลับ: ถ้าผู้รับอยู่ต่างตำหนัก ต้องทอยว่ามีคนเห็นไหม (รอด 60%) ไม่รอดจะเกิดข่าวลือว่ามีการส่งของให้กัน</p>}
          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={onClose}>ยกเลิก</button>
            <button className="primary-button" type="submit" disabled={!selected || submitting || quantity < 1 || quantity > available}>
              {submitting ? 'กำลังมอบ…' : available > 1 ? `มอบ ${quantity} ชิ้น` : 'มอบ'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
