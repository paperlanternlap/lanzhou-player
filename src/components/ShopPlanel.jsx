import { useMemo, useState } from 'react'
import FollowerIcon from './FollowerIcon'
import { followerKind } from '../utils/followerKind'
import { formatNumber } from '../utils/formatters'
import { categoryGlyphs, categoryLabels } from '../utils/itemLabels'
import {
  followerTypeLabels,
  formatShopDeliveryWindow,
  SHOP_PAGE_SIZE,
  shopSections,
} from './shop/shopConfig'

const riskLabel = (level) => (level >= 4 ? 'สูง' : level === 3 ? 'กลาง' : 'ต่ำ')
const riskClass = (level) => (level >= 4 ? 'risk-h' : level === 3 ? 'risk-m' : 'risk-l')

export default function ShopPanel({
  shopFollowers = [],
  shopItems = [],
  onBuyItem,
  onBuyFollower,
  rp,
  favor,
  currentWeek,
}) {
  const [section, setSection] = useState('palace_stock')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const [confirmId, setConfirmId] = useState(null)

  const isFollowers = section === 'followers'
  const items = useMemo(() => shopItems.filter((item) => item.acquisition_type !== 'story_only'), [shopItems])

  const sectionEntries = useMemo(() => {
    if (isFollowers) return shopFollowers
    const list = items.filter((item) => item.acquisition_type === section && (section !== 'restricted' || item.unlocked))
    if (section !== 'restricted') return list
    return [...list].sort((a, b) => String(a.acquisition_channel_name).localeCompare(String(b.acquisition_channel_name), 'th'))
  }, [isFollowers, items, section, shopFollowers])

  const filterKey = (entry) => (isFollowers ? entry.follower_type || 'other' : entry.use_category || 'general')
  const filterLabel = (key) => (isFollowers ? followerTypeLabels[key] || key : `${categoryGlyphs[key] || ''} ${categoryLabels[key] || key}`.trim())
  const filters = useMemo(() => {
    const keys = [...new Set(sectionEntries.map(filterKey))]
    return keys.sort((a, b) => filterLabel(a).localeCompare(filterLabel(b), 'th'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionEntries])

  const query = search.trim().toLocaleLowerCase('th')
  const entries = sectionEntries.filter((entry) =>
    (filter === 'all' || filterKey(entry) === filter)
    && (!query || `${entry.name} ${entry.description || ''} ${entry.acquisition_channel_name || ''}`.toLocaleLowerCase('th').includes(query)))

  const totalPages = Math.max(1, Math.ceil(entries.length / SHOP_PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageEntries = entries.slice((safePage - 1) * SHOP_PAGE_SIZE, safePage * SHOP_PAGE_SIZE)
  const unknownNpcCount = new Set(items.filter((item) => item.acquisition_type === 'restricted' && !item.unlocked)
    .map((item) => item.acquisition_channel_id)).size
  const knownNpcCount = new Set(items.filter((item) => item.acquisition_type === 'restricted' && item.unlocked)
    .map((item) => item.acquisition_channel_id)).size
  const current = shopSections.find((entry) => entry.id === section)

  function reset() { setPage(1); setOpenId(null); setConfirmId(null) }
  function chooseSection(id) { setSection(id); setFilter('all'); setSearch(''); reset() }

  function buy(entry) {
    setConfirmId(null)
    if (isFollowers) onBuyFollower?.(entry)
    else onBuyItem?.(entry)
  }

  function actionLabel(entry) {
    if (isFollowers) return 'รับเข้าตำหนัก'
    if (entry.fulfillment_type === 'staff_request') return 'แลกสิทธิ์'
    if (section === 'restricted') return entry.acquisition_requires_roll ? 'ซื้อและทอย' : 'เจรจาซื้อ'
    if (section === 'external_legal') return 'สั่งจัดหา'
    return 'เบิก'
  }

  return (
    <div className="shop-panel sp">
      <header className="sp-top">
        <div><h2>โรงเบิกหลวง</h2><p>{current.description}</p></div>
        {rp != null && (
          <div className="sp-wallet"><small>RP ของท่าน</small><b>{formatNumber(rp)}</b>
            {favor != null && <small>โปรดปราน {formatNumber(favor)}</small>}</div>
        )}
      </header>

      <nav className="sp-tabs" role="tablist" aria-label="ช่องทางเบิก">
        {shopSections.map((entry) => (
          <button key={entry.id} type="button" role="tab" aria-selected={section === entry.id}
            className={section === entry.id ? 'on' : ''} onClick={() => chooseSection(entry.id)}>
            {entry.label}
            {entry.id === 'restricted' && (knownNpcCount + unknownNpcCount > 0) && <small> {knownNpcCount}/{knownNpcCount + unknownNpcCount}</small>}
          </button>
        ))}
      </nav>

      {(
        <div className="sp-tool">
          <input type="search" value={search} placeholder={isFollowers ? 'ค้นหาชื่อผู้ติดตาม…' : 'ค้นหาสิ่งของ…'}
            onChange={(event) => { setSearch(event.target.value); reset() }} />
          {filters.length > 1 && filters.length <= 4 && (
            <div className="sp-chips">
              {['all', ...filters].map((key) => (
                <button key={key} type="button" className={filter === key ? 'on' : ''}
                  onClick={() => { setFilter(key); reset() }}>
                  {key === 'all' ? 'ทั้งหมด' : filterLabel(key)}
                </button>
              ))}
            </div>
          )}
          {filters.length > 4 && (
            <select className="sp-select" value={filter} aria-label="เลือกหมวด" onChange={(event) => { setFilter(event.target.value); reset() }}>
              <option value="all">{isFollowers ? 'ทุกสาย' : 'ทุกหมวด'}</option>
              {filters.map((key) => <option key={key} value={key}>{filterLabel(key)}</option>)}
            </select>
          )}
        </div>
      )}

      <div className="sp-list">
        {section === 'restricted' && !knownNpcCount && (
          <div className="sp-empty"><strong>ยังไม่รู้จักผู้ใด</strong><p>ผู้ที่ท่านได้รู้จักจากการโรล การสำรวจ และอีเวนต์ จะปรากฏที่นี่</p></div>
        )}

        {pageEntries.map((entry, index) => {
          const isItem = !isFollowers
          const cost = entry.cost ?? entry.price ?? 0
          const currency = entry.price_currency === 'favor' ? 'โปรดปราน' : 'RP'
          const isOut = isItem && entry.is_limited && entry.stock_quantity <= 0
          const notYet = !isItem && entry.available_from_week != null && currentWeek != null && currentWeek < entry.available_from_week
          const blocked = (isItem && entry.can_request === false) || notYet
          const disabled = isOut || blocked
          const open = openId === entry.id
          const canAfford = rp == null || currency !== 'RP' || rp >= cost
          const needsConfirm = isFollowers || (section !== 'restricted')
          const glyph = isItem ? categoryGlyphs[entry.use_category] || '物' : '人'
          const npcKey = section === 'restricted' ? entry.acquisition_channel_id : null
          const showNpc = npcKey != null && (index === 0 || pageEntries[index - 1].acquisition_channel_id !== npcKey)
          const lastOfNpc = npcKey != null && (index === pageEntries.length - 1 || pageEntries[index + 1].acquisition_channel_id !== npcKey)

          return (
            <div key={entry.id} className={npcKey != null ? `sp-grp${showNpc ? ' first' : ''}${lastOfNpc ? ' last' : ''}` : undefined}>
              {showNpc && (
                <div className="sp-npc">
                  <span className="sp-npc__face">{String(entry.acquisition_channel_name || '?').slice(0, 1)}</span>
                  <div><small className="sp-npc__from">ซื้อจาก</small><b>{entry.acquisition_channel_name}</b><small>{entry.acquisition_channel_role}</small></div>
                  <span className="sp-npc__count">{pageEntries.filter((other) => other.acquisition_channel_id === npcKey).length} รายการ</span>
                </div>
              )}
              <div className={`sp-row${open ? ' open' : ''}${disabled ? ' off' : ''}`}>
                <button type="button" className="sp-head" aria-expanded={open}
                  onClick={() => { setOpenId(open ? null : entry.id); setConfirmId(null) }}>
                  <span className={`sp-g ${isItem ? entry.use_category || 'general' : 'person'}`}>{isItem ? glyph : <FollowerIcon kind={followerKind(entry, followerTypeLabels[entry.follower_type] || '')} size={20} />}</span>
                  <span className="sp-name">
                    <b>{entry.name}</b>
                    <span className="sp-tags">
                      {isItem
                        ? <span className="sp-tag">{categoryLabels[entry.use_category] || 'ทั่วไป'}</span>
                        : <span className="sp-tag">{followerTypeLabels[entry.follower_type] || 'ผู้ติดตาม'}</span>}
                      {notYet && <span className="sp-tag gold">เปิดรับสัปดาห์ที่ {entry.available_from_week}</span>}
                      {isItem && entry.fulfillment_type === 'staff_request' && <span className="sp-tag gold">ทีมงานดำเนินเรื่อง</span>}
                      {isItem && entry.acquisition_requires_roll && <span className="sp-tag gold">ต้องทอย</span>}
                      {isItem && section === 'restricted' && entry.acquisition_risk_level > 1 && (
                        <span className={`sp-tag ${riskClass(entry.acquisition_risk_level)}`}>เสี่ยง{riskLabel(entry.acquisition_risk_level)}</span>
                      )}
                      {isItem && entry.is_limited && <span className={`sp-tag${isOut ? ' risk-h' : ''}`}>{isOut ? 'หมดแล้ว' : `เหลือ ${entry.stock_quantity}`}</span>}
                    </span>
                  </span>
                  <span className="sp-price">{formatNumber(cost)} <small>{currency}</small></span>
                  <i className="sp-chev" aria-hidden="true">›</i>
                </button>

                {open && (
                  <div className="sp-body">
                    <p>{entry.description || 'ยังไม่มีคำบรรยาย'}</p>
                    {isFollowers && entry.traits?.length > 0 && (
                      <div className="sp-traits">
                        {entry.traits.map((trait) => (
                          <span key={trait.key} className={`sp-tag ${trait.kind === 'talent' ? 'good' : 'risk-h'}`}>
                            {trait.kind === 'talent' ? '+' : '−'} {trait.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {isItem && section === 'external_legal' && (
                      <p className="sp-note">{formatShopDeliveryWindow(entry.fulfillment_days_min, entry.fulfillment_days_max)}</p>
                    )}
                    {isItem && section === 'restricted' && entry.acquisition_risk_summary && (
                      <p className="sp-note">{entry.acquisition_risk_summary}</p>
                    )}

                    {confirmId === entry.id ? (
                      <div className="sp-confirm">
                        <span>ยืนยัน{actionLabel(entry)} <b>{entry.name}</b> ใช้ {formatNumber(cost)} {currency}?</span>
                        <button type="button" className="sp-btn solid" onClick={() => buy(entry)}>ยืนยัน</button>
                        <button type="button" className="sp-btn" onClick={() => setConfirmId(null)}>ยกเลิก</button>
                      </div>
                    ) : (
                      <div className="sp-acts">
                        <button type="button" className="sp-btn solid" disabled={disabled || !canAfford}
                          onClick={() => (needsConfirm ? setConfirmId(entry.id) : buy(entry))}>
                          {isOut ? 'ของหมด' : notYet ? `เปิดรับสัปดาห์ที่ ${entry.available_from_week}` : blocked ? entry.action_label || 'ยังไม่ผ่านเงื่อนไข' : `${actionLabel(entry)} · ${formatNumber(cost)} ${currency}`}
                        </button>
                        {!disabled && !canAfford && <span className="sp-hint">RP ไม่พอ</span>}
                        {!disabled && canAfford && rp != null && currency === 'RP' && <span className="sp-hint">เหลือ {formatNumber(rp - cost)} RP</span>}
                        {!disabled && entry.acquisition_requires_roll && <span className="sp-hint">ต้องลอบเอาเข้าวัง อาจมีคนเห็น</span>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        })}

        {section === 'restricted' && unknownNpcCount > 0 && safePage === totalPages && (
          <div className="sp-npc dim">
            <span className="sp-npc__face">?</span>
            <div><b>ผู้ติดต่อที่ยังไม่รู้จัก · {unknownNpcCount} คน</b><small>พบได้จากการสำรวจ เหตุการณ์ หรือการแนะนำ</small></div>
          </div>
        )}

        {!pageEntries.length && (section !== 'restricted' || knownNpcCount > 0) && (
          <div className="sp-empty">
            <strong>{sectionEntries.length ? 'ไม่พบรายการที่ค้นหา' : current.emptyTitle}</strong>
            <p>{sectionEntries.length ? 'ลองเปลี่ยนคำค้นหรือหมวด' : current.emptyDescription}</p>
          </div>
        )}
      </div>

      {(
        <footer className="sp-pages" style={totalPages > 1 ? undefined : { visibility: 'hidden' }} aria-hidden={totalPages <= 1}>
          <button type="button" aria-label="หน้าก่อนหน้า" disabled={safePage === 1}
            onClick={() => { setPage(safePage - 1); setOpenId(null) }}>‹</button>
          <span>{safePage} / {totalPages}</span>
          <button type="button" aria-label="หน้าถัดไป" disabled={safePage === totalPages}
            onClick={() => { setPage(safePage + 1); setOpenId(null) }}>›</button>
        </footer>
      )}
    </div>
  )
}
