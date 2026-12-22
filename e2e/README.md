# Playwright E2E tests (T-35)

End-to-end tests for the Smart Waste Collection & Recycling Platform. They use
the real production frontend + Express backend + MongoDB and Stripe test-mode
Checkout. Every test user email starts with `e2e.t35.<runId>.` and is deleted
again after the run.

## Before running

1. Start the backend on `http://localhost:5000` (built app: `npm start` in `backend/`).
2. Build and start the frontend on `http://localhost:3000` (`npm run build` then
   `npm start` in `frontend/`). `.env.local` must use `BETTER_AUTH_URL=http://localhost:3000`.
3. `frontend/.env.local` needs `MONGODB_URI` (only used to promote the temporary
   E2E Admin to `admin` and to clean up test data), `NEXT_PUBLIC_API_URL`, and
   Stripe **test** keys on the backend.
4. Google Chrome must be installed (the config uses `channel: "chrome"`, so no
   Playwright browser download is needed).

## Run

```bash
cd frontend
npm run test:e2e                              # all specs
npx playwright test e2e/full-workflow.spec.js # one spec
npm run e2e:cleanup                           # delete leftover e2e.t35.* data
```

Optional environment variables:

- `E2E_BASE_URL` / `E2E_API_URL` — override the default URLs above.
- `E2E_ADMIN_EMAIL` + `E2E_ADMIN_PASSWORD` — use an existing Admin instead of
  creating a temporary `e2e.t35.<runId>.admin@example.com` account.
- `E2E_KEEP_DATA=1` — skip the automatic cleanup (useful while debugging).
- `E2E_TEST_PASSWORD` — password for temporary accounts.

## Specs

| File | What it covers |
| --- | --- |
| `full-workflow.spec.js` | Full workflow through the real UI: customer register + request → Admin creates Operator, approves + assigns → Operator schedules, collects, confirms final fee → Customer pays on Stripe Checkout (`4242 4242 4242 4242`) → Operator records recycling for each category + completes → Customer/Admin views + notifications; no console errors. |
| `payment-cancel-retry.spec.js` | Pay Now → cancel on Stripe → payment `FAILED`, request stays `AWAITING_PAYMENT` → Retry payment → `PAID`; only one successful payment; duplicate checkout / replayed session / cancel-after-paid are rejected; recycling-record validation (weight split, category, center, notes, status) and completing before all categories are `PROCESSED` are rejected. |
| `access.spec.js` | Anonymous protected pages redirect to `/login`; each role is redirected away from other roles' pages; API 401 without token, 403 for wrong role, 404/409 for other users' or unassigned requests; role escalation blocked; deactivated operator's old token is rejected. |
| `validation.spec.js` | Frontend + backend validation: register/login form rules, duplicate email, short password, role field rejected on public sign-up, every step of the pickup wizard, Express validation for requests / approve / reject / schedule / collect / confirm fee / payments / categories / areas / operator creation + updates / recycling guards / profile. |

## Notes

- Tests run one at a time (`workers: 1`) because they share the seeded
  categories/areas and Better Auth rate limits (3 requests per 10 seconds);
  the helpers retry after the rate-limit window.
- Stripe's hosted Checkout page renders its card fields inside nested
  `js.stripe.com` iframes; `stripe.js` finds those frames and, when Stripe
  offers local-currency conversion, switches the currency back to USD.
- The suite does not need the Stripe webhook: the app verifies payments
  server-side via `POST /api/payments/verify`, so tests pass with an empty
  `STRIPE_WEBHOOK_SECRET`. To watch real webhook delivery too, set
  `STRIPE_WEBHOOK_SECRET` in `backend/.env` (from `stripe listen
  --print-secret`) and keep this running in another terminal while testing
  (Stripe CLI 1.57+ needs `--events`):
  `stripe listen --events "checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired" --forward-to http://localhost:5000/api/payments/webhook`.
  A Checkout payment then logs `checkout.session.completed ... [200]` there.
