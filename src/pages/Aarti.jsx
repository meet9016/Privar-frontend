import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { AARTI_ENDPOINTS } from '../utils/endpoints'

export default function Aarti() {
  return (
    <ApplicationEntryPage
      title="Aarti"
      subtitle="Manage Aarti lyrics, descriptions, and images"
      entityLabel="Aarti"
      permissionKey="aarti"
      endpoints={AARTI_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
