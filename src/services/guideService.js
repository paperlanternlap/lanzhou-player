import { supabase } from '../supabase'

// อ่านได้โดยไม่ต้องเข้าตำหนัก ฐานข้อมูลส่งมาเฉพาะเรื่องที่เผยแพร่แล้ว
export function getGuidePages() {
  return supabase
    .from('guide_pages')
    .select('slug, kind, title, subtitle, body, level, highlight')
    .eq('published', true)
    .order('sort_order')
    .order('id')
}
