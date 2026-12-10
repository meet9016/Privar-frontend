import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { SAMAJ_HISTORY_ENDPOINTS } from '../utils/endpoints'

export default function SamajHistory() {
  return (
    <ApplicationEntryPage
      title="Samaj / History"
      subtitle="Manage Samaj / History articles, descriptions, and images"
      entityLabel="Samaj / History"
      permissionKey="samaj-history"
      endpoints={SAMAJ_HISTORY_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
