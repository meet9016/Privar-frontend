import React, { Suspense, lazy, useContext } from 'react'
import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import { AuthContext, AuthProvider } from './context/AuthContext'
import { NotificationProvider } from './context/NotificationContext'
import { ChatProvider } from './context/ChatContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import Businesses from './pages/Businesses'
import BusinessProfile from './pages/BusinessProfile'
import Students from './pages/Students'
import Donations from './pages/Donations'
import Expenses from './pages/Expenses'
import Settings from './pages/Settings'
import CommitteeMembers from './pages/CommitteeMembers'
import Roles from './pages/Roles'
import ContentPage from './pages/ContentPage'
import TrustPage from './pages/TrustPage'
import Guruji from './pages/Guruji'
import Sant from './pages/Sant'
import Parche from './pages/Parche'
import SamajHistory from './pages/SamajHistory'
import Aarti from './pages/Aarti'
import ShubhechhaSandesh from './pages/ShubhechhaSandesh'
import ShokSandesh from './pages/ShokSandesh'
import Mandir from './pages/Mandir'
import AmaraHero from './pages/AmaraHero'
import Lekh from './pages/Lekh'
import Events from './pages/Events'
import EventRegistrations from './pages/EventRegistration'
import MasterPage from './pages/MasterPage'
import News from './pages/News'
import Documentation from './pages/Documentation'
import RegistrationsPage from './pages/RegistrationsPage'
import ChatPage from './pages/ChatPage'
import { hasPermission } from './lib/permissions'
import Posts from './pages/Post'
import { activeTheme, applyTheme } from './theme/theme'
import { ThemeProvider } from './context/ThemeContext'
import { ActivitiesPage, ServicesPage, MediaPage, EngagementsPage, MastersPage } from './pages/TabbedCategoryPages'

import Home from './pages/websitePages/Home'
import AboutPage from './pages/websitePages/AboutPage'
import MembersPage from './pages/websitePages/MembersPage'
import GalleryWebPage from './pages/websitePages/GalleryWebPage'
import EventsWebPage from './pages/websitePages/EventsWebPage'
import StudentsWebPage from './pages/websitePages/StudentsWebPage'
import DonorsWebPage from './pages/websitePages/DonorsWebPage'
import JobVacancyWebPage from './pages/websitePages/JobVacancyWebPage'
import MatrimonialWebPage from './pages/websitePages/MatrimonialWebPage'
import ContactUsPage from './pages/websitePages/ContactUsPage'
import PrivacyPolicy from './components/webComponents/PrivacyAndPolicy'
import TermsAndConditions from './components/webComponents/TermsAndConditions'

import WebLayout from './components/webComponents/WebLayout'

const ReactToaster = lazy(() => import('./components/ReactToaster'))
const ConfirmDialog = lazy(() => import('./components/ConfirmDialog'))


applyTheme(activeTheme)

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <ChatProvider>
            <Suspense fallback={null}>
              <ReactToaster />
              <ConfirmDialog />
            </Suspense>
          <Routes>
            {/* Public Website Routes with Persistent WebLayout (Header & Footer fixed) */}
            <Route element={<WebLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/members" element={<MembersPage />} />
              <Route path="/gallery" element={<GalleryWebPage />} />
              <Route path="/events" element={<EventsWebPage />} />
              <Route path="/students" element={<StudentsWebPage />} />
              <Route path="/donors" element={<DonorsWebPage />} />
              <Route path="/matrimonial" element={<MatrimonialWebPage />} />
              <Route path="/jobs" element={<JobVacancyWebPage />} />
              <Route path="/job-vacancy" element={<JobVacancyWebPage />} />
              <Route path="/contact" element={<ContactUsPage />} />
              <Route path="/contact-us" element={<ContactUsPage />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            </Route>

            <Route path="/documentation" element={<Documentation />} />

            <Route path="/login" element={<Login />} />
            <Route path="/businesses/:id" element={<BusinessProfile />} />




            {/* Admin Dashboard Routes */}
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<PermissionRoute permission="dashboard.view"><Dashboard /></PermissionRoute>} />
              <Route path="registrations" element={<PermissionRoute permission={['registrations.list', 'members.list', 'users.manage']}><RegistrationsPage /></PermissionRoute>} />
              <Route path="chat" element={<ChatRoute><ChatPage /></ChatRoute>} />
              <Route path="committee" element={<PermissionRoute permission="committee.list"><CommitteeMembers /></PermissionRoute>} />
              <Route path="roles" element={<PermissionRoute permission="roles.list"><Roles /></PermissionRoute>} />
              <Route path="users" element={<PermissionRoute permission="members.list"><Users /></PermissionRoute>} />
              <Route path="activities" element={<ActivitiesPage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="media" element={<MediaPage />} />
              <Route path="engagements" element={<EngagementsPage />} />
              <Route path="masters" element={<Navigate to="/admin/masters/business" replace />} />

              {/* Legacy redirects for old URLs to new tabbed URLs */}
              <Route path="gallery" element={<Navigate to="/admin/activities?tab=gallery" replace />} />
              <Route path="events" element={<Navigate to="/admin/activities?tab=events" replace />} />
              <Route path="birthday" element={<Navigate to="/admin/media?tab=birthday" replace />} />
              <Route path="job-vacancy" element={<Navigate to="/admin/services?tab=job-vacancy" replace />} />
              <Route path="businesses" element={<Navigate to="/admin/services?tab=businesses" replace />} />
              <Route path="students" element={<Navigate to="/admin/activities?tab=students" replace />} />
              <Route path="expenses" element={<Navigate to="/admin/engagements?tab=expenses" replace />} />
              <Route path="matrimonies" element={<Navigate to="/admin/services?tab=matrimonies" replace />} />
              <Route path="posts" element={<Navigate to="/admin/media?tab=festivals" replace />} />
              <Route path="news" element={<Navigate to="/admin/media?tab=news" replace />} />
              <Route path="feedback" element={<Navigate to="/admin/media?tab=feedback" replace />} />
              <Route path="festivals" element={<Navigate to="/admin/media?tab=festivals" replace />} />
              <Route path="suvichar" element={<Navigate to="/admin/settings?tab=suvichar" replace />} />
              <Route path="saujanyashree" element={<Navigate to="/admin/settings?tab=saujanyashree" replace />} />
              <Route path="donations" element={<Navigate to="/admin/engagements?tab=donations" replace />} />
              <Route path="mandal" element={<Navigate to="/admin/engagements?tab=contribution" replace />} />
              <Route path="masters/:type" element={<MasterRoute />} />
              <Route path="bank-details" element={<PermissionRoute permission="masters.list"><ContentPage type="bank-details" /></PermissionRoute>} />

              {/* Application Module */}
              <Route path="application" element={<Navigate to="/admin/application/guruji" replace />} />
              <Route path="application/guruji" element={<PermissionRoute permission="guruji.list"><Guruji /></PermissionRoute>} />
              <Route path="guruji" element={<Navigate to="/admin/application/guruji" replace />} />
              <Route path="application/sant" element={<PermissionRoute permission="sant.list"><Sant /></PermissionRoute>} />
              <Route path="sant" element={<Navigate to="/admin/application/sant" replace />} />
              <Route path="application/parche" element={<PermissionRoute permission="parche.list"><Parche /></PermissionRoute>} />
              <Route path="parche" element={<Navigate to="/admin/application/parche" replace />} />
              <Route path="application/samaj-history" element={<PermissionRoute permission="samaj-history.list"><SamajHistory /></PermissionRoute>} />
              <Route path="samaj-history" element={<Navigate to="/admin/application/samaj-history" replace />} />
              <Route path="application/aarti" element={<PermissionRoute permission="aarti.list"><Aarti /></PermissionRoute>} />
              <Route path="aarti" element={<Navigate to="/admin/application/aarti" replace />} />
              <Route path="application/shubhechha-sandesh" element={<PermissionRoute permission="shubhechha-sandesh.list"><ShubhechhaSandesh /></PermissionRoute>} />
              <Route path="shubhechha-sandesh" element={<Navigate to="/admin/application/shubhechha-sandesh" replace />} />
              <Route path="application/shok-sandesh" element={<PermissionRoute permission="shok-sandesh.list"><ShokSandesh /></PermissionRoute>} />
              <Route path="shok-sandesh" element={<Navigate to="/admin/application/shok-sandesh" replace />} />
              <Route path="application/mandir" element={<PermissionRoute permission="mandir.list"><Mandir /></PermissionRoute>} />
              <Route path="mandir" element={<Navigate to="/admin/application/mandir" replace />} />
              <Route path="application/amara-hero" element={<PermissionRoute permission="amara-hero.list"><AmaraHero /></PermissionRoute>} />
              <Route path="amara-hero" element={<Navigate to="/admin/application/amara-hero" replace />} />
              <Route path="application/lekh" element={<PermissionRoute permission="lekh.list"><Lekh /></PermissionRoute>} />
              <Route path="lekh" element={<Navigate to="/admin/application/lekh" replace />} />

              {/* Other standalone routes */}
              <Route path="trust" element={<TrustPage />} />
              <Route path="contact-inquiries" element={<PermissionRoute permission="contact-inquiries.list"><ContentPage type="inquiries" /></PermissionRoute>} />
              <Route path="event-registrations" element={<PermissionRoute permission="events.list"><EventRegistrations /></PermissionRoute>} />
              <Route path="settings" element={<PermissionRoute permission="settings.edit"><Settings /></PermissionRoute>} />


            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </ChatProvider>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

function MasterRoute() {
  const { type } = useParams()
  return <PermissionRoute permission="masters.list"><MasterPage type={type} /></PermissionRoute>
}

function PermissionRoute({ permission, children }) {
  const { user } = useContext(AuthContext)

  if (!hasPermission(user, permission)) {
    return (
      <div className="rounded-2xl border border-error-border bg-error-bg p-6 text-sm text-error-text">
        You do not have permission to access this page.
      </div>
    )
  }

  return children
}

function ChatRoute({ children }) {
  const { user } = useContext(AuthContext)

  if (user?.email?.trim().toLowerCase() !== 'chat@gmail.com') {
    return <Navigate to="/admin/dashboard" replace />
  }

  return children
}

