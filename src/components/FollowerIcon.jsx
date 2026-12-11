// ไอคอนครึ่งตัวแบบเส้นบาง บอกประเภทผู้ติดตาม (ชุดเดียวกับไอคอนทางลัด)
const SHAPES = {
  // นางกำนัล: พัดกลม
  maid: (
    <>
      <circle cx="12" cy="9.5" r="6.5" />
      <path d="M12 3v13M5.5 9.5h13" strokeOpacity=".45" />
      <path d="M12 16v5.5" />
      <path d="M10.6 21.5h2.8" />
    </>
  ),
  // ขันที: แส้ปัดฝุ่น
  eunuch: (
    <>
      <path d="M17.5 3.5 12 9" />
      <path d="M11 8.2l2 2" />
      <path d="M12 10c-1.6 2-3.4 4.4-4.6 7.6M12.4 10.6c-.6 2.6-1.8 5.2-3.2 8.2M11.4 9.6c-2.4 1.6-4.4 3.6-6.2 6.4M12.8 11c.2 2.8-.4 5.6-1.4 8.6" />
    </>
  ),
  // องครักษ์: โล่
  guard: (
    <>
      <path d="M12 3 5 5.6v5.6c0 4.4 3 7.8 7 9.8 4-2 7-5.4 7-9.8V5.6Z" />
      <path d="M12 7.5v9M8.5 11h7" />
    </>
  ),
  // ประเภทอื่น: คนครึ่งตัว
  other: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5" />
    </>
  ),
}

export default function FollowerIcon({ kind = 'other', size = 24 }) {
  return (
    <svg className="fl-icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {SHAPES[kind] || SHAPES.other}
    </svg>
  )
}
