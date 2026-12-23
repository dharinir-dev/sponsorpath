
# SponsorPath

### Connecting Athletes with the Right Sponsors

SponsorPath is a sports sponsorship platform designed to bridge the gap between talented athletes seeking financial support and sponsors looking to invest in sporting talent.

Our goal is to make sports sponsorship more accessible, transparent, and easier to manage through a centralized digital platform.

## 🚀 Project Overview

Many talented athletes struggle to find sponsors because of limited visibility, lack of networking opportunities, and difficulty connecting with potential supporters.

SponsorPath aims to solve this problem by providing separate experiences for athletes and sponsors.

- **Athletes:** Create profiles, showcase their sporting journey, and connect with potential sponsors.
- **Sponsors:** Discover athletes, explore their profiles, and identify suitable sponsorship opportunities.

## ✨ Features

### Implemented

- Athlete and sponsor registration.
- Secure login and logout using Supabase Authentication.
- Role-based user accounts.
- Separate athlete and sponsor onboarding.
- User profile management and dashboard.
- Protected dashboard and onboarding routes.
- Supabase database integration.
- Responsive landing page.
- Shared SponsorPath branding and navigation.

### Planned Features

- Athlete discovery and search.
- Sponsor discovery and search.
- Sport, location, and experience-based filters.
- Sponsorship opportunity creation.
- Athlete applications for sponsorships.
- Direct sponsorship offers.
- Application and offer status tracking.
- Athlete achievements and portfolio.
- Sponsor and athlete communication.
- Notifications and profile verification.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Frontend and application framework |
| React | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling |
| Supabase | Database and authentication |
| PostgreSQL | Relational database |
| Git & GitHub | Version control |

## 📁 Project Structure

```text
sponsorpath/
│
├── app/
│   ├── dashboard/
│   │   ├── actions.ts
│   │   ├── loading.tsx
│   │   └── page.tsx
│   │
│   ├── login/
│   │   └── page.tsx
│   │
│   ├── signup/
│   │   └── page.tsx
│   │
│   ├── onboarding/
│   │   ├── athlete/
│   │   │   ├── AthleteOnboardingForm.tsx
│   │   │   └── page.tsx
│   │   └── sponsor/
│   │       ├── SponsorOnboardingForm.tsx
│   │       └── page.tsx
│   │
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   └── SponsorPathLogo.tsx
│
├── lib/
│   └── supabase/
│       ├── client.ts
│       └── server.ts
│
├── proxy.ts
├── package.json
└── README.md
```

## ⚙️ Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/dharinir-dev/sponsorpath.git
```

### 2. Navigate to the project

```bash
cd sponsorpath
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the project root.

Add your Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Never commit your actual environment variables or secret keys to GitHub.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🗄️ Database

SponsorPath uses Supabase PostgreSQL.

Current database tables:

- `profiles` – Stores common user information and account roles.
- `athlete_profiles` – Stores athlete-specific information.
- `sponsor_profiles` – Stores sponsor-specific information.

Row Level Security (RLS) is used to protect user data.

## 🔐 Authentication

Supabase Authentication handles:

- User registration.
- Email and password login.
- Session management.
- Logout.
- Protected application routes.

SponsorPath supports two account types:

1. Athlete
2. Sponsor

## 🎯 Project Vision

To create a trusted digital ecosystem where athletes can gain visibility, find sponsorship opportunities, and grow their sporting careers while sponsors can discover promising talent and support sports development.

## 👩‍💻 Developer

**Dharini R**

B.Tech – Artificial Intelligence and Data Science

GitHub: [@dharinir-dev](https://github.com/dharinir-dev)

## 📌 Project Status

**Currently in development.**

Authentication, role-based dashboards, and onboarding foundations are implemented. The athlete–sponsor marketplace and sponsorship management workflows are planned for upcoming development phases.

---

⭐ If you find this project interesting, consider giving the repository a star!
