<div align="center">

# 🌹 ROSE Outreach & Demand Planning System

### Outreach • Demand • Capacity • Attendance • Evaluation

**Northumbria University — BSc (Hons) Computing**  
**Module: KV6014 Computing Group Project**  
**Academic Year: 2026–27**

A web-based outreach, demand planning, registration, attendance, and evaluation platform designed for community organisations operating with limited staff, equipment, time, and service capacity.

</div>

---

## 📌 Project Overview

Community outreach organisations often need to promote events while working with limited service capacity.

Too little promotion may result in:

- low attendance
- under-utilised staff
- unused equipment
- wasted service capacity

Too much promotion may result in:

- attendance exceeding capacity
- longer waiting times
- unmet demand
- pressure on limited resources

ROSE supports the complete planning cycle:

> **Outreach → Demand → Capacity → Decision → Attendance → Evaluation**

The platform combines outreach reporting, community interest tracking, attendance forecasting, event registration, QR check-in, attendance monitoring, and post-event analysis in one system.

---

## ✨ Key Features

| Area | Capability |
|---|---|
| 📅 **Event Management** | Create and manage events with category, district, venue, date, capacity, status, and event image |
| 🖼️ **Event Media** | Upload or AI-generate event cover images |
| 📋 **Outreach Tasks** | Assign outreach activities to Community Leaders and monitor due dates |
| 📝 **Outreach Reporting** | Record outreach channel, activity date, estimated reach, responses, and report status |
| ☎️ **Assisted Reporting** | Support phone, paper, and assisted-entry workflows |
| 👍 **Interest Tracking** | Record community interest separately from promotional reach |
| 📊 **Demand Monitoring** | Monitor active interest, reporting completeness, event capacity, and capacity risk |
| 🤖 **AI Attendance Estimation** | Generate Low, Base, and High attendance estimates using historical event data |
| 🧠 **Explainable AI** | Show confidence level, reasoning, capacity risk, and supporting historical events |
| 🚩 **Coordinator Decisions** | Record Continue, Increase, Reduce, Pause, or Review Later outreach decisions |
| 👤 **Resident Accounts** | Browse available events, register, manage registrations, and display QR codes |
| 🔳 **QR Check-in** | Secure QR-based attendance check-in |
| ✋ **Manual Check-in** | Allow authorised staff to manually check in registered participants |
| 🚶 **Walk-in Management** | Record unregistered attendees separately |
| 📊 **Attendance Management** | Record arrivals, no-shows, walk-ins, people served, unmet demand, and utilisation |
| 📉 **Estimate vs Actual** | Compare forecast attendance with actual outcomes |
| 🔬 **Research Summary** | Provide privacy-protected aggregate analysis |
| 👤 **Profile Management** | Manage display name, profile image, and optional profile information |
| 🛡️ **Role-Based Access Control** | Restrict functions according to authenticated user roles |

---

## 👥 User Roles

| Role | Main Responsibilities |
|---|---|
| 🛡️ **Administrator** | Manage users, roles, system data, administrative functions, and selected protected records |
| 📋 **Coordinator** | Create events, assign outreach tasks, monitor demand, generate estimates, manage attendance, and record decisions |
| 🤝 **Community Leader** | View assigned outreach tasks and submit outreach reports |
| 👤 **Resident** | Browse events, register, manage registrations, and present QR codes for attendance |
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
- event capacity
- previous actual attendance

The result includes:

| Output | Description |
|---|---|
| **Low Estimate** | Conservative attendance estimate |
| **Base Estimate** | Most likely attendance estimate |
| **High Estimate** | Upper-range attendance estimate |
| **Confidence Level** | Confidence of the generated estimate |
| **Capacity Risk** | Whether expected demand may approach or exceed capacity |
| **Reasoning Summary** | Explanation supporting the estimate |
| **Similar Historical Events** | Historical events used as supporting evidence |

> **AI estimates are advisory only.** Final operational decisions remain under the control of authorised staff.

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

### QR Security

The QR attendance workflow includes:

- high-entropy random QR tokens
- hashed token storage
- duplicate check-in prevention
- cancelled registration rejection
- authenticated staff validation
- check-in timestamp recording
- staff attribution
- manual check-in fallback

The QR code does **not** contain personal information such as email addresses or database IDs.

---

## 📊 Attendance Calculation

Attendance is derived using server-side logic.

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

Attendance totals are validated on the server rather than trusting values supplied directly by the browser.

---

## 🧱 Technology Stack

| Area | Technology |
|---|---|
| ⚛️ Frontend | React 18 |
| ⚡ Build Tool | Vite |
| 🧭 Routing | React Router |
| 🎨 Styling | Tailwind CSS |
| 🧩 UI Components | Radix UI / reusable React components |
| 💻 Languages | JavaScript / TypeScript |
| 🔄 Data Fetching | TanStack Query |
| ⚙️ Backend Logic | Base44 server-side JavaScript / TypeScript functions |
| 🗄️ Database | Supabase PostgreSQL |
| 🔐 Authentication | Base44 application authentication |
| 🧱 Database Security | Row Level Security and database constraints |
| 🤖 AI Integration | Perplexity API |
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

The database is accessed through authorised server-side application functions.

---

## 🔐 Security & Privacy

ROSE follows a defence-in-depth approach.

### Core Security Controls

- authenticated user sessions
- role-based access control
- server-side permission checks
- Supabase Row Level Security
- server-side input validation
- hashed QR tokens
- duplicate registration prevention
- duplicate check-in prevention
- soft deletion for selected operational records
- audit/history preservation
- protected API credentials
- minimal personal data collection
- aggregate-only Researcher access

Sensitive authorisation decisions are performed on the server rather than trusting identity or role information supplied by the browser.

---

## 🧠 AI Security & Privacy

The AI attendance-estimation feature uses event-level information only.

The AI service should not receive:

- passwords
- authentication tokens
- QR tokens
- participant email addresses
- individual registration identities
- health records

API credentials are stored as server-side secrets and must never be committed to GitHub.

---

## 🖼️ File & Image Storage

The system supports:

- profile pictures
- event cover images
- AI-generated event images

Application records store secure file references or URLs rather than raw image binaries or Base64 image data.

---

# 🌐 Live Demonstration

A deployed version of the ROSE Outreach & Demand Planning System is available for authorised assessment and demonstration.

## Production Website

```text
https://rose-reach-flow.base44.app
```

The live application uses the configured production backend and Supabase PostgreSQL database.

---

## 🔑 Demo Accounts

Demonstration usernames and passwords are **not published in this public GitHub repository**.

Assessment credentials are provided privately to authorised supervisors and markers through the university submission package.

Demo roles may include:

- Administrator
- Coordinator
- Community Leader
- Resident
- Researcher

> 🔐 Demo credentials are intended for assessment purposes only.

Production hosting credentials, Base44 workspace credentials, Supabase administration credentials, and API secrets are never provided to assessors.

---

# 🚀 Source Code & Development

## Public Repository Notice

This GitHub repository contains the source code for the ROSE Outreach & Demand Planning System.

The repository is intended for:

- academic assessment
- source-code review
- contribution and commit-history review
- frontend development
- quality-assurance inspection
- architecture review
- implementation review

The public repository does **not** provide access to the production backend or live database.

---

## ✅ Prerequisites

For source-code review and frontend development, install:

- **Node.js 20 or later**
- **npm**
- **Git**

---

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/waikit777/rose-system.git
cd rose-system
```

Install project dependencies:

```bash
npm install
```

---

## 2️⃣ Run the Frontend Locally

Start the Vite development server:

```bash
npm run dev
```

The frontend is normally available at:

```text
http://localhost:5173
```

This command starts the **frontend only**.

The public repository does not contain:

- production Base44 application configuration
- production backend credentials
- production database credentials
- Supabase service-role credentials
- API secrets
- authentication tokens

Therefore, backend-dependent functionality may not operate in a standalone public clone.

This includes functions such as:

- production authentication
- event database operations
- attendance management
- AI attendance estimation
- production profile synchronisation
- other hosted backend operations

---

## 3️⃣ Build the Project

To verify that the source compiles successfully:

```bash
npm run build
```

The generated frontend build is stored in:

```text
dist/
```

A standalone build does not automatically connect to the ROSE production backend.

---

## 🧪 Development Checks

Run lint checks:

```bash
npm run lint
```

Run JavaScript / TypeScript type checks:

```bash
npm run typecheck
```

Preview the production frontend build:

```bash
npm run preview
```

---

## 🛠️ Common Commands

| Command | Purpose |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start the frontend development server |
| `npm run build` | Build the frontend |
| `npm run lint` | Run source-code lint checks |
| `npm run typecheck` | Run JavaScript / TypeScript type checks |
| `npm run preview` | Preview the production frontend build |

---

# 🔐 Production Environment

The production ROSE application uses separately configured hosted services.

These include:

- Base44 application authentication
- Base44 server-side functions
- Supabase PostgreSQL
- Supabase service credentials
- Perplexity API integration
- hosted application configuration
- protected server-side application secrets

These credentials and configurations are intentionally **not included in this GitHub repository**.

Cloning this repository does not grant access to the live ROSE application or its production database.

---

## 🔗 Base44 Configuration

The deployed system uses Base44 runtime components and server-side functions.

Production application linking information is maintained outside Git.

For example:

```text
base44/.app.jsonc
```

is a locally generated application-link file and is excluded from the repository.

Public users are not provided with access to the ROSE production Base44 project.

Authorised project team members manage the production environment separately through their permitted accounts.

---

## 🗄️ Production Database Access

The deployed application uses Supabase PostgreSQL.

Production database credentials are not stored in this repository.

The repository does **not** contain:

- Supabase service-role keys
- database passwords
- Supabase management access tokens
- production authentication tokens
- private API keys

Production database operations are performed through authenticated server-side application functions with role-based permission checks.

---

## 🔒 Environment Variables & Secrets

Real credentials must **never** be committed to GitHub.

Environment-specific secrets may include values such as:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
PERPLEXITY_API_KEY=your_perplexity_api_key
```

The values above are placeholders only.

### Security Rules

- ❌ Never commit `.env`
- ❌ Never commit API keys
- ❌ Never commit database passwords
- ❌ Never commit Supabase service-role credentials
- ❌ Never commit authentication tokens
- ❌ Never expose server-side secrets in frontend code
- ✅ Keep production credentials outside Git
- ✅ Use placeholder values in documentation
- ✅ Rotate credentials immediately if accidental exposure occurs

---

# 🧪 Testing & Quality Assurance

## Functional Testing

Functional testing covers areas including:

- event creation
- event capacity validation
- outreach task assignment
- outreach report submission
- interest tracking
- event registration
- QR check-in
- manual check-in
- walk-in recording
- attendance calculations
- AI attendance estimates
- coordinator decisions

---

## 🎨 Usability Testing

UX evaluation focuses on:

- navigation
- form clarity
- responsive layout
- status visibility
- dashboard hierarchy
- error feedback
- mobile usability

---

## 🔐 Security Testing

Security testing includes:

- unauthenticated access attempts
- role-based permission enforcement
- privilege escalation attempts
- profile access control
- QR token misuse
- duplicate check-in attempts
- Researcher privacy restrictions
- manipulated client requests
- protected backend actions

---

## 📱 Responsive Design

The system supports desktop and mobile workflows.

Mobile-focused features include:

- responsive event browsing
- mobile outreach reporting
- resident QR display
- coordinator QR scanning
- manual check-in fallback
- mobile attendance management

QR decoding is performed locally in the browser without uploading camera frames to third-party QR-scanning services.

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

### 🔧 Finalisation Work

Current finalisation work focuses on:

- regression testing
- bug fixing
- mobile verification
- security review
- demo data preparation
- documentation
- demonstration preparation

---

# 👨‍🏫 Assessment Access

Authorised university assessors receive separately:

```text
Live Application URL
+
Demo Username
+
Demo Password
```

These credentials allow assessors to test the implemented application through the deployed system.

Assessors do **not** require:

- Base44 workspace membership
- Supabase dashboard access
- GitHub write access
- production hosting credentials
- API credentials

The public GitHub repository is provided for:

- source-code inspection
- commit-history review
- contribution evidence
- architecture review
- implementation review

The live application is provided for functional demonstration and assessment.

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
- 📈 advanced forecast-accuracy analytics
- 🧾 expanded audit history
- 📱 enhanced mobile and low-connectivity support
- 📊 additional privacy-protected research reports
- 🌐 wider deployment for community organisations
- 🐳 isolated local backend and database development environment

---

## 🙏 Acknowledgement

This project was developed as part of the **KV6014 Computing Group Project**.

ROSE combines event management, community outreach reporting, demand forecasting, attendance monitoring, AI-assisted decision support, QR-based attendance management, and privacy-aware research analytics into a single prototype designed for resource-constrained community organisations.

---

## 📄 License

This repository is maintained for academic and educational purposes.
