# SponsorPath

### Connecting Athletes with Sponsorship Opportunities

SponsorPath is a two-sided sports sponsorship marketplace that connects athletes seeking financial support with sponsors looking to discover and support sporting talent.

## 🚀 Features

### 🏃 Athlete
- Athlete registration and authentication.
- Create and manage athlete profiles.
- Browse open sponsorship opportunities.
- Search and filter opportunities by title, sport, and location.
- Apply for sponsorship opportunities.
- Track and withdraw pending applications.
- Receive sponsorship offers from sponsors.
- Accept or reject sponsorship offers.
- Notification center with unread tracking.
- Dashboard analytics for applications and offers.

### 🏢 Sponsor
- Sponsor registration and authentication.
- Create and manage company profiles.
- Create, edit, close, reopen, and delete sponsorship opportunities.
- Discover verified athlete profiles.
- Search and filter athletes.
- Send direct sponsorship offers.
- Review athlete applications.
- Accept or reject applications.
- Withdraw pending sponsorship offers.
- Notification center.
- Dashboard analytics for opportunities, applications, and offers.

### 🔐 Security
- Role-based access control.
- Supabase authentication and session management.
- PostgreSQL Row Level Security (RLS).
- Server-side validation and authorization.
- Restricted database column permissions.
- Secure notification handling through database RPC.
- Protected server actions.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack framework |
| React 19 | User interface |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| Supabase Auth | Authentication |
| PostgreSQL | Database |
| Next.js Server Actions | Backend operations |
| Vercel | Deployment |
| Git & GitHub | Version control |

## 📁 Project Structure

```text
sponsorpath/
├── app/
│   ├── login/
│   ├── signup/
│   ├── dashboard/
│   ├── applications/
│   ├── athletes/
│   ├── athlete/
│   │   └── offers/
│   ├── marketplace/
│   │   └── opportunities/
│   ├── notifications/
│   ├── offers/
│   ├── profile/
│   ├── sponsor/
│   │   ├── applications/
│   │   ├── opportunities/
│   │   └── profile/
│   └── onboarding/
├── components/
│   ├── AppNav.tsx
│   ├── AppShell.tsx
│   ├── SponsorPathLogo.tsx
│   ├── StatusBadge.tsx
│   ├── DashboardAnalytics.tsx
│   └── NotificationCenter.tsx
├── lib/
│   ├── supabase/
│   ├── analytics.ts
│   ├── auth.ts
│   ├── format.ts
│   ├── navigation.ts
│   ├── notifications.ts
│   ├── types.ts
│   └── validation.ts
├── supabase/
│   └── migrations/
├── proxy.ts

