import { useState } from 'react'

const outcomeLabels = {
  critical_success: 'สำเร็จอย่างงดงาม',
  success: 'ของมาถึงมือเงียบ ๆ',
  failure: 'ได้ของ แต่มีคนเห็น',
  critical_failure: 'ของถูกยึดระหว่างทาง',
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('th-TH')
}

function getRiskRule(item) {
  const percent = Number(item.acquisition_success_percent ?? item.success_percent ?? 70)
  const target = 100 - percent
  return { mode: 'target', target, label: `โอกาสผ่าน ${percent}% · ต้องมากกว่า ${target}` }
}

export default function NpcPurchaseRollModal({ item, rp, onClose, onAttempt }) {
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const canAfford = Number(rp || 0) >= Number(item.cost || 0)
  const riskRule = getRiskRule(item)

  async function attempt() {
    setSubmitting(true)
    setError('')
    const response = await onAttempt(item)
    setSubmitting(false)
    if (response.error) {
      setError(response.error)
      return
    }
    setResult(response.data)
  }

  const succeeded = ['success', 'critical_success', 'failure'].includes(result?.resolution_outcome)

  return (
    <div className="modal-backdrop npc-roll-backdrop" onMouseDown={() => !submitting && onClose()}>
      <section
        className="dialog npc-roll-dialog pv-legacy"
        role="dialog"
        aria-modal="true"
        aria-labelledby="npc-roll-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" aria-label="ปิด" disabled={submitting} onClick={onClose}>×</button>
        <span className="eyebrow">เจรจากับ {item.acquisition_channel_name}</span>
        <h2 id="npc-roll-title">{item.name}</h2>

        {!result ? (
          <>
            <p className="nr-desc">{item.description}</p>
            <div className="nr-chips">
              <span><small>ราคา</small><b>{formatNumber(item.cost)} RP</b></span>
              <span><small>โอกาสผ่าน</small><b>{item.acquisition_requires_roll ? `${100 - riskRule.target}%` : 'ไม่ต้องทอย'}</b></span>
              <span><small>ความเสี่ยง</small><b>{item.acquisition_risk_level || 1}/5</b></span>
            </div>
            {item.acquisition_requires_roll ? (
              <>
                <p className="nr-lead">ผู้ขายตกลงแล้ว ที่ต้องทอยคือการลักลอบของเข้าวัง · ทอย d100 ต้องได้มากกว่า {riskRule.target}</p>
                <ul className="nr-outcomes">
                  <li className="is-ok"><b>ผ่าน</b><span>ได้ของ ไม่มีใครรู้</span></li>
                  <li className="is-warn"><b>ไม่ผ่าน</b><span>ได้ของ แต่เกิดข่าวลือว่ามีของต้องห้ามเข้าวัง (ไม่ระบุชื่อ)</span></li>
                  <li className="is-bad"><b>1–5</b><span>ยามยึดของ ยิ่งสนิทกับผู้ขาย ผู้ขายยิ่งช่วยปิดเรื่องให้</span></li>
                </ul>
              </>
            ) : (
              <p className="nr-lead">ไม่ต้องทอย เมื่อยืนยันแล้วอีกฝ่ายจะเริ่มจัดหาให้</p>
            )}
            {item.acquisition_risk_summary && <p className="nr-risk">{item.acquisition_risk_summary}</p>}
            {error && <p className="npc-roll-error">{error}</p>}
            <button
              className="pv-btn main nr-go"
              type="button"
              disabled={submitting || !canAfford}
              onClick={attempt}
            >
              {submitting
                ? 'กำลังเสี่ยงทาย…'
                : !canAfford
                  ? 'RP ไม่เพียงพอ'
                  : item.acquisition_requires_roll ? `ทอย d100 · ใช้ ${formatNumber(item.cost)} RP` : `ยืนยัน · ใช้ ${formatNumber(item.cost)} RP`}
            </button>
            {item.acquisition_requires_roll && <p className="nr-note">หัก RP ทันที แม้ผลไม่ผ่าน</p>}
          </>
        ) : (
          <div className={`npc-roll-result ${succeeded ? 'success' : 'failure'}`}>
            {result.resolution_roll && (
              <div className="npc-roll-versus">
                {result.npc_opposed_roll ? (
                  <>
                    <div className="npc-roll-die npc">
                      <span>NPC</span>
                      <strong>{result.npc_opposed_roll}</strong>
                    </div>
                    <b>ปะทะ</b>
                  </>
                ) : (
                  <>
                    <div className="npc-roll-die target">
                      <span>ต้องมากกว่า</span>
                      <strong>{riskRule.target}</strong>
                    </div>
                    <b>เกณฑ์</b>
                  </>
                )}
                <div className="npc-roll-die player">
                  <span>ผู้เล่น</span>
                  <strong>{result.resolution_roll}</strong>
                </div>
              </div>
            )}
            <h3>{result.resolution_outcome ? outcomeLabels[result.resolution_outcome] : 'รับคำขอแล้ว'}</h3>
            <p>
              {succeeded && result.resolution_outcome !== 'failure'
                ? `หัก ${formatNumber(result.charged_amount)} RP แล้ว อีกฝ่ายกำลังจัดหา ${item.name}`
                : result.resolution_outcome === 'failure'
                  ? `หัก ${formatNumber(result.charged_amount)} RP แล้ว ของกำลังมาถึง แต่มีข่าวลือแพร่ออกไป`
                  : result.resolution_outcome
                  ? `ของถูกยึด · ${result.smuggling_note || 'โปรดรอทีมงานแจ้งผล'}`
                  : `ส่งคำขอเจรจาซื้อ ${item.name} แล้ว`}
            </p>
            <button className="primary-button npc-roll-action" type="button" onClick={onClose}>รับทราบ</button>
          </div>
        )}
      </section>
    </div>
  )
}
