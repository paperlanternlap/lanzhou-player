import { useEffect, useState } from 'react'
import { toast } from '../utils/toast'
import {
  getDropPoints,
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
  const [dropPoints, setDropPoints] = useState([])
  const [dropPoint, setDropPoint] = useState('')
  const isSecret = item.use_category === 'secret'

  useEffect(() => {
    if (!isSecret) return undefined
    let alive = true
    getDropPoints(currentCharacterId).then(({ data }) => { if (alive) setDropPoints(data || []) })
    return () => { alive = false }
  }, [currentCharacterId, isSecret])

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
      dropPoint: dropPoint || null,
    })
    setSubmitting(false)

    if (transferError) {
      setError(
        transferError.message?.includes('Drop point closed')
          ? 'จุดนี้ยามเพิ่มเวรอยู่ โปรดเลือกทางอื่น'
          : transferError.message?.includes('Drop point locked')
            ? 'ท่านยังไม่รู้ทางไปจุดนี้'
          : transferError.message?.includes('Insufficient')
          ? 'สิ่งของในคลังไม่พอ โปรดรีเฟรชหน้า'
          : transferError.message?.includes('not transferable')
            ? 'ขออภัย สิ่งของชิ้นนี้ไม่อาจมอบแก่ผู้อื่น'
            : 'ขออภัย มอบสิ่งของไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      )
      return
    }

    if (transferResult?.seized) toast(`ของถูกยามยึดระหว่างทาง (ทอยได้ ${transferResult.roll}) ผู้รับไม่ได้ของ จุดนี้ปิด 7 วัน`)
    else if (transferResult?.rumor) toast(`มอบแล้ว แต่มีคนเห็น (ทอยได้ ${transferResult.roll}) · ข่าวลือ: ${transferResult.rumor}`)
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

          {isSecret && (
            <fieldset className="pv-drop">
              <legend>ส่งทางไหน</legend>
              <p className="pv-drop__hint">ส่งข้ามตำหนักต้องทอยว่ามีคนเห็นไหม</p>
              <label className={dropPoint === '' ? 'is-on' : ''}>
                <input type="radio" name="drop" checked={dropPoint === ''} onChange={() => setDropPoint('')} />
                <span className="pv-drop__text">
                  <b>ส่งให้กับมือ</b>
                  <small>ถ้ามีคนเห็น ข่าวลือจะเอ่ยชื่อท่านและผู้รับ</small>
                </span>
                <em className="pv-drop__pct">ไม่มีใครเห็น 60%</em>
              </label>
              {dropPoints.filter((point) => point.unlocked).map((point) => {
                const closed = point.closed_until && new Date(point.closed_until) > new Date()
                return (
                  <label key={point.code} className={`${dropPoint === point.code ? 'is-on' : ''}${closed ? ' is-off' : ''}`}>
                    <input type="radio" name="drop" disabled={closed} checked={dropPoint === point.code} onChange={() => setDropPoint(point.code)} />
                    <span className="pv-drop__text">
                      <b>{point.name}</b>
                      <small>
                        {closed
                          ? `ยามเพิ่มเวร ใช้ได้อีกครั้ง ${new Date(point.closed_until).toLocaleDateString('th-TH')}`
                          : `${point.description} ถ้ามีคนเห็น ข่าวลือไม่เอ่ยชื่อใคร แต่ถ้าทอยได้ 1–5 ของจะถูกยึด`}
                      </small>
                    </span>
                    <em className="pv-drop__pct">ไม่มีใครเห็น {point.safe_percent}%</em>
                  </label>
                )
              })}
              {dropPoints.some((point) => !point.unlocked) && (
                <p className="pv-drop__locked">🔒 ยังมีอีก {dropPoints.filter((point) => !point.unlocked).length} ทางที่ท่านยังไม่รู้ ต้องสำรวจหรือมีผู้บอกทาง</p>
              )}
            </fieldset>
          )}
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
