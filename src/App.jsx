import { useState } from 'react'
import { Dashboard } from './components/Dashboard.jsx'
import { MemberDetail } from './components/MemberDetail.jsx'
import { HistoryList } from './components/HistoryList.jsx'
import { loadMembers, getInterviewsByMember } from './lib/storage.js'
import { IS_STATIC_SNAPSHOT } from './lib/config.js'
import './App.css'

export default function App() {
  const [members, setMembers] = useState(loadMembers())
  const [selectedMemberId, setSelectedMemberId] = useState(null)
  const [view, setView] = useState('dashboard') // 'dashboard' | 'detail' | 'history'

  const refresh = () => setMembers(loadMembers())

  const selectedMember = members.find((m) => m.id === selectedMemberId)

  const banner = IS_STATIC_SNAPSHOT && (
    <div className="snapshot-banner">정적 스냅샷 · 읽기 전용 (기록/요약/편집 불가)</div>
  )

  let content
  if (view === 'dashboard' || !selectedMember) {
    content = (
      <Dashboard
        members={members}
        onMembersChange={refresh}
        onSelectMember={(id) => {
          setSelectedMemberId(id)
          setView('detail')
        }}
      />
    )
  } else if (view === 'history') {
    content = (
      <HistoryList
        member={selectedMember}
        interviews={getInterviewsByMember(selectedMember.id)}
        onBack={() => setView('detail')}
        onChanged={refresh}
      />
    )
  } else {
    content = (
      <MemberDetail
        member={selectedMember}
        interviews={getInterviewsByMember(selectedMember.id)}
        onBack={() => setView('dashboard')}
        onOpenHistory={() => setView('history')}
        onChanged={refresh}
      />
    )
  }

  return (
    <>
      {banner}
      {content}
    </>
  )
}
