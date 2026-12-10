import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { SHUBHECHHA_SANDESH_ENDPOINTS } from '../utils/endpoints'

export default function ShubhechhaSandesh() {
  return (
    <ApplicationEntryPage
      title="Shubhechha Sandesh"
      subtitle="Manage Shubhechha Sandesh messages, descriptions, and images"
      entityLabel="Shubhechha Sandesh"
      permissionKey="shubhechha-sandesh"
      endpoints={SHUBHECHHA_SANDESH_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
