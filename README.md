<div align="center">

# 🌹 ROSE Outreach & Demand Planning System

### Outreach • Demand • Capacity • Attendance • Evaluation

**Northumbria University — BSc (Hons) Computing**  
**Module: KV6014 Computing Group Project**  
**Academic Year: 2026–27**

A web-based outreach, demand planning, registration, attendance, and evaluation platform for community organisations operating with limited staff, equipment, time, and service capacity.

</div>

---

## 📌 Overview

Community outreach organisations often need to promote events while working with limited service capacity.

Too little promotion can result in low attendance, under-used staff and equipment, and wasted capacity. Too much promotion can create overcrowding, longer waiting times, unmet demand, and pressure on limited resources.

ROSE supports the full planning cycle:

> **Outreach → Demand → Capacity → Decision → Attendance → Evaluation**

The platform brings outreach reporting, community interest, attendance forecasting, registration, QR check-in, attendance management, and post-event analysis into one system.

---

## ✨ Key Features

| Area | Capability |
|---|---|
| 📅 **Event Management** | Create and manage events with category, district, venue, capacity, schedule, and event image |
| 🖼️ **Event Media** | Upload or AI-generate event cover images |
| 📋 **Outreach Tasks** | Assign outreach work to Community Leaders and monitor due dates |
| 📝 **Outreach Reporting** | Record outreach channel, activity date, estimated reach, responses, and report status |
| ☎️ **Assisted Reporting** | Support phone, paper, and assisted-entry workflows |
| 👍 **Interest Tracking** | Record community interest separately from promotional reach |
| 📊 **Demand Monitoring** | Review capacity, active interest, missing reports, reporting completeness, and risk |
| 🤖 **AI Attendance Estimate** | Generate Low, Base, and High attendance estimates from historical event evidence |
| 🧠 **Explainable AI** | Show confidence, reasoning, capacity risk, and similar events used |
| 🚩 **Coordinator Decisions** | Record Continue, Increase, Reduce, Pause, or Review Later decisions |
| 👤 **Resident Accounts** | Browse events, register, manage participation, and display check-in QR |
| 🔳 **QR Check-in** | Secure attendance check-in using hashed QR tokens |
| ✋ **Manual Check-in** | Staff fallback for registered participants |
| 🚶 **Walk-ins** | Record unregistered attendees separately |
| 📉 **Estimate vs Actual** | Compare expected attendance with actual outcomes |
| 🔬 **Research Summary** | Privacy-protected aggregate analysis and trends |
| 👤 **Profile Management** | Display name, profile picture, and optional gender |
| 🛡️ **Role-Based Access** | Separate permissions for Administrator, Coordinator, Community Leader, Resident, and Researcher |

---

## 👥 User Roles

| Role | Main Responsibilities |
|---|---|
| 🛡️ **Administrator** | Manage users, roles, system data, events, attendance, and administrative functions |
| 📋 **Coordinator** | Create events, assign outreach tasks, monitor demand, generate estimates, manage attendance, and record decisions |
| 🤝 **Community Leader** | View assigned outreach tasks and submit outreach reports |
| 👤 **Resident** | Browse events, register, manage registrations, and present QR code for attendance |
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

Historical comparison can use:

- event title
- event category
- district
- venue type
- capacity
- previous actual attendance

The AI result includes:

| Output | Description |
|---|---|
| **Low Estimate** | Conservative attendance estimate |
| **Base Estimate** | Most likely attendance estimate |
| **High Estimate** | Upper-range attendance estimate |
| **Confidence** | Confidence level for the forecast |
| **Capacity Risk** | Whether expected demand may exceed capacity |
| **Reasoning Summary** | Concise explanation of the estimate |
| **Similar Events Used** | Historical events used as evidence |

> **AI estimates are advisory only.** Final operational decisions remain under the control of the Coordinator.

---

## 🔳 QR Attendance System

When a Resident registers for an event, the system generates a secure QR check-in token.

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
| 🧩 UI Components | Radix UI / reusable React components |
| 💻 Language | JavaScript / TypeScript |
| 🔄 Data Fetching | TanStack Query |
| ⚙️ Backend Logic | Base44 server-side JavaScript / TypeScript functions |
| 🗄️ Database | Supabase PostgreSQL |
| 🔐 Authentication | Base44 application authentication |
| 🧱 Database Security | Row Level Security and database constraints |
| 🤖 AI | Perplexity API |
| 🔳 QR Decoding | Browser camera APIs + local JavaScript QR decoder |
| 📊 Charts | Recharts |
| ✅ Validation | Zod + server-side validation |
| 🔧 Version Control | Git + GitHub |

---

## 🗄️ Database

Supabase PostgreSQL is used as the primary relational application database.

Main data areas include:

- Events
- User Profiles
- Outreach Tasks
- Outreach Reports
- Interest Records
- Attendance Estimates
- AI Estimate Snapshots
- Outreach Decisions
- Event Registrations
- Walk-in Records
- Attendance Outcomes

---

## 🔐 Security & Privacy

ROSE follows a defence-in-depth approach.

### Core controls

- authenticated user sessions
- role-based access control
- server-side permission checks
- Supabase Row Level Security
- server-side input validation
- hashed QR tokens
- duplicate registration and check-in protection
- soft deletion for selected operational records
- audit/history preservation
- protected API credentials
- minimal personal data collection
- aggregate-only Researcher access

Sensitive authorization decisions are performed on the server rather than trusting role or identity information supplied by the browser.

### AI privacy

The AI attendance-estimation feature uses event-level information only.

The AI service should not receive:

- passwords
- authentication tokens
- QR tokens
- participant email addresses
- individual registration identities
- health records

API credentials are stored as server-side secrets and must never be committed to GitHub.

### File and image storage

The system supports:

- profile pictures
- event cover images
- AI-generated event images

Only secure file references or URLs should be stored in application records. Raw binary or Base64 image data should not be stored directly inside normal database rows.

---

# 🚀 Local Development

## ✅ Prerequisites

Install the following tools:

- **Node.js 20 or later**
- **npm**
- **Git**
- **Deno**
- **Base44 CLI**
- authorised access to the existing ROSE Base44 application

Install the Base44 CLI:

```bash
npm install -g base44@latest
```

Deno is required by the Base44 local backend runtime.

---

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/waikit777/rose-system.git
cd rose-system
```

Install dependencies:

```bash
npm install
```

---

## 2️⃣ Login and Link the Existing ROSE Application

Authenticate:

```bash
base44 login
```

Then link the repository:

```bash
base44 link
```

When prompted, choose:

```text
Link an existing project
```

and select:

```text
ROSE Outreach & Demand Planning System
```

> **Do not create a new Base44 project for normal ROSE development.**

The link process creates:

```text
base44/.app.jsonc
```

This file stores the local application reference and is intentionally excluded from Git.

---

## 3️⃣ Recommended Full-System Testing

For the current ROSE architecture, use:

```bash
base44 dev --remote
```

This runs the frontend locally while connecting to the configured hosted ROSE backend.

This mode is recommended because several ROSE backend functions depend on hosted Supabase integration and service-role access that are not fully reproduced by the local Base44 runtime.

The frontend is normally available at:

```text
http://localhost:5173
```

> ⚠️ **Production data warning:** `base44 dev --remote` connects to the hosted backend. Create, update, and delete operations may affect live application data. Use test accounts and demo data whenever possible.

---

## 4️⃣ Local Backend Development

Base44 also supports:

```bash
base44 dev
```

This starts:

- the local Base44 backend
- local server-side functions
- the Vite frontend

However, some ROSE functions depend on hosted Supabase connector/service-role access.

In the current project configuration, those functions may return:

```text
403: This endpoint is only accessible to service tokens
```

when using the fully local backend.

For this reason:

- `base44 dev` is useful for frontend and local-function development
- `base44 dev --remote` is recommended for end-to-end testing of the current ROSE system

---

## ⚠️ Frontend-Only Development

Running:

```bash
npm run dev
```

starts only the Vite frontend.

It does not provide the complete backend environment required by ROSE and should not be used for full end-to-end testing.

---

## 🛠️ Common Commands

| Command | Purpose |
|---|---|
| `base44 dev --remote` | Recommended full-system testing using the hosted ROSE backend |
| `base44 dev` | Local Base44 backend + frontend; some hosted integrations may be unavailable |
| `npm run dev` | Frontend-only Vite development |
| `npm run build` | Build the frontend |
| `npm run lint` | Run lint checks |
| `npm run typecheck` | Run type checks |
| `npm run preview` | Preview the production frontend build |

---

## 🔒 Environment Variables & Secrets

Real credentials must **never** be committed to GitHub.

Environment-specific secrets may include:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
PERPLEXITY_API_KEY=your_perplexity_api_key
```

Actual secret names depend on the configured environment.

Security rules:

- ❌ Never commit `.env`
- ❌ Never commit API keys
- ❌ Never commit service-role credentials
- ❌ Never expose server-side secrets in frontend code
- ✅ Use placeholder values in example configuration files
- ✅ Rotate any secret immediately if it is accidentally committed

---

## 🧪 Testing & Quality Assurance

### Functional Testing

Examples include:

- event creation
- capacity validation
- outreach task assignment
- outreach reporting
- event registration
- QR check-in
- manual check-in
- walk-ins
- attendance calculation
- AI estimate validation

### Usability Testing

Focus areas include:

- navigation
- form clarity
- responsive layout
- status visibility
- dashboard hierarchy
- error feedback
- mobile usability

### Security Testing

Security checks include:

- unauthenticated access
- role-based permission enforcement
- privilege escalation attempts
- profile access control
- QR token misuse
- duplicate check-in
- Researcher privacy restrictions
- manipulated client requests

---

## 📱 Responsive Design

The system supports desktop and mobile workflows.

Mobile-focused features include:

- responsive event browsing
- mobile outreach reporting
- resident QR display
- coordinator QR scanning
- manual code fallback
- mobile attendance management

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

- Event management
- Outreach task assignment
- Outreach reporting
- Interest tracking
- Demand monitoring
- Attendance estimates
- AI historical attendance estimates
- Coordinator decisions
- Resident registration
- QR attendance check-in
- Manual check-in
- Walk-in handling
- Attendance summary
- Research summary
- User profile management
- Role-based access control

### 🔧 Remaining Work

- final regression testing
- bug fixing
- mobile verification
- security review
- demo data preparation
- documentation
- final demonstration preparation

---

## 🎓 Academic Context

This project was developed for:

**KV6014 — Computing Group Project**  
**Northumbria University — BSc (Hons) Computing**

The project demonstrates practical experience in:

- full-stack web application development
- relational database design
- role-based access control
- server-side validation
- responsive UX design
- AI API integration
- QR-based attendance management
- privacy-aware analytics
- software testing
- Agile team development
- cybersecurity risk management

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

Possible future improvements include:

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
