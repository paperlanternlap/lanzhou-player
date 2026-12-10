import { useEffect, useState } from 'react'
import { markResultSeen, onSeenChange, readSeenResults } from '../utils/explorationSeen'

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' }).format(new Date(value))
}

export default function ExplorationResultsCard({ missions = [], followers = [], onOpenAll }) {
  const [seen, setSeen] = useState(readSeenResults)
  useEffect(() => onSeenChange(() => setSeen(readSeenResults())), [])
  const results = missions.filter((mission) => mission.status === 'completed').slice(0, 3)
  if (!results.length) return null

  function markRead(id) {
    if (!seen.has(id)) markResultSeen(id)
  }

  return (
    <section className="pv-section">
      <div className="pv-head">
        <span className="pv-mark" aria-hidden="true">探</span><h2>ผลการสำรวจ</h2>
        <button type="button" className="pv-more" onClick={onOpenAll}>ทั้งหมด ›</button>
      </div>
      <div className="pv-panel">
        {results.map((mission) => {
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
    </section>
  )
}
