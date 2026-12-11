import './motif.css'

// ไอคอนเส้นบางแนวจีนโบราณ ขยับเล็กน้อยตามเหตุการณ์
// lantern = รอ/โหลด · brush = ส่งสำเร็จ · bento = ได้ของ · newsbox = ข่าว/จดหมาย · bamboo = หน้าว่าง · flower = เลื่อนขั้น
const ART = {
  lantern: (
    <>
      <path className="mt-lantern__string" d="M24 3v5" />
      <g className="mt-lantern__body">
        <rect x="18.5" y="8" width="11" height="2.6" rx="1" />
        <path d="M18.8 10.6C12.6 12.4 11 17.6 11 22s1.6 9.6 7.8 11.4h10.4C35.4 31.6 37 26.4 37 22s-1.6-9.6-7.8-11.4Z" />
        <path className="mt-soft" d="M24 10.6v22.8M19 11.2c-2.4 2.8-3.3 6.6-3.3 10.8s.9 8 3.3 10.8M29 11.2c2.4 2.8 3.3 6.6 3.3 10.8s-.9 8-3.3 10.8" />
        <ellipse className="mt-lantern__glow" cx="24" cy="22" rx="6.5" ry="8" />
        <rect x="18.5" y="33.4" width="11" height="2.6" rx="1" />
        <path d="M21.5 36v6M24 36v7.5M26.5 36v6" />
      </g>
    </>
  ),
  brush: (
    <>
      <path className="mt-brush__ink" d="M7 28l7.5 7.5L30 19" pathLength="1" />
      <g className="mt-brush__tool">
        <path d="M31.5 17.5c-.6-2.6.6-5 3-6.4l2.4 2.4c-1.4 2.4-3.8 3.6-6.4 3l1-1" />
        <path d="M34.5 11.1l2-2 2.4 2.4-2 2" />
        <path d="M37.6 9.8l6-6" strokeWidth="2.2" />
      </g>
    </>
  ),
  bento: (
    <>
      <path className="mt-bento__steam mt-soft" d="M19 9c-1.6-1.8 1.6-3 0-5M24 8c-1.6-1.8 1.6-3 0-5M29 9c-1.6-1.8 1.6-3 0-5" />
      <g className="mt-bento__lid">
        <path d="M12 15h24" />
        <path d="M14 15c0-2.2 4.5-4 10-4s10 1.8 10 4" />
        <path d="M22 11V9.4h4V11" />
      </g>
      <rect x="12" y="17" width="24" height="8.5" rx="1.6" />
      <rect x="12" y="25.5" width="24" height="8.5" rx="1.6" />
      <path className="mt-soft" d="M12 21.2h24M12 29.7h24" />
      <path d="M10 38h28M15 34v4M33 34v4" />
    </>
  ),
  newsbox: (
    <>
      <g className="mt-news__scroll">
        <rect x="17" y="7" width="14" height="17" rx="1.5" fill="#fff" />
        <path d="M16 7h16" />
        <path className="mt-soft" d="M20.5 12h7M20.5 15.5h7M20.5 19h4.5" />
      </g>
      <path d="M10 24h28v13a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2Z" fill="#fff" />
      <path className="mt-soft" d="M19 31.5h10" />
      <circle cx="24" cy="31.5" r="2" fill="#fff" />
      <g className="mt-news__lid">
        <path d="M10 24h28l-2.4-4.2H12.4Z" fill="#fff" />
      </g>
    </>
  ),
  bamboo: (
    <>
      <path d="M17 44V6M17 16h0M17 26h0" />
      <path className="mt-soft" d="M15.2 15.6h3.6M15.2 25.6h3.6M15.2 35.6h3.6" />
      <path d="M30 44V14" />
      <path className="mt-soft" d="M28.2 22.6h3.6M28.2 32.6h3.6" />
      <g className="mt-bamboo__leaf mt-bamboo__leaf--a"><path d="M17 15c4-4.5 9-5.5 13-5-3.2 3.8-8 5.5-13 5Z" /></g>
      <g className="mt-bamboo__leaf mt-bamboo__leaf--b"><path d="M17 25c-4-4-8.6-4.8-12.4-4.2 3 3.5 7.6 5 12.4 4.2Z" /></g>
      <g className="mt-bamboo__leaf mt-bamboo__leaf--c"><path d="M30 22c3.6-3.8 8-4.6 11.5-4-2.8 3.2-7 4.6-11.5 4Z" /></g>
    </>
  ),
  flower: (
    <>
      <path className="mt-soft" d="M24 44V30M24 38c-3-2.6-6.5-3-9-2.2 2 2.6 5.6 3.4 9 2.2Z" />
      <g className="mt-flower__bloom">
        <path d="M24 13c2.6-4 7-4 7.6 0 .4 3-2.6 5.4-7.6 7.8C19 18.4 16 16 16.4 13 17 9 21.4 9 24 13Z" />
        <path d="M24 20.8c4.4-1.6 9.8-.6 9.8 3.2 0 3.2-4.6 4.4-9.8 1.6C18.8 28.4 14.2 27.2 14.2 24c0-3.8 5.4-4.8 9.8-3.2Z" />
        <circle className="mt-flower__heart" cx="24" cy="22.6" r="2.2" />
      </g>
    </>
  ),
}

export default function Motif({ name, size = 48, play = true, className = '' }) {
  const art = ART[name]
  if (!art) return null
  return (
    <svg
      className={`mt mt-${name}${play ? ' is-play' : ''}${className ? ` ${className}` : ''}`}
      viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"
    >{art}</svg>
  )
}

