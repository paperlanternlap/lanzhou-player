import Pager from './Pager'
import Motif from './Motif'
import FollowerIcon from './FollowerIcon'
import { followerKind } from '../utils/followerKind'
import { useFitPages } from '../utils/useFitPages'
import { useWide } from '../utils/useWide'
import { followerTypeLabels } from './shop/shopConfig'

const PAGE_SIZE = 5


function FollowerRow({ follower, source }) {
  const exploring = follower.status === 'exploring'
  const mission = follower.activeMission
  const typeLabel = followerTypeLabels[follower.follower_type] || follower.follower_type || 'ผู้ติดตาม'
  const hasProfile = follower.appearance || follower.personality || follower.daily_duty || follower.backstory || follower.description

  return (
    <details className={`fl-row${exploring ? ' is-away' : ''}`}>
      <summary>
        <span className="fl-face">
          {follower.avatar_url
            ? <img src={follower.avatar_url} alt="" loading="lazy" decoding="async" />
            : <span className="fl-glyph"><FollowerIcon kind={followerKind(follower, typeLabel)} size={26} /></span>}
        </span>
        <span className="fl-info">
          <b className="fl-name">{follower.name}</b>
          <small className="fl-meta">{typeLabel}{exploring && <span className="fl-away"> · ออกสำรวจ</span>}</small>
        </span>
        <i className="fl-chev" aria-hidden="true">›</i>
      </summary>
      <div className="fl-profile">
        {exploring && <p className="fl-where"><b>กำลังสำรวจ</b> {mission?.destination || 'ยังไม่ทราบที่หมาย'}</p>}
        {follower.traits?.length > 0 && (
          <p className="fl-traitline">{follower.traits.map((trait, index) => (
            <span key={trait.key}>{index > 0 && ' · '}<span className={trait.kind} title={trait.gm_hint}>{trait.kind === 'talent' ? '+' : '−'} {trait.label}</span></span>
          ))}</p>
        )}
        {source && <p className="fl-source"><b>ที่มา</b> {source}</p>}
        {!hasProfile && <p>ยังไม่มีประวัติ</p>}
        {follower.description && <p>{follower.description}</p>}
        {follower.appearance && <p><b>รูปลักษณ์</b> {follower.appearance}</p>}
        {follower.personality && <p><b>นิสัย</b> {follower.personality}</p>}
        {follower.daily_duty && <p><b>งานประจำวัน</b> {follower.daily_duty}</p>}
        {follower.backstory && <p><b>ความเป็นมา</b> {follower.backstory}</p>}
      </div>
    </details>
  )
}

export default function FollowerCard({ followers = [], onExplore }) {
  const retinue = followers.filter((follower) => follower.source === 'retinue')
  const own = followers.filter((follower) => follower.source !== 'retinue')
  const ordered = [...retinue.map((f) => ({ f, g: 'ผู้ติดตามประจำตำแหน่ง วังจัดให้' })), ...own.map((f) => ({ f, g: 'รับเข้าตำหนักเอง' }))]
  const wide = useWide()
  const [paged, measureRef] = useFitPages(ordered, wide, PAGE_SIZE)

  return (
    <section className="pv-section">
      <div className="pv-head"><span className="pv-mark" aria-hidden="true">人</span><h2>คนของตำหนัก</h2><small>{followers.length} คน</small>{wide && <Pager paged={paged} />}{followers.length > 0 && <button type="button" className="pv-more" onClick={onExplore}>ส่งสำรวจ ›</button>}</div>
      <div className="pv-panel">
        {wide && ordered.length > 0 && (
          <div className="fit-measure" aria-hidden="true" inert>
            <div ref={measureRef}>{ordered.map(({ f, g }) => <div key={f.id}><FollowerRow follower={f} source={g} /></div>)}</div>
          </div>
        )}
        {ordered.length ? (
          <div className={paged.multi ? 'pv-page-body fl-page' : undefined}>
            {paged.items.map(({ f, g }) => (
              <div key={f.id}>
                <FollowerRow follower={f} source={g} />
              </div>
            ))}
          </div>
        ) : (
          <div className="pv-empty"><Motif name="bamboo" size={44} /><b>ยังไม่มีผู้ติดตาม</b><span>รับผู้ติดตามได้ที่โรงเบิกหลวง</span></div>
        )}
        {!wide && <Pager paged={paged} />}
      </div>
    </section>
  )
}
