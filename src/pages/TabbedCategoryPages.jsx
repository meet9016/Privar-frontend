import React, { useMemo, useContext } from 'react'
import TabbedPage from '../components/common/TabbedPage'
import ContentPage from './ContentPage'
import Events from './Events'
import Businesses from './Businesses'
import Students from './Students'
import Donations from './Donations'
import Expenses from './Expenses'
import Posts from './Post'
import News from './News'
import Mandal from './Mandal'
import MasterPage from './MasterPage'
import AppealsAdminPage from './AppealsAdminPage'
import Razorpay from './Razorpay'
import { AuthContext } from '../context/AuthContext'
import { hasPermission } from '../lib/permissions'
import {
  activityNavigation,
  servicesNavigation,
  mediaNavigation,
  engagementNavigation,
  masterNavigation
} from '../config/navigation'
import { Database, CalendarDays, CreditCard } from 'lucide-react'

export const ActivitiesPage = () => {
  const { user } = useContext(AuthContext)
  const tabs = useMemo(() => [
    { id: 'gallery', label: 'Gallery', icon: activityNavigation.find(n => n.to?.includes('gallery'))?.icon, permission: 'gallery.list', component: (props) => <ContentPage type="gallery" {...props} /> },
    { id: 'events', label: 'Events', icon: activityNavigation.find(n => n.to?.includes('events'))?.icon, permission: 'events.list', component: (props) => <Events {...props} /> },
    { id: 'students', label: 'Students', icon: activityNavigation.find(n => n.to?.includes('students'))?.icon, permission: 'students.list', component: (props) => <Students {...props} /> }
  ].filter(t => hasPermission(user, t.permission)), [user])

  return tabs.length > 0 ? <TabbedPage title="Activities" tabs={tabs} storageKey="activities" /> : null
}

export const ServicesPage = () => {
  const { user } = useContext(AuthContext)
  const tabs = useMemo(() => [
    { id: 'businesses', label: 'Businesses', icon: servicesNavigation.find(n => n.to?.includes('businesses'))?.icon, permission: 'businesses.list', component: (props) => <Businesses {...props} /> },
    { id: 'job-vacancy', label: 'Job Vacancies', icon: servicesNavigation.find(n => n.to?.includes('job-vacancy'))?.icon, permission: 'job-vacancy.list', component: (props) => <ContentPage type="job-vacancy" {...props} /> },
    { id: 'matrimonies', label: 'Matrimonies', icon: servicesNavigation.find(n => n.to?.includes('matrimonies'))?.icon, permission: 'matrimonies.list', component: (props) => <ContentPage type="matrimonies" {...props} /> },
    { id: 'appeals', label: 'Help Appeals', icon: servicesNavigation.find(n => n.to?.includes('appeals'))?.icon, permission: 'appeals.list', component: (props) => <AppealsAdminPage {...props} /> }
  ].filter(t => hasPermission(user, t.permission)), [user])

  return tabs.length > 0 ? <TabbedPage title="Services" tabs={tabs} storageKey="services" /> : null
}

export const MediaPage = () => {
  const { user } = useContext(AuthContext)
  const tabs = useMemo(() => [
    // { id: 'posts', label: 'Posts', icon: mediaNavigation.find(n => n.to?.includes('posts'))?.icon, permission: 'posts.list', component: (props) => <Posts {...props} /> },
    { id: 'festivals', label: 'Festivals', icon: mediaNavigation.find(n => n.to?.includes('festivals'))?.icon || CalendarDays, permission: 'festivals.list', component: (props) => <ContentPage type="festivals" {...props} /> },
    { id: 'news', label: 'News', icon: mediaNavigation.find(n => n.to?.includes('news'))?.icon, permission: 'news.list', component: (props) => <News {...props} /> },
    { id: 'birthday', label: 'Birthdays', icon: mediaNavigation.find(n => n.to?.includes('birthday'))?.icon, permission: 'birthday.list', component: (props) => <ContentPage type="birthday" {...props} /> },
    { id: 'death', label: 'Death', icon: mediaNavigation.find(n => n.to?.includes('death'))?.icon, permission: 'death.list', component: (props) => <ContentPage type="death" {...props} /> }
  ].filter(t => hasPermission(user, t.permission)), [user])

  return tabs.length > 0 ? <TabbedPage title="Media & Content" tabs={tabs} storageKey="media" /> : null
}

export const EngagementsPage = () => {
  const { user } = useContext(AuthContext)
  const tabs = useMemo(() => [
    { id: 'expenses', label: 'Expenses', icon: engagementNavigation.find(n => n.to?.includes('expenses'))?.icon, permission: 'expenses.list', component: (props) => <Expenses {...props} /> },
    { id: 'donations', label: 'Donations', icon: engagementNavigation.find(n => n.to?.includes('donations'))?.icon, permission: 'donations.list', component: (props) => <Donations {...props} /> },
    { id: 'contribution', label: 'Monthly Contribution', icon: engagementNavigation.find(n => n.to?.includes('mandal'))?.icon || CalendarDays, permission: 'expenses.list', component: (props) => <Mandal {...props} /> },
    { id: 'rayzorpay', label: 'Razorpay', icon: CreditCard, permission: ['razorpay.list', 'donations.list', 'expenses.list'], component: (props) => <Razorpay {...props} /> }
  ].filter(t => hasPermission(user, t.permission)), [user])

  return tabs.length > 0 ? <TabbedPage title="Expense & Donations" tabs={tabs} storageKey="engagements" /> : null
}

export const MastersPage = () => {
  const { user } = useContext(AuthContext)
  const tabs = useMemo(() => masterNavigation.map(m => ({
    id: m.type,
    label: m.label,
    icon: Database,
    permission: m.permission,
    component: (props) => m.type === 'bank-details' ? <ContentPage type="bank-details" {...props} /> : <MasterPage type={m.type} {...props} />
  })).filter(t => hasPermission(user, t.permission)), [user])

  return tabs.length > 0 ? <TabbedPage title="Masters" tabs={tabs} storageKey="masters" /> : null
}
