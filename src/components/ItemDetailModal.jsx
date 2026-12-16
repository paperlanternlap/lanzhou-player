import { useEffect, useState } from 'react'
import { getItemUseMeta } from '../services/playerService'
import { categoryGlyphs } from '../utils/itemLabels'

// แบบฟอร์มเปลี่ยนตามหมวดของ · target: none = ไม่มีเป้าหมาย, choose = ตัวท่านเอง/ผู้อื่น, other = ต้องเลือกผู้อื่น
const severityLabels = ['ป้องกันตัว', 'เบา', 'กลาง', 'หนัก']
const followerLabels = {
  observant_maid: 'นางกำนัลช่างสังเกต',
  seamstress: 'ช่างเย็บถัก',
  cook: 'คนครัว',
  kitchen_maid: 'นางกำนัลห้องเครื่อง',
  physician_aide: 'ผู้ช่วยหมอ',
}

// สิ่งที่เป้าหมายใช้ขวางได้ แยกตามความแรง (ตรงกับที่ระบบคำนวณตอนเป้าหมายทอยตอบสนอง)
function counterLines(meta) {
  if (!meta) return []
  const lines = []
  if (meta.food_poison) {
    lines.push(['กันได้ทั้งหมด', 'เป้าหมายมีนางกำนัลผู้ตรวจพิษ (เว้นแต่ท่านเข้าถึงผ่านผู้ตรวจพิษคนนั้นเอง)'])
    if (meta.needle_detects) lines.push(['กันได้ทั้งหมด', 'เป้าหมายใช้เข็มเงินตรวจอาหารในวันนั้น'])
    else lines.push(['เข็มเงินตรวจไม่ได้', 'ของชิ้นนี้ทำให้เข็มเงินไม่ดำ'])
  }
  if (meta.counter_items?.length) lines.push(['กันได้ทั้งหมด', `เป้าหมายมี${meta.counter_items.join(' หรือ ')}ในคลัง และเลือกใช้ 1 ชิ้น`])
  if (meta.counter_reduce_items?.length) lines.push(['ลดผล 1 ระดับ', `เป้าหมายมี${meta.counter_reduce_items.join(' หรือ ')}ในคลัง และเลือกใช้ 1 ชิ้น`])
  if (meta.counter_follower_types?.length) {
    lines.push(['ทอยตอบสนอง −1', `เป้าหมายมีผู้ติดตามเป็น${meta.counter_follower_types.map((type) => followerLabels[type] || type).join(' หรือ ')}`])
  }
  if (!lines.length && meta.counter_hint) lines.push(['อื่น ๆ', meta.counter_hint])
  return lines
}

const categoryForms = {
  access: { target: 'none', type: 'unlock', effect: 'จะใช้อย่างไร', example: 'ใช้แผนที่หาทางลับใต้ตำหนักเย็น' },
  story: { target: 'none', type: 'self', effect: 'จะทำอะไรกับสิ่งนี้', example: 'เปิดอ่านบันทึกของพระสนมองค์ก่อน' },
  medicine: { target: 'choose', type: null, choose: 'ใช้กับ', effect: 'ต้องการให้เกิดผลอะไร', example: 'ดื่มยาบำรุงก่อนเข้าเฝ้า' },
  defense: { target: 'choose', type: 'defense', choose: 'ป้องกันผู้ใด', effect: 'ป้องกันจากสิ่งใด', example: 'ใช้เข็มเงินตรวจอาหารทุกมื้อในสัปดาห์นี้' },
  favor: { target: 'choose', type: null, choose: 'ใช้กับ', effect: 'จะใช้อย่างไร', example: 'จุดกำยานกลิ่นเหมยตอนฝ่าบาทเสด็จ' },
  secret: { target: 'other', type: 'secret_plan', effect: 'ต้องการให้เกิดผลอะไร', example: 'ให้นางกำนัลแอบใส่ผงในชาของกุ้ยเฟย' },
  general: { target: 'choose', type: null, choose: 'ใช้กับ', effect: 'ต้องการให้เกิดผลอะไร', example: 'สวมปิ่นหยกไปงานเลี้ยงชมจันทร์' },
}

export default function ItemDetailModal({
  item,
  draft = null,
  characters = [],
  currentCharacterId,
  followers = [],
  onClose,
  onSubmit,
}) {
  const form = categoryForms[item.use_category] || categoryForms.general
  const targetMode = item.requires_target ? 'other' : form.target
  // draft = คำขอเดิมที่ทีมงานส่งกลับมาให้แก้
  const draftTarget = draft?.target_character_id && String(draft.target_character_id) !== String(currentCharacterId)
    ? String(draft.target_character_id) : ''
  const [useOn, setUseOn] = useState(() => {
    if (draft) return draftTarget ? 'other' : 'self'
    return targetMode === 'other' ? 'other' : 'self'
  })
  const [targetCharacterId, setTargetCharacterId] = useState(draftTarget)
  const [actorName, setActorName] = useState(draft?.actor_name || '')
  const [useChannel, setUseChannel] = useState(draft?.use_channel || item.default_channel || '')
  const [desiredEffect, setDesiredEffect] = useState(draft?.desired_effect || '')
  const [details, setDetails] = useState(draft?.details || '')
  const [roleUrl, setRoleUrl] = useState(draft?.role_url || '')
  const [accessMethod, setAccessMethod] = useState(draft?.access_method || '')
  const actors = followers.filter((person) => person.active !== false)
  const [meta, setMeta] = useState(null)

  useEffect(() => {
    if (!item.item_id) return
    let alive = true
    getItemUseMeta(item.item_id).then(({ data }) => { if (alive) setMeta(data || null) })
    return () => { alive = false }
  }, [item.item_id])
  const severity = meta?.severity ?? null
  const outcomes = meta?.target_outcomes || []
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const hasTarget = targetMode !== 'none'
  const onOther = hasTarget && useOn === 'other'
  const requestType = form.type || (onOther ? 'target' : 'self')
  const canRequest = Boolean(item.item_id)
  const needsAccess = onOther && Boolean(meta?.requires_access)
  const ready = desiredEffect.trim() && roleUrl.trim() && (!onOther || (targetCharacterId && (!needsAccess || accessMethod.trim())))

  async function handleSubmit(event) {
    event.preventDefault()
    if (!ready) return

    setSubmitting(true)
    setError('')
    const result = await onSubmit({
      itemId: item.item_id,
      requestType,
      targetCharacterId: onOther ? Number(targetCharacterId) : requestType === 'unlock' ? null : Number(currentCharacterId),
      actorName: actorName.trim(),
      useChannel: useChannel.trim(),
      desiredEffect: desiredEffect.trim(),
      details: details.trim(),
      roleUrl: roleUrl.trim(),
      accessMethod: onOther ? accessMethod.trim() : '',
      secrecyLevel: 'normal',
    })
    setSubmitting(false)

    if (result?.error) {
      setError(
        result.error.message?.includes('does not have this item')
          ? 'ขออภัย ไม่พบสิ่งของชิ้นนี้ในคลัง โปรดรีเฟรชหน้า'
          : result.error.message?.includes('Target character is required')
            ? 'โปรดเลือกผู้ที่จะใช้ด้วย'
            : result.error.message?.includes('not open for revision')
              ? 'คำขอนี้ส่งไปแล้วหรือทีมงานปิดแล้ว โปรดรีเฟรชหน้า'
              : 'ขออภัย ส่งคำขอไม่สำเร็จ โปรดลองใหม่อีกคราเถิด',
      )
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="dialog pv-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" aria-label="ปิด" onClick={onClose}>×</button>
        <header className="pv-dialog__head">
          <span className="pv-dialog__glyph" aria-hidden="true">{categoryGlyphs[item.use_category] || '物'}</span>
          <div>
            <h2 id="item-detail-title">{draft ? 'แก้คำขอใช้' : 'ขอใช้'} {item.item_name ?? item.name}</h2>
            <p>{draft ? 'พักของไว้ให้แล้ว' : 'มี'} {item.quantity} ชิ้น{item.requires_roll ? ' · ต้องทอยตอนใช้' : ''}{severity !== null && <span className={`pv-sev is-${severity}`}>{severityLabels[severity]}</span>}</p>
          </div>
        </header>

        {!canRequest ? (
          <p className="pv-dialog__note">สิ่งของชิ้นนี้ยังไม่อาจใช้ผ่านระบบ โปรดแจ้งทีมงาน</p>
        ) : (
          <form className="pv-form" onSubmit={handleSubmit}>
            {draft?.staff_note && <p className="role-revision-note">สิ่งที่ต้องแก้ไข: {draft.staff_note}</p>}
            {(targetMode === 'choose' || targetMode === 'other') && (
              <div className="pv-form__field">
                <span className="pv-form__label">{form.choose || 'ใช้กับ'}</span>
                <div className="pv-seg" role="radiogroup" aria-label={form.choose || 'ใช้กับ'}>
                  {[['self', 'ตัวท่านเอง'], ['other', 'ผู้อื่น']].map(([value, label]) => (
                    <button key={value} type="button" role="radio" aria-checked={useOn === value} className={useOn === value ? 'is-on' : ''}
                      onClick={() => { setUseOn(value); setTargetCharacterId(''); setActorName('') }}>{label}</button>
                  ))}
                </div>
              </div>
            )}

            {onOther && (
              <>
                <div className="pv-form__row">
                  <label>
                    {item.requires_target || form.target === 'other' ? 'เป้าหมาย' : 'ผู้ใด'}
                    <select required value={targetCharacterId} onChange={(event) => setTargetCharacterId(event.target.value)}>
                      <option value="">เลือกตัวละคร</option>
                      {characters
                        .filter((character) => String(character.id) !== String(currentCharacterId))
                        .map((character) => (
                          <option key={character.id} value={character.id}>{character.character_name}</option>
                        ))}
                    </select>
                  </label>
                  <label>
                    ผู้ลงมือ
                    <select value={actorName} onChange={(event) => setActorName(event.target.value)}>
                      <option value="">ท่านลงมือเอง</option>
                      {actorName && !actors.some((person) => person.name === actorName) && (
                        <option value={actorName}>ให้ {actorName} ลงมือ</option>
                      )}
                      {actors.map((person) => (
                        <option key={person.id} value={person.name}>ให้ {person.name} ลงมือ</option>
                      ))}
                    </select>
                  </label>
                </div>
                {onOther && (<>
                {needsAccess && (
                <label>
                  เข้าถึงตัวหรือของของเป้าหมายอย่างไร
                  <textarea required rows="2" value={accessMethod}
                    placeholder="เช่น ติดสินบนนางกำนัลห้องเครื่องให้ใส่ในชา หรือให้ผู้ติดตามไปที่ลานซักผ้า"
                    onChange={(event) => setAccessMethod(event.target.value)} />
                </label>
                )}
                <details className="pv-rules">
                  <summary>{severity >= 2 ? 'ทอยแล้วจะเกิดอะไร เป้าหมายโดนแค่ไหน และอะไรขวางท่านได้' : 'สิ่งของนี้ได้ผลอย่างไร และอะไรขวางท่านได้'} <span>อ่านก่อนส่ง</span></summary>
                  <ul>
                    {severity >= 2 ? (
                      <>
                        <li><b>ทอยสำเร็จ</b> ใช้ของสำเร็จ</li>
                        <li><b>ทอยพลาด</b> เกิดข่าวลือย้อนกลับมาถึงตัวท่าน</li>
                        <li><b>ถ้าเป้าหมายมีของแก้ทางหรือคนคอยกัน</b> คนคอยกันช่วยให้เอง ส่วนของแก้ทาง เป้าหมายเลือกเองว่าจะใช้ไหม (ดู "สิ่งที่อาจขวางท่าน")</li>
                        <li><b>ถ้าเป้าหมายไม่ได้ป้องกัน</b> เป้าหมายจะทอย d6 ยิ่งได้แต้มสูง ยิ่งได้รับมาก
                          <ul className="pv-rules__counters">
                            <li><i>ได้ 1</i>ตรวจพบหรือไม่ได้รับสาร ไม่มีผลทางร่างกาย</li>
                            <li><i>ได้ 2</i>โดนแบบเบา{outcomes.length ? `: ${outcomes[outcomes.length - 1]}` : ''}</li>
                            <li><i>ได้ 3</i>โดนปานกลาง{outcomes.length ? `: ${outcomes[Math.min(1, outcomes.length - 1)]}` : ''}</li>
                            <li><i>ได้ 4–6</i>โดนหนัก{outcomes.length ? `: ${outcomes[0]}` : ''}</li>
                          </ul>
                          <small className="pv-rules__note">อาการจะออกมาแบบไหน เป้าหมายเป็นคนเลือกเองในโรล</small>
                        </li>
                      </>
                    ) : severity === 1 ? (
                      <li>ไม่ต้องทอย สิ่งของนี้กระทบแค่โอกาสหรือข่าวสาร ไม่แตะตัวผู้ใด</li>
                    ) : null}
                    {severity < 2 && outcomes.length > 0 && <li><b>ผลที่เป้าหมายอาจได้</b> {outcomes.join(' / ')}</li>}
                    {counterLines(meta).length > 0 && (
                      <li><b>สิ่งที่อาจขวางท่าน</b>
                        <ul className="pv-rules__counters">
                          {counterLines(meta).map(([strength, text]) => <li key={text}><i>{strength}</i>{text}</li>)}
                        </ul>
                      </li>
                    )}
                  </ul>
                </details>
                </>)}
              </>
            )}

            <label>
              {form.effect}
              <textarea required rows="2" value={desiredEffect} placeholder={`เช่น ${form.example}`} onChange={(event) => setDesiredEffect(event.target.value)} />
            </label>

            <label>
              แนบลิงก์โรลที่ใช้สิ่งของ
              <input type="url" required value={roleUrl} placeholder="https://" onChange={(event) => setRoleUrl(event.target.value)} />
            </label>

            <details className="pv-form__more" open={draft?.details ? true : undefined}>
              <summary>เพิ่มเติม (ไม่บังคับ)</summary>
              <label>
                สถานที่
                <input value={useChannel} onChange={(event) => setUseChannel(event.target.value)} />
              </label>
              <label>
                รายละเอียด
                <textarea rows="2" value={details} onChange={(event) => setDetails(event.target.value)} />
              </label>
            </details>

            <p className="pv-dialog__note">{draft ? 'ใช้ของชิ้นเดิมที่พักไว้ ไม่หักเพิ่ม' : meta?.reusable ? 'ข้าน้อยจะพักของไว้ระหว่างรอผล ของชิ้นนี้ใช้ซ้ำได้ เมื่อทีมงานปิดเรื่องจะคืนเข้าคลัง' : 'ข้าน้อยจะพักของไว้ 1 ชิ้นระหว่างรอผล หากไม่อนุมัติจะคืนให้'}</p>
            {error && <p className="form-error">{error}</p>}

            <div className="pv-form__actions">
              <button className="pv-btn quiet" type="button" onClick={onClose}>ยกเลิก</button>
              <button className="pv-btn main" type="submit" disabled={submitting || !ready}>
                {submitting ? 'กำลังส่ง…' : draft ? 'ส่งใหม่' : 'ส่งคำขอใช้'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
