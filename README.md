# EcoCollect Frontend

The frontend for **EcoCollect**, a Smart Waste Collection & Recycling Platform.
It provides responsive public pages and role-based dashboards for Customers,
Operators, and Admin users.

**Live application:** https://swcrp.vercel.app  
**Backend repository:** https://github.com/furkanahmed/swcrp-server

---

## Features

- Responsive public pages: Home, About, Services, Waste Categories, Privacy,
  and Terms
- Email/password and Google authentication with Better Auth
- Customer pickup requests, tracking, cancellation, payment history, and profile
- Operator request assignment, scheduling, collection, fee, and recycling tools
- Admin category, area, operator, and collection-request management
- Notifications, Recharts dashboards, form validation, and Stripe test payments
- Customer waste-management assistant powered by Google Gemini

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript and JavaScript
- Tailwind CSS 4 and DaisyUI
- Better Auth with MongoDB adapter and JWT
- Recharts
- Framer Motion
- Playwright

## Project Structure

```text
frontend/
├── src/app/           # Public, auth, and role-based routes
├── src/components/    # Shared and role-specific UI components
├── src/lib/           # API, authentication, validation, and utilities
├── src/types/         # Shared frontend data types
├── e2e/               # Playwright end-to-end tests
└── scripts/           # Better Auth Admin seed script
```

## Requirements

- Node.js 22
- npm
- MongoDB database
- Running EcoCollect Express backend
- Better Auth secret
- Google OAuth credentials for Google sign-in

## Environment Variables

Copy the example file:

```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Express backend URL |
| `MONGODB_URI` | MongoDB connection URI |
| `BETTER_AUTH_URL` | Frontend/auth origin, including `/api/auth` routes |
| `BETTER_AUTH_SECRET` | Better Auth signing and encryption secret |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `ADMIN_EMAIL` | Initial Admin email used by the seed script |
| `ADMIN_PASSWORD` | Initial Admin password used by the seed script |
| `ADMIN_NAME` | Initial Admin name |
| `ADMIN_PHONE` | Initial Admin phone |

Never commit `.env.local` or real credentials.

## Local Setup

Start the Express backend first. It normally runs at `http://localhost:5000`.

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Use these local values in `.env.local`:

```text
NEXT_PUBLIC_API_URL=http://localhost:5000
BETTER_AUTH_URL=http://localhost:3000
```

## Seed the Initial Admin

Set the `ADMIN_*` values in `.env.local`, then run:

```bash
npm run seed:admin
```

The seed script uses Better Auth's official account creation flow. Only an
Admin account should be seeded directly; Operators are created from the Admin UI.

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run e2e:cleanup` | Clean temporary Playwright data |
| `npm run seed:admin` | Create the initial Admin |
| `npm run auth:check` | Check Better Auth configuration |

## Verification

```bash
npm run lint
npm run build
```

For the Playwright suite:

```bash
npm run test:e2e
```

Setup, environment overrides, cleanup, Stripe test behavior, and the full test
list are documented in [e2e/README.md](./e2e/README.md).

## Authentication and API

- Better Auth owns browser sessions and JWT issuance.
- Protected pages use role-specific Next.js route guards.
- Protected Express requests send the JWT as `Authorization: Bearer <token>`.
- The Express backend rechecks database-backed role and active status.
- Frontend API requests use `NEXT_PUBLIC_API_URL` as the backend base URL.

## Deployment

Configure these Vercel environment variables:

- `NEXT_PUBLIC_API_URL`
- `MONGODB_URI`
- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

Set `BETTER_AUTH_URL` to the deployed frontend origin and
`NEXT_PUBLIC_API_URL` to the deployed backend origin. Update Google OAuth
redirect and callback settings to match the live frontend URL.

## Security

- Never commit `.env.local` or secrets.
- Do not store passwords or private API credentials in README files.
- Use HTTPS and separate test/live credentials.
- Keep Stripe keys and backend-only integrations in the Express environment.
