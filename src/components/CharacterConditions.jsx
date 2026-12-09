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
        if (loadError) setError('โหลดสถานะไม่ได้ กรุณาลองใหม่หรือติดต่อสต๊าฟ')
        else { setRecord(data); setError('') }
      } catch { if (active) setError('เชื่อมต่อไม่ได้ กรุณาลองใหม่') }
    }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [characterId])

  const status = error || (record ? record.conditions.join(' · ') || 'ปกติ' : 'กำลังโหลด…')

  return (
    <div className="player-conditions" role={error ? 'alert' : undefined}>
      <span>สถานะ :</span>
      <span className="player-condition-value" title={status}>{status}</span>
    </div>
  )
}
