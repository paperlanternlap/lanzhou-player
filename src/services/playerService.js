import { supabase } from '../supabase'

const TALENT_RELATION_ERRORS = ['follower_talents']
const FOLLOWER_FIELDS = `
  id, name, description, avatar_url, status, cost, active, follower_type, source,
  owner_character_id, available_from_week, access_areas, weekly_mission_limit, appearance, personality, daily_duty, backstory,
  talents:follower_talents(id, talent_key, label, modifier_percent)
`
const FOLLOWER_FIELDS_WITHOUT_TALENTS =
  'id, name, description, avatar_url, status, cost, active, follower_type, source, owner_character_id, available_from_week, access_areas, weekly_mission_limit, appearance, personality, daily_duty, backstory'
const rankRequirementCache = new Map()

function isMissingTalentRelation(error) {
  return error?.code === 'PGRST200' || TALENT_RELATION_ERRORS.some((text) => error?.message?.includes(text))
}

// ทักษะ/ข้อเสีย โหลดแยก ถ้ายังไม่มีตารางก็แสดงการ์ดตามปกติ
async function attachTraits(result) {
  const ids = (result.data || []).map((follower) => follower.id)
  if (result.error || !ids.length) return result
  const traits = await supabase
    .from('follower_traits')
    .select('follower_id, trait:follower_trait_catalog(key, kind, label, gm_hint, location_tag, bonus_percent, sort_order)')
    .in('follower_id', ids)
  if (traits.error) return result
  const byFollower = {}
  for (const row of traits.data || []) {
    if (row.trait) (byFollower[row.follower_id] ||= []).push(row.trait)
  }
  for (const list of Object.values(byFollower)) list.sort((a, b) => a.sort_order - b.sort_order)
  return { ...result, data: result.data.map((follower) => ({ ...follower, traits: byFollower[follower.id] || [] })) }
}

async function getFollowersByOwner(characterId) {
  let result = await supabase
    .from('follower_master')
    .select(FOLLOWER_FIELDS)
    .eq('owner_character_id', characterId)

  if (result.error && isMissingTalentRelation(result.error)) {
    result = await supabase
      .from('follower_master')
      .select(FOLLOWER_FIELDS_WITHOUT_TALENTS)
      .eq('owner_character_id', characterId)
  }
  return attachTraits(result)
}

async function getAvailableFollowers() {
  let result = await supabase
    .from('follower_master')
    .select(FOLLOWER_FIELDS)
    .is('owner_character_id', null)
    .eq('active', true)
    .eq('source', 'shop')

  if (result.error && isMissingTalentRelation(result.error)) {
    result = await supabase
      .from('follower_master')
      .select(FOLLOWER_FIELDS_WITHOUT_TALENTS)
      .is('owner_character_id', null)
      .eq('active', true)
      .eq('source', 'shop')
  }
  return attachTraits(result)
}

export function getPlayerCharacter(characterId) {
  return supabase
    .from('characters')
    .select(`
      id, character_name, avatar_url, palace, position, rp, favor,
      promotion_locked, promotion_lock_reason
    `)
    .eq('id', characterId)
    .single()
}

export async function getRankRequirement(position) {
  if (rankRequirementCache.has(position)) {
    return { data: rankRequirementCache.get(position), error: null }
  }
  const result = await supabase
    .from('rank_requirements')
    .select('next_position, favor_required, max_slots')
    .eq('current_position', position)
    .maybeSingle()
  if (!result.error) rankRequirementCache.set(position, result.data || null)
  return result
}

export async function getPlayerInventory(characterId) {
  const detailsResult = await supabase.rpc('get_character_inventory_details', {
    p_character_id: characterId,
  })
  if (!detailsResult.error) return detailsResult
  return supabase
    .from('character_inventory')
    .select('*')
    .eq('character_id', characterId)
}

export function getPlayerActivities(characterId) {
  return supabase
    .from('character_history')
    .select('id, action, value, type, created_at')
    .eq('character_id', characterId)
    .order('created_at', { ascending: false })
    .limit(30)
}

export function getPlayerRoleSubmissions(characterId) {
  return supabase.rpc('get_player_rp_submissions', { p_character_id: characterId })
}

export async function getPlayerFollowers(characterId) {
  const [followersResult, missionsResult] = await Promise.all([
    getFollowersByOwner(characterId),
    supabase.rpc('get_player_follower_explorations', { p_character_id: characterId }),
  ])
  if (followersResult.error) return followersResult

  const activeMissions = new Map(
    (missionsResult.error ? [] : missionsResult.data || [])
      .filter((mission) => mission.status === 'exploring')
      .map((mission) => [String(mission.follower_id), mission]),
  )
  return {
    data: (followersResult.data || []).map((follower) => ({
      ...follower,
      activeMission: activeMissions.get(String(follower.id)) || null,
    })),
    error: null,
  }
}

export function getExplorationLocations() {
  return supabase
    .from('exploration_locations')
    .select('*')
    .eq('active', true)
    .order('sort_order', { ascending: true })
}

export { getAvailableFollowers as getShopFollowers }

export function getItemCatalog(characterId) {
  return supabase.rpc('get_player_item_catalog', { p_character_id: characterId })
}

export async function getAcquisitionRequests(characterId) {
  const deliveryResult = await supabase.rpc('process_due_item_deliveries', {
    p_character_id: characterId,
  })
  const requestsResult = await supabase.rpc('get_player_item_acquisition_requests', {
    p_character_id: characterId,
  })
  return { deliveryResult, requestsResult }
}

export function getCharacterChoices() {
  return supabase
    .from('characters')
    .select('id, character_name')
    .order('character_name', { ascending: true })
}

export function purchaseFollower(characterId, followerId) {
  return supabase.rpc('purchase_follower', {
    p_character_id: characterId,
    p_follower_id: followerId,
  })
}

export async function exchangeFavor({ characterId, currentRp, currentFavor, rpAmount }) {
  const receivedFavor = Math.floor(rpAmount / 10)
  const result = await supabase
    .from('characters')
    .update({ rp: currentRp - rpAmount, favor: currentFavor + receivedFavor })
    .eq('id', characterId)
  if (result.error) return result

  await supabase.from('character_history').insert({
    character_id: characterId,
    action: 'แลกโปรดปราน',
    value: `-${rpAmount} RP · +${receivedFavor} โปรดปราน`,
    type: 'favor',
  })
  return { data: { receivedFavor }, error: null }
}

export function startExploration({ characterId, followerId, locationId, objective }) {
  return supabase.rpc('start_follower_exploration', {
    p_character_id: characterId,
    p_follower_id: followerId,
    p_location_id: locationId,
    p_objective: objective || null,
  })
}

export function purchaseCatalogItem(characterId, itemId) {
  return supabase.rpc('purchase_catalog_item', {
    p_character_id: characterId,
    p_item_id: itemId,
  })
}

export function submitAcquisitionRequest(characterId, itemId) {
  return supabase.rpc('submit_item_acquisition_request', {
    p_character_id: characterId,
    p_item_id: itemId,
    p_quantity: 1,
    p_player_note: null,
  })
}

export function attemptNpcPurchase(characterId, itemId) {
  return supabase.rpc('attempt_npc_item_purchase', {
    p_character_id: characterId,
    p_item_id: itemId,
    p_quantity: 1,
  })
}

export function acknowledgeAcquisition(characterId, requestId) {
  return supabase.rpc('acknowledge_player_item_acquisition_request', {
    p_character_id: characterId,
    p_request_id: requestId,
  })
}

export function createItemUseRequest(characterId, values) {
  return supabase.rpc('create_player_item_use_request', {
    p_requester_character_id: characterId,
    p_item_id: values.itemId,
    p_request_type: values.requestType,
    p_target_character_id: values.targetCharacterId,
    p_actor_name: values.actorName || null,
    p_use_channel: values.useChannel || null,
    p_desired_effect: values.desiredEffect,
    p_details: values.details || null,
    p_role_url: values.roleUrl || null,
    p_secrecy_level: values.secrecyLevel,
  })
}

export function getItemUseDraft(characterId, requestId) {
  return supabase.rpc('get_player_item_use_draft', { p_character_id: characterId, p_request_id: requestId })
}

export function resubmitItemUseRequest(characterId, requestId, values) {
  return supabase.rpc('resubmit_player_item_use_request', {
    p_character_id: characterId,
    p_request_id: requestId,
    p_request_type: values.requestType,
    p_target_character_id: values.targetCharacterId,
    p_actor_name: values.actorName || null,
    p_use_channel: values.useChannel || null,
    p_desired_effect: values.desiredEffect,
    p_details: values.details || null,
    p_role_url: values.roleUrl,
    p_access_method: values.accessMethod || null,
  })
}

export function submitRole(characterId, values) {
  if (values.submissionId) {
    return supabase.rpc('resubmit_player_rp', {
      p_character_id: characterId,
      p_submission_id: values.submissionId,
      p_role_url: values.roleUrl,
      p_submission_type: values.submissionType,
      p_participant_names: values.participantNames || null,
      p_player_note: values.playerNote || null,
      p_expected_reviewed_at: values.reviewedAt,
    })
  }
  return supabase.rpc('submit_player_rp', {
    p_character_id: characterId,
    p_role_url: values.roleUrl,
    p_submission_type: values.submissionType,
    p_participant_names: values.participantNames || null,
    p_player_note: values.playerNote || null,
  })
}

export function acknowledgeRole(characterId, submissionId) {
  return supabase.rpc('acknowledge_player_rp', {
    p_character_id: characterId, p_submission_id: submissionId,
  })
}

export function promotePlayerCharacter(characterId, palace) {
  return supabase.rpc('promote_character_player', {
    p_character_id: characterId,
    ...(palace ? { p_palace: palace } : {}),
  })
}

export function getResidenceOptions(characterId) {
  return supabase.rpc('get_residence_options', { p_character_id: characterId })
}

export function getItemUseRequests(characterId) {
  return supabase.rpc('get_player_item_use_requests', { p_character_id: characterId })
}

export function getPlayerContacts(characterId) {
  return supabase.rpc('get_player_contacts', { p_character_id: characterId })
}

export function getCurrentWeek() {
  return supabase.rpc('get_current_week')
}

export function getItemUseMeta(itemId) {
  return supabase.from('items').select('reusable, severity, target_outcomes, counter_hint, requires_access, food_poison, needle_detects, counter_items, counter_reduce_items, counter_follower_types').eq('id', itemId).maybeSingle()
}

export function setItemUseAccess(characterId, requestId, accessMethod) {
  return supabase.rpc('set_player_item_use_access', {
    p_character_id: characterId,
    p_request_id: requestId,
    p_access_method: accessMethod,
  })
}

export function getTargetNotices(characterId) {
  return supabase.rpc('get_player_target_notices', { p_character_id: characterId })
}

export function answerTargetNotice(characterId, requestId, choice) {
  return supabase.rpc('answer_player_target_notice', {
    p_character_id: characterId,
    p_request_id: requestId,
    p_choice: choice,
  })
}

export function applySilverNeedle(characterId) {
  return supabase.rpc('use_silver_needle', { p_character_id: characterId })
}

export function getGuardToday(characterId) {
  return supabase.rpc('get_player_guard_today', { p_character_id: characterId })
}

// useItem: ชื่อของที่เลือกใช้ · '' = ไม่ใช้ · undefined = ฐานข้อมูลยังไม่มีให้เลือก
export function rollTargetDefense(characterId, requestId, useItem) {
  const params = { p_character_id: characterId, p_request_id: requestId }
  if (useItem !== undefined) params.p_use_item = useItem
  return supabase.rpc('roll_player_target_defense', params)
}

export function rollItemUse(characterId, requestId) {
  return supabase.rpc('roll_player_item_use', { p_character_id: characterId, p_request_id: requestId })
}

export function choosePlayerFate(characterId, requestId, choice) {
  return supabase.rpc('choose_player_fate', { p_character_id: characterId, p_request_id: requestId, p_choice: choice })
}

export function getArsonChance(mode, targetCharacterId) {
  return supabase.rpc('arson_chance', { p_mode: mode, p_target_character_id: targetCharacterId || null })
}

export function startArson({ characterId, mode, targetCharacterId, evidenceItem, accessMethod }) {
  return supabase.rpc('start_player_arson', {
    p_character_id: characterId,
    p_mode: mode,
    p_target_character_id: targetCharacterId || null,
    p_evidence_item: evidenceItem || null,
    p_access_method: accessMethod || null,
  })
}

export function plantDoll({ characterId, targetCharacterId, accessMethod }) {
  return supabase.rpc('plant_player_doll', {
    p_character_id: characterId,
    p_target_character_id: targetCharacterId,
    p_access_method: accessMethod,
  })
}
