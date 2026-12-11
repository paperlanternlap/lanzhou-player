// ประเภทผู้ติดตาม สำหรับเลือกไอคอน
export function followerKind(follower, label = '') {
  const kind = follower?.slot_kind || ''
  if (kind === 'guard' || /องครักษ์|ทหาร|ยาม/.test(label)) return 'guard'
  if (kind === 'eunuch' || /ขันที/.test(label)) return 'eunuch'
  if (kind === 'maid' || /นางกำนัล|สาวใช้/.test(label)) return 'maid'
  return 'other'
}
