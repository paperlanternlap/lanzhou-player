// แปลงข้อความคู่มือที่ทีมงานพิมพ์ เป็นส่วนๆ ให้ GuideArticle วาด
// หัวข้อพิเศษ: ข้อจำกัด · สิ่งที่จะได้ · ขั้นตอน · โอกาส: ... · ถ้าพลาด · จุดที่คนมักพลาด
const SPECIAL = [
  [/^ข้อจำกัด/, 'limits'],
  [/^สิ่งที่(จะ)?ได้/, 'gains'],
  [/^ขั้นตอน/, 'steps'],
  [/^โอกาส/, 'odds'],
  [/^ถ้า/, 'oops'],
  [/^จุดที่คนมักพลาด/, 'callout'],
]
const IMAGE = /^\[ภาพ:\s*([^|\]]+?)\s*(?:\|\s*([^\]]*?)\s*)?\]$/

function parseLines(lines) {
  const nodes = []
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) { nodes.push({ type: 'gap' }); continue }
    const image = line.match(IMAGE)
    const bullet = line.match(/^[-•]\s+(.*)$/)
    const number = line.match(/^\d+[.)]\s+(.*)$/)
    if (image) nodes.push({ type: 'image', src: image[1], alt: image[2] || '' })
    else if (bullet || number) {
      const type = bullet ? 'ul' : 'ol'
      const last = nodes.at(-1)
      if (last?.type === type) last.items.push((bullet || number)[1])
      else nodes.push({ type, items: [(bullet || number)[1]] })
    } else nodes.push({ type: 'p', text: line })
  }
  return nodes.filter((node) => node.type !== 'gap')
}

function pairs(lines) {
  return lines.map((line) => line.trim().replace(/^([-•]|\d+[.)])\s+/, '')).filter(Boolean).map((line) => {
    const cut = line.indexOf('|')
    return cut < 0 ? [line, ''] : [line.slice(0, cut).trim(), line.slice(cut + 1).trim()]
  })
}

function splitBy(lines, mark) {
  const groups = [{ title: '', lines: [] }]
  for (const line of lines) {
    if (line.startsWith(mark)) groups.push({ title: line.slice(mark.length).trim(), lines: [] })
    else groups.at(-1).lines.push(line)
  }
  return groups.filter((group) => group.title || group.lines.some((line) => line.trim()))
}

export function parseGuide(body) {
  return splitBy(String(body || '').split(/\r?\n/), '## ').map(({ title, lines }) => {
    const type = SPECIAL.find(([pattern]) => pattern.test(title))?.[1] || 'text'
    if (type === 'steps') {
      const groups = splitBy(lines, '### ')
      const intro = groups[0] && !groups[0].title ? groups.shift() : null
      return {
        type, title, intro: parseLines(intro?.lines || []),
        steps: groups.map((group) => {
          const nodes = parseLines(group.lines)
          return { title: group.title, nodes: nodes.filter((node) => node.type !== 'image'), images: nodes.filter((node) => node.type === 'image') }
        }),
      }
    }
    if (type === 'odds') {
      const rows = []
      const notes = []
      for (const [head, detail] of pairs(lines)) {
        const match = head.match(/^(\d+(?:\.\d+)?)\s*%\s*(.*)$/)
        if (match) rows.push({ percent: Number(match[1]), label: match[2], detail })
        else notes.push(detail ? `${head} | ${detail}` : head)
      }
      return { type, title: title.replace(/^โอกาส\s*:\s*/, ''), rows, notes }
    }
    if (type === 'oops') return { type, title, rows: pairs(lines) }
    return { type, title, nodes: parseLines(lines) }
  })
}

/** ข้อความล้วนสำหรับค้นหา */
export function guidePlainText(page) {
  return `${page.title} ${page.subtitle || ''} ${page.body || ''}`.replace(/\[ภาพ:[^\]]*\]/g, ' ').replace(/[#*|]/g, ' ').toLocaleLowerCase('th')
}

/** ตัวหนา **...** และลิงก์ [คำ](ปลายทาง) ปลายทางเป็นเว็บ หรือชื่อลิงก์ของเรื่องอื่นในคู่มือ */
export function inlineParts(text) {
  const parts = []
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+|[a-z0-9-]+)\)/g
  let from = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > from) parts.push({ type: 'text', text: text.slice(from, match.index) })
    if (match[1]) parts.push({ type: 'bold', text: match[1] })
    else parts.push({ type: match[3].startsWith('http') ? 'url' : 'page', text: match[2], to: match[3] })
    from = match.index + match[0].length
  }
  if (from < text.length) parts.push({ type: 'text', text: text.slice(from) })
  return parts
}
