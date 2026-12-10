import { followerTypeLabels } from './shop/shopConfig'

function FollowerRow({ follower }) {
  const exploring = follower.status === 'exploring'
  const mission = follower.activeMission
  const hasProfile = follower.appearance || follower.personality || follower.daily_duty || follower.backstory || follower.description

  return (
    <details className={`fl-row${exploring ? ' is-away' : ''}`}>
      <summary>
        <span className="fl-face">
          {follower.avatar_url
            ? <img src={follower.avatar_url} alt="" loading="lazy" decoding="async" />
            : <span>{follower.name?.slice(0, 2) || 'ผ'}</span>}
        </span>
        <span className="fl-name">
          <b>{follower.name}</b>
          <small>{followerTypeLabels[follower.follower_type] || follower.follower_type || 'ผู้ติดตาม'}</small>
        </span>
        <span className="fl-traits">
          {follower.traits?.map((trait) => (
            <span key={trait.key} className={`fl-chip ${trait.kind}`} title={trait.gm_hint}>{trait.label}</span>
          ))}
        </span>
        <span className="fl-end">
          {exploring && <span className="fl-away">สำรวจอยู่{mission?.destination ? ` · ${mission.destination}` : ''}</span>}
          <i aria-hidden="true">›</i>
        </span>
      </summary>
      <div className="fl-profile">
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
  const groups = [
    ['ผู้ติดตามประจำตำแหน่ง · วังจัดให้', retinue],
    ['รับเข้าตำหนักเอง', own],
  ].filter(([, list]) => list.length)

  return (
    <section className="pv-section">
      <div className="pv-head"><span className="pv-mark" aria-hidden="true">人</span><h2>คนของตำหนัก</h2><small>{followers.length} คน</small></div>
      <div className="pv-panel">
        {groups.length ? groups.map(([label, list]) => (
          <div key={label}>
            <div className="fl-group">{label}</div>
            {list.map((follower) => <FollowerRow key={follower.id} follower={follower} />)}
          </div>
        )) : (
          <div className="pv-empty"><b>ยังไม่มีผู้ติดตาม</b><span>รับผู้ติดตามได้ที่โรงเบิกหลวง</span></div>
        )}
        {followers.length > 0 && (
          <p className="fl-foot">กดที่ผู้ติดตามเพื่อดูประวัติ · ส่งสำรวจได้ที่ <button type="button" onClick={onExplore}>ออกสำรวจ ›</button></p>
        )}
      </div>
    </section>
  )
}
