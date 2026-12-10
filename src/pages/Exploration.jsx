import { useCallback, useEffect, useRef, useState } from 'react'
import { markResultSeen } from '../utils/explorationSeen'
import { Link } from 'react-router-dom'
import PalaceMap from '../components/PalaceMap'
import { PALACE_LOCATIONS, findMapLocation } from '../data/palaceMap'
import { canFollowerAccessLocation } from '../utils/followerExploration'
import { getPlayerFollowers } from '../services/playerService'
import { explorationError, getExplorationHistory, getExplorationMap, startMapExploration } from '../services/explorationService'
import './exploration.css'

function gameDay(date) {
  const shifted = new Date(date.getTime() + 2 * 3600 * 1000)
  return shifted.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
}

export default function Exploration({ characterId, onChanged, initialFollowerId, initialTab }) {
  const [locations, setLocations] = useState([])
  const [followers, setFollowers] = useState([])
  const [history, setHistory] = useState([])
  const [selectedLabel, setSelectedLabel] = useState('14')
  const [picked, setPicked] = useState(() => new Set(initialFollowerId ? [String(initialFollowerId)] : []))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mapError, setMapError] = useState(false)
  const [peopleError, setPeopleError] = useState(false)
  const [notice, setNotice] = useState('')
  const [panelTab, setPanelTab] = useState(initialTab === 'results' ? 'history' : 'place')
  const request = useRef(null)
  const pending = useRef(false)

  function selectPoint(label) {
    setSelectedLabel(label)
    setPanelTab('place')
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [map, people, missions] = await Promise.all([
        getExplorationMap(characterId),
        characterId ? getPlayerFollowers(characterId) : Promise.resolve({ data: [] }),
        characterId ? getExplorationHistory(characterId) : Promise.resolve({ data: [] }),
      ])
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

  const point = PALACE_LOCATIONS.find((entry) => entry.label === selectedLabel)
  const location = findMapLocation(locations, point)
  const readyFollowers = followers.filter((follower) => follower.active && follower.status?.trim() === 'idle')
  const today = gameDay(new Date())
  const usedToday = (followerId) => history.some((mission) => mission.status !== 'cancelled' &&
    (followerId == null ? mission.follower_id == null : String(mission.follower_id) === followerId) &&
    gameDay(new Date(mission.started_at)) === today)
  const chanceFor = (person) => {
    if (!location) return null
    if (person && !Array.isArray(person.talents)) return null
    const talent = person?.talents?.filter((entry) => location.tags?.includes(entry.talent_key)).reduce((total, entry) => total + Number(entry.modifier_percent || 0), 0) || 0
    const trait = person?.traits?.filter((entry) => entry.kind === 'talent' && location.tags?.includes(entry.key)).reduce((total, entry) => total + Number(entry.bonus_percent || 0), 0) || 0
    return Math.max(5, Math.min(95, Math.round(Number(location.base_success_percent || 60) * (1 + (talent + trait) / 100))))
  }
  const selfBusy = history.some((mission) => mission.follower_id == null && mission.status === 'exploring')
  const candidates = [
    { key: 'self', name: 'ไปด้วยตัวเอง', person: null,
      reason: selfBusy ? 'ยังรอผลครั้งก่อน' : usedToday(null) ? 'วันนี้ไปแล้ว' : !location?.can_explore_self ? 'ยังไม่มีสิทธิ์เข้าที่นี่' : '' },
    ...followers.filter((person) => person.active).map((person) => {
      const key = String(person.id)
      const reason = person.status?.trim() !== 'idle' ? 'สำรวจอยู่' : usedToday(key) ? 'วันนี้ไปแล้ว'
        : location && !canFollowerAccessLocation(person, location) ? 'เข้าที่นี่ไม่ได้' : ''
      return { key, name: person.name, person, reason }
    }),
  ]
  const ready = candidates.filter((entry) => !entry.reason)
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
    return place?.active && (place.can_explore_self || readyFollowers.some((follower) => canFollowerAccessLocation(follower, place)))
  }).map((entry) => entry.label)
  const filteredPoints = PALACE_LOCATIONS.filter((entry) => `${entry.label} ${entry.name} ${entry.category}`.toLocaleLowerCase('th').includes(search.trim().toLocaleLowerCase('th')))

  async function submit(event) {
    event.preventDefault()
    if (!canStart || pending.current) return
    pending.current = true
    setBusy(true)
    setNotice('')
    if (!request.current) request.current = {}
    const failed = []
    let sent = 0
    for (const entry of chosen) {
      const key = `${characterId}:${entry.key}:${location.id}`
      if (!request.current[key]) request.current[key] = crypto.randomUUID()
      try {
        const result = await startMapExploration({ characterId, followerId: entry.key === 'self' ? null : Number(entry.key), locationId: location.id, requestId: request.current[key] })
        if (result.error) failed.push(`${entry.name}: ${explorationError(result.error)}`)
        else { sent += 1; delete request.current[key] }
      } catch { failed.push(`${entry.name}: ยังไม่ทราบว่าเรื่องถึงหรือไม่ ส่งซ้ำได้โดยไม่ถูกนับสองครา`) }
    }
    setNotice([sent ? `ข้าน้อยส่งออกสำรวจแล้ว ${sent} คน โปรดรอทีมงานแจ้งผล` : '', ...failed].filter(Boolean).join('\n'))
    setPicked(new Set())
    pending.current = false
    setBusy(false)
    if (sent) { await load(); await onChanged?.() }
  }

  return (
    <main className="exploration-page">
      <header className="exploration-header">
        <div><span className="eyebrow">LUO'AN PALACE</span><h1>สำรวจพระราชวังหลัวอัน</h1><p>เลือกที่หมาย เลือกผู้ไป แล้วรอผลจากทีมงาน</p></div>
        <Link className="secondary-button exploration-back-button" onClick={() => onChanged?.()} to={characterId ? '/dashboard' : '/login'}>{characterId ? 'กลับตำหนัก' : 'เข้าตำหนักเพื่อออกสำรวจ'}</Link>
      </header>
      <ol className="exploration-steps"><li><b>1</b> เลือกสถานที่</li><li><b>2</b> เลือกผู้ไป</li><li><b>3</b> รอทีมงานแจ้งผล</li></ol>
      <div className="exploration-workspace">
        <div className="exploration-map-pane"><PalaceMap selectedLabel={selectedLabel} onSelect={selectPoint} availableLabels={availableLabels} />

        </div>
        <aside className="exploration-sidebar">
          <nav className="exploration-panel-tabs" aria-label="ข้อมูลการสำรวจ">
            <button type="button" aria-pressed={panelTab === 'place'} onClick={() => setPanelTab('place')}>จุดที่เลือก</button>
            <button type="button" aria-pressed={panelTab === 'directory'} onClick={() => setPanelTab('directory')}>ค้นหาจุด</button>
            <button type="button" aria-pressed={panelTab === 'history'} onClick={() => setPanelTab('history')}>ผลการสำรวจ</button>
          </nav>
          <div className="exploration-panel-content">
          {panelTab === "place" && <section className="exploration-place">
            <span className="eyebrow">{point.layer === 'gates' ? 'ประตูและป้อม' : 'ตำหนักและอาคาร'} · {point.label}</span>
            <h2>{location?.name || point.name}</h2>
            <p className="exploration-place-description">{location ? (location.summary || 'ยังไม่มีคำบรรยาย') : 'พื้นที่นี้ยังไม่เปิดให้สำรวจ'}</p>
            <span className={`exploration-status ${location?.active ? 'completed' : 'cancelled'}`}>{location?.active ? 'เปิดสำรวจ' : 'ยังไม่เปิดสำรวจ'}</span>
            <form onSubmit={submit}>
              <div className="ex-pick">
                <div className="ex-pick__head"><b>ผู้ใดจะไป</b>{ready.length > 1 && <button type="button" onClick={toggleAll} disabled={busy}>{allPicked ? 'ล้างที่เลือก' : 'เลือกทุกคนที่ว่าง'}</button>}</div>
                <p className="ex-pick__hint">แต่ละคนไปได้วันละหนึ่งครั้ง</p>
                {candidates.map((entry) => {
                  const chance = entry.reason ? null : chanceFor(entry.person)
                  const traits = entry.person?.traits || []
                  return (
                    <label key={entry.key} className={`ex-pick__row${entry.reason ? ' is-off' : ''}`}>
                      <input type="checkbox" checked={!entry.reason && picked.has(entry.key)} disabled={Boolean(entry.reason) || busy} onChange={() => toggle(entry.key)} />
                      <span className="ex-pick__name">{entry.name}
                        {!entry.reason && location && traits.map((trait) => {
                          const hit = trait.kind === 'talent' ? location.tags?.includes(trait.key) : !trait.location_tag || location.tags?.includes(trait.location_tag)
                          return hit ? <i key={trait.key} className={`ex-pick__trait ${trait.kind}`} title={trait.gm_hint}>{trait.kind === 'talent' ? '+' : '−'} {trait.label}</i> : null
                        })}
                      </span>
                      <span className="ex-pick__side">{entry.reason || (chance != null ? `${chance}%` : '')}</span>
                    </label>
                  )
                })}
              </div>
              <button className="primary-button" disabled={!canStart || busy} type="submit">{busy ? 'กำลังส่งสำรวจ…' : chosen.length ? `ส่งออกสำรวจ ${chosen.length} คน` : 'เลือกผู้ไปก่อน'}</button>
              {!loading && blockedReason && <p className="exploration-blocked-reason" role="status">{blockedReason}</p>}
              {notice && <p role="status" className="exploration-notice" style={{ whiteSpace: 'pre-line' }}>{notice}</p>}
            </form>
            <p className="exploration-access-note">หากท่านควรมีสิทธิ์แต่ยังเข้าไม่ได้ โปรดแจ้งทีมงาน</p>
          </section>}
          {panelTab === "directory" && <section className="exploration-directory"><label>ค้นหาสถานที่<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ชื่อสถานที่ หรือหมายเลข เช่น 15" /></label>
            <div className="exploration-place-list">{filteredPoints.map((entry) => <button type="button" key={entry.label} aria-pressed={selectedLabel === entry.label} onClick={() => selectPoint(entry.label)}><b>{entry.label}</b><span>{entry.name}</span>{availableLabels.includes(entry.label) && <small>ไปได้</small>}</button>)}{!filteredPoints.length && <p>ไม่พบสถานที่</p>}</div>
          </section>}
          {panelTab === "history" && (
          <section className="exploration-history">
            <header><h2>ผลการสำรวจ</h2></header>
            <p className="exploration-history-refresh">รีเฟรชหน้าเพื่อดูผลล่าสุด</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            {!characterId ? <p>โปรดเข้าตำหนักเพื่อดูบันทึก</p> : !history.length ? <p>ท่านยังไม่เคยออกสำรวจ โปรดเลือกที่หมายบนแผนที่</p> : history.slice(0, 10).map((mission) => (
              <article key={mission.id}>
                <div><strong>{mission.destination}</strong><small>{mission.follower_id == null ? 'ไปด้วยตัวเอง' : followers.find((person) => person.id === mission.follower_id)?.name || 'ผู้ติดตาม'} · {new Date(mission.started_at).toLocaleDateString('th-TH')}</small></div>
                <span className={`exploration-status ${mission.status}`}>{mission.status === 'completed' ? 'ทีมงานแจ้งผลแล้ว' : mission.status === 'cancelled' ? 'ยกเลิก' : 'กำลังสำรวจ · รอผล'}</span>
                {mission.complication && <p className="exploration-complication">สำเร็จ ทว่ามีเหตุไม่คาดฝันระหว่างทาง</p>}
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
