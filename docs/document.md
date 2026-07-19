# SubTrack Project Documentation

Welcome to the **SubTrack** project documentation. This document describes the directory structure, components, architecture, data flow, and deployment steps of the application.

---

## 📂 Codebase Directory Structure

The project has been refactored to separate the **Frontend** and **Backend** codebases into two organized top-level directories:

```
SubTrack/
├── frontend/                     # FRONTEND CODEBASE
│   ├── components/               # React components (e.g. AppShell, ExperimentWizardDialog)
│   │   └── ui/                   # Shared Radix UI / Shadcn UI primitive blocks
│   ├── routes/                   # TanStack Router file-based pages
│   │   ├── _authenticated/       # Layouts requiring authentication
│   │   │   ├── admin/            # Admin dashboards (Subjects & Section Record)
│   │   │   ├── me.tsx            # Volunteer Signup Wizard page
│   │   ├── auth.tsx              # Authentication Login/Logout handler route
│   │   ├── index.tsx             # Public landing / root route
│   │   └── __root.tsx            # Root TanStack router layout and error boundary
│   ├── hooks/                    # React custom hooks (e.g., use-mobile.tsx)
│   ├── lib/                      # Form constants, client utilities, and styles
│   │   ├── error-page.ts         # Server-side HTML fallback error template
│   │   ├── error-reporting.ts    # Client-side console exception logger
│   │   ├── form-constants.ts     # Health and allergy survey form items
│   │   └── utils.ts              # Tailwind CSS merge function helpers
│   ├── styles.css                # Global Tailwind CSS styles
│   ├── router.tsx                # TanStack Router configuration
│   ├── start.ts                  # Client/Server bootstrap middleware
│   └── routeTree.gen.ts          # Auto-generated routing tree
│
├── backend/                      # BACKEND CODEBASE
│   ├── integrations/             # Database integrations
│   │   └── supabase/             # Supabase clients, auth middlewares, and mock schemas
│   │       ├── auth-attacher.ts  # Middleware attaching auth token to server requests
│   │       ├── auth-middleware.ts# Server-side request authorizer middleware
│   │       ├── client.server.ts  # Service-role bypass Supabase client (Server-only)
│   │       ├── client.ts         # Publishable publish client
│   │       ├── mock-client.ts    # Fallback mockup endpoints for local offline dev
│   │       └── types.ts          # Auto-generated Supabase database type definitions
│   └── server.ts                 # Nitro SSR production server entry handler
```

---

## 🎨 Frontend Architecture

The frontend is built using **React 19**, **Tailwind CSS v4** (utilizing vanilla CSS configurations), and **TanStack Router/Start** for routing and Server-Side Rendering (SSR).

### 1. Key Routes & Pages

- **Public Landing Page** (`frontend/routes/index.tsx`): Checks user authentication state and redirects to `/admin` (if Researcher/Admin) or `/me` (if Volunteer).
- **Volunteer Wizard** (`frontend/routes/_authenticated/me.tsx`): A multi-step form stepper (Steps 1 to 4) collecting personal info, BMI, phone number, contact channel, available times, allergy history, symptoms, daily impact, and antihistamine use.
- **Admin Volunteer Table** (`frontend/routes/_authenticated/admin/subjects.tsx`):
  - Manages volunteers (Add / Edit Subject dialog).
  - Triggers Google Sheets synchronization (exports structured data to Sheet 1, Sheet 2, and Sheet 3).
- **Admin Section Record (Vitals Dashboard)** (`frontend/routes/_authenticated/admin/section-record.tsx`): A comprehensive dashboard for active experiment monitoring (tracks real-time temperature, heart rate, subjective feelings across 4 interval sections).

### 2. UI Styling & Theme

- Styled with **Tailwind CSS v4** featuring modern HSL custom colors.
- Includes drop-down selectors, toggle switches, conditional check chips, and custom charts using **Recharts**.
- Uses an adaptive layout wrapper (`AppShell.tsx`) supporting responsive mobile viewbars.

---

## ⚡ Backend Architecture & Supabase Integrations

The backend is built around **Supabase** for database management and user auth, hosted via **Nitro** (TanStack Start's server-engine builder).

### 1. Supabase Client Setup

- **Public client** (`backend/integrations/supabase/client.ts`): Loaded with publishable keys for user signups, wizard submissions, and real-time updates.
- **Server client** (`backend/integrations/supabase/client.server.ts`): Initialized with the service role key on the server side to bypass Row-Level Security (RLS) policies for researcher actions.

### 2. Database Schema Mappings (`subjects` Table)

Key columns corresponding to volunteers:

- `title`, `first_name`, `last_name`, `nickname`, `gender`, `age`, `weight_kg`, `height_cm` (Personal details)
- `phone`, `contact_channel`, `available_times` (Availability details)
- `has_allergy`, `allergy_diagnosed`, `allergy_symptoms`, `symptom_frequency`, `life_impact`, `antihistamine_use`, `respiratory_disease`, `smoking` (Health details)
- `birth_date`, `bmi_notes` (Secondary metadata)

---

## 📊 Google Sheets Apps Script Integration

The Google Sheets synchronization exports data into **3 separate sheets**:

1. **ข้อมูลอาสาสมัคร** (Sheet 1): Full personal details, health history, allergy frequency, impact, medications, and bank details.
2. **ข้อมูลการเก็บสัญญาณ** (Sheet 2): Baseline vitals, rest intervals, and blood pressure logs.
3. **แบบประเมินหลังการทดลอง** (Sheet 3): Visual rating scales (1 to 5) evaluating convenience, safety feeling, session duration, and researcher logs.

---

## 🚀 Deployment Instructions

### Local Development

To launch the hot-reloading development server locally:

```bash
npm run dev
```

### Production Build & Deploying

TanStack Start compiles assets for SSR engines (e.g., Cloudflare Workers / Nitro module presets).
To build the application:

```bash
npm run build
```

This compiles client-side assets under `.output/public` and the server application under `.output/server`.
