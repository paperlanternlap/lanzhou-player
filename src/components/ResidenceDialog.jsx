import { useState } from 'react'

// เลือกเรือนใหม่ตอนเลื่อนขั้น · แสดงเฉพาะหลังที่ยังว่าง
export default function ResidenceDialog({ nextPosition, favorRequired, choices, onClose, onConfirm }) {
  const full = choices.status === 'full'
  const { options } = choices
  const [picked, setPicked] = useState(options.length === 1 ? options[0].name : '')
  const [busy, setBusy] = useState(false)
  // หลังที่เลือกไว้อาจเต็มไปแล้วระหว่างเปิดหน้านี้
  const chosen = options.some((option) => option.name === picked) ? picked : ''

  async function confirm() {
    setBusy(true)
    await onConfirm(chosen || null)
    setBusy(false)
  }

  return (
    <div className="modal-backdrop" onMouseDown={busy ? undefined : onClose}>
      <section className="dialog pv-dialog" role="dialog" aria-modal="true" aria-labelledby="residence-title" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="dialog-close" aria-label="ปิด" onClick={onClose} disabled={busy}>×</button>
        <div className="pv-dialog__head">
          <span className="pv-dialog__glyph" aria-hidden="true">宮</span>
          <div>
            <h2 id="residence-title">{full ? 'ยังไม่มีเรือนว่าง' : 'เลือกตำหนักใหม่'}</h2>
            <p>เลื่อนเป็น{nextPosition} ใช้ความโปรดปราน {Number(favorRequired || 0).toLocaleString('th-TH')}</p>
          </div>
        </div>

        {full ? (
          <p className="residence-full">เลื่อนขั้นได้ตามปกติ แต่จะอยู่{choices.current ? 'ที่เดิม' : 'โดยยังไม่มีตำหนัก'}ไปก่อน ทีมงานจะจัดเรือนให้เมื่อมีที่ว่าง</p>
        ) : (
          <div className="residence-list" role="radiogroup" aria-labelledby="residence-title">
            {options.map((option) => (
              <label key={option.name} className={`residence-option${chosen === option.name ? ' is-on' : ''}`}>
                <input type="radio" name="residence" value={option.name} checked={chosen === option.name} onChange={() => setPicked(option.name)} disabled={busy} />
                <span>
                  <b>{option.name}</b>
                  <small>{option.note}</small>
                  {option.capacity > 1 && (
                    <small className="residence-option__with">
                      ว่าง {option.capacity - option.occupied} จาก {option.capacity} ที่
                      {option.residents.length > 0 && ` อยู่ร่วมกับ ${option.residents.join(', ')}`}
                    </small>
                  )}
                </span>
              </label>
            ))}
          </div>
        )}

        <div className="residence-actions">
          <button type="button" className="pv-btn quiet" onClick={onClose} disabled={busy}>ยังไม่เลื่อน</button>
          <button type="button" className="pv-btn main" onClick={confirm} disabled={busy || (!full && !chosen)}>
            {busy ? 'กำลังเลื่อนขั้น…' : full ? 'เลื่อนขั้น' : 'เลื่อนขั้นและย้าย'}
          </button>
        </div>
      </section>
    </div>
  )
}
