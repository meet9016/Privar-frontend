import React from 'react'
import { BookOpen } from 'lucide-react'
import ApplicationEntryPage from '../components/ApplicationEntryPage'
import { PARCHE_ENDPOINTS } from '../utils/endpoints'

export default function Parche() {
  return (
    <ApplicationEntryPage
      title="Parche"
      subtitle="Manage Parche articles, descriptions, and images"
      entityLabel="Parche"
      permissionKey="parche"
      endpoints={PARCHE_ENDPOINTS}
      icon={BookOpen}
    />
  )
}
