import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import GuideArticle from '../components/guide/GuideArticle'
import { getGuidePages } from '../services/guideService'
import { guidePlainText } from '../utils/guideText'
import './guide.css'

const LEVELS = [['basic', 'เรื่องพื้นฐาน'], ['complex', 'เรื่องซับซ้อน']]
const ROWS = [['common', 'เรื่องที่ทำบ่อย'], ['plan', 'แผนและความเสี่ยง']]

function Contents({ pages, current }) {
  const faqs = pages.filter((page) => page.kind === 'faq')
  return (
    <>
      {LEVELS.map(([level, label]) => {
        const list = pages.filter((page) => page.kind === 'scene' && page.level === level)
        return list.length > 0 && <section key={level}><h2>{label}</h2><ul>{list.map((page) => <li key={page.slug}><Link to={`/guide/${page.slug}`} aria-current={page.slug === current ? 'page' : undefined}>{page.title}</Link></li>)}</ul></section>
      })}
      {faqs.length > 0 && <section><h2>คำถามที่พบบ่อย</h2><ul>{faqs.map((page) => <li key={page.slug}><Link to={`/guide/${page.slug}`} aria-current={page.slug === current ? 'page' : undefined}>{page.title}</Link></li>)}</ul></section>}
    </>
  )
}

function Questions({ title, pages }) {
  return pages.length > 0 && (
    <section className="gd-faq">
      <h2>{title}</h2>
      {pages.map((page) => <details key={page.slug}><summary>{page.title}</summary><div><GuideArticle body={page.body} /></div></details>)}
    </section>
  )
}

function Home({ pages }) {
  const [search, setSearch] = useState('')
  const term = search.trim().toLocaleLowerCase('th')
  const found = useMemo(() => (term ? pages.filter((page) => guidePlainText(page).includes(term)) : []), [pages, term])
  const scenes = pages.filter((page) => page.kind === 'scene')
  const faqs = pages.filter((page) => page.kind === 'faq')
  return (
    <>
      <header className="gd-hero">
        <h1>คู่มือชาววัง</h1>
        <p>ดูว่าทำอะไรได้บ้าง ทำอย่างไร เสี่ยงแค่ไหน และพลาดแล้วเกิดอะไรขึ้น</p>
        <input type="search" aria-label="ค้นหาในคู่มือ" placeholder="ค้นหา เช่น ทอย สำรวจ ส่งกลับแก้ไข" value={search} onChange={(event) => setSearch(event.target.value)} />
      </header>
      {term ? (
        <section className="gd-found" aria-live="polite">
          <h2>{found.length ? `พบ ${found.length} เรื่อง` : 'ไม่พบเรื่องนี้'}</h2>
          {found.length ? <ul>{found.map((page) => <li key={page.slug}><Link to={`/guide/${page.slug}`}><b>{page.title}</b><span>{page.kind === 'faq' ? 'คำถามที่พบบ่อย' : page.subtitle}</span></Link></li>)}</ul>
            : <p>ลองใช้คำสั้นลง หรือถามทีมงานในคอมมู</p>}
        </section>
      ) : (
        <>
          {ROWS.map(([key, label]) => {
            const list = scenes.filter((page) => page.highlight === key)
            return list.length > 0 && <section className={`gd-row is-${key}`} key={key}><h2>{label}</h2><div>{list.map((page) => <Link key={page.slug} to={`/guide/${page.slug}`}><b>{page.title}</b>{page.subtitle && <span>{page.subtitle}</span>}</Link>)}</div></section>
          })}
          <Questions title="คำถามที่พบบ่อย" pages={faqs.filter((page) => page.highlight !== 'none')} />
          <nav className="gd-index" aria-label="สารบัญ"><Contents pages={scenes} /></nav>
          <Questions title="คำถามอื่นๆ" pages={faqs.filter((page) => page.highlight === 'none')} />
        </>
      )}
    </>
  )
}

function Article({ page, pages }) {
  const scenes = pages.filter((entry) => entry.kind === 'scene')
  const next = page.kind === 'scene' ? scenes[scenes.indexOf(page) + 1] : null
  return (
    <div className="gd-reader">
      <nav className="gd-side" aria-label="สารบัญ"><Contents pages={pages} current={page.slug} /></nav>
      <details className="gd-menu" key={page.slug}><summary>สารบัญ</summary><nav aria-label="สารบัญ"><Contents pages={pages} current={page.slug} /></nav></details>
      <article className="gd-article">
        <h1>{page.title}</h1>
        {page.subtitle && <p className="gd-lead">{page.subtitle}</p>}
        <GuideArticle body={page.body} />
        {next && <Link className="gd-next" to={`/guide/${next.slug}`}><small>เรื่องถัดไป</small>{next.title}</Link>}
      </article>
    </div>
  )
}

export default function Guide({ characterId }) {
  const { slug } = useParams()
  const [state, setState] = useState({ loading: true, error: false, pages: [] })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    getGuidePages().then(({ data, error }) => { if (alive) setState({ loading: false, error: Boolean(error), pages: data || [] }) })
    return () => { alive = false }
  }, [attempt])
  useEffect(() => { window.scrollTo(0, 0) }, [slug])

  const page = slug ? state.pages.find((entry) => entry.slug === slug) : null
  return (
    <main className="gd">
      <div className="gd-top">
        {slug ? <Link to="/guide">‹ คู่มือทั้งหมด</Link> : <span />}
        <Link className="gd-enter" to={characterId ? '/dashboard' : '/login'}>{characterId ? 'กลับตำหนัก' : 'เข้าตำหนัก'}</Link>
      </div>
      {state.loading ? <p className="gd-empty">กำลังเปิดคู่มือ…</p>
        : state.error ? <div className="gd-empty"><p>ขออภัย เปิดคู่มือไม่ได้ในยามนี้</p><button type="button" onClick={() => { setState({ loading: true, error: false, pages: [] }); setAttempt(attempt + 1) }}>ลองใหม่</button></div>
        : !state.pages.length ? <p className="gd-empty">คู่มือกำลังจัดทำ โปรดกลับมาใหม่ภายหลัง</p>
        : !slug ? <Home pages={state.pages} />
        : page ? <Article page={page} pages={state.pages} />
        : <div className="gd-empty"><p>ไม่พบเรื่องนี้ อาจเปลี่ยนชื่อหรือยังไม่เผยแพร่</p><Link to="/guide">ดูคู่มือทั้งหมด</Link></div>}
    </main>
  )
}
