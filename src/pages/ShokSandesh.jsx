import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { SHOK_SANDESH_ENDPOINTS } from '../utils/endpoints'

export default function ShokSandesh() {
  return (
    <ApplicationEntryPage
      title="Shok Sandesh"
      subtitle="Manage Shok Sandesh messages, descriptions, and images"
      entityLabel="Shok Sandesh"
      permissionKey="shok-sandesh"
      endpoints={SHOK_SANDESH_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
