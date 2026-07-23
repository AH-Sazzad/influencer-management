# Influencer Management System

A full-stack web application for managing influencers, automating reminder emails, and tracking subscription/trial dates.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Frontend | Next.js 14 + TypeScript + Tailwind CSS |
| Email | Nodemailer (SMTP / Mailtrap) |
| Scheduler | node-cron (configurable, default 8 PM daily) |
| Auth | JWT (Bearer tokens) |

---

## Features

- **Influencer Database** — CRUD with search/filter by name, subscription type, date range
- **Automated Reminders** — Emails sent at 21, 14, and 7 days before next payment/trial date
- **Smart Reset** — Reminder sequence resets automatically when the date is updated
- **Email Templates** — Create/edit templates with `{{name}}`, `{{date}}`, `{{subscription}}` placeholders
- **Designed HTML Emails** — Branded email template with gradient header, CTA button, and footer
- **Per-influencer Overrides** — Assign specific templates per reminder slot per influencer
- **Global Defaults** — Set a default template for each reminder slot (week3, week2, week1)
- **Internal Notifications** — Admin emails sent every time a reminder is dispatched
- **Notification Bell** — Real-time unread count with dropdown, clears when viewed
- **Email Tester** — Send test emails with live preview, influencer selector, placeholder rendering
- **Dynamic Scheduler** — Configure send time from the UI, apply without restart
- **Run Now Button** — Trigger the scheduler immediately from the Settings page
- **Configurable Admin Emails** — Set notification recipients from the Settings page
- **Notification Log** — Full audit trail of all reminder emails sent

---

## Local Setup

### Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ | https://nodejs.org |
| PostgreSQL | 14+ | https://www.postgresql.org/download |
| Git | any | https://git-scm.com |

> **Email testing:** [Mailtrap](https://mailtrap.io) free sandbox recommended — no real emails sent during development.

---

### Step 1 — Clone the project

```bash
git clone <your-repo-url>
cd influencer-management
```

---

### Step 2 — PostgreSQL setup

Make sure PostgreSQL is running. Find your service name and start it:

```cmd
# Find the service name (Windows)
sc query type= service | findstr -i postgres

# Start it (replace 18 with your version number)
net start postgresql-x64-18
```

Connect and create the database:

```cmd
# Connect (use your actual port — check postgresql.conf if unsure)
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -p 5432

# Inside psql:
CREATE DATABASE influencer_management;
\q
```

> **Note:** If your PostgreSQL is on a non-standard port (e.g. 5000), check:
> ```cmd
> type "C:\Program Files\PostgreSQL\18\data\postgresql.conf" | findstr port
> ```

---

### Step 3 — Backend setup

```bash
cd influencer-management/backend
npm install
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=5001

# PostgreSQL — adjust host/port/password to match your setup
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/influencer_management?schema=public"

# JWT — generate a secure random secret (run the command below)
JWT_SECRET=your_secret_here
JWT_EXPIRES_IN=7d

# Email — Mailtrap sandbox (get from mailtrap.io → My Sandbox → Integration → Node.js)
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_SECURE=false
SMTP_USER=your_mailtrap_user
SMTP_PASS=your_mailtrap_password

# Admin email notifications
ADMIN_NOTIFICATION_EMAILS=admin@example.com

# Frontend URL for CORS
FRONTEND_URL=http://localhost:3000
```

**Generate a JWT secret** (run this in any terminal):

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copy the output and paste it as `JWT_SECRET`.

---

### Step 4 — Run database migrations

```bash
# Inside influencer-management/backend

# Create tables from Prisma schema
npx prisma migrate dev --name init

# Seed default admin, settings, and email templates
npm run db:seed
```

Expected output:
```
✓ Default settings seeded
✓ Default admin created — email: admin@example.com / password: admin123
✓ Template seeded: "3-Week Reminder — Default"
✓ Template seeded: "2-Week Reminder — Default"
✓ Template seeded: "1-Week Reminder — Default"
🌱 Seeding complete
```

---

### Step 5 — Start the backend

```bash
# Inside influencer-management/backend
npm run dev
```

Expected output:
```
✓ PostgreSQL connected via Prisma
[Scheduler] Scheduled with cron: "0 20 * * *"
🚀 Server running on port 5001
```

Verify it's working: http://localhost:5001/api/health

---

### Step 6 — Frontend setup

Open a **new terminal**:

```bash
cd influencer-management/frontend
npm install
cp .env.local.example .env.local
```

`.env.local` should contain:
```env
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:3000

---

### Step 7 — First login

| Field | Value |
|-------|-------|
| Email | `admin@example.com` |
| Password | `admin123` |

> ⚠️ Change the password immediately — go to **Settings → Change Password**.

---

## Mailtrap Configuration

1. Sign up at https://mailtrap.io (free)
2. Go to **Email Testing → My Sandbox → Integration**
3. Select **Node.js** from the dropdown
4. Copy the `host`, `port`, `user`, and `pass` values into your `.env`

All outgoing emails are caught by Mailtrap — nothing reaches real inboxes. Check your Mailtrap inbox after running the email tester or triggering the scheduler.

---

## Useful Commands

### Backend

```bash
npm run dev          # Start with hot reload (nodemon)
npm start            # Start without hot reload
npm run db:migrate   # Run new migrations after schema changes
npm run db:generate  # Regenerate Prisma client
npm run db:studio    # Open Prisma Studio (visual DB browser)
npm run db:seed      # Re-seed default data
```

### Frontend

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run ESLint
```

---

## Scheduler

The cron job runs daily at a configurable time (default: **8:00 PM**). Configure it from **Settings → Email Scheduler** in the UI — changes apply immediately without restart.

Each run:
1. Finds active influencers with `nextPaymentDate` exactly 7, 14, or 21 days from today
2. Checks if that reminder was already sent for the current `scheduledForDate`
3. Resolves the template: per-influencer override → global slot default
4. Sends the reminder email (wrapped in branded HTML design)
5. Sends an internal notification to all configured admin emails
6. Logs the result to `notification_logs`

**Date change triggers a reset** — updating `nextPaymentDate` deletes all existing reminder logs and resets `scheduledForDate`. The full 3-email sequence starts fresh.

Trigger manually from **Settings → Run Scheduler Now**, or via API:
```
POST /api/notifications/trigger-scheduler
Authorization: Bearer <token>
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Initial setup (first admin only) |
| POST | `/api/auth/login` | — | Login, receive JWT |
| GET | `/api/auth/me` | ✓ | Current admin profile |
| PUT | `/api/auth/change-password` | ✓ | Change password |
| GET | `/api/influencers` | ✓ | List with search, filter, pagination |
| POST | `/api/influencers` | ✓ | Create influencer |
| GET | `/api/influencers/stats/summary` | ✓ | Dashboard stats |
| GET | `/api/influencers/:id` | ✓ | Get single influencer |
| PUT | `/api/influencers/:id` | ✓ | Update influencer |
| DELETE | `/api/influencers/:id` | ✓ | Delete influencer |
| GET | `/api/templates` | ✓ | List templates |
| POST | `/api/templates` | ✓ | Create template |
| GET | `/api/templates/defaults` | ✓ | Get default templates by slot |
| GET | `/api/templates/:id` | ✓ | Get template |
| PUT | `/api/templates/:id` | ✓ | Update template |
| DELETE | `/api/templates/:id` | ✓ | Delete template |
| GET | `/api/settings` | ✓ | Get all settings |
| PUT | `/api/settings` | ✓ | Update settings |
| GET | `/api/notifications` | ✓ | List notification logs |
| GET | `/api/notifications/count` | ✓ | Unread notification count |
| POST | `/api/notifications/mark-read` | ✓ | Mark notifications as read |
| POST | `/api/notifications/trigger-scheduler` | ✓ | Run scheduler now |
| POST | `/api/notifications/test-email` | ✓ | Send test email |

---

## Database Schema

```
admins
  id, name, email, password, role, createdAt, updatedAt

influencers
  id, fullName, email, subscriptionType, nextPaymentDate,
  scheduledForDate, notes, isActive,
  week3TemplateId, week2TemplateId, week1TemplateId,
  createdById, createdAt, updatedAt

email_templates
  id, name, subject, body, isDefault, reminderSlot,
  createdById, createdAt, updatedAt

reminder_logs
  id, influencerId, reminderType, sentAt, sentForDate, templateId

notification_logs
  id, influencerId, influencerName, influencerEmail,
  reminderType, triggeredAt, notifiedEmails[], status, error, createdAt

settings
  id, key, value (JSON), description, createdAt, updatedAt
```

---

## Project Structure

```
influencer-management/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Database schema
│   │   └── seed.js              # Default data seeder
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js            # Prisma client singleton
│   │   │   └── mailer.js        # Nodemailer + HTML wrapper
│   │   ├── controllers/         # Route handlers
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT protect middleware
│   │   │   └── errorHandler.js  # Global error handler
│   │   ├── routes/              # Express routers
│   │   ├── scheduler/
│   │   │   ├── index.js         # node-cron setup (dynamic)
│   │   │   └── reminderService.js # Core scheduling logic
│   │   └── utils/
│   │       ├── emailDesign.js   # Branded HTML email template
│   │       └── templateRenderer.js # Placeholder replacer
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── dashboard/
    │   │   │   ├── page.tsx           # Dashboard / stats
    │   │   │   ├── influencers/       # List, view, create, edit
    │   │   │   ├── templates/         # Template manager
    │   │   │   ├── notifications/     # Notification log
    │   │   │   ├── email-tester/      # SMTP tester
    │   │   │   └── settings/          # Scheduler + password
    │   │   ├── login/
    │   │   └── layout.tsx
    │   ├── components/
    │   │   ├── Layout.tsx             # Sidebar + notification bell
    │   │   ├── ConfirmDialog.tsx
    │   │   ├── Pagination.tsx
    │   │   ├── ReminderBadge.tsx
    │   │   └── SubscriptionBadge.tsx
    │   └── lib/
    │       ├── axios.ts               # API client + interceptors
    │       ├── auth.ts                # JWT helpers
    │       └── types.ts               # TypeScript interfaces
    ├── .env.local.example
    └── package.json
```

---

## Troubleshooting

**`Can't reach database server at localhost:5432`**
- PostgreSQL service isn't running. Start it: `net start postgresql-x64-18`
- Check the actual port: `type "C:\Program Files\PostgreSQL\18\data\postgresql.conf" | findstr port`

**`password authentication failed for user "postgres"`**
- Edit `pg_hba.conf`, change `scram-sha-256` to `trust`, restart service, set password, revert.

**`Template ID(s) not found`**
- The template dropdown was submitting names instead of IDs. Make sure you're on the latest frontend code.

**`Invalid reference — related record not found`**
- Your JWT token references an old admin ID after re-seeding. Log out and log back in.

**Emails not arriving in Mailtrap**
- Verify `SMTP_HOST=sandbox.smtp.mailtrap.io`, `SMTP_PORT=2525`
- Use the Email Tester page to send a test and check the result banner for error details.

**Scheduler not sending emails**
- Check that `schedulerEnabled` is `true` in Settings
- Make sure influencers have `nextPaymentDate` exactly 7, 14, or 21 days from today
- Use **Run Scheduler Now** to trigger immediately and check the result
