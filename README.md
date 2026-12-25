
# SponsorPath 🏅

### Connecting Athletes with the Right Sponsors

SponsorPath is a sports sponsorship marketplace designed to connect athletes seeking financial support with sponsors, companies, and organizations looking to invest in sporting talent.

The platform provides a centralized space for discovering sponsorship opportunities, managing applications, and building connections between athletes and sponsors.

## 🚀 Project Overview

Athletes often struggle to find sponsorship opportunities, while companies face challenges discovering talented athletes who align with their sponsorship interests.

SponsorPath aims to bridge this gap through a centralized, role-based platform.

### For Athletes
- Create and manage athlete profiles.
- Browse sponsorship opportunities.
- Search opportunities by sport and location.
- Apply for relevant sponsorships.
- Track applications and sponsorship offers.

### For Sponsors
- Create company profiles.
- Publish sponsorship opportunities.
- Discover verified athletes.
- Review applications.
- Send sponsorship offers.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack React framework |
| React 19 | User interface |
| TypeScript | Type safety |
| Tailwind CSS 4 | Responsive styling |
| Supabase | Backend and database |
| PostgreSQL | Relational database |
| Supabase Auth | Authentication |
| Git & GitHub | Version control |

## ✨ Implemented Features

### 1. Authentication
- Athlete and sponsor registration.
- Email and password login.
- Supabase authentication.
- Protected routes.
- Logout functionality.
- Role-based access control.

### 2. Role-Based Onboarding
- Separate athlete onboarding.
- Separate sponsor onboarding.
- Athlete-specific profile information.
- Company profile information.
- Existing profile detection.

### 3. Dashboard
- Personalized user dashboard.
- Account information.
- Role-specific profile details.
- Onboarding navigation.
- Logout functionality.

### 4. Shared Navigation
- Role-based navigation for athletes and sponsors.
- Responsive desktop navigation.
- Mobile navigation menu.
- Shared application layout.

### 5. Athlete Opportunity Marketplace
- Browse open sponsorship opportunities.
- Search opportunities by title.
- Filter by sport.
- Filter by location.
- View sponsorship budgets.
- View sponsor company information.
- Display existing application status where available.

## 🗺️ Development Roadmap

| Phase | Features | Status |
|---|---|---|
| Phase 1 | Project setup, authentication and onboarding | Completed |
| Phase 2 | Shared navigation and opportunity browsing | Completed |
| Phase 3 | Opportunity details and athlete applications | In Progress |
| Phase 4 | Sponsor opportunity management | Planned |
| Phase 5 | Athlete discovery and profiles | Planned |
| Phase 6 | Application management and sponsorship offers | Planned |
| Phase 7 | Profile editing and dashboard improvements | Planned |
| Phase 8 | Security testing and optimization | Planned |

## 🗄️ Database Structure

SponsorPath uses Supabase PostgreSQL with six primary tables.

| Table | Purpose |
|---|---|
| `profiles` | Common user information and account roles |
| `athlete_profiles` | Athlete-specific information |
| `sponsor_profiles` | Sponsor and company information |
| `sponsorship_opportunities` | Opportunities published by sponsors |
| `opportunity_applications` | Applications submitted by athletes |
| `sponsorship_offers` | Offers between athletes and sponsors |

### Database Features
- UUID-based user identification.
- Foreign key relationships.
- Row Level Security (RLS).
- Role-based data access.
- Duplicate application prevention.
- Application and offer status constraints.
- Automatic profile creation through a Supabase Auth signup trigger.

### Supported Statuses

**Athlete verification:** Unverified, Pending, Verified

**Opportunity:** Open, Closed

**Application:** Pending, Accepted, Rejected, Withdrawn

**Sponsorship offer:** Pending, Accepted, Rejected, Withdrawn

**Supported currencies:** INR and USD, with INR as the default.

## 📂 Project Structure

```text
sponsorpath/
├── app/
│   ├── login/
│   ├── signup/
│   ├── dashboard/
│   ├── onboarding/
│   │   ├── athlete/
│   │   └── sponsor/
│   ├── marketplace/
│   │   └── opportunities/
│   ├── test_connection/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── SponsorPathLogo.tsx
│   ├── AppNav.tsx
│   ├── AppShell.tsx
│   ├── MarketplaceFilters.tsx
│   └── StatusBadge.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   ├── auth.ts
│   ├── format.ts
│   ├── navigation.ts
│   ├── types.ts
│   └── validation.ts
├── proxy.ts
├── next.config.ts
├── package.json
└── README.md
```

*The project structure will expand as new features are implemented.*

## ⚙️ Getting Started

### Prerequisites
- Node.js
- npm
- Git
- Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/dharinir-dev/sponsorpath.git
```

### 2. Navigate to the Project

```bash
cd sponsorpath
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root.

Add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Never commit `.env.local` or expose secret/service-role keys.

### 5. Start the Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## 🧪 Code Quality Checks

Run these commands before committing changes:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## 🔐 Security

SponsorPath follows security practices including:

- Supabase Row Level Security.
- Server-side authentication checks.
- Role-based route protection.
- Server-side input validation.
- Environment-based configuration.
- No service-role key exposure in client code.

## 🎯 Future Vision

The long-term goal is to create a trusted sports sponsorship ecosystem where athletes can access meaningful financial opportunities and sponsors can discover, support, and collaborate with emerging sporting talent.

Potential future improvements:

- Athlete verification workflow.
- Advanced athlete discovery.
- AI-powered sponsorship recommendations.
- Sponsorship agreement management.
- Notifications and application updates.
- Sponsor and athlete analytics.
- Payment integration.

## 👩‍💻 Developer

**Dharini R**

B.Tech – Artificial Intelligence and Data Science

Interested in AI, full-stack development, and building technology-driven solutions.

## 📄 License

This project is currently under development. Licensing details will be added before public release.
