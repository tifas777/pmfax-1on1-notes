import { IS_STATIC_SNAPSHOT } from './config.js'
import { SNAPSHOT } from './snapshot.js'

const MEMBERS_KEY = 'pmfax_members'
const INTERVIEWS_KEY = 'pmfax_interviews'
const KEYWORD_GROUPS_KEY = 'pmfax_keyword_groups'

function load(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function save(key, value) {
  // 정적 스냅샷 배포에서는 쓰기를 막는다 — 백엔드가 없어 어차피 저장할 곳이 없음
  if (IS_STATIC_SNAPSHOT) return
  localStorage.setItem(key, JSON.stringify(value))
}

export function loadMembers() {
  return IS_STATIC_SNAPSHOT ? SNAPSHOT.members : load(MEMBERS_KEY)
}

export function addMember(name) {
  const members = loadMembers()
  const member = {
    id: crypto.randomUUID(),
    name,
    avatarSeed: Math.floor(Math.random() * 5) + 1,
    createdAt: new Date().toISOString(),
  }
  save(MEMBERS_KEY, [...members, member])
  return member
}

export function loadInterviews() {
  return IS_STATIC_SNAPSHOT ? SNAPSHOT.interviews : load(INTERVIEWS_KEY)
}

export function getInterviewsByMember(memberId) {
  return loadInterviews()
    .filter((i) => i.memberId === memberId)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
}

export function addInterview(memberId, { rawTranscript, rawMemo, summary, keywords }) {
  const interviews = loadInterviews()
  const interview = {
    id: crypto.randomUUID(),
    memberId,
    date: new Date().toISOString(),
    rawTranscript,
    rawMemo,
    summary,
    keywords,
    updatedAt: new Date().toISOString(),
  }
  save(INTERVIEWS_KEY, [...interviews, interview])
  return interview
}

export function updateInterview(id, patch) {
  const interviews = loadInterviews()
  const next = interviews.map((i) =>
    i.id === id ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i
  )
  save(INTERVIEWS_KEY, next)
  return next.find((i) => i.id === id)
}

// live aggregation: 항상 현재 저장된 interview들로부터 재계산 (별도 캐시/동기화 없음)
export function getKeywordsByMember(memberId) {
  const interviews = getInterviewsByMember(memberId)
  const freq = new Map()
  interviews.forEach((i) => {
    (i.keywords || []).forEach((k) => freq.set(k, (freq.get(k) || 0) + 1))
  })
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k)
}

// 키워드 그룹핑 결과 — 사용자가 버튼을 눌렀을 때만 갱신됨 (자동 재계산 아님)
export function loadKeywordGroups() {
  if (IS_STATIC_SNAPSHOT) return SNAPSHOT.keywordGroups
  try {
    const raw = localStorage.getItem(KEYWORD_GROUPS_KEY)
    return raw ? JSON.parse(raw) : { groups: [], groupedAt: null }
  } catch {
    return { groups: [], groupedAt: null }
  }
}

export function saveKeywordGroups(groups) {
  const data = { groups, groupedAt: new Date().toISOString() }
  if (IS_STATIC_SNAPSHOT) return data
  localStorage.setItem(KEYWORD_GROUPS_KEY, JSON.stringify(data))
  return data
}

export function getAllKeywordsWithMembers() {
  const interviews = loadInterviews()
  const map = new Map() // keyword -> Set(memberId)
  interviews.forEach((i) => {
    (i.keywords || []).forEach((k) => {
      if (!map.has(k)) map.set(k, new Set())
      map.get(k).add(i.memberId)
    })
  })
  return [...map.entries()]
    .map(([keyword, memberIds]) => ({ keyword, memberIds: [...memberIds] }))
    .sort((a, b) => b.memberIds.length - a.memberIds.length)
}
