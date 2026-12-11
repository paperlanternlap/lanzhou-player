// เลือกภาพจากข้อความแจ้งเตือน
export function motifForText(text) {
  if (/ข่าว|จดหมาย|ลอบติดต่อ/.test(text)) return 'newsbox'
  if (/เลื่อนขั้น|ราชโองการ|โปรดปราน/.test(text)) return 'flower'
  if (/ได้รับ|แลก|เข้าคลัง|เบิก|จัดหา|ซื้อ/.test(text)) return 'bento'
  if (/ส่ง|แจ้งทีมงาน|ถวาย|บันทึก|ตรวจ/.test(text)) return 'brush'
  return null
}
