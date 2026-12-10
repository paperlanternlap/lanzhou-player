import { useEffect, useState } from 'react'
import { getArsonChance, plantDoll } from '../services/playerService'

export default function PlantDollModal({ characters = [], currentCharacterId, onClose, onDone }) {
  const [targetId, setTargetId] = useState('')
  const [access, setAccess] = useState('')
  const [chance, setChance] = useState(40)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    let alive = true
    getArsonChance('other', targetId || null).then(({ data }) => { if (alive && data != null) setChance(data) })
    return () => { alive = false }
  }, [targetId])

  async function submit(event) {
    event.preventDefault()
    if (!targetId || !access.trim()) return
    setSubmitting(true)
    setError('')
    const { data, error: plantError } = await plantDoll({
      characterId: currentCharacterId, targetCharacterId: Number(targetId), accessMethod: access.trim(),
    })
    setSubmitting(false)
    if (plantError) { setError('ขออภัย ลงมือไม่สำเร็จ โปรดลองใหม่อีกคราเถิด'); return }
    setResult(data)
    await onDone?.()
  }

  const outcomeText = {
    success: 'วางสำเร็จ ไม่มีผู้ใดเห็น ตุ๊กตาอยู่ในห้องของเป้าหมายแล้ว',
    failed: 'มีคนเห็นเงา ท่านจึงถอยกลับ ตุ๊กตายังอยู่กับท่าน',
    caught: 'ถูกเวรยามจับได้พร้อมตุ๊กตาในมือ ทีมงานจะแจ้งบทลงโทษ',
  }

  return (
    <div className="modal-backdrop transfer-backdrop" onMouseDown={onClose}>
      <section className="dialog pv-legacy pv-confirm pv-give" role="dialog" aria-modal="true" aria-labelledby="doll-title"
        onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="doll-title">แอบวางตุ๊กตาคุณไสย</h2>
        {result ? (
          <>
            <p className="dialog-intro">ทอยได้ {result.roll} (ต้องได้มากกว่า {100 - result.chance})</p>
            <p><b>{outcomeText[result.outcome]}</b></p>
            {result.rumor && <p className="pv-give__note">ข่าวลือ: {result.rumor}</p>}
            <div className="form-actions">
              <button className="primary-button" type="button" onClick={onClose}>ปิด</button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <p className="dialog-intro">ตุ๊กตาไม่มีฤทธิ์สาปผู้ใด แต่หากถูกค้นพบในห้องของผู้ใด ผู้นั้นจะตกเป็นผู้ต้องสงสัย</p>
            <label>
              ตำหนักของผู้ใด
              <select required value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                <option value="">เลือกตัวละคร</option>
                {characters
                  .filter((character) => String(character.id) !== String(currentCharacterId))
                  .map((character) => <option key={character.id} value={character.id}>{character.character_name}</option>)}
              </select>
            </label>
            <label>
              เข้าไปถึงได้อย่างไร
              <textarea rows="2" required value={access} placeholder="เช่น ฝากนางกำนัลที่รับสินบนซ่อนไว้ใต้เตียง"
                onChange={(event) => setAccess(event.target.value)} />
            </label>
            <ul className="pv-arson__rules">
              <li><b>โอกาสสำเร็จ {chance}%</b> ต้องทอยได้มากกว่า {100 - chance} (ยิ่งเป้าหมายมีคนเฝ้ามาก ยิ่งยาก)</li>
              <li><b>สำเร็จ:</b> ตุ๊กตาไปอยู่ในคลังของเป้าหมายเงียบ ๆ ระบบไม่แจ้งเตือนเจ้าของ</li>
              <li><b>ไม่สำเร็จ:</b> มีคนเห็นเงา เกิดข่าวลือ ตุ๊กตายังอยู่กับท่าน</li>
              <li><b>ทอยได้ 1–5:</b> ถูกจับได้พร้อมตุ๊กตา โทษหนัก</li>
            </ul>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={onClose}>ยกเลิก</button>
              <button className="primary-button" type="submit" disabled={!targetId || !access.trim() || submitting}>
                {submitting ? 'กำลังลงมือ…' : 'ลงมือ'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
