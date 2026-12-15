import { useState } from 'react'
import { formatNumber } from '../utils/formatters'
import { categoryGlyphs, categoryLabels } from '../utils/itemLabels'

const bondLabels = ['รู้จัก', 'คุ้นเคย', 'ไว้ใจ', 'สนิท']
const riskLabel = (level) => (level >= 4 ? 'สูง' : level === 3 ? 'กลาง' : 'ต่ำ')
const riskClass = (level) => (level >= 4 ? 'risk-h' : level === 3 ? 'risk-m' : 'risk-l')

function Bond({ level = 0 }) {
  return (
    <span className="ct-bond" aria-label={`ความสนิท ${level} จาก 3`}>
      <span className="ct-dots">{'●'.repeat(level)}<i>{'●'.repeat(Math.max(0, 3 - level))}</i></span>
      {bondLabels[level] || ''}
    </span>
  )
}

export default function ContactDialog({ contacts, unknownCount = 0, shopItems = [], rp, favor, loading, onBuyItem, onClose }) {
  const [activeId, setActiveId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const active = contacts?.find((contact) => contact.id === activeId)

  const itemsFor = (contact) => {
    const rules = new Map((contact.items || []).map((rule) => [rule.id, rule]))
    return shopItems
      .filter((item) => rules.has(item.id))
      .map((item) => ({ ...item, min_relationship: rules.get(item.id).min_relationship || 0, success_percent: rules.get(item.id).success_percent }))
      .sort((a, b) => a.min_relationship - b.min_relationship || a.cost - b.cost)
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="dialog pv-dialog sp-dialog ct-dialog" role="dialog" aria-modal="true" aria-label="ลอบติดต่อ"
        onMouseDown={(event) => event.stopPropagation()}>
        <button className="dialog-close" type="button" aria-label="ปิด" onClick={onClose}>×</button>
        <div className="sp">
          <header className="sp-top ct-top">
            <div><h2>ลอบติดต่อ</h2><p className="ct-motto">เรื่องนี้ ท่านไม่ควรให้ผู้ใดรู้</p></div>
            {rp != null && <div className="sp-wallet"><small>RP ของท่าน</small><b>{formatNumber(rp)}</b>{favor != null && <small>โปรดปราน {formatNumber(favor)}</small>}</div>}
          </header>

          {loading ? <div className="sp-empty">ข้าน้อยกำลังส่งคนไปติดต่อ…</div> : !active ? (
            <div className="ct-pad">
              <div className="ct-grid">
                {(contacts || []).map((contact) => {
                  const count = itemsFor(contact).length
                  return (
                    <button key={contact.id} type="button" className="ct-card" onClick={() => { setActiveId(contact.id); setOpenId(null) }}>
                      <span className="ct-who"><span className="ct-face">{String(contact.name).slice(0, 1)}</span>
                        <span><b>{contact.name}</b><small>{contact.role}</small></span></span>
                      <Bond level={contact.level} />
                      {contact.offer && <span className="ct-offer">{contact.offer}</span>}
                      <span className="ct-foot"><span>{count ? `${count} รายการ` : 'ยังไม่มีของ'}</span><span>ติดต่อ ›</span></span>
                    </button>
                  )
                })}
                {unknownCount > 0 && (
                  <div className="ct-card unknown">
                    <span className="ct-who"><span className="ct-face">?</span>
                      <span><b>ยังไม่รู้จัก · {unknownCount} คน</b><small>ขันที หมอ นางกำนัล ช่าง…</small></span></span>
                    <span className="ct-offer">พบได้จากการสำรวจ เหตุการณ์ หรือมีผู้แนะนำ</span>
                  </div>
                )}
              </div>
              {!contacts?.length && <p className="ct-hint">ท่านยังไม่รู้จักผู้ใด ลองออกสำรวจหรือโรลกับผู้คนในวัง</p>}
              <p className="ct-hint">ของที่ต้องทอยคือของที่ต้องลอบเอาเข้าวัง อาจมีคนเห็นหรือถูกยามยึด</p>
            </div>
          ) : (
            <div className="ct-pad">
              <button type="button" className="ct-back" onClick={() => setActiveId(null)}>‹ ผู้ติดต่อทั้งหมด</button>
              <div className="ct-profile">
                <span className="ct-face big">{String(active.name).slice(0, 1)}</span>
                <span><b>{active.name}</b><small>{active.role}</small></span>
                <span className="ct-profile__bond"><Bond level={active.level} /><small>ระดับ {active.level}/3</small></span>
              </div>
              {active.greeting && <p className="ct-say">{active.greeting}</p>}

              <div className="sp-list ct-list">
                {itemsFor(active).map((item) => {
                  const open = openId === item.id
                  const locked = (active.level || 0) < item.min_relationship
                  const isOut = item.is_limited && item.stock_quantity <= 0
                  const blocked = item.can_request === false
                  const cost = item.cost || 0
                  const isFavor = item.price_currency === 'favor'
                  const unit = isFavor ? 'โปรดปราน' : 'RP'
                  const balance = isFavor ? favor : rp
                  const canAfford = balance == null || balance >= cost
                  const disabled = locked || isOut || blocked || !canAfford
                  const roll = item.acquisition_requires_roll
                  return (
                    <div key={item.id} className={`sp-row${open ? ' open' : ''}${locked || isOut ? ' off' : ''}`}>
                      <button type="button" className="sp-head" aria-expanded={open} onClick={() => setOpenId(open ? null : item.id)}>
                        <span className={`sp-g ${item.use_category || 'general'}`}>{categoryGlyphs[item.use_category] || '物'}</span>
                        <span className="sp-name"><b>{item.name}</b>
                          <span className="sp-tags">
                            <span className="sp-tag">{categoryLabels[item.use_category] || 'ทั่วไป'}</span>
                            {locked && <span className="sp-tag">ต้องสนิท {'●'.repeat(item.min_relationship)}</span>}
                            {roll && <span className="sp-tag gold">ต้องทอย{item.success_percent ? ` ${item.success_percent}%` : ''}</span>}
                            {item.acquisition_risk_level > 1 && <span className={`sp-tag ${riskClass(item.acquisition_risk_level)}`}>เสี่ยง{riskLabel(item.acquisition_risk_level)}</span>}
                            {item.is_limited && <span className={`sp-tag${isOut ? ' risk-h' : ''}`}>{isOut ? 'หมดแล้ว' : `เหลือ ${item.stock_quantity}`}</span>}
                          </span>
                        </span>
                        <span className="sp-price">{formatNumber(cost)} <small>{unit}</small></span>
                        <i className="sp-chev" aria-hidden="true">›</i>
                      </button>
                      {open && (
                        <div className="sp-body">
                          <p>{item.description || 'ยังไม่มีคำบรรยาย'}</p>
                          {confirmId === item.id ? (
                            <div className="sp-confirm">
                              <span>ใช้ {formatNumber(cost)} {unit} แลก <b>{item.name}</b>?</span>
                              <button type="button" className="sp-btn solid" onClick={() => { setConfirmId(null); onBuyItem?.(item) }}>ยืนยัน</button>
                              <button type="button" className="sp-btn" onClick={() => setConfirmId(null)}>ยกเลิก</button>
                            </div>
                          ) : (
                          <div className="sp-acts">
                            <button type="button" className="sp-btn solid" disabled={disabled} onClick={() => (roll ? onBuyItem?.(item) : setConfirmId(item.id))}>
                              {locked ? 'ยังซื้อไม่ได้' : isOut ? 'ของหมด' : blocked ? item.action_label || 'ยังไม่ผ่านเงื่อนไข' : `${roll ? 'ซื้อและทอย' : isFavor ? 'แลก' : 'ซื้อ'} · ${formatNumber(cost)} ${unit}`}
                            </button>
                            {locked && <span className="sp-hint">ต้องสนิทระดับ {item.min_relationship}</span>}
                            {!locked && !isOut && !canAfford && <span className="sp-hint">{unit}ไม่พอ</span>}
                            {!disabled && roll && <span className="sp-hint">ต้องลอบเอาเข้าวัง อาจมีคนเห็น</span>}
                            {!disabled && !roll && balance != null && <span className="sp-hint">เหลือ {formatNumber(balance - cost)} {unit}</span>}
                          </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
                {!itemsFor(active).length && <div className="sp-empty"><strong>ตอนนี้ยังไม่มีของ</strong><p>ลองกลับมาใหม่ในสัปดาห์อื่น</p></div>}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
