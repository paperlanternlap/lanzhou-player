import Pager from './Pager'
import Motif from './Motif'
import { useFitPages } from '../utils/useFitPages'
import { useWide } from '../utils/useWide'
import { useState } from 'react'
import { categoryGlyphs, categoryLabels } from '../utils/itemLabels'

const PAGE_SIZE = 5

function RowFace({ item }) {
  return (
    <>
      <span className="inv-icon" aria-hidden="true">{categoryGlyphs[item.use_category] || '物'}</span>
      <span className="inv-name">
        <b>{item.item_name ?? item.name}</b>
        <small>{categoryLabels[item.use_category] || 'ของใช้ทั่วไป'} · ×{item.quantity ?? item.amount}</small>
      </span>
      <i className="inv-chev" aria-hidden="true">›</i>
    </>
  )
}

export default function InventoryCard({ inventory = [], onSelectItem, onTransferItem, onDiscardItem, onUseNeedle, guardedToday = false, onStartFire, onPlantDoll }) {
  const wide = useWide()
  const [paged, measureRef] = useFitPages(inventory, wide, PAGE_SIZE)
  const [openId, setOpenId] = useState(null)
  const items = paged.items

  return (
    <section className="pv-section">
      <div className="pv-head"><span className="pv-mark" aria-hidden="true">寶</span><h2>คลังสิ่งของ</h2><small>{inventory.length} รายการ{inventory.length && !(wide && paged.multi) ? ' · กดที่สิ่งของเพื่อใช้' : ''}</small>{wide && <Pager paged={paged} />}</div>
      <div className="pv-panel">
        {wide && inventory.length > 0 && (
          <div className="fit-measure" aria-hidden="true" inert>
            <div ref={measureRef}>{inventory.map((item) => (
              <div className="inv-item" key={item.inventory_id ?? item.id}><div className="inv-row"><RowFace item={item} /></div></div>
            ))}</div>
          </div>
        )}
        <div className={paged.multi ? 'pv-page-body inv-page' : undefined}>
        {items.length ? items.map((item) => {
          const id = item.inventory_id ?? item.id
          const open = openId === id
          const name = item.item_name ?? item.name
          return (
            <div className={`inv-item${open ? ' is-open' : ''}`} key={id}>
              <button className="inv-row" type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : id)}>
                <RowFace item={item} />
              </button>
              {open && (
                <div className="inv-body">
                  <p>{item.description || 'ยังไม่มีคำบรรยาย'}</p>
                  <div className="inv-acts">
                    {name === 'เข็มเงินตรวจพิษ'
                      ? <button type="button" className="inv-btn main" disabled={guardedToday} onClick={() => onUseNeedle?.()}>{guardedToday ? 'วันนี้ตรวจอาหารแล้ว' : 'ตรวจอาหารวันนี้ (ใช้ 1 เล่ม)'}</button>
                      : <button type="button" className="inv-btn main" onClick={() => onSelectItem?.(item)}>ส่งคำขอใช้</button>}
                    {onStartFire && ['น้ำมันตะเกียง', 'หินเหล็กไฟ', 'ฟางแห้ง'].includes(name) && ['น้ำมันตะเกียง', 'หินเหล็กไฟ', 'ฟางแห้ง'].every((m) => inventory.some((row) => (row.item_name ?? row.name) === m && (row.quantity ?? row.amount) > 0)) && (
                      <button type="button" className="inv-btn" onClick={() => onStartFire()}>ก่อไฟ</button>
                    )}
                    {onPlantDoll && name === 'ตุ๊กตาคุณไสย' && (
                      <button type="button" className="inv-btn" onClick={() => onPlantDoll()}>แอบวาง</button>
                    )}
                    {item.transferable !== false && <button type="button" className="inv-btn" onClick={() => onTransferItem?.(item)}>มอบให้ผู้อื่น</button>}
                    <button type="button" className="inv-btn quiet" onClick={() => onDiscardItem?.(item)}>ทิ้ง</button>
                  </div>
                </div>
              )}
            </div>
          )
        }) : (
          <div className="pv-empty"><Motif name="bamboo" size={44} /><b>คลังของท่านยังว่างเปล่า</b><span>สิ่งของที่ท่านได้รับ ข้าน้อยจะเก็บรักษาไว้ที่นี่</span></div>
        )}
        {!wide && paged.multi && Array.from({ length: PAGE_SIZE - items.length }, (_, index) => (
          <div className="inv-item is-filler" aria-hidden="true" key={`filler-${index}`}>
            <div className="inv-row"><span className="inv-icon" /><span className="inv-name"><b>&nbsp;</b><small>&nbsp;</small></span></div>
          </div>
        ))}
        </div>
        {!wide && <Pager paged={paged} />}
      </div>
    </section>
  )
}
