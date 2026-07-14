import { useState } from 'react'
import { IS_STATIC_SNAPSHOT } from '../lib/config.js'

// 오늘의 면담 정리 팝업 & 과거 면담 상세 화면에서 공용으로 쓰는 컴포넌트.
// mode='create': 아직 저장 전 초안(요약 재생성 가능) / mode='edit': 기존 기록 수정(저장 시 즉시 동기화)
export function InterviewDetailModal({ mode, initial, onClose, onSave }) {
  const [summary, setSummary] = useState(initial.summary || '')
  const [keywordsText, setKeywordsText] = useState((initial.keywords || []).join(', '))
  const [showRaw, setShowRaw] = useState(false)
  const readOnly = IS_STATIC_SNAPSHOT

  const handleSave = () => {
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
    onSave({ summary, keywords })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{mode === 'create' ? '오늘의 면담 정리' : '면담 기록 상세'}</h3>
        {initial.date && <p className="modal-date">{new Date(initial.date).toLocaleString('ko-KR')}</p>}

        <label className="field-label">요약</label>
        <textarea
          className="summary-textarea"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={5}
          readOnly={readOnly}
        />

        <label className="field-label">키워드 (쉼표로 구분)</label>
        <input
          className="keyword-input"
          value={keywordsText}
          onChange={(e) => setKeywordsText(e.target.value)}
          placeholder="키워드 없음"
          readOnly={readOnly}
        />

        <button className="link-btn" onClick={() => setShowRaw((v) => !v)}>
          {showRaw ? '원본 접기 ▲' : '원본 보기 (메모/전사) ▼'}
        </button>
        {showRaw && (
          <div className="raw-box">
            <p><strong>메모</strong></p>
            <p>{initial.rawMemo || '(없음)'}</p>
            <p><strong>음성 전사</strong></p>
            <p>{initial.rawTranscript || '(없음)'}</p>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>닫기</button>
          {!readOnly && (
            <button className="btn-primary" onClick={handleSave}>저장</button>
          )}
        </div>
      </div>
    </div>
  )
}
