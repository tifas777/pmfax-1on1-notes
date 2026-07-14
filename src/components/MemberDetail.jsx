import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../lib/avatars.jsx'
import { InterviewDetailModal } from './InterviewDetailModal.jsx'
import { addInterview, getKeywordsByMember } from '../lib/storage.js'
import { summarize } from '../lib/mockSummarize.js'
import { IS_STATIC_SNAPSHOT } from '../lib/config.js'

export function MemberDetail({ member, interviews, onBack, onOpenHistory, onChanged }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [memo, setMemo] = useState('')
  const [transcriptNote, setTranscriptNote] = useState('')
  const [micError, setMicError] = useState('')
  const [loading, setLoading] = useState(false)
  const [summarizeError, setSummarizeError] = useState('')
  const [draft, setDraft] = useState(null) // 정리 결과 초안 (팝업 표시용, 저장 전까지는 버려도 됨)

  const streamRef = useRef(null)
  const timerRef = useRef(null)

  const keywords = getKeywordsByMember(member.id)

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const startRecording = async () => {
    setMicError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      setRecording(true)
      setSeconds(0)
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch {
      setMicError('마이크 권한이 없거나 사용할 수 없습니다. 메모만으로도 정리할 수 있습니다.')
    }
  }

  const stopRecording = () => {
    clearInterval(timerRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    setRecording(false)
    setTranscriptNote(`(자리표시자) 약 ${seconds}초간 녹음됨 — 실제 STT 연동 전 임시 표기`)
  }

  const handleSummarize = async () => {
    setLoading(true)
    setSummarizeError('')
    try {
      const result = await summarize({ memo, hasRecording: !!transcriptNote })
      setDraft({ ...result, rawMemo: memo, rawTranscript: transcriptNote, date: new Date().toISOString() })
    } catch {
      setSummarizeError('요약 요청이 실패했습니다. 잠시 후 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveDraft = ({ summary, keywords }) => {
    addInterview(member.id, { rawTranscript: transcriptNote, rawMemo: memo, summary, keywords })
    setDraft(null)
    setMemo('')
    setTranscriptNote('')
    onChanged()
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')

  return (
    <div className="member-detail">
      <button className="link-btn" onClick={onBack}>← 대시보드로</button>

      <div className="member-detail-header">
        <Avatar seed={member.avatarSeed} size={64} />
        <div>
          <h2>{member.name}</h2>
          <div className="member-card-tags">
            {keywords.length === 0 ? (
              <span className="empty-hint">아직 키워드가 없습니다</span>
            ) : (
              keywords.map((k) => <span key={k} className="mini-tag">#{k}</span>)
            )}
          </div>
        </div>
      </div>

      {IS_STATIC_SNAPSHOT ? (
        <p className="empty-hint">정적 스냅샷에서는 새 면담을 기록할 수 없습니다.</p>
      ) : (
        <>
          <div className="recording-box">
            <div className="recording-controls">
              {!recording ? (
                <button className="btn-secondary" onClick={startRecording}>● 녹음 시작</button>
              ) : (
                <button className="btn-recording" onClick={stopRecording}>■ 녹음 종료 ({mm}:{ss})</button>
              )}
              {recording && <span className="recording-indicator">녹음 중…</span>}
            </div>
            {micError && <p className="error-text">{micError}</p>}
            {transcriptNote && <p className="transcript-note">{transcriptNote}</p>}
          </div>

          <label className="field-label">메모</label>
          <textarea
            className="summary-textarea"
            rows={6}
            placeholder="면담 중 메모를 입력하세요"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />

          {summarizeError && <p className="error-text">{summarizeError}</p>}
          <div className="member-detail-actions">
            <button className="link-btn" onClick={onOpenHistory}>지난 면담 보기 →</button>
            <button
              className="btn-primary"
              disabled={loading || (!memo && !transcriptNote)}
              onClick={handleSummarize}
            >
              {loading ? '정리 중…' : '면담 내용 정리'}
            </button>
          </div>
        </>
      )}

      {IS_STATIC_SNAPSHOT && (
        <button className="link-btn" onClick={onOpenHistory}>지난 면담 보기 →</button>
      )}

      {draft && (
        <InterviewDetailModal
          mode="create"
          initial={draft}
          onClose={() => setDraft(null)}
          onSave={handleSaveDraft}
        />
      )}
    </div>
  )
}
