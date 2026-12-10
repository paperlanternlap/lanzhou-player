import ShopPanel from './ShopPlanel'

export default function ShopDialog({ shopFollowers, shopItems, onBuyItem, onBuyFollower, onClose, loading, rp, favor, currentWeek }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="dialog shop-dialog pv-dialog sp-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="โรงเบิกสิ่งของและผู้ติดตาม"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" aria-label="ปิดโรงเบิกหลวง" onClick={onClose}>×</button>
        {loading ? (
          <div className="shop-loading" role="status">ข้าน้อยกำลังเปิดโรงเบิกหลวง…</div>
        ) : (
          <ShopPanel
            shopFollowers={shopFollowers}
            shopItems={shopItems}
            onBuyItem={onBuyItem}
            onBuyFollower={onBuyFollower}
            rp={rp}
            favor={favor}
            currentWeek={currentWeek}
          />
        )}
      </section>
    </div>
  )
}
