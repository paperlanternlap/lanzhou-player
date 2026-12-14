import { useEffect, useState } from 'react'
import Pager from './Pager'
import { usePaged } from '../utils/usePaged'
import { useTall, useWide } from '../utils/useWide'
import { markResultSeen, onSeenChange, readSeenResults } from '../utils/explorationSeen'

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' }).format(new Date(value))
}

const LATEST = 10

export default function ExplorationResultsCard({ missions = [], followers = [], onOpenAll }) {
  const [seen, setSeen] = useState(readSeenResults)
  useEffect(() => onSeenChange(() => setSeen(readSeenResults())), [])
  const results = missions.filter((mission) => mission.status === 'completed').slice(0, LATEST)
  const wide = useWide()
  const tall = useTall()
  const size = wide ? (tall ? 2 : 1) : 3
  const paged = usePaged(results, size)
  const pages = Array.from({ length: paged.total }, (_, index) => results.slice(index * size, (index + 1) * size))
  if (!results.length) return null

  function markRead(id) {
    if (!seen.has(id)) markResultSeen(id)
  }

  return (
    <section className="pv-section">
      <div className="pv-head">
        <span className="pv-mark" aria-hidden="true">探</span><h2>ผลการสำรวจ</h2>
        {wide && paged.multi && <Pager paged={paged} />}
        <button type="button" className="pv-more" onClick={onOpenAll}>ทั้งหมด ›</button>
      </div>
      <div className="pv-panel">
        {/* วางทุกหน้าซ้อนที่เดียวกัน กล่องจะสูงเท่าเดิมตอนเปลี่ยนหน้า */}
        <div className="ex-stack">
        {pages.map((items, index) => (
        <div className={`ex-page${index + 1 === paged.page ? '' : ' is-off'}`} inert={index + 1 !== paged.page} key={index}>
        {items.map((mission) => {
          const who = mission.follower_id == null ? 'ท่าน' : followers.find((person) => person.id === mission.follower_id)?.name || 'ผู้ติดตาม'
          const unread = !seen.has(mission.id)
          return (
            <article className={`ex-row${unread ? ' is-new' : ''}`} key={mission.id} onMouseEnter={() => markRead(mission.id)} onClick={() => markRead(mission.id)}>
              <div className="ex-t"><b>{who} · {mission.destination}</b><time>{formatDate(mission.completed_at || mission.started_at)}</time></div>
              {mission.complication && <p className="ex-warn">สำเร็จ ทว่ามีเหตุไม่คาดฝันระหว่างทาง</p>}
              {mission.result_summary && <p className="ex-text">{mission.result_summary}</p>}
              {mission.reward_item_name && <p className="ex-reward">เข้าคลังแล้ว · {mission.reward_item_name} ×{mission.reward_quantity}</p>}
            </article>
          )
        })}
        </div>
        ))}
        </div>
        {!wide && paged.multi && <Pager paged={paged} />}
      </div>
    </section>
  )
}
