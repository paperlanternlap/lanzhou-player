import { useEffect, useState } from 'react'
import { getArsonChance, startArson } from '../services/playerService'

const MATERIALS = ['น้ำมันตะเกียง', 'หินเหล็กไฟ', 'ฟางแห้ง']

export default function ArsonModal({ inventory = [], characters = [], currentCharacterId, onClose, onDone }) {
  const [mode, setMode] = useState('own')
  const [evidence, setEvidence] = useState('')
  const [targetId, setTargetId] = useState('')
  const [access, setAccess] = useState('')
  const [chance, setChance] = useState(70)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    let alive = true
    getArsonChance(mode, mode === 'other' ? targetId : null).then(({ data }) => {
      if (alive && data != null) setChance(data)
    })
    return () => { alive = false }
  }, [mode, targetId])

  const evidenceChoices = inventory.filter((item) => !MATERIALS.includes(item.item_name ?? item.name))
  const ready = mode === 'own' ? Boolean(evidence) : Boolean(targetId && access.trim())

  async function submit(event) {
    event.preventDefault()
    if (!ready) return
    setSubmitting(true)
    setError('')
    const { data, error: arsonError } = await startArson({
      characterId: currentCharacterId,
      mode,
      targetCharacterId: mode === 'other' ? Number(targetId) : null,
      evidenceItem: mode === 'own' ? evidence : null,
      accessMethod: mode === 'other' ? access.trim() : null,
    })
    setSubmitting(false)
    if (arsonError) {
      setError(arsonError.message?.includes('Missing material')
        ? 'วัสดุไม่ครบ ต้องมีน้ำมันตะเกียง หินเหล็กไฟ และฟางแห้ง'
        : 'ขออภัย ลงมือไม่สำเร็จ โปรดลองใหม่อีกคราเถิด')
      return
    }
    setResult(data)
    await onDone?.()
  }

  const outcomeText = {
    success: mode === 'own' ? 'ไฟไหม้หลักฐานจนหมด' : 'ไฟติดแล้ว เจ้าของตำหนักจะได้รับแจ้งและทอยรับมือ',
    failed: mode === 'own' ? 'ไฟลามเกินควบคุม ทีมงานจะเปิดไต่สวน' : 'เวรยามเห็นเงาคน แต่ยังไม่รู้ว่าเป็นใคร',
    caught: 'ถูกจับได้คาหนังคาเขา ทีมงานจะแจ้งบทลงโทษ',
  }

  return (
    <div className="modal-backdrop transfer-backdrop" onMouseDown={onClose}>
      <section className="dialog pv-legacy pv-confirm pv-give" role="dialog" aria-modal="true" aria-labelledby="arson-title"
        onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="arson-title">ก่อไฟ</h2>
        {result ? (
          <>
            <p className="dialog-intro">ทอยได้ {result.roll} (ต้องได้มากกว่า {100 - result.chance})</p>
            <p><b>{outcomeText[result.outcome]}</b></p>
            <p className="pv-give__note">ข่าวลือ: {result.rumor}</p>
            <div className="form-actions">
              <button className="primary-button" type="button" onClick={onClose}>ปิด</button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <p className="dialog-intro">ใช้น้ำมันตะเกียง หินเหล็กไฟ และฟางแห้ง อย่างละ 1 ชิ้น ลงมือแล้วหมดทั้งสามชิ้น ไม่ว่าผลจะออกมาอย่างไร</p>
            <div className="pv-seg" role="group" aria-label="เผาที่ใด">
              <button type="button" className={mode === 'own' ? 'is-on' : ''} onClick={() => setMode('own')}>เผาหลักฐานในห้องตัวเอง</button>
              <button type="button" className={mode === 'other' ? 'is-on' : ''} onClick={() => setMode('other')}>ลอบเผาตำหนักผู้อื่น</button>
            </div>

            {mode === 'own' ? (
              <label>
                หลักฐานที่จะเผา
                <select required value={evidence} onChange={(event) => setEvidence(event.target.value)}>
                  <option value="">เลือกสิ่งของ</option>
                  {evidenceChoices.map((item) => {
                    const name = item.item_name ?? item.name
                    return <option key={name} value={name}>{name}</option>
                  })}
                </select>
              </label>
            ) : (
              <>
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
                  <textarea rows="2" required value={access} placeholder="เช่น ปลอมเป็นขันทีส่งถ่าน เข้าทางประตูหลังยามเปลี่ยนเวร"
                    onChange={(event) => setAccess(event.target.value)} />
                </label>
              </>
            )}

            <ul className="pv-arson__rules">
              <li><b>โอกาสสำเร็จ {chance}%</b> ต้องทอยได้มากกว่า {100 - chance}{mode === 'other' && ' (ยิ่งเป้าหมายมีคนเฝ้ามาก ยิ่งยาก)'}</li>
              <li><b>สำเร็จ:</b> {mode === 'own' ? 'หลักฐานหายไป มีข่าวลือว่าเกิดไฟไหม้เล็กน้อย ไม่มีชื่อท่าน' : 'เจ้าของตำหนักทอยรับมือ อาจเสียของ 1 ชิ้นหรือตำหนักเสียหาย ไม่มีผู้ใดบาดเจ็บ'}</li>
              <li><b>ไม่สำเร็จ:</b> {mode === 'own' ? 'ไฟลาม ทีมงานไต่สวน หลักฐานอาจรอด' : 'เวรยามเห็นเงาคน เกิดข่าวลือ แต่ยังไม่รู้ว่าเป็นใคร'}</li>
              <li><b>ทอยได้ 1–5:</b> ถูกจับได้ ข่าวลือเอ่ยชื่อท่าน</li>
            </ul>

            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={onClose}>ยกเลิก</button>
              <button className="primary-button" type="submit" disabled={!ready || submitting}>
                {submitting ? 'กำลังลงมือ…' : 'ลงมือ'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
