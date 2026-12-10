import { useEffect, useRef, useState } from 'react'

const submissionTypes = [
  'โรลเพลย์',
  'เข้าร่วมกิจกรรม',
  'งานวาด / งานสร้างสรรค์',
  'ภารกิจ',
  'สำรวจ',
  'อื่น ๆ',
]

const statusLabels = {
  pending: 'รอตรวจ',
  revision: 'ส่งกลับแก้ไข',
  approved: 'อนุมัติแล้ว',
  rejected: 'ไม่อนุมัติ',
}

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export default function RoleSubmissionCard({
  submissions = [],
  onSubmit,
  onAcknowledge,
  loading = false,
  openRequest = null,
  formOnly = false,
}) {
  const visibleSubmissions = submissions.filter(
    (submission) => !['approved', 'superseded'].includes(submission.status),
  )
  const [open, setOpen] = useState(false)
  const [roleUrl, setRoleUrl] = useState('')
  const [submissionType, setSubmissionType] = useState('โรลเพลย์')
  const [participantNames, setParticipantNames] = useState('')
  const [playerNote, setPlayerNote] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [page, setPage] = useState(0)
  const [acknowledging, setAcknowledging] = useState(null)
  const [listError, setListError] = useState('')
  const totalPages = Math.max(1, Math.ceil(visibleSubmissions.length / 3))
  const safePage = Math.min(page, totalPages - 1)

  function openSubmission(submission = null) {
    setEditing(submission)
    setRoleUrl(submission?.role_url || '')
    setSubmissionType(submission?.submission_type || 'โรลเพลย์')
    setParticipantNames(submission?.participant_names || '')
    setPlayerNote(submission?.player_note || '')
    setError('')
    setOpen(true)
  }

  const lastOpenRequest = useRef(openRequest)
  useEffect(() => {
    if (openRequest === lastOpenRequest.current) return
    lastOpenRequest.current = openRequest
    if (!openRequest) return
    const timer = setTimeout(() => openSubmission(openRequest.submission || null), 0)
    return () => clearTimeout(timer)
  })

  async function acknowledge(submissionId) {
    if (acknowledging) return
    setAcknowledging(submissionId)
    setListError('')
    try {
      const result = await onAcknowledge(submissionId)
      if (!result.ok) setListError(result.message)
    } catch { setListError('ขออภัย การติดต่อขัดข้อง โปรดลองใหม่อีกคราเถิด') }
    finally { setAcknowledging(null) }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    try {
      const parsedUrl = new URL(roleUrl.trim())
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error()
    } catch {
      setError('โปรดใส่ลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://')
      return
    }

    const result = await onSubmit({
      submissionId: editing?.id,
      reviewedAt: editing?.reviewed_at,
      roleUrl: roleUrl.trim(),
      submissionType,
      participantNames: participantNames.trim(),
      playerNote: playerNote.trim(),
    })

    if (!result.ok) {
      setError(result.message)
      return
    }

    setRoleUrl('')
    setParticipantNames('')
    setPlayerNote('')
    setSubmissionType('โรลเพลย์')
    setOpen(false)
  }

  return (
    <>
      {!formOnly && <section
        className={`panel role-submission-panel${visibleSubmissions.length ? '' : ' is-empty'}`}
      >
        <div className="panel-heading">
          <div>
            <span className="eyebrow">ส่งให้ทีมงานตรวจ</span>
            <h2>ผลงานของท่าน</h2>
          </div>
          <button
            type="button"
            className="primary-button compact-button"
            onClick={() => openSubmission()}
          >
            + ส่งผลงาน
          </button>
        </div>

        <div className="role-submission-list">
          {visibleSubmissions.length ? visibleSubmissions.slice(safePage * 3, safePage * 3 + 3).map((submission) => (
            <article className="role-submission-row" key={submission.id}>
              <div>
                <a href={submission.role_url} target="_blank" rel="noreferrer">
                  {submission.submission_type}
                </a>
                <time>{formatDate(submission.submitted_at)}</time>
              </div>
              {submission.status === 'revision' ? (
                <button type="button" className="primary-button role-revision-action" disabled={loading}
                  onClick={() => openSubmission(submission)}>แก้ไขและส่งใหม่</button>
              ) : <span className={`role-status ${submission.status}`}>
                {statusLabels[submission.status] || submission.status}
              </span>}
              {submission.staff_note && <p>{submission.staff_note}</p>}
              {submission.status === 'rejected' && (
                <button type="button" className="role-row-action" disabled={acknowledging !== null}
                  onClick={() => acknowledge(submission.id)}>{acknowledging === submission.id ? 'กำลังบันทึก…' : 'รับทราบ'}</button>
              )}
            </article>
          )) : null}
        </div>
        {listError && <p className="form-error" role="alert">{listError}</p>}
        {totalPages > 1 && <nav className="pagination" aria-label="หน้าผลงานของท่าน">
          <button type="button" aria-label="หน้าก่อนหน้า" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>‹</button>
          <span>{safePage + 1} / {totalPages}</span>
          <button type="button" aria-label="หน้าถัดไป" disabled={safePage === totalPages - 1} onClick={() => setPage(safePage + 1)}>›</button>
        </nav>}
      </section>}

      {open && (
        <div className="modal-backdrop" onMouseDown={() => !loading && setOpen(false)}>
          <section
            className="dialog role-submission-dialog pv-legacy"
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-submission-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="dialog-close"
              type="button"
              aria-label="ปิด"
              disabled={loading}
              onClick={() => setOpen(false)}
            >
              ×
            </button>
            <span className="eyebrow">ถวายผลงาน</span>
            <h2 id="role-submission-title">{editing ? 'แก้ไขและส่งใหม่' : 'ส่งผลงานให้ตรวจ'}</h2>
            <p className="dialog-intro">
              {editing ? 'แก้ไขแล้วส่งให้ทีมงานตรวจอีกครา' : 'แนบลิงก์ผลงาน เมื่อทีมงานตรวจแล้วคะแนนจะบันทึกเข้าตำหนัก'}
            </p>
            {editing?.staff_note && <p className="role-revision-note">สิ่งที่ต้องแก้ไข: {editing.staff_note}</p>}

            <form onSubmit={handleSubmit} className="role-submission-form">
              <label>
                ประเภทผลงาน
                <span className="select-control">
                  <select
                    value={submissionType}
                    onChange={(event) => setSubmissionType(event.target.value)}
                  >
                    {!submissionTypes.includes(submissionType) && <option value={submissionType}>{submissionType}</option>}
                    {submissionTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </span>
              </label>
              <label>
                ลิงก์ผลงานหรือหลักฐาน
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={roleUrl}
                  onChange={(event) => setRoleUrl(event.target.value)}
                />
              </label>
              <label>
                ผู้ร่วมงาน
                <input
                  placeholder="ชื่อผู้ร่วมงานหรือผู้ร่วมกิจกรรม (ถ้ามี)"
                  value={participantNames}
                  onChange={(event) => setParticipantNames(event.target.value)}
                />
              </label>
              <label>
                หมายเหตุ
                <textarea
                  rows="3"
                  placeholder="ข้อความถึงทีมงาน (ถ้ามี)"
                  value={playerNote}
                  onChange={(event) => setPlayerNote(event.target.value)}
                />
              </label>
              {error && <p className="form-error">{error}</p>}
              <div className="role-submission-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={loading}
                  onClick={() => setOpen(false)}
                >
                  ยกเลิก
                </button>
                <button type="submit" className="primary-button" disabled={loading}>
                  {loading ? 'กำลังส่ง...' : editing ? 'ส่งงานที่แก้ไขแล้ว' : 'ถวายผลงาน'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
