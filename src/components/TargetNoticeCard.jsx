import { useState } from 'react'

const severityLabels = ['', 'เบา', 'กลาง', 'หนัก']

function timeLeft(deadline) {
  const hours = Math.max(0, Math.round((new Date(deadline) - Date.now()) / 3600000))
  return hours > 0 ? `ตอบภายใน ${hours} ชั่วโมง` : 'เลยกำหนดแล้ว ทีมงานจะตามท่านอีกไม่เกินสองวัน'
}

// กล่องแจ้งเป้าหมาย: ไม่บอกว่าใครทำหรือใช้ของอะไร เจ้าของตัวละครเลือกเองว่าผลออกมาแบบไหน
export default function TargetNoticeCard({ notices = [], onAnswer, onRoll, onDone, onFate }) {
  const [picked, setPicked] = useState({})
  const [defense, setDefense] = useState({})
  const [rolled, setRolled] = useState({})
  const [busy, setBusy] = useState(null)
  if (!notices.length) return null

  async function roll(notice) {
    setBusy(notice.id)
    const data = await onRoll(notice.id, notice.defense_items ? defense[notice.id] || '' : undefined)
    setBusy(null)
    if (!data) setDefense((current) => ({ ...current, [notice.id]: undefined }))
    if (data) setRolled((current) => ({ ...current, [notice.id]: data }))
  }

  async function fate(notice, choice) {
    setBusy(notice.id)
    const ok = await onFate(notice.id, choice)
    setBusy(null)
    if (ok) onDone(notice.id)
  }

  async function answer(notice) {
    const choice = notice.options?.length ? picked[notice.id] : 'รับทราบ'
    if (!choice) return
    setBusy(notice.id)
    await onAnswer(notice.id, choice)
    setBusy(null)
  }

  return (
    <section className="pv-section">
      <div className="pv-head"><span className="pv-mark" aria-hidden="true">異</span><h2>มีบางอย่างผิดปกติ</h2><small>{notices.length} เรื่อง</small></div>
      <div className="pv-panel">
        {notices.map((notice) => {
          const done = rolled[notice.id] || (notice.fate_pending ? { roll: notice.roll, reason: notice.reason, result: notice.result, fate_required: true } : null)
          const helpers = notice.defense_items || []
          const mustChoose = helpers.length > 0 && defense[notice.id] === undefined
          return (
          <article className="tn" key={notice.id}>
            <div className="tn-t">
              {notice.severity > 0 && <span className={`pv-sev is-${notice.severity}`}>{severityLabels[notice.severity]}</span>}
              <small>{timeLeft(notice.deadline)}</small>
            </div>
            <p className="tn-n">{notice.notice}</p>
            {notice.needs_roll ? (
              done ? (
                <div className="tn-roll">
                  {done.roll != null && <b className="tn-die">{done.roll}</b>}
                  <div>
                    <p>{done.reason}</p>
                    <p className="tn-res">{done.result}</p>
                    <small>อาการจะออกมาแบบไหน ท่านเป็นผู้เลือกเองในโรล</small>
                  </div>
                </div>
              ) : (
                <>
                  <p className="tn-q">ท่านต้องทอย d6 · ยิ่งได้แต้มสูง ยิ่งได้รับมาก</p>
                  <ul className="tn-bands">
                    <li><b>1</b>ตรวจพบหรือไม่ได้รับสาร ไม่มีผลทางร่างกาย</li>
                    {[...notice.options].reverse().map((option, index) => (
                      <li key={option}><b>{['2', '3', '4–6'][index] || ''}</b>{option}</li>
                    ))}
                  </ul>
                  {helpers.length > 0 && (
                    <>
                      <p className="tn-q">ในคลังของท่านมีของที่ช่วยได้ จะใช้หรือไม่ใช้ก็ได้</p>
                      <div className="tn-opts" role="radiogroup" aria-label="เลือกของที่จะใช้">
                        {[...helpers, null].map((item) => {
                          const value = item?.name || ''
                          const on = defense[notice.id] === value
                          return (
                            <button type="button" key={value || 'none'} role="radio" aria-checked={on} className={on ? 'is-on' : ''}
                              disabled={busy === notice.id}
                              onClick={() => setDefense((current) => ({ ...current, [notice.id]: value }))}>
                              {item ? `ใช้${item.name}` : 'ไม่ใช้ของ'}
                              <small>{item ? `${item.blocks ? 'กันได้ทั้งหมด ไม่ต้องทอย' : 'ทอยแล้วลดผลลง 1 ระดับ'} ใช้ไป 1 ชิ้น จากที่มี ${item.quantity}` : 'เก็บของไว้ แล้วทอยตามปกติ'}</small>
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                  <p className="tn-help">ผู้ติดตามที่ตรงงานช่วยลดแต้มให้เอง 1 แต้ม ส่วนอาการจะออกมาแบบไหน ท่านเลือกเองในโรล</p>
                </>
              )
            ) : notice.options?.length > 0 && (
              <>
                <p className="tn-q">ตัวละครของท่านได้รับผลแบบไหน ท่านเป็นผู้เลือก</p>
                <div className="tn-opts" role="radiogroup" aria-label="เลือกผล">
                  {notice.options.map((option) => (
                    <button type="button" key={option} role="radio" aria-checked={picked[notice.id] === option}
                      className={picked[notice.id] === option ? 'is-on' : ''}
                      onClick={() => setPicked((current) => ({ ...current, [notice.id]: option }))}>{option}</button>
                  ))}
                </div>
              </>
            )}
            <div className="tn-f">
              {notice.needs_roll ? (
                done?.fate_required
                  ? (
                    <div className="tn-fate">
                      <p>พิษนี้ถึงแก่ชีวิต ผลถาวรต้องได้ความยินยอมจากท่าน ท่านเลือกชะตาของตัวละครเอง</p>
                      <div>
                        <button type="button" className="pv-btn main" disabled={busy === notice.id} onClick={() => fate(notice, 'survive')}>ไม่เปิดรับผลถาวร: ป่วยหนักแต่รอด</button>
                        <button type="button" className="pv-btn quiet" disabled={busy === notice.id} onClick={() => fate(notice, 'exile')}>ป่วยซมจนถูกส่งออกจากวัง</button>
                        <button type="button" className="pv-btn danger" disabled={busy === notice.id} onClick={() => fate(notice, 'death')}>ตัวละครเสียชีวิต</button>
                      </div>
                    </div>
                  )
                  : done
                  ? <button type="button" className="pv-btn main" onClick={() => onDone(notice.id)}>รับทราบ</button>
                  : <button type="button" className="pv-btn main" disabled={busy === notice.id || mustChoose} onClick={() => roll(notice)}>{busy === notice.id ? 'กำลังส่ง…' : mustChoose ? 'เลือกก่อนว่าจะใช้ของไหม' : helpers.some((item) => item.blocks && item.name === defense[notice.id]) ? 'ใช้ของชิ้นนี้' : 'ทอยตอบสนอง'}</button>
              ) : <button type="button" className="pv-btn main" disabled={busy === notice.id || (notice.options?.length > 0 && !picked[notice.id])}
                onClick={() => answer(notice)}>{busy === notice.id ? 'กำลังส่ง…' : notice.options?.length ? 'ยืนยัน' : 'รับทราบ'}</button>}
            </div>
          </article>
          )
        })}
      </div>
    </section>
  )
}
