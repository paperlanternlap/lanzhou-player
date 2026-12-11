import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function CharacterConditions({ characterId }) {
  const [record, setRecord] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const { data, error: loadError } = await supabase.rpc('get_character_conditions', { p_character_id: characterId })
        if (!active) return
        if (loadError) setError('ขออภัย ไม่อาจเปิดสถานะได้ โปรดลองใหม่อีกคราเถิด')
        else { setRecord(data); setError('') }
      } catch { if (active) setError('ขออภัย การติดต่อขัดข้อง โปรดลองใหม่อีกคราเถิด') }
    }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [characterId])

  const tone = (text) => /ครรภ์|ท้อง/.test(text) ? 'pink'
    : /ป่วย|เจ็บ|พิษ|ไข้|แท้ง|สลบ/.test(text) ? 'red'
    : /กักบริเวณ|ลงโทษ|ระงับ|คุมขัง|ถูกจับ/.test(text) ? 'grey'
    : 'jade'

  if (error) return <div className="player-conditions" role="alert"><span className="pc-chip red">{error}</span></div>
  if (!record) return <div className="player-conditions"><span className="pc-chip loading">กำลังโหลด…</span></div>
  const list = record.conditions || []
  if (!list.length) return null
  return (
    <div className="player-conditions" aria-label="สถานะ">
      {list.map((text) => <span key={text} className={`pc-chip ${tone(text)}`}>{text}</span>)}
    </div>
  )
}
