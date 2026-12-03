# Kritika Shrestha Portfolio — Stage 1 Plan

## Project goal

Build a polished, responsive public portfolio and a separate authenticated admin area. Visitors can read published profile content. Only Kritika's authorized administrator account can create, edit, publish, unpublish, or delete content and upload portfolio files.

This is the planning stage only. No qualifications, dates, project outcomes, certificates, or work experience beyond the details supplied by Kritika will be presented as fact. Unconfirmed details will remain unpublished until she provides them.

## Proposed architecture

| Area | Proposed choice | Purpose |
|---|---|---|
| Web app | React, TypeScript, and Vite | Component-based UI, type checking, and a straightforward static build |
| Styling | CSS modules or organized plain CSS with design tokens | Responsive layouts and theme support without unnecessary UI framework weight |
| Motion | CSS transitions and scroll-triggered `IntersectionObserver`; add GSAP only where a specific interaction needs it | Keep the default experience lightweight and respect reduced-motion preferences |
| Backend | Firebase Authentication and Cloud Firestore | Admin sign-in, editable text content, and publication state |
| Optional media | Firebase Storage (deferred) | File uploads require a billing-enabled Firebase plan; do not enable without Kritika's approval |
| Hosting | Firebase Hosting (preferred initially) | Static app hosting with Firebase integration; Vercel can be considered if deployment needs change |
| Search visibility | Semantic HTML, per-page metadata, `robots.txt`, and sitemap | Make public portfolio pages understandable to search engines |

Firebase's browser configuration is not a password. Access control must come from Firebase Security Rules and the authenticated administrator identity, not from hiding admin controls in the UI.

### Request and trust boundaries

```text
Public browser ── read published portfolio documents ──> Cloud Firestore
Admin browser ── Firebase Authentication ───────────────> Firebase Auth
Admin browser ── read/write content (admin identity) ───> Firestore rules
```

The admin route guard improves the user experience but is not a security boundary. Firestore and Storage rules will independently deny writes from every non-admin identity. The administrator's Firebase UID must be configured in those rules before write access is enabled. No public sign-up flow is planned; the admin account should be provisioned privately.

## Content model proposal

Use one `portfolioItems` collection with a `type` discriminator for profile sections that share editable fields. Initial types:

- `project`
- `certificate`
- `achievement`
- `case-study`
- `participation`
- `hackathon`
- `workshop`
- `internship`
- `education`
- `skill`

Each item should have a stable ID and a small set of common fields such as `title`, `summary`, `type`, `published`, `createdAt`, and `updatedAt`. Section-specific fields (for example, issuer and issue date for a certificate, or role and dates for an internship) will be optional and shown only when confirmed. A separate `siteProfile` document can hold the introduction and contact links.

Public pages will query only published content. Admin pages will be able to manage both published and draft content. Firestore rules will be written with query behavior in mind: public reads must be constrained to documents whose `published` value is `true`; admin access will be checked against the configured administrator UID. Rules must also validate the allowed document shape and prevent non-admin creation, modification, and deletion.

File uploads are deferred because Firebase Storage requires a billing account for this project. The current free-plan dashboard manages text and HTTPS links only. The prepared Storage rules are emulator-tested but are not deployed.

## UI/UX direction

- **Visual identity:** editorial, modern, and confident, balancing a clean light palette with a deep, atmospheric dark palette. Use understated evergreen accents, generous spacing, crisp typography, and clear content hierarchy rather than a generic template.
- **Opening section:** name, BEIT student identity at NCIT, an editable short introduction, and clear links to projects and resume when a resume is provided.
- **Portfolio sections:** education, skills, projects, case studies, certificates, achievements, participation, hackathons, workshops, and internships. Hide empty/unconfirmed sections instead of filling them with invented content.
- **Project presentation:** strong visual cards with concise descriptions, technology labels, and links only when supplied and verified.
- **Journey presentation:** a responsive education/experience timeline when confirmed dates and entries are available.
- **Admin experience:** a distinct, clearly labeled private route with sign-in, content list, create/edit form, draft/published state, upload progress, and explicit success/error feedback. Destructive actions should require confirmation.
- **Theme:** a visible light/dark toggle, remember the visitor's preference, and honor the operating-system preference on first visit.
- **Motion:** subtle background depth and floating accents, gentle section reveals, and hover feedback. Avoid continuous heavy effects; disable or simplify movement for `prefers-reduced-motion` and on constrained devices.
- **Responsive behavior:** mobile-first layouts, accessible touch targets, keyboard navigation, visible focus states, and no content that depends on hover.

## Known facts available for initial content

- Kritika Shrestha is a BEIT student at Nepal College of Information Technology (NCIT).
- Supplied project/background names: Smart Security Band prototype and DisasterLens AI Emergency Intelligence project.
- Supplied technologies: Flutter, Android Studio, Firebase, and frontend development.
- Supplied recognition: second place in the AI Photo Generation Competition 2026 at NCIT|CITC.
- Supplied credential: AWS Academy Cloud Foundations badge.
- Participation in hackathons and technical events was mentioned, but event names, dates, roles, and outcomes were not supplied.

These are source notes, not a complete publish-ready biography. Per Kritika's preference, do not prefill public projects, awards, achievements, certificates, hackathons, workshops, or internships; she will add the entries herself through the admin dashboard when it is available. Descriptions, dates, links, and the resume also need confirmation before being presented as additional facts.

## SEO and deployment checklist

- Give the public page a descriptive title, meta description, canonical URL, social preview metadata, and semantic heading structure.
- Add `robots.txt` and a sitemap containing only public URLs; do not expose admin routes in the sitemap.
- Keep admin pages out of search results as a secondary measure. Authentication and Firebase rules remain the actual access controls.
- Add the production domain to Firebase Hosting and Google Search Console after deployment.
- Configure Firebase authorized domains, environment-specific Firebase settings, and production security rules before launch.
- Test the production rules with Firebase Emulator Suite or the rules testing SDK before enabling live writes.

## Build stages and approval gates

1. **Architecture and UI/UX plan (complete):** agree on stack, information architecture, visual direction, and how the private admin is secured.
2. **Frontend foundation (complete):** create the app shell, public page structure, responsive design tokens, and theme switch.
3. **Public content and interactions:** add confirmed portfolio sections, accessible motion, and responsive states.
4. **Firebase integration:** configure Auth, Firestore, and Storage with local emulator support.
5. **Security rules and admin authentication:** provision the administrator identity, implement rules, and verify denied access for non-admin users.
6. **Admin content management:** build forms, media upload, draft/publish flow, and delete confirmation.
7. **SEO, accessibility, and performance:** metadata, sitemap/robots, reduced motion, and optimization checks.
8. **Security and responsive testing:** test rules and key screen sizes; fix issues before launch.
9. **Deployment:** configure production Firebase Hosting, domain, and Search Console.

Each stage will be completed and reviewed before moving to the next major stage. Deployment and Firebase changes will not be made until their required account-specific configuration is available.

### Stage 2 delivered

- React + TypeScript + Vite app shell with a responsive introduction page.
- Light/dark theme toggle with soft evergreen accents that starts from the saved preference or system setting.
- Accessible skip link, semantic page landmarks, keyboard focus styling, mobile navigation, and reduced-motion handling.
- Initial content is limited to the facts supplied; no resume, contact details, dates, or unconfirmed credentials were added.
- Verified with a successful production build and browser checks at desktop and 390px mobile widths, including theme persistence and mobile menu behavior.

### Stage 3 delivered

- Added public sections for education and the supplied skills only.
- Did not prefill projects, awards, achievements, certificates, or event participation; those entries are reserved for Kritika to add through the future admin dashboard.
- Added responsive education and skills cards, semantic section landmarks, and a scroll-triggered reveal using `IntersectionObserver`.
- Added subtle CSS-only motion and verified that reduced-motion preferences remove movement and reveal content immediately.
- Verified with `npm run build` and browser checks at 390px and 1440px widths. Both had no horizontal overflow; mobile navigation, theme switching, section landmarks, and reduced-motion behavior were checked.

### Stage 4 foundation delivered

- Added the Firebase web SDK for Authentication, Firestore, and Storage, with opt-in local emulator connections.
- Added `.env.example`; local Firebase settings belong in `.env.local`, which is ignored by git. Browser Firebase settings identify the project and are not passwords or service-account credentials.
- Added a typed `portfolioItems` reader that subscribes only to published documents and updates the public page in real time. Entry links must use HTTPS; invalid document fields and read failures are surfaced.
- The public page starts with no sample projects or achievements. It displays published entries when available and avoids setup or empty-state placeholder copy.
- Published admin entries are grouped into separate public sections by type; empty categories stay hidden.
- Added Kritika's confirmed LinkedIn, GitHub, and email links beside the public hero buttons.
- The Firebase web app settings are configured locally. `npm run build` succeeds, responsive browser checks show no horizontal overflow at 390px or 1440px, and `npm audit` reports no known dependency vulnerabilities after pinning a safe `@grpc/grpc-js` override.
- Added Firestore and Storage rules with an admin UID allowlist and a Firebase Emulator Suite configuration.
- Do not put account passwords or service-account keys in chat. `.env.local` must remain ignored by git.

### Stage 5 security rules validated and deployed

- Installed Java 21 for local Firebase emulator testing.
- Added focused Firestore and Storage rules tests. All four test groups passed: public published-only reads, admin-only create/update/delete, schema/HTTPS-link/creation-time validation, and admin-only uploads with public reads limited to published entries.
- `npm run build` passes and `npm audit` reports zero known vulnerabilities.
- Kritika created the Firestore database in Mumbai using Lock mode. No portfolio data has been added.
- Firebase Storage was not enabled because it requires a billing account. The selected path is a free-plan, text-only admin for now; file uploads are deferred.
- After explicit approval, deployed only `firestore.rules` to the live Firebase project. Storage rules remain local and are not deployed.
- No production portfolio entries have been added. Firebase Console and CLI reported successful rules deployment.

### Stage 6 text-only dashboard implemented

- Added the private `/admin` route with Firebase email/password sign-in and no public registration flow.
- Added admin-only create, edit, publish/draft, and confirmed-delete controls for text entries. Firestore rules remain the actual permission boundary.
- The public portfolio listens for published entries and updates when the owner publishes or edits an entry.
- Refined the public site and dashboard with a consistent evergreen color system, more measured typography, elevated cards, and polished form controls.
- Added lightweight entrance, ambient, and floating-element animations to the public site and dashboard. Reduced-motion preferences disable animations and keep content visible.
- Added the user's supplied developer-workspace artwork as a local hero background, with theme-aware overlays and a mobile-specific crop. The earlier workspace PNG's checkerboard was removed locally; no external image service or Firebase Storage is used.
- Restyled the public homepage toward the user's glass-header and editorial-hero reference, keeping existing biography and dynamic portfolio data. Navigation and hero shortcuts point only to confirmed education, skills, and portfolio sections; no resume or social links were invented.
- Added Firebase Hosting SPA rewrites so `/admin` can be opened directly after hosting is configured.
- Verified `npm run build`, `npm run test:security` (four test groups), `npm audit`, and a local HTTP 200 response for `/admin`.
- The owner still needs to test sign-in in the browser with her own account. Do not share the password.
- File uploads remain deferred; no Storage billing has been enabled.

## Architecture choices recorded before Firebase integration

These proposals should be confirmed or revised before implementing Firebase and the admin area:

1. React + TypeScript + Vite for the frontend.
2. Firebase Auth, Firestore, and Firebase Hosting. Add Storage only if file uploads are approved and billing is understood.
3. A single portfolio collection with draft/published status, with an administrator UID allowlist in Firebase Security Rules.
4. The editorial light/dark visual direction described above.

Account-specific values (Firebase project, administrator UID, public domain) should be added privately during the appropriate implementation stage; do not send passwords or private keys in chat.
