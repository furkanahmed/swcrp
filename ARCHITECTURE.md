# Architecture Note (T-03)

Source of truth: `ASSIGNMENT.md`. Rules: `WORKING_GUIDELINE.md`, `AGENTS.md`.
Status: T-03 DONE — শুধু architecture নথি; কোনো application code লেখা হয়নি।

## 1. Folder ও কাজের ভাগ
- `frontend/` — Next.js App Router, JavaScript, Tailwind CSS + DaisyUI, অল্প Framer Motion। Public pages, Login/Register, Customer/Operator/Admin dashboard।
- `backend/` — Node.js + Express + Mongoose। সব business logic এখানে: JWT verify, role/ownership check, final fee calculation, Stripe session ও webhook verify, AI endpoint।
- MongoDB — Better Auth adapter + `User`, `Category`, `Area`, `CollectionRequest`, `Payment`, `RecyclingRecord`, `Notification`, `RecyclingCenter` collections।
- Gemini (chatbot), Cloudinary (image), Recharts (chart) — নির্দিষ্ট task-এ ছাড়া নয়।

## 2. Auth ও role
- Better Auth দিয়ে email+password এবং Google login; MongoDB-তে user information; JWT frontend Express-এ `Authorization: Bearer <token>` হিসেবে পাঠায়।
- `role` একটি Better Auth **additional field**। Public registration input-এ role field থাকবে না; default `customer`। User নিজে Admin/Operator role set বা change করতে পারবে না।
- **Express প্রতিটি protected request-এ token verify করার পর DB থেকে `role` ও `active` status আবার পড়ে decision নেবে** — শুধু JWT claim-এর ওপর নির্ভর করবে না।
- Frontend route redirect শুধু UX-এর জন্য (Customer → `/dashboard`, Operator → `/operator/dashboard`, Admin → `/admin/dashboard`)। **আসল security Express middleware-এ**।

## 3. Data flow (status workflow)
REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED।
বিকল্প status: REJECTED, CANCELLED। Request status ও payment status আলাদা field (`UNPAID`/`PENDING`/`PAID`/`FAILED`) — মেশানো যাবে না।
Final fee সবসময় backend-এ `actual weight × saved price per kg` দিয়ে হিসাব হয়; Operator unit price বা final amount নিজে বদলাতে পারবে না।

## 4. Stripe payment flow
- Express backend-এ Checkout Session তৈরি; Customer gateway-এ redirect; frontend success page কখনো payment proof নয়।
- **Webhook route-এ `express.raw()` ব্যবহার করুন এবং `express.json()`-এর আগে register করুন** — signature verify-এর জন্য raw body লাগবে। Local testing-এ **Stripe CLI** দিয়ে webhook forward/test করুন; test mode-ই রাখুন।
- Duplicate payment protection: **Payment collection-এ Stripe session id-এ unique index**; এবং **conditional update** — request শুধু তখনই `PAID` হবে যখন status `AWAITING_PAYMENT` (অন্য status-এ update করবে না)। Failed/cancelled payment PAID করবে না; retry allowed।
- T-21 implementation: Checkout amount সবসময় DB-এর `finalFee` থেকে আসে (frontend amount উপেক্ষা); `POST /api/payments/checkout` open pending session reuse/expire করে, `POST /api/payments/verify` Stripe থেকে session retrieve করে server-side verify করে, signed webhook raw body (`express.raw()`) দিয়ে একই idempotent fulfilment helper চালায়, আর `POST /api/payments/cancel` শুধু non-paid attempt fail করে retry চালু রাখে। একই request-এ একাধিক `PAID` payment existing partial unique index আটকায়; PaymentIntent id transaction id হিসেবে saved হয় এবং first successful fulfilment-এ একবার `PAYMENT_COMPLETED` notification যায়। Frontend routes: `/dashboard/payments` (history + View Details) এবং `/dashboard/payments/result` (backend verify/cancel result দেখায়, redirect-কে বিশ্বাস করে না)।

## 5. Cancel rules
Admin (OQ-10) এবং Customer (REQ-CUST-16) দুজনেই শুধু `REQUESTED`, `APPROVED`, `SCHEDULED` status-এ cancel করতে পারবে। **এখানে কোনো conflict নেই** — একই তিনটি status; নতুন decision লাগবে না।

## 6. Open decisions (official docs দেখে ঠিক করুন)
- **T-09 Better Auth server:** Better Auth server instance কোথায় চলবে (Next.js-এ) তা official docs দেখে নিশ্চিত করুন। Admin কীভাবে Operator account তৈরি করবে, আর Admin seed script কীভাবে Admin তৈরি করবে — দুটোতেই **Better Auth-এর নিজস্ব API** ব্যবহার করুন, যাতে password hashing compatible থাকে (হাতে hash বানাবেন না)। T-09 শুরুর আগে সিদ্ধান্ত নিন।
- **Stripe currency (T-21) — resolved:** USD ব্যবহার করা হবে (Stripe-supported two-decimal currency; test mode)। Fees USD হিসেবে রাখা হয়, Stripe-এ পাঠানোর আগে server-এ `Math.round(finalFee * 100)` দিয়ে cents করা হয়; Stripe minimum USD `0.50` ও maximum `$999,999.99` enforce করা হয় এবং UI-তে amount `$x USD` দেখানো হয়। পুরো amount সবসময় saved `finalFee` থেকে আসে, কোনো client-supplied amount গ্রহণ করা হয় না।

## 7. Implementation-time verification (official docs only)
- JWT wiring: JWKS + `jose` দিয়ে Express-এ verify — Better Auth-এর official JWT docs অনুযায়ী।
- Google provider callback URL/config — Better Auth ও Google Cloud Console-এর official docs।
- Stripe idempotency fields — Stripe-এর official docs (duplicate session/event handling)।

## 8. Scope guard
NOT REQUIRED: AI image classification/generation/advanced automation, WebSocket notification, profile-এ email change, separate service management system, recycling center-এ Admin CRUD, complicated batch/transport, external recycling integration।
