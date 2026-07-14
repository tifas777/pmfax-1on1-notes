import { useMemo, useState } from 'react'
import { Avatar } from '../lib/avatars.jsx'
import { AddMemberModal } from './AddMemberModal.jsx'
import {
  addMember,
  getAllKeywordsWithMembers,
  getInterviewsByMember,
  getKeywordsByMember,
  loadKeywordGroups,
  saveKeywordGroups,
} from '../lib/storage.js'
import { groupKeywords } from '../lib/groupKeywords.js'
import { IS_STATIC_SNAPSHOT } from '../lib/config.js'

export function Dashboard({ members, onMembersChange, onSelectMember }) {
  const [showAdd, setShowAdd] = useState(false)
  const [activeTag, setActiveTag] = useState(null)
  const [keywordGroups, setKeywordGroups] = useState(loadKeywordGroups())
  const [grouping, setGrouping] = useState(false)
  const [groupError, setGroupError] = useState('')

  const tagIndex = useMemo(() => getAllKeywordsWithMembers(), [members])

  const handleSave = (name) => {
    addMember(name)
    onMembersChange()
    setShowAdd(false)
  }

  const handleGroupKeywords = async () => {
    setGrouping(true)
    setGroupError('')
    try {
      const result = await groupKeywords(tagIndex.map((t) => t.keyword))
      setKeywordGroups(saveKeywordGroups(result.groups))
    } catch {
      setGroupError('키워드 묶기에 실패했습니다. 잠시 후 다시 시도해주세요.')
    } finally {
      setGrouping(false)
    }
  }

  const highlightedIds = activeTag
    ? new Set(tagIndex.find((t) => t.keyword === activeTag)?.memberIds || [])
    : null

  const renderTagChip = ({ keyword, memberIds }) => (
    <button
      key={keyword}
      className={`tag-chip ${activeTag === keyword ? 'tag-chip-active' : ''}`}
      onClick={() => setActiveTag(activeTag === keyword ? null : keyword)}
    >
      #{keyword} <span className="tag-count">{memberIds.length}</span>
    </button>
  )

  const groupedKeywordSet = new Set(keywordGroups.groups.flatMap((g) => g.keywords))
  const ungroupedTags = tagIndex.filter((t) => !groupedKeywordSet.has(t.keyword))

  return (
    <div className="dashboard">
      <h1>1:1 면담 대시보드</h1>

      {tagIndex.length > 0 && (
        <div className="tag-section">
          <div className="tag-section-header">
            <span className="field-label" style={{ margin: 0 }}>키워드</span>
            {!IS_STATIC_SNAPSHOT && (
              <button
                className="link-btn tag-group-btn"
                onClick={handleGroupKeywords}
                disabled={grouping || tagIndex.length < 2}
              >
                {grouping ? '묶는 중…' : '비슷한 키워드 묶어보기'}
              </button>
            )}
          </div>

          {groupError && <p className="error-text">{groupError}</p>}

          {keywordGroups.groups.length > 0 && (
            <div className="tag-group-grid">
              {keywordGroups.groups.map((g) => {
                const chips = g.keywords
                  .map((k) => tagIndex.find((t) => t.keyword === k))
                  .filter(Boolean)
                if (chips.length === 0) return null
                return (
                  <div key={g.label} className="tag-group-box">
                    <div className="tag-group-label">{g.label}</div>
                    <div className="tag-filter-row">{chips.map(renderTagChip)}</div>
                  </div>
                )
              })}
            </div>
          )}

          {ungroupedTags.length > 0 && (
            <div className="tag-filter-row">{ungroupedTags.map(renderTagChip)}</div>
          )}
        </div>
      )}

      {members.length === 0 ? (
        IS_STATIC_SNAPSHOT ? (
          <p className="empty-hint">저장된 팀원 기록이 없습니다.</p>
        ) : (
          <button className="empty-card" onClick={() => setShowAdd(true)}>
            <span>+ 팀원 추가</span>
            <p className="empty-hint">첫 팀원을 추가하고 1:1을 기록해보세요</p>
          </button>
        )
      ) : (
        <div className="card-grid">
          {members.map((m) => {
            const interviews = getInterviewsByMember(m.id)
            const lastDate = interviews[0]?.date
            const keywords = getKeywordsByMember(m.id).slice(0, 2)
            const dimmed = highlightedIds && !highlightedIds.has(m.id)
            return (
              <button
                key={m.id}
                className={`member-card ${dimmed ? 'member-card-dimmed' : ''}`}
                onClick={() => onSelectMember(m.id)}
              >
                <div className="member-card-top">
                  <Avatar seed={m.avatarSeed} size={44} />
                  <div>
                    <div className="member-card-name">{m.name}</div>
                    <div className="member-card-sub">
                      {lastDate ? `최근 면담: ${new Date(lastDate).toLocaleDateString('ko-KR')}` : '면담 기록 없음'}
                    </div>
                  </div>
                </div>
                {keywords.length > 0 && (
                  <div className="member-card-tags">
                    {keywords.map((k) => (
                      <span key={k} className="mini-tag">#{k}</span>
                    ))}
                  </div>
                )}
              </button>
            )
          })}
          {!IS_STATIC_SNAPSHOT && (
            <button className="add-card" onClick={() => setShowAdd(true)}>
              + 팀원 추가
            </button>
          )}
        </div>
      )}

      {showAdd && <AddMemberModal onClose={() => setShowAdd(false)} onSave={handleSave} />}
    </div>
  )
}
