import { useEffect, useState } from 'react'
import GuideArticle from '../components/guide/GuideArticle'
import './guide.css'

const isTrusted = (origin) => origin === window.location.origin || (import.meta.env.DEV && /^http:\/\/localhost:\d+$/.test(origin))

/** หน้าเปล่าให้เว็บทีมงานเปิดในกรอบ แล้วส่งข้อความที่กำลังพิมพ์มาแสดง */
export default function GuidePreview() {
  const [page, setPage] = useState(null)
  useEffect(() => {
    const handle = (event) => {
      if (isTrusted(event.origin) && event.data?.type === 'guide-preview') setPage(event.data.page)
    }
    window.addEventListener('message', handle)
    window.parent?.postMessage({ type: 'guide-preview-ready' }, '*')
    return () => window.removeEventListener('message', handle)
  }, [])
  if (!page) return <main className="gd"><p className="gd-empty">กำลังเปิดตัวอย่าง…</p></main>
  return <main className="gd is-preview"><article className="gd-article"><h1>{page.title || 'ยังไม่มีชื่อ'}</h1>{page.subtitle && <p className="gd-lead">{page.subtitle}</p>}<GuideArticle body={page.body} /></article></main>
}
