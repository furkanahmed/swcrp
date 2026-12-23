# Working Guideline (Smart Waste Collection & Recycling Platform)

This guideline is the practical rulebook for building this project with VS Code and OpenCode. Keep it simple and follow it on every task.

## 1. Goal
- Build the whole assignment with VS Code (main IDE) and OpenCode (AI coding agent).
- Follow every requirement of the assignment. Code must be simple, clean, professional, and beginner-friendly.
- I must be able to understand and explain every file myself (viva).

## 2. Source of Truth
- `ASSIGNMENT.md` (project root) is the single source of requirements. It is the original assignment, never reworded or edited. The agent reads it before every task.
- If a requirement is unclear, ask me. Never guess.
- If a design and the assignment conflict, the assignment wins.
- If the agent is stuck or a requirement seems impossible: stop, explain why, and wait for my decision.

## 3. Feature Scope Rule
- Implement everything the assignment requires, including Challenge Requirements 1-4 (MANDATORY for us).
- Do NOT build anything the assignment marks "not required" or "optional and not required" (for example: AI image classification, image generation, advanced AI automation, WebSocket notifications, email change in profile).
- "Optional" form fields (waste image, notes, proof image, recycling center) must be built, but the user may leave them empty.
- Do not add any feature beyond the assignment.

## 4. Decisions Already Made
- Language: JavaScript (frontend and backend). Next.js App Router, Tailwind CSS + DaisyUI, Framer Motion (subtle only).
- Backend: Express + Mongoose. Better Auth with MongoDB adapter and JWT.
- Payment gateway: Stripe, test mode only. Use Stripe Checkout created from the Express backend. Confirm payment on the server (retrieve the Checkout Session and/or verify the webhook signature). Never trust the frontend success page.
- AI: Gemini API. Images: Cloudinary. Charts: Recharts.
- Project structure: `frontend/` and `backend/` folders. Both folders exist; start/build fresh inside them as needed.
- Admin account is created by a seed script (credentials from `.env`). Operators are created only by Admin.
- Pickup area is a dropdown of active Admin service areas. Unit price is saved at submit time. Notifications are in-app only.
- Recycling center is a small entity (name, active status) with seed data. No Admin CRUD page for it unless the assignment asks.
- Category has an "examples of accepted waste" field (needed for the public categories page).

## 5. Files and Their Responsibility
- `ASSIGNMENT.md` (project root): original requirements. Never edited.
- `AGENTS.md`: permanent agent rules. Must say: before every session or task, read `ASSIGNMENT.md`, `REQUIREMENTS.md`, `TASKS.md`, and relevant docs.
- `senior-developer.md`: Senior Developer agent role.
- `design.md`: UI/UX design system (colors, typography, spacing, components, responsive rules from Google Stitch).
- `REQUIREMENTS.md`: requirement checklist.
- `TASKS.md`: task steps and progress.
- `README.md`: installation and project documentation.

## 6. Work Order
1. Assignment analysis (`REQUIREMENTS.md`).
2. Agent setup (`AGENTS.md`, `senior-developer.md`).
3. Technology and architecture planning.
4. Select needed skills from skills.sh.
5. UI design in Google Stitch.
6. Create or update `design.md` from the Stitch design.
7. Development, step by step.
8. Testing.
9. Code review (duplicate code and quality).
10. Final audit (check every requirement).
11. Submission.

## 7. Coding Rules
- DRY: no duplicated logic or copy-paste. Reuse components, functions, and utilities. Check existing code before writing new code.
- No unnecessary abstraction, package, library, complex architecture, or design pattern.
- Keep code simple, readable, and maintainable. Keep status and role constants and shared helpers (pagination, search, role middleware, notify) in one place.
- Explain every step briefly: what was done and why.

## 8. Testing and Verification Before a Task Is Done
- The feature works as expected.
- No errors in the browser console.
- Playwright is used for important user flows (at least the full flow: request, approve, schedule, collect, pay, recycle, complete). Use Stripe test mode.
- Build and checks pass.
- Lighthouse (Performance, Accessibility, SEO) runs on UI/page tasks and in the final audit. Target 90+, but it must fit the assignment and realistic limits. Never hide a low score.
- Never say "completed" without testing.

## 9. Git and GitHub
- Correct `.gitignore` (never commit `.env` or secrets).
- Small, meaningful commits, one per logical task, with simple messages like `feat:`, `fix:`, `docs:`.
- Build must pass before a commit. No broken or unfinished code in commits.
- The complete project is pushed to a GitHub repository.

## 10. Definition of Done (A Task Is Done Only When)
- The requirement is met and the feature works.
- No unnecessary duplicate code.
- Required tests passed, build and checks passed.
- `TASKS.md` and `REQUIREMENTS.md` are updated every task. `README.md` and `design.md` are updated when relevant.

## 11. Final Submission Checklist
- All mandatory requirements and Challenges are done.
- Final code review and duplicate-code audit are done.
- Testing and build are verified.
- `README.md` is complete (setup and run steps).
- GitHub repository is ready.
- Live frontend URL, live backend URL, GitHub URL, and Admin, Operator, and Customer demo credentials are ready (all REQUIRED by the assignment).

## 12. Senior Developer Agent Duties
- Read the full assignment first and identify every requirement.
- Explain how and why for each task.
- Write beginner-friendly code and avoid complexity.
- Check duplicate code and test every step.
- Report any incomplete requirement.
- Never declare the work finished without the Final Audit.

## 13. Quick Working Rules (Every Session/Task)
- Before starting: read `ASSIGNMENT.md` (project root), `REQUIREMENTS.md`, `TASKS.md`, and any relevant docs (for example `design.md`, `AGENTS.md`).
- Confirm the task scope against the assignment before coding.
- Make the smallest correct change that satisfies the requirement.
- Test, then report clearly what changed, what was tested, and any risk or open question.
- Stop and wait for approval when a decision is needed.