import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { GURUJI_ENDPOINTS } from '../utils/endpoints'

export default function Guruji() {
  return (
    <ApplicationEntryPage
      title="Guruji"
      subtitle="Manage Guruji articles, teachings, and images"
      entityLabel="Guruji"
      permissionKey="guruji"
      endpoints={GURUJI_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
