Version 3, from the three current Stitch HTML exports. If a screen conflicts with ASSIGNMENT.md, the assignment wins.

# EcoCollect Design System

## Foundations
- **Accent:** `#D97736`.
- **Light colors:** `light-primary #003629`; `light-on-primary #FFFFFF`; `light-primary-container #1B4D3E`; `light-on-primary-container #8ABDA9`; `light-secondary #50625B`; `light-on-secondary #FFFFFF`; `light-secondary-container #D0E4DA`; `light-on-secondary-container #384B43`; `light-tertiary #4F2100`; `light-on-tertiary #FFFFFF`; `light-tertiary-container #FFEDE5`; `light-on-tertiary-container #753400`; `light-error #BA1A1A`; `light-on-error #FFFFFF`; `light-error-container #FFDAD6`; `light-on-error-container #93000A`; `light-surface #FAF9F5`; `light-surface-container-lowest #FFFFFF`; `light-surface-container-low #F4F4F0`; `light-surface-container #EFEEEA`; `light-surface-container-high #E9E8E4`; `light-surface-container-highest #E3E2DF`; `light-on-surface #1B1C1A`; `light-surface-variant #DCE5DF`; `light-on-surface-variant #404945`; `light-outline #707974`; `light-outline-variant #C0C9C3`.
- **Dark colors:** `dark-primary #9ED1BD`; `dark-on-primary #00382A`; `dark-primary-container #1B4D3E`; `dark-on-primary-container #8ABDA9`; `dark-secondary #B7CBC1`; `dark-on-secondary #22342D`; `dark-secondary-container #384B43`; `dark-on-secondary-container #D3E7DD`; `dark-tertiary #FFB68C`; `dark-on-tertiary #532200`; `dark-tertiary-container #723200`; `dark-on-tertiary-container #FFDBC9`; `dark-error #FFB4AB`; `dark-on-error #690005`; `dark-error-container #93000A`; `dark-on-error-container #FFDAD6`; `dark-surface #121412`; `dark-surface-container-lowest #0D0F0D`; `dark-surface-container-low #1B1C1A`; `dark-surface-container #1F201E`; `dark-surface-container-high #292A28`; `dark-surface-container-highest #343533`; `dark-on-surface #E3E2DF`; `dark-surface-variant #404945`; `dark-on-surface-variant #C0C9C3`; `dark-outline #8A938E`; `dark-outline-variant #404945`.
- **DaisyUI mapping:** `primary`/`primary-content` = `#003629`/`#FFFFFF`; `secondary` = `#50625B`/`#FFFFFF`; `accent` = `#D97736`/`#FFFFFF`; `neutral` = `#404945`/`#FFFFFF`; `base-100/200/300` = `#FFFFFF`/`#F4F4F0`/`#EFEEEA`; `base-content` = `#1B1C1A`; `info`, `success`, `warning`, `error` use the Status badges pairs below.
- **Font imports:** Fraunces 600; Proza Libre 400 and 600; Spline Sans Mono 600; Material Symbols Outlined.
- **Font use:** Fraunces = display and headings; Proza Libre = titles, body, labels, controls and UI; Spline Sans Mono = request IDs, numbers and tabular values; Material Symbols Outlined = icons.
- **Type scale (size / line-height / letter-spacing / weight):**
  - `display-lg` 52px / 58px / -0.75px / 600; `display-lg-mobile` 32px / 38px / -0.5px / 600.
  - `headline-lg` 36px / 44px / -0.5px / 600; `headline-lg-mobile` 28px / 34px / -0.25px / 600; `headline-md` 24px / 30px / -0.2px / 600.
  - `title-lg` 20px / 28px / 0px / 600; `title-md` 16px / 24px / 0px / 600.
  - `body-lg` 17px / 27px / 0px / 400; `body-md` 15px / 24px / 0px / 400; `body-sm` 13px / 20px / 0px / 400.
  - `label-lg` 14px / 20px / 0.1px / 600; `label-md` 12px / 16px / 0.2px / 600; `mono-sm` 13px / 18px / 0.4px / 600.
- **Spacing:** `gutter-xs 4px`; `gutter-sm 8px`; `gutter-md 16px`; `gutter-lg 24px`; `gutter-xl 32px`; `section-sm 48px`; `section-lg 72px`; `page-margin 24px`.
- **Radius:** `sm 4px`; `DEFAULT 8px`; `md 12px`; `lg 16px`; `xl 24px`; `full 9999px`.
- **Motion:** duration `state-change 150ms`, `surface-enter 240ms`; delay `state-change 0ms`, `surface-enter 0ms`; timing `state-change ease-out`, `surface-enter cubic-bezier(0.2, 0, 0, 1)`. Animate only color, opacity and small transforms; honor reduced motion.
- **Icons:** Material Symbols Outlined. Keep size and weight consistent; hide decorative icons from assistive technology.

## Components
- **Buttons:** Forest filled primary; outlined secondary; compact icon button with an accessible name. Clear hover, disabled and keyboard-focus states.
- **Cards:** Equal height in a row; images 4:3 with uniform size. White surface, `12px` radius, `1px` `outline-variant` border, 20–24px padding.
- **Inputs:** Labeled, white, outlined, `8px` radius; show help, required, invalid and disabled states. Keep controls comfortably tappable.
- **Table toolbar:** Above tables, on white or `light-surface-container-low`, separated by a `1px outline-variant` line. Place title on the left; search input, status filter and date sort control on the right; stack vertically on small screens. Use `label-md` labels, `body-md` text, `8px` radius and `light-primary` focus.
- **Tables:** Bordered white container, muted header, row separators, readable status badges, clear row actions, and horizontal scrolling inside the table only.
- **Pagination:** Show current page and total context; labeled, keyboard-operable previous/next and page buttons.
- **Badges:** Compact pills with readable text; use the Status badges mapping below.
- **Dropdowns:** Trigger has a visible focus state; menu items are keyboard-accessible and dismiss after selection or Escape.
- **Confirmation dialog (destructive actions):** Centered card with `12px` radius, title, short explanation, Cancel outline button and Confirm filled `light-error #BA1A1A` button with white text. Keep focus inside; Escape closes safely.
- **Toast:** Brief success/error feedback with readable text; do not rely on color or disappear before it can be read.
- **Skeleton:** Match the shape and approximate size of loading content; mark as busy and keep it out of the accessibility reading order.
- **Notification bell:** Bell icon button with unread badge; dropdown list of recent notifications with time text and a **Mark as read** action. Badge and unread dot use `light-tertiary #4F2100`.
- **Profile dropdown:** Shows the user's name, **Profile** item and **Logout** item; Logout uses `light-error #BA1A1A` text.
- **Chart card:** White card with `12px` radius, `title-lg` title, compact legend using `light-primary` and `light-secondary-container` dots, and a centered muted empty-state message when no data exists.
- **Form validation:** Error text uses `light-error #BA1A1A`; show inline messages below the invalid field with `body-sm` and an error border.

## Status badges
Always show the status text; never communicate status by color alone.
- **Warning** (`light-tertiary-container #FFEDE5`, `light-on-tertiary-container #753400`): REQUESTED, AWAITING_PAYMENT, UNPAID, PENDING.
- **Info** (`light-secondary-container #D0E4DA`, `light-on-secondary-container #384B43`): APPROVED, SCHEDULED.
- **Success** (`light-primary-container #1B4D3E`, white text): COLLECTED, PAID, COMPLETED.
- **Error** (`light-error-container #FFDAD6`, `light-on-error-container #93000A`): REJECTED, CANCELLED, FAILED.

## Layouts
- **Public:** Sticky navbar, centered responsive page content up to `max-w-7xl`, and complete footer. Logged out: Login/Register. Logged in: role-based Dashboard link, profile information, and Profile/Logout dropdown.
- **Dashboard:** Fixed `256px` sidebar (`w-64`), sticky top bar, and full-width content using the remaining space. Below desktop width the sidebar becomes a drawer. Use the same shell for Customer, Admin and Operator dashboards.

## Breakpoints and responsive behavior
- Mobile: below 640px. Tablet: 640–1024px. Desktop: above 1024px. Sidebar is `256px` on desktop and a drawer on mobile/tablet.
- Use the mobile navbar menu and dashboard drawer below desktop; stack columns and cards as space shrinks.
- Keep forms single-column on small screens; allow tables to scroll inside their container without page-wide horizontal scroll.
- Provide semantic headings, labeled controls, keyboard access, visible focus, and descriptive alt text for meaningful images (empty alt for decorative images).
- Text and essential control states must meet WCAG contrast of at least 4.5:1. Pair color with text or another clear cue.

## Social icons
- Use the current X logo if X is included. Never use the old Twitter bird.

## Assignment overrides and notes for coding
- Stitch screens are mockups. Category cards, statistics, services, images and table rows are samples; load product data and numbers from the database, or omit unavailable numbers. Do not claim the service is "certified" or "licensed."
- Hero **Request Waste Pickup** goes to Login/Register when logged out, or `/dashboard/request-pickup` when logged in. **Explore Services** goes to `/services`.
- Home shows only the logged-out navbar. Also build the logged-in navbar with a role-based Dashboard link, profile information, and Profile/Logout dropdown.
- Show the floating chatbot only inside the Customer dashboard, never on public pages.
- Show price per kg only. Do not add monthly plans or real-time tracking.
- Public Register creates Customer accounts only: no role selector. Profile pages must not allow email or role changes.
- Login, Register, Services, Waste Categories, About, Privacy, Terms, My Requests, Request Details, Payment History, Profiles, Admin and Operator pages, and error pages are not designed in Stitch. Use this system and reuse the Overview table, card and form patterns.
