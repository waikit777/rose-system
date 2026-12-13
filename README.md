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

The platform combines event management, outreach reporting, community interest tracking, attendance forecasting, waiting-list management, registration, QR check-in, operational monitoring, attendance evaluation, and privacy-protected research analysis in one system.

---

## 🧭 Challenge and Development Route (KV6014 Item e)

**Challenge:** Community organisations must balance uncertain outreach-generated demand with limited event capacity. Over-promotion risks unmet demand; under-promotion wastes resources.

**Team 1's development route:** (1) establish the epic, users and acceptance criteria; (2) compare Eventbrite, Cvent, KoboToolbox, ODK and CommCare; (3) design Community Leader reporting, Coordinator dashboards and privacy controls; (4) implement event, outreach, interest, estimates, decisions and attendance workflows using an Agile-inspired staged approach; (5) extend Resident registration, waiting-list promotion, email and QR features; and (6) review role-specific behaviour, production evidence and remaining limitations.

The four project logs document this progression. A separate **ROSE Challenge and Development Route** report and the completed demonstration video are supplied privately through Blackboard.

---

# ✨ Key Features

| Area | Capability |
|---|---|
| 📅 **Event Management** | Create and manage events with category, district, venue, date, capacity, status, and event images |
| 🖼️ **Event Media** | Upload or AI-generate event cover images |
| 📋 **Outreach Tasks** | Assign outreach activities to Community Leaders and monitor due dates |
| 📝 **Outreach Reporting** | Record outreach channel, activity date, estimated reach, responses, and reporting status |
| ☎️ **Assisted Reporting** | Support phone, paper, and assisted-entry workflows |
| 👍 **Interest Tracking** | Record community interest separately from promotional reach |
| 📊 **Demand Monitoring** | Monitor interest, reporting completeness, event capacity, and operational risk |
| 🤖 **AI Attendance Estimation** | Generate Low, Base, and High attendance estimates using historical event evidence |
| 🧠 **Explainable AI** | Show confidence, reasoning, capacity risk, and similar historical events |
| 🚩 **Coordinator Decisions** | Record Continue, Increase, Reduce, Pause, or Review Later outreach decisions |
| 👤 **Resident Accounts** | Browse events, register, manage participation, join waiting lists, and display QR codes |
| ⏳ **Event Waiting List** | Allow Residents to join a FIFO waiting list when an event reaches capacity |
| 🔄 **Automatic Promotion** | Automatically promote the earliest eligible waitlisted Resident when capacity becomes available |
| ✉️ **Promotion Notifications** | Send confirmation email when a Resident moves from waiting list to confirmed registration |
| 🔳 **QR Check-in** | Secure QR-based attendance check-in |
| ✋ **Manual Check-in** | Staff fallback for confirmed registered participants |
| 🚶 **Walk-in Management** | Record unregistered attendees separately |
| 📊 **Attendance Management** | Record arrivals, no-shows, walk-ins, service outcomes, and utilisation |
| 📉 **Estimate vs Actual** | Compare forecast attendance with actual attendance outcomes |
| 📈 **Management Overview** | Operational metrics for Administrators and Coordinators |
| ⚠️ **Needs Attention** | Highlight overdue tasks, missing reports, capacity risk, and pending attendance |
| 🕒 **Recent Activity** | Show recent operational activity without exposing participant-level sensitive data |
| 🔬 **Research Summary** | Privacy-protected aggregate research and performance analysis |
| 👤 **Profile Management** | Manage display name, profile image, and optional profile information |
| 👥 **User Management** | Search, filter, paginate, and manage authorised user roles |
| 🛡️ **Role-Based Access Control** | Separate authorised access for Administrator, Coordinator, Community Leader, Resident, and Researcher |
| 📱 **Responsive UX** | Desktop, tablet, and mobile workflows with accessible navigation and dialogs |

---

# 👥 User Roles

| Role | Main Responsibilities |
|---|---|
| 🛡️ **Administrator** | Manage users, roles, system data, operational monitoring, events, attendance, and administrative functions |
| 📋 **Coordinator** | Create events, assign outreach work, monitor demand, generate estimates, manage attendance, and record decisions |
| 🤝 **Community Leader** | View assigned outreach work, submit reports, and manage authorised outreach records |
| 👤 **Resident** | Browse events, register, join waiting lists, manage participation, and present QR codes |
| 📊 **Researcher** | View authorised privacy-protected aggregate research and attendance information |

---

# 🔄 System Workflow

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
Event Full?
 ┌───────┴────────┐
 No              Yes
 ↓                ↓
Registered     Waiting List
                  ↓
         Capacity Becomes Available
                  ↓
         Automatic FIFO Promotion
                  ↓
              Registered
                  ↓
        Confirmation Notification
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

# ⏳ Event Waiting List

When an event reaches its maximum confirmed capacity, Residents can join a waiting list instead of being rejected.

Example:

```text
Capacity: 10
Registered: 10
Remaining: 0

→ Join Waiting List
```

Registration states include:

```text
registered
waitlisted
cancelled
```

### FIFO Promotion

Waiting-list priority is deterministic:

```text
waitlisted_at
    ↓
row id tie-break
    ↓
earliest eligible Resident promoted first
```

When a confirmed Resident cancels:

```text
Confirmed Resident Cancels
        ↓
Capacity Released
        ↓
Server Locks Event
        ↓
Earliest Eligible Waiting Entry Selected
        ↓
Waiting → Registered
        ↓
promoted_at Recorded
        ↓
Confirmation Email Sent
```

Cancellation and promotion are processed transactionally.

This prevents two Residents from receiving the same available place.

---

## 🔒 Waiting-List Concurrency Protection

Capacity decisions are performed server-side.

The system protects against race conditions such as:

```text
Capacity: 10
Registered: 9

Resident A requests registration
Resident B requests registration
```

The backend ensures:

```text
Confirmed registrations <= event capacity
```

The browser is never trusted to enforce event capacity.

Additional protections include:

- event row locking
- transactional promotion
- unique Resident/Event constraint
- one active participation state per Resident
- server-side identity validation
- waiting Residents cannot check in
- waiting Residents do not receive valid check-in tokens

Increasing event capacity may also automatically promote eligible waiting Residents up to the new available limit.

---

# ✉️ Registration Promotion Email

When a waitlisted Resident is successfully promoted, the system sends a confirmation email after the database transaction completes.

Example:

> **Registration Confirmed**  
> A place became available for your event.  
> You have been automatically moved from the waiting list to a confirmed registration.

Production email sender:

```text
no-reply@rosereachplan.com
```

The sending address is used for application notifications only.

---

# 🤖 AI Attendance Estimation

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

# 📈 Management Overview

Administrator and Coordinator dashboards include operational management information.

Metrics include:

- Active Events
- Upcoming Events
- Pending Outreach Tasks
- Overdue Outreach Tasks
- Missing Reports
- Stale Reports
- Capacity Risk Events
- Events with Attendance Pending

---

## ⚠️ Needs Attention

The system highlights actionable operational issues such as:

- overdue outreach tasks
- missing reports
- events approaching capacity
- events exceeding capacity
- completed events with no attendance outcome

High-priority issues are presented first.

---

## 🕒 Recent Activity

Recent Activity can include:

- event created
- event updated
- outreach task assigned
- outreach report submitted
- interest record added
- coordinator decision recorded
- attendance outcome recorded

Administrator-only audit information remains restricted from Coordinator and other roles.

No participant names, emails, registration identities, QR tokens, or other unnecessary participant-level information is included in this management feed.

---

# 🔳 QR Attendance System

When a confirmed Resident registers or is promoted into an event, the system can generate a secure QR check-in token.

```text
Resident Confirmed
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

Protections include:

- high-entropy random QR tokens
- hashed token storage
- duplicate check-in prevention
- cancelled registration rejection
- waiting-list registration rejection
- authenticated staff role validation
- server-side registration verification
- check-in timestamp and staff attribution
- manual check-in fallback

The QR code does **not** contain personal information such as email addresses or database IDs.

---

# 📊 Attendance Calculation

Attendance figures are derived using trusted server-side data.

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

Waiting-list Residents are excluded from confirmed registration and attendance counts until promotion succeeds.

---

# 🧱 Technology Stack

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
| 🧱 Database Security | Row Level Security, constraints, and server-side RPC |
| 🤖 AI Integration | Perplexity API |
| 🔳 QR Decoding | Browser camera APIs + local JavaScript QR decoder |
| 📊 Charts | Recharts |
| ✅ Validation | Zod + server-side validation |
| ✉️ Notifications | Application email notifications |
| 🌐 Production Domain | rosereachplan.com |
| 🔧 Version Control | Git + GitHub |

---

# 🗄️ Database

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
- Waiting-list states
- Walk-in Records
- Attendance Outcomes

The database is accessed through authorised server-side application functions.

Transactional PostgreSQL functions are used where atomic operations are required, including event registration and waiting-list promotion.

---

# 🛡️ Role-Based Dashboard Data Access

Dashboard data is authorised and shaped server-side.

The authoritative role source is:

```text
base44.auth.me()
→ user.role
```

The application does not trust:

- role supplied by the browser
- user ID supplied by the browser
- Supabase `role_snapshot` as current authorisation
- localStorage role values

### Administrator

Receives:

- system-wide operational metrics
- management overview
- upcoming event summaries
- recent decisions
- administrator-only audit information

### Coordinator

Receives:

- operational metrics
- management overview
- authorised event and outreach information

Administrator-only audit data is excluded.

### Community Leader

Receives only authorised own-work information, including relevant tasks and reports.

### Researcher

Receives privacy-protected aggregate figures only.

No participant-level records are returned.

### Resident

Receives no staff operational dashboard dataset.

---

# 🔐 Security & Privacy

ROSE follows a defence-in-depth approach.

## Core Security Controls

- authenticated user sessions
- authoritative Base44 session roles
- server-side role-based access control
- server-side permission checks
- Supabase Row Level Security
- database constraints
- transactional registration functions
- server-side input validation
- hashed QR tokens
- duplicate registration prevention
- duplicate check-in prevention
- waiting-list concurrency protection
- soft deletion for selected operational records
- audit/history preservation
- protected API credentials
- minimal personal data collection
- aggregate-only Researcher access
- sanitised user-facing backend errors
- React text escaping for user-generated content

Sensitive authorisation decisions are performed on the server rather than trusting identity or role information supplied by the browser.

---

## 📊 Dashboard Data Integrity

Decision-relevant Dashboard metrics are calculated or validated server-side.

ROSE distinguishes between:

```text
0
Unknown
N/A
```

These meanings are intentionally different.

### `0`

The backend has positively confirmed the value is zero.

### `Unknown`

The system cannot safely determine the value from the available data.

### `N/A`

The calculation does not apply.

The system does not silently convert:

- failed requests
- permission failures
- incomplete query windows
- missing data
- unknown capacity

into numeric zero.

Derived percentages are not presented as exact values when their required inputs are incomplete.

---

## 🛡️ Error Disclosure Protection

User-facing error messages do not expose:

- SQL errors
- table or column names
- Supabase management details
- service-role credentials
- API tokens
- internal stack traces
- raw backend payloads

Detailed diagnostic information remains server-side where appropriate.

---

## 🔐 XSS Protection Review

Dashboard user-controlled values such as:

- event titles
- venue names
- decision labels
- task titles
- activity labels

are rendered as normal React text.

React escaping prevents user-entered HTML from being executed.

The Dashboard does not use user-controlled `dangerouslySetInnerHTML`.

---

# 🧠 AI Security & Privacy

The AI attendance-estimation feature uses event-level information only.

The AI service should not receive:

- passwords
- authentication tokens
- QR tokens
- participant email addresses
- individual registration identities
- health records

API credentials are stored as protected server-side secrets and must never be committed to GitHub.

---

# 🖼️ File & Image Storage

The system supports:

- profile pictures
- event cover images
- AI-generated event images

Application records store secure file references or URLs rather than raw image binaries or Base64 image data.

---

# 🌐 Live Demonstration

A deployed version of the ROSE Outreach & Demand Planning System is available for authorised university assessment and demonstration.

## Production Website

```text
https://rosereachplan.com
```

The custom domain is connected to the production ROSE application with HTTPS.

The original Base44-hosted application URL may remain available as a fallback deployment endpoint.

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

Production hosting credentials, Base44 workspace credentials, Supabase administration credentials, API secrets, and service-role keys are never provided to assessors.

---

# 🧭 Navigation & Information Architecture

ROSE uses role-oriented navigation grouped around system workflows.

Navigation groups include:

### Overview
- Dashboard

### Event Operations
- Events
- Attendance

### Outreach & Demand
- Outreach Tasks
- Outreach Reports
- Interest Records

### Planning & Decisions
- Estimates
- Decisions

### Analysis
- Research Summary

### Administration
- Settings
- User Management

Navigation groups that contain no authorised items are not rendered.

Residents receive a simplified community/account navigation structure.

---

## Breadcrumbs & Active Navigation

Detail routes maintain their parent navigation state.

Example:

```text
/events/123
```

keeps:

```text
Events
```

highlighted.

Contextual breadcrumbs are used where they improve wayfinding, for example:

```text
Events > H5N1 Vaccination
```

The active state uses more than colour alone and includes accessible `aria-current` information.

---

# 🎨 UX & Usability Improvements

## Form Usability

Major forms use:

- consistent required-field indicators
- optional field labels
- field-level validation
- human-readable validation messages
- first-error focus/scroll behaviour
- preserved user input after validation failure
- submission loading states
- double-submit prevention
- destructive-action confirmations
- unsaved-change warnings
- friendly recoverable error messages

Technical backend details are not exposed through validation errors.

---

## 📱 Mobile Responsiveness

Main pages have been reviewed for:

- desktop
- tablet
- mobile layouts

Improvements include:

- responsive page headers
- wrapping actions
- full-width mobile filters
- responsive cards
- mobile-safe dialogs
- internally scrollable long dialogs
- full-width mobile dialog actions
- long-text wrapping
- mobile-friendly control sizes

User Management and Research Summary use compact labelled rows on smaller screens instead of forcing wide tables.

---

## ♿ Accessibility

Accessibility improvements include:

- keyboard-accessible navigation
- visible focus indicators
- skip-to-content link
- labelled dialogs
- accessible filter names
- accessible icon-only actions
- correct table headers
- `aria-current` navigation state
- status text paired with icons rather than colour alone
- mobile drawer focus management
- Escape-to-close behaviour
- focus returned after dialogs/drawers close

---

## ⏳ Empty, Loading & Error States

ROSE uses shared UI states for data-driven pages.

### Empty

Examples:

```text
No events found.
No outreach reports yet.
No users found matching the current filters.
```

Role-authorised actions may be shown where appropriate.

### Loading

Skeleton components preserve page structure during loading.

The system avoids displaying temporary `0` values while real data is still loading.

### Error

Recoverable failures show safe user-friendly messages with Retry actions.

Permission failures are distinguished from temporary technical failures.

---

# 👥 User Management

Administrator User Management includes:

- Display Name
- Email
- Current Role
- Status
- Change Role

Large user lists are supported through:

- case-insensitive name/email search
- Role filter
- Status filter
- 20-user pagination
- total-result count
- responsive mobile presentation

Role changes remain protected by existing server-side Administrator checks and last-admin safeguards.

---

# 🚀 Source Code & Development

## Public Repository Notice

This GitHub repository contains the source code for the ROSE Outreach & Demand Planning System.

It is intended for:

- academic assessment
- source-code review
- contribution and commit-history review
- frontend development
- quality-assurance inspection
- architecture review
- implementation review

This public repository includes frontend and Base44 backend-function **source code**, but does **not** provide production workspace access, hosted functions deployment, Supabase credentials or direct access to the live database.

---

## ✅ Prerequisites

For source-code review and frontend development:

- **Node.js 20 or later**
- **npm**
- **Git**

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

## 2️⃣ Run the Frontend Locally

```bash
npm run dev
```

The frontend is normally available at:

```text
http://localhost:5173
```

This starts the frontend development server. Backend-dependent functionality requires an authorised Base44 app link and separately configured hosted services. A standalone clone does not recreate production authentication, functions or database.

The public repository does not contain:

- production Base44 application configuration
- production backend credentials
- database credentials
- Supabase service-role credentials
- API secrets
- authentication tokens

Therefore, backend-dependent functionality may not operate in a standalone public clone.

---

## 3️⃣ Build the Project

```bash
npm run build
```

Building the frontend does not deploy Base44 functions or recreate Supabase schema, RLS, RPC procedures or records.

The generated frontend build is stored in:

```text
dist/
```

A standalone build does not automatically connect to the ROSE production backend.

---

## 🧪 Development Checks

```bash
npm run lint
npm run typecheck
npm run preview
```

---

## 🛠️ Common Commands

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start frontend development server |
| `npm run build` | Build frontend |
| `npm run lint` | Run lint checks |
| `npm run typecheck` | Run JavaScript / TypeScript checks |
| `npm run preview` | Preview production frontend build |

---

# 🔐 Production Environment

The production ROSE application uses separately configured hosted services:

- Base44 authentication
- Base44 server-side functions
- Supabase PostgreSQL
- Supabase service credentials
- Perplexity API
- application email integration
- custom production domain
- protected server-side secrets

These credentials and configurations are intentionally **not included in this repository**.

Cloning the repository does not provide access to the live system or production database.

---

## 🔗 Base44 Configuration

Production application linking information is maintained outside Git.

For example:

```text
base44/.app.jsonc
```

is locally generated and excluded from the repository.

Public users are not provided access to the production Base44 project.

---

## 🗄️ Production Database Access

The repository does not contain:

- Supabase service-role keys
- database passwords
- Supabase management tokens
- authentication tokens
- private API keys

Production database operations are performed through authenticated server-side functions and protected server-side database procedures.

---

## 🔒 Environment Variables & Secrets

Real credentials must **never** be committed to GitHub.

Example placeholders:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
PERPLEXITY_API_KEY=your_perplexity_api_key
```

Security rules:

- ❌ Never commit `.env`
- ❌ Never commit API keys
- ❌ Never commit passwords
- ❌ Never commit Supabase service-role credentials
- ❌ Never commit authentication tokens
- ❌ Never expose server-side secrets in frontend code
- ✅ Keep production credentials outside Git
- ✅ Use placeholders in public documentation
- ✅ Rotate credentials immediately if accidental exposure occurs

---

# 🧪 Testing & Quality Assurance

## Functional Testing

These are functional review areas, **not** a claim that every operation was independently verified in production: event setup and validation; outreach tasks/reports; interest tracking; registration and waiting lists; QR/manual check-in; walk-ins; attendance summaries; forecasting; decisions; and user-role management.

---

## ✅ Confirmed Production Evidence — Resident Waiting-List Promotion

On **23 November 2026**, the **Sports health education** event had **5/5 registrations**, capacity **5** and **0 remaining places**. **Resident6** joined the waiting list at **position #1**. When one confirmed Resident cancelled, Resident6 was automatically promoted to **Registered** while the event remained at **5/5**. The promoted Resident received a confirmation email and gained **Show Check-in QR** access.

**Result:** The controlled one-waiter promotion scenario passed and is explained in the completed demonstration video.

**Scope:** This does not prove multi-waiter FIFO ordering, concurrent registration/cancellation load behaviour or physical camera QR scanning.

---

## ⚙️ Concurrency Testing Scope

The source implements server-side capacity and transactional registration controls. The documented production scenario above is **not** a concurrency stress test. Claims about multiple simultaneous registrations, cancellations and promotions require separately recorded results.

---

## 🎨 Usability Testing

UX evaluation topics include (coverage varies):

- navigation
- role-oriented information architecture
- form clarity
- field validation
- destructive-action safety
- unsaved changes
- responsive layout
- status visibility
- dashboard hierarchy
- mobile usability
- empty/loading/error states
- keyboard navigation

---

## ♿ Accessibility Testing

Accessibility review topics include (not a complete accessibility audit):

- keyboard-only navigation
- visible focus states
- mobile drawer focus
- dialog focus behaviour
- labels and accessible names
- status indicators
- responsive tables
- breadcrumbs
- skip navigation
- touch-target sizing

---

## 🔐 Security Testing

Security review topics include (not a claim that every adversarial test was performed):

- unauthenticated requests
- server-side role enforcement
- privilege-escalation attempts
- manipulated role/user IDs
- role-shaped Dashboard responses
- profile access control
- QR token misuse
- duplicate registration
- duplicate check-in
- waiting-list concurrency
- Researcher privacy restrictions
- admin-only response fields
- raw backend error disclosure
- missing-data integrity
- partial-data detection
- XSS-like user input
- protected backend operations

---

# 📱 Responsive Design

The system supports desktop and mobile workflows.

Mobile-focused functionality includes:

- event browsing
- registration and waiting list
- outreach reporting
- resident QR display
- coordinator QR scanning
- manual attendance fallback
- attendance management
- responsive filters
- responsive User Management
- responsive Research Summary
- accessible mobile navigation

QR decoding occurs locally in the browser without uploading camera frames to third-party QR-scanning services.

---

# 📈 Research & Analytics

Research Summary provides privacy-protected aggregate information including:

- Total Events
- Average Estimated Attendance
- Average Actual Attendance
- Capacity Utilisation
- Reporting Completeness
- Estimate vs Actual Attendance

Researcher access intentionally excludes participant-level information.

---

# 📁 Project Structure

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
│   │   ├── dashboard/
│   │   ├── events/
│   │   ├── forms/
│   │   ├── settings/
│   │   └── ui/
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

# 📌 Project Status

**December 2026 submission preparation:** Core ROSE functionality is available on the hosted production system. The **group demonstration video has been completed**.

## Implemented or Documented Features — Verification Varies

Project source and application cover events, outreach, reports, interest and demand, AI-supported estimates, decisions, Resident registration, waiting lists and email, QR and manual attendance, dashboards, research, account/role management, responsive UX and security controls. **Feature presence is not a claim of exhaustive end-to-end testing.**

## Verified Evidence and Remaining Work

The controlled **23 November 2026** one-waiter automatic-promotion workflow passed. Other historical tests, read-only interface observations, and planned QA are labelled separately. Further verification includes concurrent-user cases, physical QR scanning, metric reconciliation between dashboard/attendance/research views, Researcher filters, accessibility, and security regression tests.

The completed video and assessment evidence are included in the private Blackboard submission.

---

# 👨‍🏫 Assessment Access

University assessors receive system demo credentials **privately via Blackboard**, not through this public README. Hosting, API and database secrets are never included.

Assessment access information is supplied separately:

```text
Live Application URL
+
Demo Username
+
Demo Password
```

These credentials allow assessors to test the implemented production system.

Assessors do **not** require:

- Base44 workspace membership
- Supabase dashboard access
- GitHub write access
- production hosting credentials
- API credentials

The public GitHub repository supports:

- source-code inspection
- commit-history review
- contribution evidence
- architecture review
- implementation review

The production application supports functional demonstration and assessment.

---

# 🎓 Academic Context

This project was developed for:

**KV6014 — Computing Group Project**  
**Northumbria University — BSc (Hons) Computing**

The project demonstrates practical experience in:

- full-stack web application development
- relational database design
- transactional data processing
- concurrency control
- role-based access control
- server-side validation
- responsive UX design
- accessibility
- AI API integration
- QR-based attendance management
- privacy-aware analytics
- cybersecurity hardening
- software testing
- Agile team development
- production deployment

---

# 👥 Project Team

| Role | Team Member |
|---|---|
| 📋 Project Manager | **KWOK Chin Hei** |
| 🎨 UX Designer | **KWOK Tsz Wai** |
| 💻 Developer | **LAM Pui Ho** |
| 💻 Developer | **LAU Wai Kit** |
| 🎨 UX Designer | **LI Hing Kit** |
| 🔐 Cybersecurity Consultant | **NG Siu Lung** |

---

# 🗺️ Future Development

Possible future improvements include:

- 🔔 expanded automated notification and reminder workflows
- 🧠 improved AI forecasting using larger historical datasets
- 📈 advanced forecast-accuracy analytics
- 🧾 expanded administrator audit history
- 📱 enhanced low-connectivity support
- 📊 additional privacy-protected research analysis
- 📤 management report export
- 🌐 wider deployment for community organisations
- 🐳 isolated local backend and database development environment
- 📐 consolidation of capacity-risk formulas into a single formally documented operational definition

---

# 🙏 Acknowledgement

This project was developed as part of the **KV6014 Computing Group Project**.

ROSE combines event management, community outreach reporting, demand forecasting, AI-assisted decision support, capacity-aware registration, transactional waiting-list management, QR attendance, operational monitoring, and privacy-aware research analytics into a single prototype designed for resource-constrained community organisations.

---

# 📄 License

This repository is maintained for academic and educational purposes.
