// Committee Members Module API Endpoints
export const COMMITTEE_ENDPOINTS = {
  GET_MEMBERS: '/committee-members',
  CREATE_MEMBER: '/committee-members',
  UPDATE_MEMBER: (id) => `/committee-members/${id}`,
  DELETE_MEMBER: (id) => `/committee-members/${id}`,
  GET_ROLES: '/roles'
}

// Roles & Permissions Module API Endpoints
export const ROLES_ENDPOINTS = {
  GET_ROLES: '/roles',
  CREATE_ROLE: '/roles',
  UPDATE_ROLE: (id) => `/roles/${id}`,
  DELETE_ROLE: (id) => `/roles/${id}`,
  GET_PERMISSIONS: '/permissions'
}

// Members / Family Registry Module API Endpoints
export const MEMBER_ENDPOINTS = {
  GET_MEMBERS: '/users',
  GET_MEMBER: (id) => `/users/${id}`,
  CREATE_MEMBER: '/users',
  UPDATE_MEMBER: (id) => `/users/${id}`,
  DELETE_MEMBER: (id) => `/users/${id}`,
  BULK_UPDATE_STATUS: '/users/bulk-update',
  BULK_IMPORT: '/users/bulk-import',
  EXPORT_MEMBERS: '/users/export',
  GET_FAMILY_MEMBERS: (headId) => `/users/family/${headId}`,
  GET_ROLES: '/roles',
  MASTERS_COUNTRY: '/masters/country',
  MASTERS_STATE: '/masters/state',
  MASTERS_DISTRICT: '/masters/district',
  MASTERS_CITY: '/masters/city',
  MASTERS_VILLAGE: '/masters/village',
  MASTERS_PATTI_PARA_PARGANA: '/masters/patti-para-pargana',
  MASTERS_SUB_CASTE: '/masters/sub-caste',
  MASTERS_RELATIONSHIP: '/masters/relationship'
}

// Gallery Module API Endpoints
export const GALLERY_ENDPOINTS = {
  GET_GALLERY: '/gallery',
  CREATE_GALLERY: '/gallery',
  UPDATE_GALLERY: (id) => `/gallery/${id}`,
  DELETE_GALLERY: (id) => `/gallery/${id}`,
  GET_CATEGORIES: '/gallery-categories'
}

// Birthdays Module API Endpoints
export const BIRTHDAY_ENDPOINTS = {
  GET_BIRTHDAYS: '/users?birthday'
}

// Job Vacancies Module API Endpoints
export const JOB_VACANCY_ENDPOINTS = {
  GET_VACANCIES: '/job-vacancy',
  CREATE_VACANCY: '/job-vacancy',
  UPDATE_VACANCY: (id) => `/job-vacancy/${id}`,
  DELETE_VACANCY: (id) => `/job-vacancy/${id}`
}

// Events Module API Endpoints
export const EVENT_ENDPOINTS = {
  GET_EVENTS: '/events',
  CREATE_EVENT: '/events',
  UPDATE_EVENT: (id) => `/events/${id}`,
  DELETE_EVENT: (id) => `/events/${id}`,
  BULK_STATUS: '/events/bulk/status',
  BULK_DELETE: '/events/bulk',
  GET_CATEGORIES: '/masters/event-category',
  GET_REGISTRATIONS: '/event-registrations',
  REGISTER_EVENT: '/event-registrations',
  DOWNLOAD_REGISTRATIONS: (params) => `/event-registrations/download?${params}`
}

// Businesses Module API Endpoints
export const BUSINESS_ENDPOINTS = {
  GET_BUSINESSES: '/businesses',
  CREATE_BUSINESS: '/businesses',
  UPDATE_BUSINESS: (id) => `/businesses/${id}`,
  DELETE_BUSINESS: (id) => `/businesses/${id}`,
  GET_CATEGORIES: '/business-categories'
}

// Students Module API Endpoints
export const STUDENT_ENDPOINTS = {
  GET_STUDENTS: '/students',
  CREATE_STUDENT: '/students',
  UPDATE_STUDENT: (id) => `/students/${id}`,
  DELETE_STUDENT: (id) => `/students/${id}`
}

// Matrimonies Module API Endpoints
export const MATRIMONY_ENDPOINTS = {
  GET_MATRIMONIES: '/matrimonies',
  CREATE_MATRIMONY: '/matrimonies',
  UPDATE_MATRIMONY: (id) => `/matrimonies/${id}`,
  DELETE_MATRIMONY: (id) => `/matrimonies/${id}`
}

// Posts Module API Endpoints
export const POST_ENDPOINTS = {
  GET_POSTS: '/posts',
  CREATE_POST: '/posts',
  UPDATE_POST: (id) => `/posts/${id}`,
  DELETE_POST: (id) => `/posts/${id}`
}

// News Module API Endpoints
export const NEWS_ENDPOINTS = {
  GET_NEWS: '/news',
  CREATE_NEWS: '/news',
  UPDATE_NEWS: (id) => `/news/${id}`,
  DELETE_NEWS: (id) => `/news/${id}`
}

// Feedback Module API Endpoints
export const FEEDBACK_ENDPOINTS = {
  GET_FEEDBACK: '/feedback'
}

// Expenses Module API Endpoints
export const EXPENSE_ENDPOINTS = {
  GET_EXPENSES: '/expenses',
  CREATE_EXPENSE: '/expenses',
  UPDATE_EXPENSE: (id) => `/expenses/${id}`,
  DELETE_EXPENSE: (id) => `/expenses/${id}`,
  EXPORT_EXCEL: '/expenses/export',
  GET_CATEGORIES: '/masters/expense-category'
}

// Donations Module API Endpoints
export const DONATION_ENDPOINTS = {
  GET_DONATIONS: '/donations',
  CREATE_DONATION: '/donations',
  UPDATE_DONATION: (id) => `/donations/${id}`,
  DELETE_DONATION: (id) => `/donations/${id}`,
  EXPORT_EXCEL: '/donations/export'
}

// Masters Module API Endpoints
export const MASTER_ENDPOINTS = {
  BUSINESS_CATEGORY: '/masters/business',
  BANK_DETAILS: '/bank-details',
  COUNTRY: '/masters/country',
  STATE: '/masters/state',
  DISTRICT: '/masters/district',
  CITY: '/masters/city',
  VILLAGE: '/masters/village',
  PATTI_PARA_PARGANA: '/masters/patti-para-pargana',
  SUB_CASTE: '/masters/sub-caste',
  BLOOD_GROUP: '/masters/blood-group',
  EVENT_CATEGORY: '/masters/event-category',
  GALLERY_CATEGORY: '/masters/gallery-category',
  EXPENSE_CATEGORY: '/masters/expense-category',
  RELATIONSHIP: '/masters/relationship',
  STANDARD: '/masters/standard',
  DEGREE: '/masters/degree',
  BACHELOR_DEGREE: '/masters/bachelor-degree',
  MASTER_DEGREE: '/masters/master-degree',
  GET_MASTER: (type) => type === 'bank-details' ? '/bank-details' : `/masters/${type}`
}

// Mandal / Monthly Contribution Module API Endpoints
export const MANDAL_ENDPOINTS = {
  GET_LIST: '/mandal/list',
  CREATE_MANDAL: '/mandal/create',
  DELETE_MANDAL: (id) => `/mandal/${id}`,
  GET_SETUP: '/mandal/setup',
  UPDATE_SETUP: '/mandal/setup',
  GET_DASHBOARD: '/mandal/dashboard',
  GET_MEMBERS: '/mandal/members',
  TOGGLE_MEMBER: '/mandal/members/toggle',
  BULK_MEMBERS: '/mandal/members/bulk',
  GET_CONTRIBUTIONS: '/mandal/contributions',
  UPDATE_CONTRIBUTION: (id) => `/mandal/contributions/${id}`,
  BULK_MARK_PAID: '/mandal/contributions/bulk-mark-paid',
  GET_HISTORY: '/mandal/history',
  GET_EXPENSES: '/mandal/expenses',
  CREATE_EXPENSE: '/mandal/expenses',
  UPDATE_EXPENSE: (id) => `/mandal/expenses/${id}`,
  DELETE_EXPENSE: (id) => `/mandal/expenses/${id}`,
  GET_LEDGER: '/mandal/ledger'
}

// Mobile Registration Portal API Endpoints
export const REGISTRATION_ENDPOINTS = {
  GET_LIST: '/mobile-registration/admin/list',
  GET_DETAILS: (id) => `/mobile-registration/admin/${id}`,
  UPDATE_STATUS: (id) => `/mobile-registration/admin/${id}/status`
}

// Application - Guruji Module API Endpoints
export const GURUJI_ENDPOINTS = {
  GET_LIST: '/guruji',
  GET_BY_ID: (id) => `/guruji/${id}`,
  CREATE: '/guruji',
  UPDATE: (id) => `/guruji/${id}`,
  DELETE: (id) => `/guruji/${id}`
}

// Application - Sant Module API Endpoints
export const SANT_ENDPOINTS = {
  GET_LIST: '/sant',
  GET_BY_ID: (id) => `/sant/${id}`,
  CREATE: '/sant',
  UPDATE: (id) => `/sant/${id}`,
  DELETE: (id) => `/sant/${id}`
}

// Application - Parche Module API Endpoints
export const PARCHE_ENDPOINTS = {
  GET_LIST: '/parche',
  GET_BY_ID: (id) => `/parche/${id}`,
  CREATE: '/parche',
  UPDATE: (id) => `/parche/${id}`,
  DELETE: (id) => `/parche/${id}`
}

// Application - Samaj / History Module API Endpoints
export const SAMAJ_HISTORY_ENDPOINTS = {
  GET_LIST: '/samaj-history',
  GET_BY_ID: (id) => `/samaj-history/${id}`,
  CREATE: '/samaj-history',
  UPDATE: (id) => `/samaj-history/${id}`,
  DELETE: (id) => `/samaj-history/${id}`
}

// Application - Aarti Module API Endpoints
export const AARTI_ENDPOINTS = {
  GET_LIST: '/aarti',
  GET_BY_ID: (id) => `/aarti/${id}`,
  CREATE: '/aarti',
  UPDATE: (id) => `/aarti/${id}`,
  DELETE: (id) => `/aarti/${id}`
}

// Application - Shubhechha Sandesh Module API Endpoints
export const SHUBHECHHA_SANDESH_ENDPOINTS = {
  GET_LIST: '/shubhechha-sandesh',
  GET_BY_ID: (id) => `/shubhechha-sandesh/${id}`,
  CREATE: '/shubhechha-sandesh',
  UPDATE: (id) => `/shubhechha-sandesh/${id}`,
  DELETE: (id) => `/shubhechha-sandesh/${id}`
}

// Application - Shok Sandesh Module API Endpoints
export const SHOK_SANDESH_ENDPOINTS = {
  GET_LIST: '/shok-sandesh',
  GET_BY_ID: (id) => `/shok-sandesh/${id}`,
  CREATE: '/shok-sandesh',
  UPDATE: (id) => `/shok-sandesh/${id}`,
  DELETE: (id) => `/shok-sandesh/${id}`
}

// Application - Mandir Module API Endpoints
export const MANDIR_ENDPOINTS = {
  GET_LIST: '/mandir',
  GET_BY_ID: (id) => `/mandir/${id}`,
  CREATE: '/mandir',
  UPDATE: (id) => `/mandir/${id}`,
  DELETE: (id) => `/mandir/${id}`
}

// Application - Amara Hero Module API Endpoints
export const AMARA_HERO_ENDPOINTS = {
  GET_LIST: '/amara-hero',
  GET_BY_ID: (id) => `/amara-hero/${id}`,
  CREATE: '/amara-hero',
  UPDATE: (id) => `/amara-hero/${id}`,
  DELETE: (id) => `/amara-hero/${id}`
}

// Application - Lekh Module API Endpoints
export const LEKH_ENDPOINTS = {
  GET_LIST: '/lekh',
  GET_BY_ID: (id) => `/lekh/${id}`,
  CREATE: '/lekh',
  UPDATE: (id) => `/lekh/${id}`,
  DELETE: (id) => `/lekh/${id}`
}

// Theme Config - Saujanyashree Module API Endpoints
export const SAUJANYASHREE_ENDPOINTS = {
  GET_LIST: '/saujanyashree',
  GET_BY_ID: (id) => `/saujanyashree/${id}`,
  CREATE: '/saujanyashree',
  UPDATE: (id) => `/saujanyashree/${id}`,
  DELETE: (id) => `/saujanyashree/${id}`
}

// App Theme API Endpoints
export const THEME_ENDPOINTS = {
  GET_THEME: '/get_app_theme',
  UPDATE_THEME: '/update_app_theme'
}

export default {
  THEME: THEME_ENDPOINTS,
  COMMITTEE: COMMITTEE_ENDPOINTS,
  ROLES: ROLES_ENDPOINTS,
  MEMBER: MEMBER_ENDPOINTS,
  GALLERY: GALLERY_ENDPOINTS,
  BIRTHDAY: BIRTHDAY_ENDPOINTS,
  JOB_VACANCY: JOB_VACANCY_ENDPOINTS,
  EVENT: EVENT_ENDPOINTS,
  BUSINESS: BUSINESS_ENDPOINTS,
  STUDENT: STUDENT_ENDPOINTS,
  MATRIMONY: MATRIMONY_ENDPOINTS,
  POST: POST_ENDPOINTS,
  NEWS: NEWS_ENDPOINTS,
  FEEDBACK: FEEDBACK_ENDPOINTS,
  EXPENSE: EXPENSE_ENDPOINTS,
  DONATION: DONATION_ENDPOINTS,
  MANDAL: MANDAL_ENDPOINTS,
  MASTER: MASTER_ENDPOINTS,
  REGISTRATION: REGISTRATION_ENDPOINTS,
  GURUJI: GURUJI_ENDPOINTS,
  SANT: SANT_ENDPOINTS,
  PARCHE: PARCHE_ENDPOINTS,
  SAMAJ_HISTORY: SAMAJ_HISTORY_ENDPOINTS,
  AARTI: AARTI_ENDPOINTS,
  SHUBHECHHA_SANDESH: SHUBHECHHA_SANDESH_ENDPOINTS,
  SHOK_SANDESH: SHOK_SANDESH_ENDPOINTS,
  SAUJANYASHREE: SAUJANYASHREE_ENDPOINTS,
  MANDIR: MANDIR_ENDPOINTS,
  AMARA_HERO: AMARA_HERO_ENDPOINTS,
  LEKH: LEKH_ENDPOINTS
}

