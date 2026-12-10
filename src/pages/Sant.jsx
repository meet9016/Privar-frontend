import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { SANT_ENDPOINTS } from '../utils/endpoints'

export default function Sant() {
  return (
    <ApplicationEntryPage
      title="Sant"
      subtitle="Manage Sant articles, teachings, and images"
      entityLabel="Sant"
      permissionKey="sant"
      endpoints={SANT_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
