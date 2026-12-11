import { useState } from 'react'
import Motif from './Motif'

// ข้อความจากประวัติในฐานข้อมูลยังใช้คำเก่า แปลงตอนแสดงผล
function toPalaceWords(text) {
  return String(text ?? '')
    .replace(/\bFavor\b/g, 'โปรดปราน')
    .replace(/ไอเท็ม/g, 'สิ่งของ')
    .replace(/อนุมัติโรล/g, 'ทีมงานตรวจผลงานแล้ว')
}

const SHORT_COUNT = 5

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' }).format(new Date(value))
}

export default function ActivityCard({ activities = [] }) {
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? activities : activities.slice(0, SHORT_COUNT)

  return (
    <section className="pv-section">
      <div className="pv-head">
        <span className="pv-mark" aria-hidden="true">記</span><h2>บันทึก</h2>
        {activities.length > SHORT_COUNT && (
          <button type="button" className="pv-more" onClick={() => setExpanded((value) => !value)}>
            {expanded ? 'ย่อ ‹' : 'ดูทั้งหมด ›'}
          </button>
        )}
      </div>
      <div className="pv-panel">
        {shown.length ? shown.map((activity) => {
          const title = toPalaceWords(activity.action ?? activity.title)
          const detail = toPalaceWords(activity.value ?? activity.result)
          return (
            <div className="lg-row" key={activity.id}>
              <time>{formatDate(activity.created_at)}</time>
              <span>{title}{detail ? ` · ${detail}` : ''}</span>
            </div>
          )
        }) : (
          <div className="pv-empty"><Motif name="bamboo" size={44} /><b>ยังไม่มีบันทึก</b><span>ความเคลื่อนไหวในตำหนักจะบันทึกไว้ที่นี่</span></div>
        )}
      </div>
    </section>
  )
}
