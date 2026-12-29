# HopeBridge — A Bridge to a Better Life

> "Everyone Deserves a Safe Place to Call Home."

HopeBridge connects people experiencing homelessness with verified foundations, NGOs, and shelters across India. It is **not** a donation platform — its mission is dignified, consent-first referral coordination and transparent request tracking.

## Key Features

- **Consent-First Referrals**: Informed consent confirmation is required before submitting any referral. Photographs are never required, anonymous submissions are supported, and exact street locations are never publicly displayed.
- **Verified Foundation Directory & Map**: Search and filter approved organizations by city, state, name, assistance category, and availability with interactive OpenStreetMap (Leaflet) pins. All seeded listings are clearly labelled as sample demonstration profiles.
- **Role-Based Dashboards**:
  - **Citizen / Helper**: Submit referrals, track Request ID milestones, respond to follow-up requests, view notifications, and manage profile settings.
  - **Foundation / NGO**: Manage organization profile, upload verification documents (PDF/PNG/JPG up to 5 MB), maintain shelter locations and bed availability, and confirm actual availability before accepting referrals.
  - **Admin**: Review foundation applications and documents, approve/reject/suspend organizations, manage user suspensions, resolve reported issues, and inspect audit logs.
- **Privacy-Safe Public Tracking**: Track any referral by Request ID (e.g. `HB-1001`) without exposing personal details or exact locations.
- **AI-Assisted Matching**: Optional server-side matching via `@google/genai` (`gemini-helium`) using strictly non-identifying referral criteria.
- **Multilingual Support**: English, Telugu (`తెలుగు`), and Hindi (`हिन्दी`) with an extensible dictionary architecture.
- **PostgreSQL Schema Ready**: Full normalized 11-table relational DDL schema is provided in `database/schema.sql`.

## Environment Variables

Copy `.env.example` to `.env` for local or hosted deployments:

- `GEMINI_API_KEY`: Enables server-side AI-assisted foundation matching.
- `APP_URL`: Deployed URL of the application.
- `ADMIN_EMAIL` / `ADMIN_PASSCODE` *(optional)*: Configures production admin sign-in. If unset on first run, an inline **Claim Admin Account** form is available on `/login` to initialize administrator credentials once.
- `JWT_SECRET` *(optional)*: Signing secret for JWT session tokens (defaults to an ephemeral random secret in memory if omitted).

## Commands

```bash
npm install
npm run dev      # Runs Express + Vite middleware on port 3000
npm run lint     # Type-checks TypeScript
npm run build    # Builds frontend (dist/) and server (server.js)
npm start        # Runs bundled production server
```

## Security Notes

- Passwords are hashed with `bcryptjs`.
- Short-lived JWT session tokens are held strictly in memory on the client and verified server-side on protected routes.
- Role-based access checks protect all Foundation and Admin routes, and unverified organizations cannot appear publicly or access referral details.
- Uploaded documents are validated by extension and MIME type and stored outside public static routes with strict path confinement.
