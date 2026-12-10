import { useState } from 'react'

function toPalaceWords(text) {
  return String(text ?? '')
    .replace(/\bFavor\b/g, 'โปรดปราน')
    .replace(/ไอเท็ม/g, 'สิ่งของ')
    .replace(/อนุมัติโรล/g, 'ทีมงานตรวจผลงานแล้ว')
}

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export default function LogDialog({ activities = [], onClose }) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLocaleLowerCase('th')
  const rows = activities.map((activity) => ({
    id: activity.id,
    date: activity.created_at,
    title: toPalaceWords(activity.action ?? activity.title),
    detail: toPalaceWords(activity.value ?? activity.result),
  })).filter((row) => !term || `${row.title} ${row.detail}`.toLocaleLowerCase('th').includes(term))

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="dialog pv-dialog pv-log-dialog" role="dialog" aria-modal="true" aria-labelledby="pv-log-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="dialog-close" type="button" aria-label="ปิด" onClick={onClose}>×</button>
        <h2 id="pv-log-title">บันทึกของตำหนัก</h2>
        <p className="pv-log-sub">ทุกความเคลื่อนไหว เรียงจากล่าสุด · ใช้ย้อนดูหลักฐานได้</p>
        <input className="pv-log-search" type="search" placeholder="ค้นหา เช่น ชื่อคน สิ่งของ สถานที่" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="pv-log-list">
          {rows.length ? rows.map((row) => (
            <article key={row.id}>
              <time>{formatDate(row.date)}</time>
              <div><b>{row.title}</b>{row.detail && <p>{row.detail}</p>}</div>
            </article>
          )) : <p className="pv-log-empty">{term ? 'ไม่พบบันทึกที่ตรงกับคำค้น' : 'ยังไม่มีบันทึก'}</p>}
        </div>
        {activities.length >= 30 && <p className="pv-log-sub">แสดง 30 รายการล่าสุด</p>}
      </section>
    </div>
  )
}
