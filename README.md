# Parivar Frontend (Web & Admin Portal)

A modern, responsive Community Management Platform and Admin Portal built with **React**, **Vite**, and **Tailwind CSS**. This application serves both as the public-facing community website and a feature-rich, role-based administrative dashboard for managing members, events, committees, matrimonial listings, job vacancies, donations, expenses, and more.

---

## 📑 Table of Contents

- [Features](#-features)
  - [Public Community Website](#1-public-community-website)
  - [Admin Management Panel](#2-admin-management-panel)
- [Tech Stack](#-tech-stack)
- [Project Directory Structure](#-project-directory-structure)
- [Prerequisites](#-prerequisites)
- [Getting Started](#-getting-started)
  - [1. Installation](#1-installation)
  - [2. Environment Configuration](#2-environment-configuration)
  - [3. Running Development Server](#3-running-development-server)
  - [4. Build for Production](#4-build-for-production)
  - [5. Preview Production Build](#5-preview-production-build)
- [Environment Variables](#-environment-variables)
- [Role-Based Access Control (RBAC)](#-role-based-access-control-rbac)
- [Scripts Reference](#-scripts-reference)
- [License](#-license)

---

## 🚀 Features

### 1. Public Community Website
- **Home & About Us**: Community vision, mission, leadership, and overview.
- **Member Directory**: Publicly viewable community members and directory search.
- **Media & Gallery**: Photo and event galleries categorized by occasions and years.
- **Events & Registration**: Upcoming and past community gatherings with RSVP and online registration.
- **Students & Achievements**: Academic and extracurricular recognition for community youth.
- **Donors & Contributions**: Transparent acknowledgment of community patrons and donors.
- **Matrimonial Portal**: Matrimonial listings and profiles to assist families.
- **Job Vacancies**: Community business job postings and employment opportunities.
- **Contact & Inquiries**: Interactive contact form with automated back-office ticket generation.

### 2. Admin Management Panel
- **Role-Based Access Control (RBAC)**: Fine-grained permissions allowing Super Admin, Admin, and custom committee roles.
- **Member Management**: Comprehensive user database management (add, edit, view, status updates, exports).
- **Committee Directory**: Manage executive committee members, designations, and tenures.
- **Finance & Accounting**:
  - **Donations**: Track receipts, donor details, payment modes, and fund allocations.
  - **Expenses**: Record organization expenditures with receipts, categories, and approvals.
  - **Mandal Contributions**: Record and verify membership/mandal dues.
- **Activities & Engagement**:
  - **Events & Registrations**: Create events, manage RSVP lists, check-ins, and export participant data.
  - **Polls & Surveys**: Interactive polls for community feedback with real-time tallying.
  - **News & Announcements**: Publish press releases, newsletters, and circulars.
  - **Festivals & Posts**: Festive greetings and public posts broadcasted to members.
- **Services Management**:
  - **Businesses Directory**: Approve and manage business directory listings and detail profiles.
  - **Job Postings**: Review, approve, and manage community career opportunities.
  - **Matrimonial Profiles**: Manage bride and groom profiles with privacy controls.
- **Masters & Configuration**:
  - Master data settings (villages, categories, relations, qualifications, bank details).
  - System themes and visual appearance customization.
  - Excel/CSV import and export via ExcelJS.
- **Real-Time Notifications**: Firebase Cloud Messaging (FCM) web push notifications and Socket.io live updates.

---

## 🛠 Tech Stack

| Category | Technologies / Libraries |
| :--- | :--- |
| **Framework & Core** | [React 18](https://react.dev/), [Vite 5](https://vitejs.dev/) |
| **Routing** | [React Router DOM v6](https://reactrouter.com/) |
| **Styling & Design** | [Tailwind CSS 3](https://tailwindcss.com/), [PostCSS](https://postcss.org/), [Lucide React Icons](https://lucide.dev/) |
| **Animations & UI** | [Framer Motion](https://www.framer.com/motion/), [Sonner](https://sonner.emilkowal.ski/) (Toasts) |
| **HTTP & WebSockets** | [Axios](https://axios-http.com/), [Socket.io-client](https://socket.io/) |
| **Push Notifications** | [Firebase 12](https://firebase.google.com/) (Cloud Messaging & Auth) |
| **Data & Reports** | [ExcelJS](https://github.com/exceljs/exceljs), [File-Saver](https://github.com/eligrey/FileSaver.js/), [Recharts](https://recharts.org/) |

---

## 📁 Project Directory Structure

```text
Privar-frontend/
├── public/                 # Static assets, logos, and PWA icons
├── src/
│   ├── components/         # Reusable UI components (Modals, Tables, Forms, Layout, WebLayout)
│   │   └── webComponents/  # Components specific to the public website
│   ├── config/             # App configs, Firebase client setup, API endpoint helpers
│   ├── context/            # React Context providers (AuthContext, ThemeContext, NotificationContext)
│   ├── data/               # Static datasets, constants, and fallback mock data
│   ├── hooks/              # Custom React hooks (useAuth, useFetch, useSocket, etc.)
│   ├── lib/                # Utility libraries, permission helpers (hasPermission), API helpers
│   ├── pages/              # Admin pages & Tabbed Category pages
│   │   ├── Mandal/         # Mandal contribution management
│   │   ├── websitePages/   # Public website pages (Home, About, Members, Events, etc.)
│   │   ├── Dashboard.jsx   # Admin analytics & overview metrics
│   │   ├── Users.jsx       # Member management interface
│   │   └── ...             # Other module views (Donations, Expenses, Polls, Events, etc.)
│   ├── theme/              # Theming configuration and color schemes
│   ├── utils/              # Helper functions (date formatting, validation, excel export)
│   ├── App.jsx             # Route definitions and provider bootstrapping
│   ├── index.css           # Global Tailwind and font styles
│   └── main.jsx            # React root DOM entry point
├── .env                    # Local environment variables (do not commit secrets)
├── package.json            # Dependencies and npm scripts
├── tailwind.config.cjs     # Tailwind CSS theme configuration
└── vite.config.js          # Vite configuration and backend API proxy
```

---

## 📋 Prerequisites

Before running the project, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (Version 18.x or 20.x recommended)
- [npm](https://www.npmjs.com/) (Version 9.x or higher) or [yarn](https://yarnpkg.com/)
- Running instance of the backend API service (Parivar-backend)

---

## 🚦 Getting Started

### 1. Installation

Navigate to the frontend folder and install the required packages:

```bash
cd Privar-frontend
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root of `Privar-frontend` (or copy from `.env.example` if available):

```env
# Backend API Base URL
VITE_API_BASE=http://localhost:5000/api

# Firebase Cloud Messaging & Web Push Configuration
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_VAPID_KEY=your_public_vapid_key
```

### 3. Running Development Server

Start the local Vite development server:

```bash
npm run dev
```

The application will be accessible at:
- **Local:** `http://localhost:5173`
- **Network:** `http://<your-lan-ip>:5173`

> **Note:** The Vite config includes an automatic API proxy forwarding `/api` calls to `http://localhost:5000`.

### 4. Build for Production

Compile and bundle production-ready assets into the `dist/` directory:

```bash
npm run build
```

### 5. Preview Production Build

Test the production bundle locally:

```bash
npm run preview
```

---

## 🔑 Environment Variables

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `VITE_API_BASE` | Base URL for REST API endpoints | `http://localhost:5000/api` |
| `VITE_FIREBASE_API_KEY` | Firebase API Key for web client | `AIzaSy...` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Authentication Domain | `project.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Project Identifier | `parivar-app` |
| `VITE_FIREBASE_STORAGE_BUCKET`| Firebase Storage Bucket URL | `parivar-app.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID`| Sender ID for Firebase Cloud Messaging | `123456789012` |
| `VITE_FIREBASE_APP_ID` | Unique Firebase Application ID | `1:123456789012:web:...` |
| `VITE_FIREBASE_VAPID_KEY` | Web Push Certificate Public Key | `B...` |

---

## 🛡 Role-Based Access Control (RBAC)

The admin routes are protected by `<ProtectedRoute>` and `<PermissionRoute>`. Permissions are evaluated dynamically against the logged-in user profile:

- `dashboard.view` — Access to view administrative metrics and summaries.
- `members.list` / `members.edit` — Manage community member records.
- `committee.list` — View and edit executive committee assignments.
- `roles.list` — Configure admin roles and grant privileges.
- `events.list` — Manage community events and participant registrations.
- `polls.list` — Create and administer voting polls.
- `masters.list` — Edit master lookup definitions and banking configurations.
- `settings.edit` — Update system-wide preferences and theme defaults.

Users without the required permission are blocked and presented with an access warning.

---

## 📜 Scripts Reference

In the project directory, you can run:

- `npm run dev`: Launches the development server with Hot Module Replacement (HMR).
- `npm run build`: Bundles the application using Vite for production deployment.
- `npm run preview`: Spins up a local web server serving the compiled `dist/` build.

---

## 🤝 Contribution & Maintenance

1. Always branch off `main` or `develop` before implementing new pages or features.
2. Ensure components adhere to the existing modular structure in `src/components/`.
3. Check responsiveness across mobile, tablet, and desktop views.
4. Test permission barriers when adding new protected admin routes.
