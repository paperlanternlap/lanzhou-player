import { supabase } from '../supabase'

export async function getExplorationMap(characterId) {
  if (characterId) {
    const result = await supabase.rpc('get_player_exploration_map', { p_character_id: characterId })
    if (!result.error || result.error.code !== 'PGRST202') return result
  }
  return supabase.from('exploration_locations').select('*').eq('active', true).order('sort_order')
}

export function getExplorationHistory(characterId) {
  return supabase.rpc('get_player_follower_explorations', { p_character_id: characterId })
}

export function getNightStatus(characterId) {
  return supabase.rpc('get_player_night_status', { p_character_id: characterId })
}

export function startMapExploration({ characterId, followerId, locationId, requestId, timeOfDay = 'day' }) {
  return supabase.rpc('start_map_exploration', {
    p_time_of_day: timeOfDay,
    p_character_id: characterId,
    p_follower_id: followerId || null,
    p_location_id: locationId,
    p_request_id: requestId,
  })
}

export function explorationError(error) {
  if (error?.code === 'PGRST202') return 'ขออภัย ยังไม่อาจออกสำรวจได้ในยามนี้ โปรดแจ้งทีมงาน'
  const message = error?.message || ''
  if (message.includes('detained')) return 'ผู้นี้ถูกยามกักตัวอยู่ ยังออกไปไหนไม่ได้'
  if (message.includes('Weekly night')) return 'สัปดาห์นี้ท่านแอบออกยามค่ำครบ 2 คืนแล้ว'
  if (message.includes('used tonight')) return 'คืนนี้ท่านแอบออกไปแล้ว'
  if (message.includes('night only')) return 'ทางลับไปได้เฉพาะยามค่ำ'
  if (message.includes('Secret location locked')) return 'ท่านยังไม่รู้ทางลับนี้'
  if (message.includes('Daily exploration used')) return 'วันนี้ออกสำรวจแล้ว รอบใหม่เริ่มหลังยามไฮ่ (22:00 น.)'
  if (message.includes('already') || message.includes('active exploration')) return 'ผู้นี้ยังรอผลการสำรวจครั้งก่อนอยู่'
  if (message.includes('access')) return 'ท่านยังไม่มีสิทธิ์เข้าที่นี่'
  if (message.includes('available') || message.includes('idle')) return 'ที่หมายหรือผู้ติดตามยังไม่พร้อม โปรดรีเฟรชหน้า'
  return 'ขออภัย ส่งสำรวจไม่สำเร็จ โปรดลองใหม่อีกคราเถิด'
}
