# EcoCollect Frontend

Next.js App Router frontend for the Smart Waste Collection & Recycling Platform.

## Requirements

- Node.js 22
- MongoDB
- A running Express backend
- Better Auth, Google OAuth, Stripe and Cloudinary credentials for their respective features

## Environment

Copy `.env.example` to `.env.local` and set:

```text
NEXT_PUBLIC_API_URL=http://localhost:5000
MONGODB_URI=mongodb://127.0.0.1:27017/swcrp
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Never commit `.env.local` or secrets.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build and check

```bash
npm run lint
npm run build
npm start
```

## End-to-end tests

Playwright tests live in `e2e/`. They run against the built frontend and the
Express backend (Stripe test mode) and clean up their temporary users after the
run. See [`e2e/README.md`](./e2e/README.md) for setup and the list of specs.

```bash
npm run test:e2e
npm run e2e:cleanup
```
