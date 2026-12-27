
# SponsorPath 🏆

**Connecting Athletes with Sponsors. Building Opportunities.**

SponsorPath is a sports sponsorship marketplace that connects athletes seeking financial support with sponsors looking to invest in sporting talent. Athletes can discover sponsorship opportunities and apply, while sponsors can discover athletes, publish opportunities, and send sponsorship offers.

## ✨ Features

### 🏃 Athlete Features
- Athlete registration and login
- Athlete profile creation and management
- Browse available sponsorship opportunities
- Search and filter opportunities
- Apply for sponsorship opportunities
- Track application status
- Receive and respond to sponsorship offers
- View notifications and dashboard analytics

### 🏢 Sponsor Features
- Sponsor registration and login
- Company profile creation and management
- Create, edit, and manage sponsorship opportunities
- Browse verified athlete profiles
- Send sponsorship offers directly to athletes
- Review and manage athlete applications
- Track sponsorship activities through dashboard analytics
- View notifications

### 🔔 Notifications & Analytics
- Notifications for important sponsorship activities
- Unread notification indicators
- Mark individual notifications as read
- Mark all notifications as read
- Dashboard analytics for sponsorship activities

### 🔐 Security
- Supabase authentication
- Role-based access control for athletes and sponsors
- Row Level Security (RLS) policies
- Restricted database permissions
- Secure sponsorship application and offer workflows
- Server-side authentication checks

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack React framework |
| React 19 | User interface |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| Supabase | Authentication and PostgreSQL database |
| ESLint | Code quality |
| Vercel | Deployment |

## 📁 Project Structure

```text
sponsorpath/
├── app/
│   ├── applications/
│   ├── athlete/
│   │   └── offers/
│   ├── athletes/
│   │   └── [id]/
│   ├── auth/
│   ├── dashboard/
│   ├── login/
│   ├── marketplace/
│   │   └── opportunities/
│   │       └── [id]/
│   ├── notifications/
│   ├── offers/
│   ├── onboarding/
│   ├── profile/
│   ├── signup/
│   └── sponsor/
│       ├── applications/
│       ├── opportunities/
│       └── profile/
├── components/
│   ├── AppNav.tsx
│   ├── AppShell.tsx
│   ├── DashboardAnalytics.tsx
│   ├── NotificationCenter.tsx
│   ├── SponsorPathLogo.tsx
│   └── StatusBadge.tsx
├── lib/
│   ├── analytics.ts
│   ├── auth.ts
│   ├── format.ts
│   ├── navigation.ts
│   ├── notifications.ts
│   ├── types.ts
│   ├── validation.ts
│   └── supabase/
│       ├── client.ts
│       └── server.ts
├── supabase/
│   └── migrations/
├── proxy.ts
├── next.config.ts
├── package.json
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js 20 or later
- npm
- Git
- A Supabase account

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

Create a `.env.local` file in the root directory.

Add the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Replace the placeholder values with your Supabase project credentials.

**Important:** Never commit `.env.local` or expose your Supabase secrets in the repository.

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🗄️ Database Structure

SponsorPath uses Supabase PostgreSQL with the following main tables:

| Table | Description |
|---|---|
| `profiles` | Stores common user information and roles |
| `athlete_profiles` | Stores athlete-specific information |
| `sponsor_profiles` | Stores sponsor and company information |
| `sponsorship_opportunities` | Stores sponsorship opportunities |
| `opportunity_applications` | Stores athlete applications |
| `sponsorship_offers` | Stores direct sponsorship offers |
| `notifications` | Stores user notifications |

Database migrations are maintained in:

```text
supabase/migrations/
```

## 🔒 Security Implementation

- Supabase Row Level Security (RLS)
- Role-based access for athletes and sponsors
- Restricted column-level update permissions
- Restricted anonymous database access
- Controlled application status transitions
- Controlled sponsorship offer updates
- Secure notification generation through a database function
- Server-side authentication and authorization

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build the production application |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

TypeScript validation:

```bash
npx tsc --noEmit
```

## 🚀 Deployment

SponsorPath is designed for deployment on Vercel.

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required Supabase environment variables.
4. Configure the Supabase Authentication redirect URLs for your deployment domain.
5. Deploy the application.
6. Test authentication and the athlete/sponsor workflows on the deployed application.

## 🔮 Future Enhancements

- Admin dashboard for athlete verification
- Advanced athlete-sponsor matching
- In-app messaging between athletes and sponsors
- Sponsorship agreement management
- Payment integration
- Enhanced analytics and reporting
- Email and real-time notifications

## 👩‍💻 Author

**Dharini R**

B.Tech Artificial Intelligence and Data Science

GitHub: [@dharinir-dev](https://github.com/dharinir-dev)

---

<p align="center">
  Built to connect sporting talent with meaningful opportunities. ❤️
</p>
