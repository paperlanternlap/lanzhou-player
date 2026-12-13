import { Component } from 'react'

/** กันหน้าขาว: ส่วนใดพังหรือโหลดไม่ขึ้น ให้บอกผู้เล่นพร้อมปุ่มโหลดใหม่ */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="modal-backdrop">
        <section className="dialog pv-dialog" role="alertdialog" aria-modal="true" aria-labelledby="load-error-title">
          <h2 id="load-error-title">เปิดหน้านี้ไม่สำเร็จ</h2>
          <p className="pv-dialog__note">อินเทอร์เน็ตอาจสะดุด หรือระบบเพิ่งอัปเดต โปรดโหลดหน้าใหม่แล้วลองอีกครั้ง</p>
          <div className="pv-form__actions">
            <button className="pv-btn main" type="button" onClick={() => window.location.reload()}>โหลดหน้าใหม่</button>
          </div>
        </section>
      </div>
    )
  }
}
