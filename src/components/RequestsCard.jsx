import Pager from './Pager'
import Motif from './Motif'
import { useFitPages } from '../utils/useFitPages'
import { useWide } from '../utils/useWide'

const PAGE_SIZE = 4

const roleStatus = {
  pending: ['รอทีมงาน', 'wait'],
  revision: ['ส่งกลับแก้ไข', 'back'],
  rejected: ['ไม่อนุมัติ', 'back'],
}
const acquisitionStatus = {
  submitted: ['รอทีมงาน', 'wait'],
  approved: ['อนุมัติ', 'ok'],
  awaiting_roll: ['รอทอยจัดหา', 'gold'],
  risk_review: ['รอสรุปผล', 'gold'],
  procuring: ['กำลังจัดหา', 'gold'],
  ready: ['พร้อมส่งมอบ', 'ok'],
  rejected: ['ไม่อนุมัติ', 'back'],
  cancelled: ['ยกเลิก', 'wait'],
}
const useStatus = {
  submitted: ['รอทีมงาน', 'wait'],
  revision: ['ส่งกลับแก้ไข', 'back'],
  approved: ['อนุมัติ', 'ok'],
  action_pending: ['ทีมงานกำลังดำเนินการ', 'gold'],
  awaiting_player: ['รอท่าน', 'back'],
  completed: ['เสร็จสิ้น', 'ok'],
  rejected: ['ไม่อนุมัติ', 'back'],
}

const useRollStatus = {
  success: ['ทอยสำเร็จ', 'ok'],
  failure: ['ทอยพลาด', 'back'],
  critical_failure: ['พลาดร้ายแรง', 'back'],
}

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' }).format(new Date(value))
}

function RequestRow({ entry }) {
  return (
    <article className={`rq${entry.note || entry.roll ? ' has-reply' : ''}`}>
      <div className="rq-t"><b>{entry.title}</b><span className={`rq-pill ${entry.status[1]}`}>{entry.status[0]}</span></div>
      {entry.roll && <p className="rq-roll">{entry.roll}</p>}
      {entry.note && <p className="rq-r">ทีมงาน: {entry.note}</p>}
      <div className="rq-f">
        <time>{formatDate(entry.date)}</time>
        {entry.action && <button type="button" className={`rq-btn${entry.action.tone === 'red' ? ' red' : ''}`} onClick={entry.action.run}>{entry.action.label}</button>}
      </div>
    </article>
  )
}

export default function RequestsCard({
  roleSubmissions = [],
  acquisitions = [],
  itemUses = [],
  onEditRole,
  onAcknowledgeRole,
  onAcknowledgeAcquisition,
  onRollUse,
  onEditUse,
}) {
  const entries = [
    ...roleSubmissions.filter((item) => roleStatus[item.status]).map((item) => ({
      key: `role-${item.id}`,
      title: `ผลงาน · ${item.submission_type}`,
      status: roleStatus[item.status],
      note: item.staff_note,
      date: item.submitted_at,
      action: item.status === 'revision'
        ? { label: 'แก้ไขแล้วส่งใหม่', tone: 'red', run: () => onEditRole?.(item) }
        : item.status === 'rejected' ? { label: 'รับทราบ', run: () => onAcknowledgeRole?.(item.id) } : null,
    })),
    ...itemUses.map((item) => ({
      key: `use-${item.id}`,
      title: `ขอใช้ · ${item.item_name}${item.quantity > 1 ? ` ×${item.quantity}` : ''}`,
      status: item.use_roll_result
        ? useRollStatus[item.use_roll_result]
        : item.use_roll_percent ? ['รอท่านทอย', 'back'] : useStatus[item.status] || [item.status, 'wait'],
      roll: item.use_roll != null ? `ทอยได้ ${item.use_roll} (ต้องมากกว่า ${100 - item.use_roll_percent})` : null,
      note: item.status === 'submitted' ? null : item.staff_note,
      date: item.updated_at || item.submitted_at,
      action: item.status === 'revision'
        ? { label: 'แก้ไขแล้วส่งใหม่', tone: 'red', run: () => onEditUse?.(item) }
        : item.use_roll_percent && item.use_roll == null
        ? { label: `ทอย · โอกาส ${item.use_roll_percent}%`, tone: 'red', run: () => onRollUse?.(item) } : null,
    })),
    ...acquisitions.filter((item) => item.status !== 'completed').map((item) => ({
      key: `buy-${item.id}`,
      title: `สั่งจัดหา · ${item.item_name} ×${item.quantity}`,
      status: acquisitionStatus[item.status] || [item.status, 'wait'],
      note: item.staff_note,
      date: item.updated_at || item.submitted_at,
      action: ['rejected', 'cancelled'].includes(item.status)
        ? { label: 'รับทราบ', run: () => onAcknowledgeAcquisition?.(item.id) } : null,
    })),
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
  const wide = useWide()
  const [paged, measureRef] = useFitPages(entries, wide, PAGE_SIZE)

  const replies = entries.filter((entry) => entry.note).length

  return (
    <section className="pv-section">
      <div className="pv-head"><span className="pv-mark" aria-hidden="true">書</span><h2>คำร้องของท่าน</h2>{replies > 0 && <small>ตอบกลับ {replies} เรื่อง</small>}{wide && <Pager paged={paged} />}</div>
      <div className="pv-panel">
        {wide && entries.length > 0 && (
          <div className="fit-measure" aria-hidden="true" inert>
            <div ref={measureRef}>{entries.map((entry) => <RequestRow entry={entry} key={entry.key} />)}</div>
          </div>
        )}
        <div className={paged.multi ? 'pv-page-body rq-page' : undefined}>
        {entries.length ? paged.items.map((entry) => <RequestRow entry={entry} key={entry.key} />) : (
          <div className="pv-empty"><Motif name="bamboo" size={44} /><b>ยังไม่มีคำร้อง</b><span>ผลงาน คำขอใช้สิ่งของ และการสั่งจัดหา จะแสดงที่นี่</span></div>
        )}
        </div>
        {!wide && <Pager paged={paged} />}
      </div>
    </section>
  )
}
