import { useState } from 'react'
import { InterviewDetailModal } from './InterviewDetailModal.jsx'
import { updateInterview } from '../lib/storage.js'

export function HistoryList({ member, interviews, onBack, onChanged }) {
  const [openInterview, setOpenInterview] = useState(null)

  const handleSave = (patch) => {
    updateInterview(openInterview.id, patch)
    setOpenInterview(null)
    onChanged()
  }

  return (
    <div className="history-list">
      <button className="link-btn" onClick={onBack}>← {member.name}님 상세로 돌아가기</button>
      <h2>{member.name}님의 과거 면담 기록</h2>

      {interviews.length === 0 ? (
        <p className="empty-hint">아직 저장된 면담 기록이 없습니다.</p>
      ) : (
        <ul className="history-items">
          {interviews.map((i) => (
            <li key={i.id} className="history-item" onClick={() => setOpenInterview(i)}>
              <div className="history-item-date">{new Date(i.date).toLocaleDateString('ko-KR')}</div>
              <div className="history-item-summary">{i.summary}</div>
              <div className="member-card-tags">
                {(i.keywords || []).length > 0 ? (
                  i.keywords.map((k) => <span key={k} className="mini-tag">#{k}</span>)
                ) : (
                  <span className="mini-tag mini-tag-empty">키워드 없음</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {openInterview && (
        <InterviewDetailModal
          mode="edit"
          initial={openInterview}
          onClose={() => setOpenInterview(null)}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
