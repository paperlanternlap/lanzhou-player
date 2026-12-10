import CharacterConditions from './CharacterConditions'

function formatNumber(value) {
  return Number(value || 0).toLocaleString('th-TH')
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
      <div className="palace-hero__inner">
        <div className="palace-hero__top">
          <span className="palace-hero__brand" aria-hidden="true">紅牆秘史</span>
          <div className="palace-hero__portrait">
            {character.avatar_url
              ? <img src={character.avatar_url} alt={character.character_name} />
              : <span>{character.character_name?.slice(0, 1) || 'ห'}</span>}
          </div>
          <div className="palace-hero__who">
            <h1>{character.character_name}{character.position && <span className="palace-hero__rank">{character.position}</span>}</h1>
            <p>ตำหนัก{character.palace || 'ยังไม่ระบุ'}</p>
            <CharacterConditions key={character.id} characterId={character.id} />
          </div>
          <button type="button" className="palace-hero__logout" onClick={onLogout}>ออกจากตำหนัก</button>
        </div>

        <div className="palace-summary">
          <div className="palace-stats">
            <div className="palace-stat">
              <span>RP</span>
              <strong>{formatNumber(character.rp)}</strong>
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
                <span className="palace-promo__go">{ready ? `รับพระราชโองการ · ใช้ ${formatNumber(required)} ›` : `ขาดความโปรดปรานอีก ${formatNumber(remaining)}`}</span>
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
