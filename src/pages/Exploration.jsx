import { useCallback, useEffect, useRef, useState } from 'react'
import { markResultSeen } from '../utils/explorationSeen'
import { Link } from 'react-router-dom'
import PalaceMap from '../components/PalaceMap'
import Motif from '../components/Motif'
import FollowerIcon from '../components/FollowerIcon'
import { followerKind } from '../utils/followerKind'
import { followerTypeLabels } from '../components/shop/shopConfig'
import { PALACE_LOCATIONS, findMapLocation } from '../data/palaceMap'
import { canFollowerAccessLocation } from '../utils/followerExploration'
import { getPlayerFollowers } from '../services/playerService'
import { explorationError, getExplorationHistory, getExplorationMap, getNightStatus, startMapExploration } from '../services/explorationService'
import './exploration.css'

function gameDay(date) {
  const shifted = new Date(date.getTime() + 2 * 3600 * 1000)
  return shifted.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
}

const STATE_PATHS = {
  wait: <path d="M4.5 2.5h7M4.5 13.5h7M5.5 2.5c0 3 5 3 5 5.5s-5 2.5-5 5.5M10.5 2.5c0 3-5 3-5 5.5s5 2.5 5 5.5" />,
  done: <path d="M3.5 8.5l3 3 6-7" />,
  lock: <><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" /><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" /></>,
  chain: <><rect x="1.8" y="5.6" width="7" height="4.8" rx="2.4" /><rect x="7.2" y="5.6" width="7" height="4.8" rx="2.4" /></>,
}
const StateIcon = ({ name }) => (
  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{STATE_PATHS[name]}</svg>
)
const SunIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity=".25" />
    <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
  </svg>
)
const MoonIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1.5v2.3" />
    <rect x="9" y="3.8" width="6" height="1.8" rx=".5" fill="currentColor" />
    <path d="M9.2 5.6C5.6 6.6 4.6 9.4 4.6 11.6s1 5 4.6 6h5.6c3.6-1 4.6-3.8 4.6-6s-1-5-4.6-6Z" fill="#d9483b" stroke="#a8322a" />
    <path d="M12 5.6v12M9.2 5.8c-1.3 1.5-1.8 3.6-1.8 5.8s.5 4.3 1.8 5.8M14.8 5.8c1.3 1.5 1.8 3.6 1.8 5.8s-.5 4.3-1.8 5.8" stroke="#f6c66a" strokeWidth=".9" />
    <rect x="9" y="17.6" width="6" height="1.8" rx=".5" fill="currentColor" />
    <path d="M10.5 19.4v3M12 19.4v3.4M13.5 19.4v3" stroke="#e0a024" />
  </svg>
)

export default function Exploration({ characterId, onChanged, initialFollowerId, initialTab }) {
  const [locations, setLocations] = useState([])
  const [followers, setFollowers] = useState([])
  const [history, setHistory] = useState([])
  const [selectedLabel, setSelectedLabel] = useState(null)
  const [picked, setPicked] = useState(() => new Set(initialFollowerId ? [String(initialFollowerId)] : []))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mapError, setMapError] = useState(false)
  const [peopleError, setPeopleError] = useState(false)
  const [notice, setNotice] = useState(null)
  const [showBusy, setShowBusy] = useState(false)
  const [night, setNight] = useState(false)
  const [nightStatus, setNightStatus] = useState({ nights_left: 2, detained: [] })
  const [secretId, setSecretId] = useState(null)
  const [moreText, setMoreText] = useState(false)
  const [panelTab, setPanelTab] = useState(initialTab === 'results' ? 'history' : 'place')
  const request = useRef(null)
  const pending = useRef(false)

  function selectPoint(label) {
    setSelectedLabel(label)
    setSecretId(null)
    setMoreText(false)
    setPanelTab('place')
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [map, people, missions, status] = await Promise.all([
        getExplorationMap(characterId),
        characterId ? getPlayerFollowers(characterId) : Promise.resolve({ data: [] }),
        characterId ? getExplorationHistory(characterId) : Promise.resolve({ data: [] }),
        characterId ? getNightStatus(characterId) : Promise.resolve({ data: null }),
      ])
      if (status.data) setNightStatus(status.data)
      setLocations(map.data || [])
      setFollowers(people.data || [])
      setHistory(missions.data || [])
      setMapError(Boolean(map.error))
      setPeopleError(Boolean(people.error))
      setError(missions.error ? 'ขออภัย ไม่อาจเปิดบันทึกการสำรวจได้ โปรดรีเฟรชหน้า' : '')
    } catch {
      setMapError(true)
      setPeopleError(true)
      setError('ขออภัย การติดต่อขัดข้อง โปรดรีเฟรชหน้า')
    } finally { setLoading(false) }
  }, [characterId])

  useEffect(() => {
    const timer = setTimeout(() => { void load() }, 0)
    return () => clearTimeout(timer)
  }, [load])

  useEffect(() => {
    if (panelTab !== 'history') return
    history.slice(0, 10).forEach((mission) => { if (mission.status === 'completed') markResultSeen(mission.id) })
  }, [panelTab, history])

  const openLabels = PALACE_LOCATIONS.filter((entry) => {
    const place = findMapLocation(locations, entry)
    return place?.active && (place.can_explore_self || place.can_explore_self_night || followers.some((follower) => follower.active && canFollowerAccessLocation(follower, place)))
  }).map((entry) => entry.label)
  const currentLabel = selectedLabel ?? openLabels[0] ?? '14'
  const point = PALACE_LOCATIONS.find((entry) => entry.label === currentLabel)
  const secretPlaces = locations.filter((place) => place.night_kind === 'secret')
  const location = secretId ? secretPlaces.find((place) => place.id === secretId) : findMapLocation(locations, point)
  const isSecret = location?.night_kind === 'secret'
  const detainedUntil = (id) => nightStatus.detained?.find((entry) => String(entry.id) === String(id))?.until
  const readyFollowers = followers.filter((follower) => follower.active && follower.status?.trim() === 'idle')
  const today = gameDay(new Date())
  const usedToday = (followerId) => history.some((mission) => mission.status !== 'cancelled' &&
    (followerId == null ? mission.follower_id == null && (mission.time_of_day || 'day') === (night ? 'night' : 'day') : String(mission.follower_id) === followerId) &&
    gameDay(new Date(mission.started_at)) === today)
  const chanceFor = (person) => {
    if (!location) return null
    if (person && !Array.isArray(person.talents)) return null
    const talent = person?.talents?.filter((entry) => location.tags?.includes(entry.talent_key)).reduce((total, entry) => total + Number(entry.modifier_percent || 0), 0) || 0
    const trait = person?.traits?.filter((entry) => entry.kind === 'talent' && location.tags?.includes(entry.key)).reduce((total, entry) => total + Number(entry.bonus_percent || 0), 0) || 0
    const sneak = night && person?.traits?.some((entry) => entry.key === 'night_walker') ? 20 : 0
    const base = night ? Number(location.night_chance ?? location.base_success_percent ?? 60) : Number(location.base_success_percent || 60)
    return Math.max(5, Math.min(95, Math.round(base * (1 + (talent + trait + sneak) / 100))))
  }
  const selfBusy = history.some((mission) => mission.follower_id == null && mission.status === 'exploring')
  const candidates = [
    { key: 'self', name: night ? 'แอบไปเอง' : 'ไปด้วยตัวเอง', person: null,
      reason: selfBusy ? 'ยังรอผลครั้งก่อน'
        : isSecret && !night ? 'ไปได้เฉพาะยามค่ำ'
        : night ? (Number(nightStatus.nights_left) <= 0 ? 'สัปดาห์นี้ครบ 2 คืนแล้ว' : usedToday(null) ? 'คืนนี้ไปแล้ว' : '')
        : usedToday(null) ? 'วันนี้ไปแล้ว' : !location?.can_explore_self ? 'ยังไม่มีสิทธิ์เข้าที่นี่' : '' },
    ...followers.filter((person) => person.active).map((person) => {
      const key = String(person.id)
      const held = detainedUntil(person.id)
      const reason = held ? `ถูกกักตัวถึง ${new Date(held).toLocaleDateString('th-TH')}`
        : person.status?.trim() !== 'idle' ? 'สำรวจอยู่' : usedToday(key) ? 'วันนี้ไปแล้ว'
        : isSecret && !night ? 'ไปได้เฉพาะยามค่ำ'
        : location && !canFollowerAccessLocation(person, location) ? 'เข้าที่นี่ไม่ได้' : ''
      return { key, name: person.name, person, reason }
    }),
  ]
  const ready = candidates.filter((entry) => !entry.reason)
  const busyList = candidates.filter((entry) => entry.reason)
  const statusOf = (reason) => /กักตัว/.test(reason) ? { icon: 'chain', tone: 'bad' }
    : /สำรวจอยู่|รอผล/.test(reason) ? { icon: 'wait', tone: 'away' }
    : /ไปแล้ว|ครบ/.test(reason) ? { icon: 'done', tone: 'done' }
    : { icon: 'lock', tone: 'lock' }
  const chosen = ready.filter((entry) => picked.has(entry.key))
  const canStart = Boolean(characterId && location?.active && chosen.length && !loading && !mapError && !peopleError)
  const blockedReason = !characterId ? 'โปรดเข้าตำหนักก่อนออกสำรวจ'
    : mapError ? 'ขออภัย ไม่อาจเปิดแผนที่ได้ โปรดรีเฟรชหน้า'
    : !location?.active ? 'พื้นที่นี้ยังไม่เปิดให้สำรวจ'
    : peopleError ? 'ขออภัย ไม่อาจเปิดรายชื่อผู้ติดตามได้ โปรดรีเฟรชหน้า'
    : !ready.length ? 'วันนี้ไม่มีผู้ใดว่างไปที่นี่ได้' : ''
  function toggle(key) {
    setPicked((current) => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next })
  }
  const allPicked = ready.length > 0 && ready.every((entry) => picked.has(entry.key))
  function toggleAll() {
    setPicked(allPicked ? new Set() : new Set(ready.map((entry) => entry.key)))
  }
  const availableLabels = PALACE_LOCATIONS.filter((entry) => {
    const place = findMapLocation(locations, entry)
    return place?.active && ((night ? place.can_explore_self_night : place.can_explore_self) || readyFollowers.some((follower) => canFollowerAccessLocation(follower, place)))
  }).map((entry) => entry.label)
  const filteredPoints = PALACE_LOCATIONS.filter((entry) => `${entry.label} ${entry.name} ${entry.category}`.toLocaleLowerCase('th').includes(search.trim().toLocaleLowerCase('th')))

  async function submit(event) {
    event.preventDefault()
    if (!canStart || pending.current) return
    pending.current = true
    setBusy(true)
    setNotice(null)
    if (!request.current) request.current = {}
    const failed = []
    let sent = 0
    for (const entry of chosen) {
      const key = `${characterId}:${entry.key}:${location.id}:${night ? 'night' : 'day'}`
      if (!request.current[key]) request.current[key] = crypto.randomUUID()
      try {
        const result = await startMapExploration({ characterId, followerId: entry.key === 'self' ? null : Number(entry.key), locationId: location.id, requestId: request.current[key], timeOfDay: night ? 'night' : 'day' })
        if (result.error) failed.push(`${entry.name}: ${explorationError(result.error)}`)
        else { sent += 1; delete request.current[key] }
      } catch { failed.push(`${entry.name}: ยังไม่ทราบว่าเรื่องถึงหรือไม่ ส่งซ้ำได้โดยไม่ถูกนับสองครา`) }
    }
    setNotice({ sent, failed })
    setPicked(new Set())
    pending.current = false
    setBusy(false)
    if (sent) { await load(); await onChanged?.() }
  }

  return (
    <main className="exploration-page">
      <header className="exploration-header">
        <div><span className="eyebrow">LUO'AN PALACE</span><h1>สำรวจพระราชวังหลัวอัน
          <span className="ex-help">
            <button type="button" className="ex-help__btn" aria-label="วิธีสำรวจ" aria-describedby="ex-help-tip">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7.6" r=".9" fill="currentColor" /></svg>
            </button>
            <span className="ex-help__tip" role="tooltip" id="ex-help-tip">
              <b>วิธีสำรวจ</b>
              <ol>
                <li>เลือกกลางวันหรือยามค่ำ ที่แผงขวา</li>
                <li>เลือกสถานที่บนแผนที่ จุดสีเขียวคือที่ที่มีคนไปได้</li>
                <li>ติ๊กผู้ไป ดูโอกาสสำเร็จท้ายแถว แล้วกดส่ง</li>
                <li>รอทีมงานแจ้งผล ดูได้ที่แท็บ "ผลการสำรวจ"</li>
              </ol>
              <small className="ex-help__legend"><span className="dot green" /> จุดสีเขียว มีคนไปได้ <span className="dot gold" /> จุดสีทอง จุดที่เลือก · ขยายแผนที่ด้วยปุ่ม + แล้วลากเลื่อนดูได้ · ชี้ที่หมุดเพื่อดูชื่อ</small>
              <small>ผู้ติดตามไปได้วันละครั้ง · ท่านไปเองได้กลางวันวันละครั้ง และแอบออกยามค่ำได้สัปดาห์ละ 2 คืน</small>
            </span>
          </span></h1></div>
        <Link className="secondary-button exploration-back-button" onClick={() => onChanged?.()} to={characterId ? '/dashboard' : '/login'}>{characterId ? 'กลับตำหนัก' : 'เข้าตำหนักเพื่อออกสำรวจ'}</Link>
      </header>
      <div className={`exploration-workspace${night ? ' is-night' : ''}`}>
        <div className="exploration-map-pane"><PalaceMap selectedLabel={currentLabel} onSelect={selectPoint} availableLabels={availableLabels} night={night}
          toolbarExtra={<button type="button" role="switch" aria-checked={night} aria-label={night ? 'ยามค่ำ กดเพื่อเปลี่ยนเป็นกลางวัน' : 'กลางวัน กดเพื่อเปลี่ยนเป็นยามค่ำ'}
            className={`ex-daynight${night ? ' is-night' : ''}`}
            onClick={() => { setNight(!night); setPicked(new Set()); if (night) setSecretId(null) }}>
            <span className="ex-daynight__sky"><i /><i /><i /></span>
            <span className="ex-daynight__thumb"><span className="ex-daynight__sun"><SunIcon /></span><span className="ex-daynight__moon"><MoonIcon /></span></span>
            <span className="ex-daynight__label">{night ? 'ยามค่ำ' : 'กลางวัน'}</span>
          </button>} />
          {night && secretPlaces.length > 0 && <div className="ex-secret">
            <b>ทางลับที่ท่านรู้</b>
            {secretPlaces.map((place) => <button type="button" key={place.id} aria-pressed={secretId === place.id} onClick={() => { setSecretId(place.id); setPanelTab('place') }}>🕯️ {place.name}</button>)}
          </div>}
        </div>
        <aside className="exploration-sidebar">
          {night && <p className="ex-time__note">ท่านแอบออกเองได้อีก <b>{nightStatus.nights_left ?? 0}</b> คืนในสัปดาห์นี้</p>}
          <nav className="exploration-panel-tabs" aria-label="ข้อมูลการสำรวจ">
            <button type="button" aria-pressed={panelTab === 'place'} onClick={() => setPanelTab('place')}>จุดที่เลือก</button>
            <button type="button" aria-pressed={panelTab === 'directory'} onClick={() => setPanelTab('directory')}>ค้นหาจุด</button>
            <button type="button" aria-pressed={panelTab === 'history'} onClick={() => setPanelTab('history')}>ผลการสำรวจ</button>
          </nav>
          <div className="exploration-panel-content">
          {panelTab === "place" && <section className="exploration-place">
            <span className="eyebrow">{isSecret ? 'ทางลับ' : `${point.layer === 'gates' ? 'ประตูและป้อม' : 'ตำหนักและอาคาร'} · ${point.label}`}</span>
            <h2>{location?.name || point.name}</h2>
            {location?.summary && <div className={`ex-desc${moreText ? ' is-open' : ''}`}>
              <p className="exploration-place-description">{location.summary}</p>
              {location.summary.length > 140 && <button type="button" className="ex-desc__more" onClick={() => setMoreText(!moreText)}>{moreText ? 'ย่อลง' : 'อ่านต่อ'}</button>}
            </div>}
            {location?.active ? <span className="exploration-status completed">เปิดสำรวจ</span>
              : <p className="ex-closed">ที่นี่ยังไม่เปิดให้สำรวจ ลองเลือกจุดสีเขียวบนแผนที่</p>}
            {night && location?.night_kind === 'restricted' && <span className="exploration-status cancelled">เขตหวงห้าม ยามเข้มงวด</span>}
            {night && location?.active && <p className="ex-risk">ยามค่ำเสี่ยงกว่ากลางวัน ถ้าพลาดอาจมีข่าวลือว่ามีคนป้วนเปี้ยน และอาจถูกยามจับได้{isSecret ? ' ถ้าถูกจับ ทางลับนี้จะถูกปิด' : ''}</p>}
            {location?.active && <><form onSubmit={submit}>
              <div className="ex-pick">
                <div className="ex-pick__head"><b>ผู้ใดจะไป</b>{ready.length > 1 && <button type="button" onClick={toggleAll} disabled={busy}>{allPicked ? 'ล้างที่เลือก' : 'เลือกทุกคนที่ว่าง'}</button>}</div>
                <p className="ex-pick__hint">{night ? 'ผู้ติดตามไปได้วันละหนึ่งครั้ง จะไปกลางวันหรือยามค่ำก็ได้' : 'แต่ละคนไปได้วันละหนึ่งครั้ง'}</p>
                {ready.map((entry) => {
                  const chance = chanceFor(entry.person)
                  const shown = location ? (entry.person?.traits || []).filter((trait) => {
                    const nightHit = night && ['night_walker', 'fear_dark', 'fear_ghosts'].includes(trait.key)
                    return nightHit || (trait.key !== 'night_walker' && (trait.kind === 'talent' ? location.tags?.includes(trait.key) : !trait.location_tag || location.tags?.includes(trait.location_tag)))
                  }) : []
                  return (
                    <label key={entry.key} className={`ex-pick__row ex-card${picked.has(entry.key) ? ' is-picked' : ''}`}>
                      <input className="ex-card__input" type="checkbox" checked={picked.has(entry.key)} disabled={busy} onChange={() => toggle(entry.key)} />
                      <span className="ex-card__check" aria-hidden="true">{picked.has(entry.key)
                        ? <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        : <FollowerIcon kind={entry.person ? followerKind(entry.person, followerTypeLabels[entry.person.follower_type] || '') : 'other'} size={18} />}</span>
                      <span className="ex-card__body">
                        <span className="ex-card__name">{entry.name}</span>
                        {shown.length > 0 && <span className="ex-card__traits">{shown.map((trait, index) => (
                          <span key={trait.key}>{index > 0 && <span className="ex-card__dot"> · </span>}<span className={trait.kind} title={trait.gm_hint}>{trait.kind === 'talent' ? '+' : '−'} {trait.label}</span></span>
                        ))}</span>}
                      </span>
                      {chance != null && <span className="ex-card__chance" title="โอกาสสำเร็จ">{chance}%</span>}
                    </label>
                  )
                })}
                {!ready.length && !loading && <div className="ex-empty">
                  <p><b>ตอนนี้ไม่มีใครว่างไปที่นี่</b>{night ? 'ทุกคนออกไปแล้ว หรือคืนนี้ใช้สิทธิ์ครบแล้ว' : 'ทุกคนออกไปแล้ว'} รอผลได้ที่แท็บผลการสำรวจ · รอบใหม่เริ่มหลัง 22:00 น.</p>
                  <button type="button" onClick={() => setPanelTab('history')}>ดูผลการสำรวจ</button>
                </div>}
                {busyList.length > 0 && <>
                  <button type="button" className="ex-busy-toggle" aria-expanded={showBusy || !ready.length} onClick={() => setShowBusy(!showBusy)}>
                    ไม่ว่าง {busyList.length} คน <span aria-hidden="true">{showBusy || !ready.length ? '▴' : '▾'}</span>
                  </button>
                  {(showBusy || !ready.length) && busyList.map((entry) => {
                    const state = statusOf(entry.reason)
                    return (
                      <div key={entry.key} className="ex-busy">
                        <span className="ex-busy__face" aria-hidden="true"><FollowerIcon kind={entry.person ? followerKind(entry.person, followerTypeLabels[entry.person.follower_type] || '') : 'other'} size={18} /></span>
                        <span className="ex-busy__body">
                          <b>{entry.name}</b>
                          <small className={`ex-busy__state ${state.tone}`}><StateIcon name={state.icon} />{entry.reason}</small>
                        </span>
                      </div>
                    )
                  })}
                </>}
              </div>
              {ready.length > 0 && <button className="primary-button" disabled={!canStart || busy} type="submit">{busy ? 'กำลังส่ง…' : chosen.length ? `${night ? 'แอบออกไปยามค่ำ' : 'ส่งออกสำรวจ'} ${chosen.length} คน` : (night ? 'แอบออกไปยามค่ำ' : 'ส่งออกสำรวจ')}</button>}
              {!loading && blockedReason && ready.length > 0 && <p className="ex-msg warn" role="status">{blockedReason}</p>}
              {notice?.sent > 0 && <div className="ex-msg ok" role="status">
                <span>✓ ส่งออกสำรวจแล้ว {notice.sent} คน รอทีมงานแจ้งผล</span>
                <button type="button" onClick={() => setPanelTab('history')}>ดูผล</button>
              </div>}
              {notice?.failed?.length > 0 && <div className="ex-msg bad" role="alert">{notice.failed.map((line) => <p key={line}>{line}</p>)}</div>}
            </form>
            {busyList.some((entry) => /สิทธิ์|เข้าที่นี่ไม่ได้/.test(entry.reason)) && <p className="ex-access-note">หากท่านควรมีสิทธิ์แต่ยังเข้าไม่ได้ โปรดแจ้งทีมงาน</p>}</>}
          </section>}
          {panelTab === "directory" && <section className="exploration-directory"><label>ค้นหาสถานที่<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ชื่อสถานที่ หรือหมายเลข เช่น 15" /></label>
            <div className="exploration-place-list">{filteredPoints.map((entry) => <button type="button" key={entry.label} aria-pressed={currentLabel === entry.label} onClick={() => selectPoint(entry.label)}><b>{entry.label}</b><span>{entry.name}</span>{availableLabels.includes(entry.label) && <small>ไปได้</small>}</button>)}{!filteredPoints.length && <p>ไม่พบสถานที่</p>}</div>
          </section>}
          {panelTab === "history" && (
          <section className="exploration-history">
            <header><h2>ผลการสำรวจ</h2></header>
            <p className="exploration-history-refresh">รีเฟรชหน้าเพื่อดูผลล่าสุด</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            {!characterId ? <p>โปรดเข้าตำหนักเพื่อดูบันทึก</p> : !history.length ? <p>ท่านยังไม่เคยออกสำรวจ โปรดเลือกที่หมายบนแผนที่</p> : history.slice(0, 10).map((mission) => (
              <article key={mission.id}>
                <div><strong>{mission.time_of_day === 'night' ? '🌙 ' : ''}{mission.destination}</strong><small>{mission.follower_id == null ? 'ไปด้วยตัวเอง' : followers.find((person) => person.id === mission.follower_id)?.name || 'ผู้ติดตาม'} · {new Date(mission.started_at).toLocaleDateString('th-TH')}</small></div>
                <span className={`exploration-status ${mission.status}`}>{mission.status === 'exploring' && <Motif name="lantern" size={18} className="ex-wait-lantern" />}{mission.status === 'completed' ? 'ทีมงานแจ้งผลแล้ว' : mission.status === 'cancelled' ? 'ยกเลิก' : 'กำลังสำรวจ · รอผล'}</span>
                {mission.complication && <p className="exploration-complication">สำเร็จ ทว่ามีเหตุไม่คาดฝันระหว่างทาง</p>}
                {mission.night_note && <p className="ex-night-note"><Motif name="newsbox" size={22} />{mission.night_note}</p>}
                {mission.result_summary && <p>{mission.result_summary}</p>}
                {mission.reward_item_name && <p className="exploration-reward">เข้าคลังแล้ว: {mission.reward_item_name} ×{mission.reward_quantity} <Link to="/dashboard" onClick={() => onChanged?.()}>เปิดคลัง</Link></p>}
              </article>
            ))}
          </section>
          )}
          </div>
        </aside>
      </div>
    </main>
  )
}
