import { useState } from 'react'
import { categoryGlyphs, categoryLabels } from '../utils/itemLabels'

const PAGE_SIZE = 8

export default function InventoryCard({ inventory = [], onSelectItem, onTransferItem, onDiscardItem }) {
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const totalPages = Math.max(1, Math.ceil(inventory.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const items = inventory.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <section className="pv-section">
      <div className="pv-head"><span className="pv-mark" aria-hidden="true">寶</span><h2>คลังสิ่งของ</h2><small>{inventory.length} รายการ{inventory.length ? ' · กดที่สิ่งของเพื่อใช้' : ''}</small></div>
      <div className="pv-panel">
        {items.length ? items.map((item) => {
          const id = item.inventory_id ?? item.id
          const open = openId === id
          const name = item.item_name ?? item.name
          return (
            <div className={`inv-item${open ? ' is-open' : ''}`} key={id}>
              <button className="inv-row" type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : id)}>
                <span className="inv-icon" aria-hidden="true">{categoryGlyphs[item.use_category] || '物'}</span>
                <span className="inv-name">
                  <b>{name}</b>
                  <small>{categoryLabels[item.use_category] || 'ของใช้ทั่วไป'} · ×{item.quantity ?? item.amount}</small>
                </span>
                <i className="inv-chev" aria-hidden="true">›</i>
              </button>
              {open && (
                <div className="inv-body">
                  <p>{item.description || 'ยังไม่มีคำบรรยาย'}</p>
                  <div className="inv-acts">
                    <button type="button" className="inv-btn main" onClick={() => onSelectItem?.(item)}>ส่งคำขอใช้</button>
                    {item.transferable !== false && <button type="button" className="inv-btn" onClick={() => onTransferItem?.(item)}>มอบให้ผู้อื่น</button>}
                    <button type="button" className="inv-btn quiet" onClick={() => onDiscardItem?.(item)}>ทิ้ง</button>
                  </div>
                </div>
              )}
            </div>
          )
        }) : (
          <div className="pv-empty"><b>คลังของท่านยังว่างเปล่า</b><span>สิ่งของที่ท่านได้รับ ข้าน้อยจะเก็บรักษาไว้ที่นี่</span></div>
        )}
        {totalPages > 1 && (
          <div className="pv-pages">
            <button type="button" disabled={safePage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="หน้าก่อนหน้า">‹</button>
            <span>{safePage} / {totalPages}</span>
            <button type="button" disabled={safePage === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} aria-label="หน้าถัดไป">›</button>
          </div>
        )}
      </div>
    </section>
  )
}
