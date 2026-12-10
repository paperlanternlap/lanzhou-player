const SEEN_KEY = 'pv-seen-exploration-results'
const EVENT = 'pv-exploration-seen'

export function readSeenResults() {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')) } catch { return new Set() }
}

export function markResultSeen(id) {
  const seen = readSeenResults()
  if (seen.has(id)) return
  seen.add(id)
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-200))) } catch { /* เก็บไม่ได้ก็ไม่เป็นไร */ }
  window.dispatchEvent(new Event(EVENT))
}

export function onSeenChange(listener) {
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}

export function countUnreadResults(missions = []) {
  const seen = readSeenResults()
  return missions.filter((mission) => mission.status === 'completed' && !seen.has(mission.id)).length
}
