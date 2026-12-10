import {
  Briefcase,
  CalendarDays,
  FileText,
  Home,
  Image,
  Mail,
  Megaphone,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  GraduationCap,
  HeartHandshake,
  IndianRupee,
  BookOpen,
  UserPlus,
  MessageSquare,
  Quote,
  Landmark,
  Award
} from 'lucide-react'

export const coreNavigation = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: Home, end: false, title: 'System Overview', permission: 'dashboard.view' },
  { to: '/admin/registrations', label: 'New Registrations', icon: UserPlus, title: 'New Member Registrations', permission: ['registrations.list', 'members.list', 'users.manage'] },
  { to: '/admin/committee', label: 'Committee Members', icon: UserCog, title: 'Committee Members', permission: 'committee.list' },
  { to: '/admin/roles', label: 'Roles', icon: ShieldCheck, title: 'Roles & Permissions', permission: 'roles.list' },
  { to: '/admin/users', label: 'Members', icon: Users, title: 'Member Directory', permission: 'members.list' },
  { to: '/admin/chat', label: 'Messages', icon: MessageSquare, title: 'Chats', allowedEmail: 'chat@gmail.com' }
]

export const activityNavigation = [
  { to: '/admin/gallery', label: 'Gallery', icon: Image, title: 'Gallery', permission: 'gallery.list' },
  { to: '/admin/events', label: 'Events', icon: CalendarDays, title: 'Events', permission: 'events.list' },
  { to: '/admin/students', label: 'Students', icon: GraduationCap, title: 'Student Directory', permission: 'students.list' },
]

export const servicesNavigation = [
  { to: '/admin/businesses', label: 'Businesses', icon: Briefcase, title: 'Business Index', permission: 'businesses.list' },
  { to: '/admin/job-vacancy', label: 'Job Vacancies', icon: Briefcase, title: 'Job Vacancies', permission: 'job-vacancy.list' },
  { to: '/admin/matrimonies', label: 'Matrimonies', icon: Users, title: 'Matrimony Profiles', permission: 'matrimonies.list' },
]

export const mediaNavigation = [
  // { to: '/admin/posts', label: 'Posts', icon: FileText, title: 'Post Moderator', permission: 'posts.list' },
  { to: '/admin/festivals', label: 'Festivals', icon: CalendarDays, title: 'Festivals', permission: 'festivals.list' },
  { to: '/admin/news', label: 'News', icon: FileText, title: 'News Moderator', permission: 'news.list' },
  { to: '/admin/birthday', label: 'Birthdays', icon: CalendarDays, title: 'Member Birthdays', permission: 'birthday.list' },
]

export const engagementNavigation = [
  { to: '/admin/mandal', label: 'Monthly Contribution', icon: CalendarDays, title: 'Monthly Contribution', permission: 'expenses.list' },
  { to: '/admin/expenses', label: 'Expenses', icon: IndianRupee, title: 'Expenses', permission: 'expenses.list' },
  { to: '/admin/donations', label: 'Donations', icon: HeartHandshake, title: 'Donations', permission: 'donations.list' },
]

export const trustNavigation = [
  { to: '/admin/trust', label: 'Trust', icon: Landmark, title: 'Trust & Organization (સંગઠન)', permission: 'committee.list' }
]

export const masterNavigation = [
  { type: 'business', label: 'Business', permission: 'masters.list' },
  { type: 'bank-details', label: 'Bank Details', permission: 'masters.list', to: '/admin/bank-details' },
  { type: 'relationship', label: 'Relationship', permission: 'masters.list' },
  { type: 'country', label: 'Country', permission: 'masters.list' },
  { type: 'state', label: 'State', permission: 'masters.list' },
  { type: 'district', label: 'District', permission: 'masters.list' },
  { type: 'city', label: 'City', permission: 'masters.list' },
  { type: 'village', label: 'Village', permission: 'masters.list' },
  { type: 'patti-para-pargana', label: 'Patti / Para / Pargana', permission: 'masters.list' },
  { type: 'sub-caste', label: 'Sub Caste', permission: 'masters.list' },
  { type: 'standard', label: 'Standard / Level', permission: 'masters.list' },
  { type: 'blood-group', label: 'Blood Group', permission: 'masters.list' },
  { type: 'event-category', label: 'Event Category', permission: 'masters.list' },
  { type: 'gallery-category', label: 'Gallery Category', permission: 'masters.list' },
  { type: 'expense-category', label: 'Expense Category', permission: 'masters.list' }
]

export const applicationNavigation = [
  { type: 'guruji', to: '/admin/application/guruji', label: 'Guruji', icon: BookOpen, title: 'Guruji', permission: 'guruji.list' },
  { type: 'sant', to: '/admin/application/sant', label: 'Sant', icon: BookOpen, title: 'Sant', permission: 'sant.list' },
  { type: 'parche', to: '/admin/application/parche', label: 'Parche', icon: BookOpen, title: 'Parche', permission: 'parche.list' },
  { type: 'samaj-history', to: '/admin/application/samaj-history', label: 'Samaj / History', icon: BookOpen, title: 'Samaj / History', permission: 'samaj-history.list' },
  { type: 'aarti', to: '/admin/application/aarti', label: 'Aarti', icon: BookOpen, title: 'Aarti', permission: 'aarti.list' },
  { type: 'shubhechha-sandesh', to: '/admin/application/shubhechha-sandesh', label: 'Shubhechha Sandesh', icon: BookOpen, title: 'Shubhechha Sandesh', permission: 'shubhechha-sandesh.list' },
  { type: 'shok-sandesh', to: '/admin/application/shok-sandesh', label: 'Shok Sandesh', icon: BookOpen, title: 'Shok Sandesh', permission: 'shok-sandesh.list' },
  { type: 'mandir', to: '/admin/application/mandir', label: 'Mandir', icon: Landmark, title: 'Mandir', permission: 'mandir.list' },
  { type: 'amara-hero', to: '/admin/application/amara-hero', label: 'Amara Hero', icon: Award, title: 'Amara Hero', permission: 'amara-hero.list' },
  { type: 'lekh', to: '/admin/application/lekh', label: 'Lekh', icon: FileText, title: 'Lekh', permission: 'lekh.list' }
]

export const configurationNavigation = [
  { to: '/admin/settings', label: 'Theme Config', icon: Settings, title: 'Theme Customizer', permission: 'settings.edit' },
  { to: '/documentation', label: 'Tutorial', icon: BookOpen, title: 'System Tutorial' }
]

export const routeTitles = [
  ...coreNavigation,
  ...activityNavigation,
  ...servicesNavigation,
  ...mediaNavigation,
  ...engagementNavigation,
  ...trustNavigation,
  ...applicationNavigation,
  ...configurationNavigation
].reduce((acc, item) => ({ ...acc, [item.to]: item.title }), {})

export const masterLabels = masterNavigation.reduce(
  (acc, item) => ({ ...acc, [item.type]: item.label }),
  {}
)
