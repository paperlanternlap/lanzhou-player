import { Link } from 'react-router-dom'
import CharacterConditions from './CharacterConditions'

const PETALS = Array.from({ length: 9 }, (_, index) => index)

function formatNumber(value) {
  return Number(value || 0).toLocaleString('th-TH')
}

// ชื่อจากรายชื่อเรือนมีคำนำหน้าอยู่แล้ว ชื่อเก่าที่พิมพ์เองอาจไม่มี
function palaceLabel(palace) {
  if (!palace) return 'ยังไม่มีตำหนัก'
  return /^(ตำหนัก|เรือน|กรม)/.test(palace) ? palace : `ตำหนัก${palace}`
}

function QuickIcon({ name }) {
  const paths = {
    explore: <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
    shop: <path d="M3 10 12 4l9 6M5 10v10h14V10M10 20v-5h4v5" />,
    favor: <path d="M7 19h10M8.5 19l1.5-8h4l1.5 8M10.5 11V8a1.5 1.5 0 0 1 3 0v3" />,
    role: <path d="M6 3h9l3 3v15H6zM15 3v3h3M9 11h6M9 15h6" />,
    contact: <path d="M4 6h16v11H8l-4 3zM8 10h8M8 13h5" />,
    log: <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6" />,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
}

export default function PalaceHero({ character, onLogout, onExplore, onOpenShop, onOpenContacts, onOpenFavorExchange, onSubmitRole, onOpenLog, onPromote, unreadResults = 0 }) {
  const favor = Number(character?.favor || 0)
  const required = Number(character?.favor_required || 0)
  const next = character?.next_position
  const locked = Boolean(character?.promotion_locked)
  const progress = required ? Math.min((favor / required) * 100, 100) : 0
  const remaining = Math.max(required - favor, 0)
  const ready = Boolean(next && !locked && required && remaining === 0)

  return (
    <header className="palace-hero">
      <div className="palace-hero__petals" aria-hidden="true">{PETALS.map((index) => <i key={index} />)}</div>
      <div className="palace-hero__inner">
        <div className="palace-hero__top">
          <span className="palace-hero__brand" aria-hidden="true">红墙秘史</span>
          <div className="palace-hero__portrait">
            {character.avatar_url
              ? <img src={character.avatar_url} alt={character.character_name} />
              : <span>{character.character_name?.slice(0, 1) || 'ห'}</span>}
            <svg className="palace-perch" viewBox="0 0 100 100" aria-hidden="true">
              <g transform="translate(4 19) rotate(22 65 9)">
                <g className="pp-fly">
                  <path className="pp-tail" d="M57 -1l-9-5 2 6z" />
                  <path className="pp-body" d="M56 1c0-6 5-10 11-10 5 0 8 3 8 7 0 5-5 8-11 8-4 0-8-1-8-5Z" />
                  <path className="pp-wing-fold" d="M60 -2c3-3 8-3 11 0-3 2-8 3-11 0Z" />
                  <g className="pp-wing-open"><path d="M62 -3c-2-8 2-14 10-16-1 7-4 12-10 16Z" /></g>
                  <g className="pp-head"><circle className="pp-body" cx="72" cy="-8" r="4.6" /><path className="pp-beak" d="M76 -9l4 1.2-4 1.4z" /><circle className="pp-eye" cx="73.4" cy="-8.8" r=".9" /></g>
                  <path className="pp-feet" d="M63 6v3M67 6v3" />
                </g>
              </g>
            </svg>
          </div>
          <div className="palace-hero__who">
            <h1>{character.character_name}{character.position && <span className="palace-hero__rank">{character.position}</span>}</h1>
            <div className="palace-hero__line">
              <span>{palaceLabel(character.palace)}</span>
              <CharacterConditions key={character.id} characterId={character.id} />
            </div>
          </div>
          <div className="palace-hero__links">
            <Link className="palace-hero__logout" to="/guide">คู่มือ</Link>
            <button type="button" className="palace-hero__logout" onClick={onLogout}>ออกจากตำหนัก</button>
          </div>
        </div>

        <div className="palace-summary">
          <div className="palace-stats">
            <div className="palace-stat">
              <div><span>RP</span><strong>{formatNumber(character.rp)}</strong></div>
            </div>
            <div className="palace-stat">
              <div><span>ความโปรดปราน</span><strong>{formatNumber(favor)}</strong></div>
              <button type="button" className="palace-stat__exchange" onClick={onOpenFavorExchange}>แลก</button>
            </div>
            {locked ? (
              <div className="palace-promo is-locked">
                <div className="palace-promo__top"><span>ถูกระงับการเลื่อนขั้น</span></div>
                <small>{character.promotion_lock_reason || 'การเปลี่ยนตำแหน่งครั้งต่อไปต้องมีพระราชโองการหรือได้รับอนุมัติจากทีมงาน'}</small>
              </div>
            ) : next ? (
              <button type="button" className={`palace-promo${ready ? ' is-ready' : ''}`} onClick={ready ? onPromote : undefined} aria-disabled={!ready}>
                <span className="palace-promo__top"><span>เลื่อนขั้นสู่ <b>{next}</b></span><span>{formatNumber(favor)}/{formatNumber(required)}</span></span>
                <span className="palace-promo__bar"><i style={{ width: `${progress}%` }} /></span>
                {ready ? (
                  <span className="palace-promo__cta">
                    <span><b>รับพระราชโองการ</b><small>ใช้ความโปรดปราน {formatNumber(required)}</small></span>
                    <i aria-hidden="true">›</i>
                  </span>
                ) : <span className="palace-promo__go">ขาดความโปรดปรานอีก {formatNumber(remaining)}</span>}
              </button>
            ) : (
              <div className="palace-promo is-max"><small>ตำแหน่งสูงสุดของสายนี้</small><b>{character?.position}</b><span>บรรลุแล้ว · ความโปรดปรานยังใช้แลกสิ่งอื่นได้</span></div>
            )}
          </div>

          <nav className="palace-quick" aria-label="ทางลัด">
            <button type="button" className="is-main" onClick={onExplore}><span className="palace-quick__icon"><QuickIcon name="explore" />{unreadResults > 0 && <em aria-label={`ผลใหม่ ${unreadResults} เรื่อง`}>{unreadResults}</em>}</span>ออกสำรวจ</button>
            <button type="button" onClick={onOpenShop}><QuickIcon name="shop" />โรงเบิกหลวง</button>
            <button type="button" onClick={onOpenContacts}><QuickIcon name="contact" />ลอบติดต่อ</button>
            <button type="button" onClick={onSubmitRole}><QuickIcon name="role" />ส่งผลงาน</button>
            <button type="button" onClick={onOpenLog}><QuickIcon name="log" />บันทึก</button>
          </nav>
        </div>
      </div>
    </header>
  )
}
