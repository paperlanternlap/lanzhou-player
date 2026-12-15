import { Link } from 'react-router-dom'
import { inlineParts, parseGuide } from '../../utils/guideText'

function Inline({ text }) {
  return inlineParts(text).map((part, index) => {
    if (part.type === 'bold') return <b key={index}>{part.text}</b>
    if (part.type === 'url') return <a key={index} href={part.to} target="_blank" rel="noreferrer">{part.text}</a>
    if (part.type === 'page') return <Link key={index} to={`/guide/${part.to}`}>{part.text}</Link>
    return part.text
  })
}

// รูปชุดแรกอยู่ในเว็บ (guide/ชื่อไฟล์) รูปที่ทีมงานเพิ่มเป็นลิงก์เต็ม
function Picture({ src, alt }) {
  const url = /^https?:\/\//.test(src) ? src : import.meta.env.BASE_URL + src.replace(/^\/+/, '')
  return <figure><a href={url} target="_blank" rel="noreferrer" title="กดเพื่อดูภาพเต็ม"><img src={url} alt={alt} loading="lazy" decoding="async" /></a>{alt && <figcaption>{alt}</figcaption>}</figure>
}

function Nodes({ nodes }) {
  return nodes.map((node, index) => {
    if (node.type === 'image') return <Picture key={index} {...node} />
    if (node.type === 'p') return <p key={index}><Inline text={node.text} /></p>
    const List = node.type
    return <List key={index}>{node.items.map((item, at) => <li key={at}><Inline text={item} /></li>)}</List>
  })
}

const tones = { 1: ['ok'], 2: ['ok', 'bad'], 3: ['ok', 'mid', 'bad'] }
const toneOf = (index, count) => (tones[count] || ['ok', 'mid', 'low'])[index] || (index === count - 1 ? 'bad' : 'low')

function Odds({ section }) {
  return (
    <section className="gd-odds">
      <h2>{section.title}</h2>
      <div className="gd-bar" aria-hidden="true">{section.rows.map((row, index) => <i key={index} className={toneOf(index, section.rows.length)} style={{ flex: row.percent }} />)}</div>
      <ul>{section.rows.map((row, index) => (
        <li key={index}><b className={toneOf(index, section.rows.length)}>{row.percent}%</b><strong>{row.label}</strong><span><Inline text={row.detail} /></span></li>
      ))}</ul>
      {section.notes.map((note, index) => <p className="gd-note" key={index}><Inline text={note} /></p>)}
    </section>
  )
}

function Steps({ section }) {
  return (
    <section className="gd-steps">
      <h2>{section.title}</h2>
      <Nodes nodes={section.intro} />
      <ol>{section.steps.map((step, index) => (
        <li key={index} className={step.images.length ? undefined : 'is-solo'}>
          <div><h3><span>{index + 1}.</span> {step.title}</h3><Nodes nodes={step.nodes} /></div>
          {step.images.length > 0 && <div>{step.images.map((image, at) => <Picture key={at} {...image} />)}</div>}
        </li>
      ))}</ol>
    </section>
  )
}

/** เนื้อหาคู่มือหนึ่งเรื่อง */
export default function GuideArticle({ body }) {
  const sections = parseGuide(body)
  const blocks = []
  for (const section of sections) {
    const isFact = section.type === 'limits' || section.type === 'gains'
    if (isFact && blocks.at(-1)?.type === 'facts') blocks.at(-1).sections.push(section)
    else blocks.push(isFact ? { type: 'facts', sections: [section] } : section)
  }
  return blocks.map((block, index) => {
    if (block.type === 'facts') return <div className="gd-facts" key={index}>{block.sections.map((section, at) => <section key={at}><h2>{section.title}</h2><Nodes nodes={section.nodes} /></section>)}</div>
    if (block.type === 'steps') return <Steps key={index} section={block} />
    if (block.type === 'odds') return <Odds key={index} section={block} />
    if (block.type === 'oops') return <section className="gd-oops" key={index}><h2>{block.title}</h2><dl>{block.rows.map(([head, detail], at) => <div key={at}><dt><Inline text={head} /></dt><dd><Inline text={detail} /></dd></div>)}</dl></section>
    return <section className={block.type === 'callout' ? 'gd-callout' : 'gd-text'} key={index}>{block.title && <h2>{block.title}</h2>}<Nodes nodes={block.nodes} /></section>
  })
}
