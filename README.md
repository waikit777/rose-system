<div align="center">

# 🌹 ROSE Outreach & Demand Planning System

### Outreach • Demand • Capacity • Attendance • Evaluation

**Northumbria University — BSc (Hons) Computing**  
**Module: KV6014 Computing Group Project**  
**Academic Year: 2026–27**

A community event outreach and demand-planning platform for organisations operating with limited staff, equipment, time, and service capacity.

</div>

---

## 📚 Contents

[Overview](#-overview) • [Features](#-key-features) • [Roles](#-user-roles) • [Workflow](#-system-workflow) • [AI](#-ai-attendance-estimation) • [QR Attendance](#-qr-attendance-system) • [Tech Stack](#-technology-stack) • [Security](#-security--privacy) • [Local Development](#-local-development) • [Testing](#-testing--quality-assurance) • [Status](#-project-status) • [Team](#-project-team)

---

## 📌 Overview

Community outreach organisations need to promote events while working within limited service capacity.

| Too little promotion | Too much promotion |
|---|---|
| Low attendance | Attendance exceeding capacity |
| Under-used staff and equipment | Longer waiting times |
| Wasted service capacity | Unmet demand and resource pressure |

ROSE supports the full planning cycle:

> **Outreach → Demand → Capacity → Decision → Attendance → Evaluation**

The platform combines outreach reporting, community interest, attendance forecasting, resident registration, QR check-in, attendance monitoring, and post-event analysis in one system.

---

## ✨ Key Features

| Area | Capability |
|---|---|
| 📅 **Event Management** | Create and manage events with category, district, venue, capacity, dates, and images |
| 🖼️ **Event Media** | Upload or AI-generate event cover images |
| 📋 **Outreach Tasks** | Assign outreach work to Community Leaders and monitor due dates |
| 📝 **Outreach Reports** | Record channel, date, estimated reach, responses, and reporting status |
| ☎️ **Assisted Reporting** | Support phone, paper, and assisted-entry workflows |
| 👍 **Interest Records** | Track community interest separately from outreach exposure |
| 📊 **Demand Dashboard** | Monitor capacity, active interest, missing reports, completeness, and risk |
| 🤖 **AI Attendance Estimates** | Generate Low / Base / High attendance estimates from historical evidence |
| 🧠 **Explainable AI** | Show confidence, reasoning, capacity risk, and similar historical events |
| 🚩 **Coordinator Decisions** | Record Continue / Increase / Reduce / Pause / Review Later decisions |
| 👥 **Resident Accounts** | Browse events, register, manage participation, and display QR codes |
| 🔳 **QR Check-in** | Secure attendance check-in using hashed tokens |
| ✋ **Manual Check-in** | Staff fallback when QR scanning is unavailable |
| 🚶 **Walk-ins** | Record unregistered attendees separately |
| 📉 **Estimate vs Actual** | Compare forecast attendance with real outcomes |
| 🔬 **Research Summary** | Privacy-protected aggregate reporting and trend analysis |
| 👤 **Profile Management** | Display name, profile picture, and optional gender |
| 🛡️ **Role-Based Access** | Separate permissions for five user roles |

---

## 👥 User Roles

| Role | Main Responsibilities |
|---|---|
| 🛡️ **Administrator** | Manage users, roles, system data, events, attendance, and administration |
| 📋 **Coordinator** | Create events, assign outreach, monitor demand, generate estimates, manage attendance, and record decisions |
| 🤝 **Community Leader** | View assigned outreach tasks and submit outreach reports |
| 👤 **Resident** | Browse events, register, manage registrations, and present a QR code |
| 📊 **Researcher** | View privacy-protected aggregate event and attendance information |

---

## 🔄 System Workflow

```text
Create Event
    ↓
Assign Outreach Tasks
    ↓
Community Leaders Conduct Outreach
    ↓
Submit Outreach Reports
    ↓
Record Community Interest
    ↓
Monitor Demand & Capacity
    ↓
Generate Attendance Estimate
    ↓
Coordinator Makes Outreach Decision
    ↓
Residents Register
    ↓
QR / Manual Check-in + Walk-ins
    ↓
Record Attendance Outcome
    ↓
Compare Estimate vs Actual
    ↓
Research & Performance Analysis
```

---

## 🤖 AI Attendance Estimation

The AI Attendance Estimate feature provides decision support for future events.

Historical comparison may consider:

- event title
- event category
- district
- venue type
- capacity
- previous actual attendance

The generated result includes:

| Output | Description |
|---|---|
| **Low Estimate** | Conservative attendance estimate |
| **Base Estimate** | Most likely attendance estimate |
| **High Estimate** | Upper-range attendance estimate |
| **Confidence** | Confidence level for the forecast |
| **Capacity Risk** | Whether forecast demand may exceed event capacity |
| **Reasoning Summary** | Concise explanation of the estimate |
| **Similar Events Used** | Historical events used as supporting evidence |

> **AI estimates are advisory only.** Final operational decisions remain under the control of the Coordinator.

---

## 🔳 QR Attendance System

```text
Resident Registers
    ↓
Secure QR Token Generated
    ↓
Resident Displays QR Code
    ↓
Coordinator Scans QR
    ↓
Server Validates Registration
    ↓
Attendance Marked as Checked In
```

Security protections include:

- high-entropy random QR tokens
- token hashes stored instead of raw tokens
- duplicate check-in prevention
- cancelled registration rejection
- authenticated staff role validation
- check-in timestamp and staff attribution
- manual check-in fallback

The QR code does **not** contain personal information such as email addresses or database IDs.

---

## 📊 Attendance Calculation

```text
Total Checked In
= QR Checked In + Manual Checked In

No-show
= Registered - Total Checked In

Total Arrivals
= Total Checked In + Walk-ins

Capacity Utilisation
= Total Arrivals / Event Capacity × 100

Difference
= Actual Attendance - Base Estimate
```

Attendance totals are validated server-side rather than trusting values supplied by the browser.

---

## 🧱 Technology Stack

| Area | Technology |
|---|---|
| ⚛️ Frontend | React 18 |
| ⚡ Build Tool | Vite |
| 🧭 Routing | React Router |
| 🎨 Styling | Tailwind CSS |
| 🧩 UI | Radix UI / reusable React components |
| 💻 Language | JavaScript / TypeScript |
| 🔄 Data Fetching | TanStack Query |
| ⚙️ Backend Logic | Server-side JavaScript / TypeScript functions |
| 🗄️ Database | Supabase PostgreSQL |
| 🔐 Authentication | Base44 application authentication |
| 🧱 Database Security | Row Level Security + constraints |
| 🤖 AI | Perplexity API |
| 🔳 QR Decoding | Browser camera APIs + local JavaScript decoder |
| 📊 Charts | Recharts |
| ✅ Validation | Zod + server-side validation |
| 🔧 Version Control | Git + GitHub |

---

## 🗄️ Database

Supabase PostgreSQL is the primary relational application database.

Main data areas include:

`Events` • `User Profiles` • `Outreach Tasks` • `Outreach Reports` • `Interest Records` • `Attendance Estimates` • `AI Estimate Snapshots` • `Outreach Decisions` • `Event Registrations` • `Walk-in Records` • `Attendance Outcomes`

---

## 🔐 Security & Privacy

ROSE follows a defence-in-depth approach.

### Core controls

- 🔑 authenticated user sessions
- 🛡️ role-based access control
- 🧱 server-side permission checks
- 🗄️ Supabase Row Level Security
- ✅ server-side input validation
- 🔳 hashed QR tokens
- 🚫 duplicate registration and check-in protection
- 🗑️ soft deletion for selected records
- 📜 audit/history preservation
- 🔒 protected API credentials
- 👤 minimal personal data collection
- 📊 aggregate-only Researcher access

Sensitive authorization decisions are performed on the server instead of trusting role or identity information supplied by the browser.

### AI privacy

The AI attendance-estimation feature uses event-level information only. It should not receive passwords, authentication tokens, QR tokens, participant email addresses, individual registration identities, or health records.

API credentials are stored as server-side secrets and must never be committed to GitHub.

### File and image storage

The system supports profile pictures, event cover images, and AI-generated event images. Only secure file references or URLs should be stored in application records.

---

# 🚀 Local Development

## ✅ Prerequisites

Install:

- **Node.js 20+**
- **npm**
- **Git**
- **Deno**
- **Base44 CLI**
- Authorised access to the existing ROSE application and configured backend services

Install the Base44 CLI:

```bash
npm install -g base44@latest
```

Deno is required because the local Base44 backend runtime uses it.

---

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/waikit777/rose-system.git
cd rose-system
npm install
```

---

## 2️⃣ Login and Link the Existing ROSE App

```bash
base44 login
base44 link
```

> **Important:** Select the **existing ROSE application** when linking. Do **not** create a new Base44 project for normal development.

The link process creates:

```text
base44/.app.jsonc
```

This file stores the local application reference and is intentionally excluded from Git.

---

## 3️⃣ Run the Full Application Locally

```bash
base44 dev
```

This starts the local backend and frontend development server together.

The frontend is normally available at:

```text
http://localhost:5173
```

> **Do not use `npm run dev` alone for full-system testing.**

`npm run dev` starts only the Vite frontend. Without the Base44 local backend/proxy, backend API calls may fail.

The application should also have been published at least once so that required hosted application settings are available to the local environment.

---

## 🌐 Frontend with Hosted Backend

```bash
base44 dev --remote
```

> ⚠️ **Warning:** This mode may read from or write to live production data.

---

## 🧪 Local Backend Behaviour

When using `base44 dev`, local entities, functions, and authentication run through the local development environment.

Some local entity data may be temporary and may reset when the development server restarts. Certain hosted integrations may still be forwarded to the deployed application depending on configuration.

---

## 🛠️ Common Commands

| Command | Purpose |
|---|---|
| `base44 dev` | Run full local frontend + backend |
| `base44 dev --remote` | Run local frontend against hosted backend |
| `npm run build` | Build the frontend |
| `npm run lint` | Run lint checks |
| `npm run typecheck` | Run type checks |
| `npm run preview` | Preview the production build |

---

## 🔒 Environment Variables & Secrets

Real credentials must **never** be committed to GitHub.

Example placeholders:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
PERPLEXITY_API_KEY=your_perplexity_api_key
```

Actual secret names depend on the configured environment.

- ❌ Never commit `.env`
- ❌ Never commit API keys
- ❌ Never commit service-role credentials
- ❌ Never expose server-side secrets in frontend code
- ✅ Use placeholder values in example configuration files
- ✅ Rotate any secret immediately if it is accidentally committed

---

## 🧪 Testing & Quality Assurance

### Functional Testing

Event creation, capacity validation, outreach assignment/reporting, registration, QR/manual check-in, walk-ins, attendance calculation, and AI estimate validation.

### Usability Testing

Navigation, form clarity, responsive layout, status visibility, dashboard hierarchy, error feedback, and mobile usability.

### Security Testing

Unauthenticated access, role enforcement, privilege escalation attempts, profile access control, QR misuse, duplicate check-in, Researcher privacy restrictions, and manipulated client requests.

---

## 📱 Responsive Design

The system supports desktop and mobile workflows, including responsive event browsing, mobile outreach reporting, resident QR display, coordinator QR scanning, manual code fallback, and mobile attendance management.

QR decoding is performed locally in the browser without uploading camera frames to third-party scanning services.

---

## 📈 Research & Analytics

The Research Summary provides privacy-protected aggregate information including:

- Total Events
- Average Estimated Attendance
- Average Actual Attendance
- Capacity Utilisation
- Reporting Completeness
- Estimated vs Actual Attendance

Researcher access is intentionally restricted from participant-level information.

---

## 📁 Project Structure

```text
rose-system/
│
├── base44/
│   ├── config.jsonc
│   ├── connectors/
│   ├── entities/
│   ├── functions/
│   └── shared/
│
├── src/
│   ├── api/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── pages/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
│
├── .gitignore
├── .npmrc
├── components.json
├── eslint.config.js
├── index.html
├── jsconfig.json
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## 📌 Project Status

**Current Status: Major prototype functionality implemented**

### ✅ Completed

Event management • Outreach task assignment • Outreach reporting • Interest tracking • Demand monitoring • Attendance estimates • AI historical estimates • Coordinator decisions • Resident registration • QR check-in • Manual check-in • Walk-ins • Attendance summary • Research summary • Profile management • Role-based access control

### 🔧 Remaining

Final regression testing • Bug fixing • Mobile verification • Security review • Demo data preparation • Documentation • Final demonstration preparation

---

## 🎓 Academic Context

This project was developed for:

**KV6014 — Computing Group Project**  
**Northumbria University — BSc (Hons) Computing**

The project demonstrates practical experience in full-stack web development, relational database design, role-based access control, server-side validation, responsive UX design, AI API integration, QR attendance management, privacy-aware analytics, software testing, Agile development, and cybersecurity risk management.

---

## 👥 Project Team

| Role | Team Member |
|---|---|
| 📋 Project Manager | **KWOK Chin Hei** |
| 🎨 UX Designer | **KWOK Tsz Wai** |
| 💻 Developer | **LAM Pui Ho** |
| 💻 Developer | **LAU Wai Kit** |
| 🎨 UX Designer | **LI Hing Kit** |
| 🔐 Cybersecurity Consultant | **NG Siu Lung** |

---

## 🗺️ Future Development

- 🔔 automated notifications and reminders
- 🧠 improved AI forecasting using larger historical datasets
- 📈 advanced forecast accuracy analytics
- 🧾 expanded audit history
- 📱 enhanced mobile and low-connectivity support
- 📊 additional privacy-protected research reports
- 🌐 wider deployment for community organisations

---

## 🙏 Acknowledgement

This project was developed as part of the **KV6014 Computing Group Project**.

ROSE combines event management, community outreach reporting, demand forecasting, attendance monitoring, AI-assisted decision support, and privacy-aware research analytics into a single prototype designed for resource-constrained community organisations.

---

## 📄 License

This repository is maintained for academic and educational purposes.
