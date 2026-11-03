**# 🌹 ROSE Outreach & Demand Planning System**



**\*\*Northumbria University — BSc (Hons) Computing\*\***  

**\*\*Module: KV6014 Computing Group Project\*\***  

**\*\*Academic Year: 2026–27\*\***



ROSE Outreach & Demand Planning System is a web-based event outreach, demand planning and attendance management platform designed for community organisations operating with limited staff, equipment, time and service capacity.



The system helps coordinators understand how outreach activity influences event demand, compare expected attendance with available capacity, manage participant registration and attendance, and review event outcomes for future planning.



\---



**# 📌 Project Overview**



Community outreach organisations often need to promote events while working with limited service capacity.



Too little promotion may result in:



\- low attendance

\- under-utilised staff

\- unused equipment

\- wasted service capacity



Too much promotion may result in:



\- attendance exceeding capacity

\- longer waiting times

\- unmet demand

\- pressure on limited resources



The ROSE system supports the complete planning cycle:



**\*\*Outreach → Demand → Capacity → Decision → Attendance → Evaluation\*\***



The platform combines outreach reporting, community interest, attendance forecasting, event registration, QR check-in and post-event analysis into one system.



\---



**# ✨ Main Features**



\- 📅 **\*\*Event Management\*\***  

  Coordinators and administrators can create, edit and manage community events including category, district, venue type, venue name, capacity and event images.



\- 🖼️ **\*\*Event Media\*\***  

  Event cover images can be uploaded or generated using AI and displayed on event cards and event detail pages.



\- 📋 **\*\*Outreach Task Management\*\***  

  Coordinators can assign outreach activities to Community Leaders and monitor task status and due dates.



\- 📝 **\*\*Outreach Reporting\*\***  

  Community Leaders can submit and edit reports containing outreach channel, activity date, estimated reach and reported responses.



\- ☎️ **\*\*Assisted Reporting\*\***  

  Coordinators can record outreach information received through phone, paper or assisted-entry workflows.



\- 👍 **\*\*Interest Records\*\***  

  Community interest can be recorded separately from promotional reach so that demand is not confused with exposure.



\- 📊 **\*\*Demand Dashboard\*\***  

  Coordinators can monitor service capacity, active interest, missing reports, reporting completeness and capacity risk.



\- 🤖 **\*\*AI Attendance Estimates\*\***  

  The system uses historical event information to generate AI-assisted Low, Base and High attendance estimates.



\- 📈 **\*\*Historical Event Comparison\*\***  

  AI estimates can reference similar previous events using event category, title, district, venue type, capacity and actual attendance.



\- 🧠 **\*\*Explainable Estimates\*\***  

  AI-generated estimates include confidence information, reasoning and the historical events used as supporting evidence.



\- 🚩 **\*\*Coordinator Decisions\*\***  

  Coordinators can record decisions such as:

  - Continue Outreach

  - Increase Outreach

  - Reduce Outreach

  - Pause Outreach

  - Review Later



\- 👥 **\*\*Resident Accounts\*\***  

  Residents can browse available events, view event information and register for community activities.



\- 🎟️ **\*\*Event Registration\*\***  

  The system tracks registered participants, available capacity and remaining places.



\- 🔳 **\*\*Secure QR Check-in\*\***  

  Registered residents receive a QR code that can be presented at the event for attendance check-in.



\- 📱 **\*\*Cross-Browser QR Scanner\*\***  

  QR scanning supports modern mobile browsers with a local decoding fallback for devices where native browser QR detection is unavailable.



\- ✋ **\*\*Manual Check-in\*\***  

  Coordinators and administrators can manually check in registered participants when QR scanning is unavailable.



\- 🚶 **\*\*Walk-in Management\*\***  

  Unregistered attendees can be recorded separately as walk-ins without incorrectly treating them as pre-registered participants.



\- 📊 **\*\*Attendance Management\*\***  

  The system records:

  - Registered

  - QR Checked In

  - Manual Checked In

  - No-shows

  - Walk-ins

  - Total Arrivals

  - People Served

  - Unmet Demand

  - Capacity Utilisation



\- 📉 **\*\*Estimate vs Actual Analysis\*\***  

  Actual attendance can be compared against estimated attendance to measure forecasting performance.



\- 🔬 **\*\*Research Summary\*\***  

  Researchers can access privacy-protected aggregate information for attendance, capacity utilisation, reporting completeness and estimate accuracy.



\- 👤 **\*\*Profile Management\*\***  

  Users can manage their display name, profile picture and optional gender information.



\- 🛡️ **\*\*Role-Based Access Control\*\***  

  The system supports different access levels for:

  - Administrator

  - Coordinator

  - Community Leader

  - Resident

  - Researcher



\---



**# 👥 User Roles**



\| Role | Main Responsibilities |

\|---|---|

\| 🛡️ Administrator | Manage users, roles, system data and administrative functions |

\| 📋 Coordinator | Create events, assign outreach tasks, monitor demand, manage attendance and record decisions |

\| 🤝 Community Leader | View assigned outreach tasks and submit outreach reports |

\| 👤 Resident | Browse events, register, manage registrations and present QR code for attendance |

\| 📊 Researcher | View privacy-protected aggregate event and attendance information |



\---



**# 🔄 System Workflow**



The main operational workflow is:



\`\`\`text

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

Monitor Demand and Capacity

      ↓

Generate Attendance Estimate

      ↓

Coordinator Makes Outreach Decision

      ↓

Residents Register for Event

      ↓

QR / Manual Check-in + Walk-ins

      ↓

Record Attendance Outcome

      ↓

Compare Estimate vs Actual

      ↓

Research and Performance Analysis

\`\`\`



\---



**# 🤖 AI Attendance Estimation**



The AI Attendance Estimate feature provides decision support for future events.



For a selected event, the system can compare historical events using information such as:



\- Event title

\- Event category

\- District

\- Venue type

\- Capacity

\- Previous actual attendance



The system then generates:



\- **\*\*Low Estimate\*\***

\- **\*\*Base Estimate\*\***

\- **\*\*High Estimate\*\***

\- **\*\*Confidence Level\*\***

\- **\*\*Capacity Risk\*\***

\- **\*\*Reasoning Summary\*\***

\- **\*\*Similar Historical Events Used\*\***



AI estimates are advisory only.



Final operational decisions remain under the control of the Coordinator.



\---



**# 🔳 QR Attendance System**



When a Resident registers for an event, the system generates a secure QR check-in token.



The QR workflow is:



\`\`\`text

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

\`\`\`



Security protections include:



\- random high-entropy QR tokens

\- only token hashes stored in the database

\- duplicate check-in prevention

\- cancelled registration rejection

\- staff role validation

\- check-in timestamp

\- authenticated staff attribution

\- manual check-in fallback



The QR code does not contain personal information such as email addresses or database IDs.



\---



**# 📊 Attendance Calculation**



Attendance is derived using the following logic:



\`\`\`text

Total Checked In

\= QR Checked In + Manual Checked In



No-show

\= Registered - Total Checked In



Total Arrivals

\= Total Checked In + Walk-ins



Capacity Utilisation

\= Total Arrivals / Event Capacity × 100



Difference

\= Actual Attendance - Base Estimate

\`\`\`



Attendance totals are validated server-side rather than trusting values supplied by the browser.



\---



**# 🧱 Technology Stack**



\| Area | Technology |

\|---|---|

\| ⚛️ Frontend | React |

\| ⚡ Build Tool | Vite |

\| 🎨 Styling | Tailwind CSS |

\| 🧩 UI Components | Radix UI / reusable React components |

\| 🧭 Routing | React Router |

\| 💻 Frontend Language | JavaScript / TypeScript |

\| ⚙️ Backend Logic | Server-side JavaScript / TypeScript functions |

\| 🗄️ Database | Supabase PostgreSQL |

\| 🔐 Database Security | Row Level Security and database constraints |

\| 🤖 AI | Perplexity API |

\| 🔳 QR Decoding | Browser camera APIs + local JavaScript QR decoder |

\| 📊 Charts | Recharts |

\| ✅ Validation | Zod / server-side validation |

\| 🔧 Version Control | Git and GitHub |



\---



**# 🗄️ Main Database Areas**



The system stores application data across several related areas, including:



\- Events

\- User Profiles

\- Outreach Tasks

\- Outreach Reports

\- Interest Records

\- Attendance Estimates

\- AI Estimate Snapshots

\- Outreach Decisions

\- Event Registrations

\- Walk-in Records

\- Attendance Outcomes



Supabase PostgreSQL is used as the primary relational application database.



\---



**# 🔐 Security Design**



The system follows a defence-in-depth approach.



Key security measures include:



\- 🔑 authenticated user sessions

\- 🛡️ Role-Based Access Control

\- 🧱 server-side permission checks

\- 🗄️ database Row Level Security

\- ✅ server-side input validation

\- 🔳 hashed QR tokens

\- 🚫 duplicate registration and check-in protection

\- 🗑️ soft deletion for selected operational records

\- 📜 audit/history preservation

\- 🔒 protected API credentials

\- 👤 minimal personal data collection

\- 📊 aggregate-only Researcher access



Sensitive authorization decisions are performed on the server rather than trusting role or identity information supplied by the browser.



\---



**# 🧠 AI Security and Privacy**



The AI attendance estimation feature uses event-level information only.



The AI service should not receive:



\- passwords

\- authentication tokens

\- QR tokens

\- participant email addresses

\- individual registration identities

\- health records



API credentials are stored as server-side secrets and must never be committed to GitHub.



\---



**# 🖼️ File and Image Storage**



The system supports:



\- profile pictures

\- event cover images

\- AI-generated event images



Only secure file references or URLs should be stored in application records.



Raw binary files or Base64 image data should not be stored directly inside normal database rows.



\---



# 🚀 Local Development

## ✅ Prerequisites

Recommended development environment:

- Node.js 20 or later
- npm
- Git
- Deno
- Base44 CLI
- Authorised access to the configured application and backend services

Install the Base44 CLI:

```bash
npm install -g base44@latest
```

Deno is required because the local backend runtime uses it.

---

## 🛠️ Installation

Clone the repository:

```bash
git clone https://github.com/waikit777/rose-system.git
cd rose-system
```

Install dependencies:

```bash
npm install
```

---

## 🔗 Link the Local Project

Each fresh clone must be linked to the existing application before the complete local environment can run.

Authenticate:

```bash
base44 login
```

Then link the local repository:

```bash
base44 link
```

The link process creates:

```text
base44/.app.jsonc
```

This file stores the local application link/reference and is intentionally excluded from Git.

---

## ▶️ Run the Full Application Locally

Start the local backend and frontend together:

```bash
base44 dev
```

Open the frontend URL shown in the terminal, normally:

```text
http://localhost:5173
```

> **Important:** For full-system testing, do not normally run `npm run dev` by itself.

Running:

```bash
npm run dev
```

starts the Vite frontend only. Without the Base44 local backend/proxy, backend API requests may fail.

`base44 dev` is therefore the recommended command for complete local development.

The application should also have been published at least once so that the local development environment can load the required hosted application settings.

---

## 🌐 Frontend with Hosted Backend

To work on the frontend locally while connecting to the deployed backend:

```bash
base44 dev --remote
```

> ⚠️ **Warning:** This mode may read from or write to live production data. Use it carefully.

---

## 🧪 Local Backend Behaviour

When using:

```bash
base44 dev
```

local entities, functions and authentication run through the local development environment.

Some local entity data may be temporary and can be reset when the development server restarts. Certain hosted integrations may still be forwarded to the deployed application depending on the configured environment.

---

## 🏗️ Build the Project

```bash
npm run build
```

---

## 🧹 Run Lint Checks

```bash
npm run lint
```

---

## 🔎 Type Check

```bash
npm run typecheck
```

---

## 👀 Preview the Production Build

```bash
npm run preview
```

---

# 🔒 Environment Variables**



Real credentials must **\*\*never\*\*** be committed to GitHub.



Environment-specific secrets may include:



\`\`\`env

SUPABASE_URL=your_supabase_url

SUPABASE_KEY=your_supabase_key



PERPLEXITY_API_KEY=your_perplexity_api_key

\`\`\`



Actual environment variable names may depend on the deployment configuration.



Important security rules:



\- ❌ Never commit \`.env\`

\- ❌ Never commit API keys

\- ❌ Never commit service-role credentials

\- ❌ Never expose server-side secrets in frontend code

\- ✅ Use placeholder values in example configuration files

\- ✅ Rotate any secret immediately if it is accidentally committed



\---



**# 🧪 Testing and Quality Assurance**



The system is tested across several areas.



**### 💻 Functional Testing**



Examples include:



\- event creation

\- capacity validation

\- outreach task assignment

\- outreach reporting

\- event registration

\- QR check-in

\- manual check-in

\- walk-ins

\- attendance calculation

\- AI estimate validation



**### 🎨 Usability Testing**



UX testing focuses on:



\- navigation

\- form clarity

\- responsive layout

\- status visibility

\- dashboard hierarchy

\- error feedback

\- mobile usability



**### 🔐 Security Testing**



Security testing includes:



\- unauthenticated access

\- role-based permission enforcement

\- privilege escalation attempts

\- profile access control

\- QR token misuse

\- duplicate check-in

\- Researcher privacy restrictions

\- manipulated client requests



\---



**# 📱 Responsive Design**



The system is designed to support both desktop and mobile workflows.



Mobile-focused features include:



\- responsive event browsing

\- mobile outreach reporting

\- resident QR display

\- coordinator QR scanning

\- manual code fallback

\- mobile attendance management



QR decoding is performed locally in the browser without uploading camera frames to third-party scanning services.



\---



**# 📈 Research and Analytics**



The Research Summary provides aggregate information including:



\- Total Events

\- Average Estimated Attendance

\- Average Actual Attendance

\- Capacity Utilisation

\- Reporting Completeness

\- Estimated vs Actual Attendance



Researcher access is intentionally restricted from participant-level information.



\---



**# 📁 Project Structure**



A simplified project structure is:



\`\`\`text

rose-system/

│

├── src/                    # Frontend application

│   ├── components/         # Reusable UI components

│   ├── pages/              # Application pages

│   ├── lib/                # Shared frontend logic

│   └── ...

│

├── base44/

│   ├── functions/          # Server-side application functions

│   ├── shared/             # Shared backend utilities

│   ├── entities/           # Backend entity definitions

│   └── connectors/         # External service integrations

│

├── package.json

├── package-lock.json

├── vite.config.js

├── tailwind.config.js

├── eslint.config.js

└── README.md

\`\`\`



\> The project structure may continue to evolve during final testing and deployment preparation.



\---



**# 📌 Project Status**



**\*\*Current Status: Major prototype functionality implemented\*\***



Completed areas include:



\- ✅ Event management

\- ✅ Outreach task assignment

\- ✅ Outreach reporting

\- ✅ Interest tracking

\- ✅ Demand monitoring

\- ✅ Attendance estimates

\- ✅ AI historical attendance estimates

\- ✅ Coordinator decisions

\- ✅ Resident registration

\- ✅ QR attendance check-in

\- ✅ Manual check-in

\- ✅ Walk-in handling

\- ✅ Attendance summary

\- ✅ Research summary

\- ✅ User profile management

\- ✅ Role-based access control



Remaining work focuses primarily on:



\- 🧪 Final regression testing

\- 🐞 Bug fixing

\- 📱 Mobile verification

\- 🔐 Security review

\- 📊 Demo data preparation

\- 📄 Documentation

\- 🎥 Final demonstration preparation



\---



**# 🎓 Academic Context**



This project is developed for:



**\*\*KV6014 — Computing Group Project\*\***  

**\*\*Northumbria University — BSc (Hons) Computing\*\***



The project demonstrates practical experience in:



\- full-stack web application development

\- relational database design

\- role-based access control

\- server-side validation

\- responsive UX design

\- AI API integration

\- QR-based attendance management

\- privacy-aware analytics

\- software testing

\- Agile team development

\- cybersecurity risk management



\---



**# 👥 Project Team**



\| Role | Team Member |

\|---|---|

\| 📋 Project Manager | KWOK Chin Hei |

\| 🎨 UX Designer | KWOK Tsz Wai |

\| 💻 Developer | LAM Pui Ho |

\| 💻 Developer | LAU Wai Kit |

\| 🎨 UX Designer | LI Hing Kit |

\| 🔐 Cybersecurity Consultant | NG Siu Lung |



\---



**# 🗺️ Future Development**



Possible future improvements include:



\- 🔔 automated notifications and reminders

\- 🧠 improved AI forecasting using larger historical datasets

\- 📈 advanced forecast accuracy analytics

\- 🧾 expanded audit history

\- 📱 enhanced mobile and low-connectivity support

\- 📊 additional privacy-protected research reports

\- 🌐 wider deployment for community organisations



\---



**# 🙏 Acknowledgement**



This project was developed as part of the KV6014 Computing Group Project.



The system combines event management, community outreach reporting, demand forecasting, attendance monitoring, AI-assisted decision support and privacy-aware research analytics into a single prototype designed for resource-constrained community organisations.



\---



**# 📄 License**



This repository is maintained for academic and educational purposes.