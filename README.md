# NEC Prep

NEC Prep is a Nepal-focused professional exam preparation platform built as a Next.js modular monolith.

## Stack

- Next.js App Router and TypeScript
- PostgreSQL with Prisma
- Auth.js with Google OAuth and email/password credentials
- Zod validation, bcrypt password hashes, and Redis rate limiting for login and registration
- Tailwind CSS

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the required values.
3. Generate an Auth.js secret:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

4. Start PostgreSQL and Redis, then create the database schema:

   ```powershell
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. Start the app with `npm run dev`.

The local app is available at [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `AUTH_SECRET` | Auth.js session/JWT encryption secret |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret; keep it private |
| `AUTH_TRUST_HOST` | `true` for local development; in production, enable only behind a trusted proxy that sanitizes host headers |
| `REDIS_URL` | Redis connection used to limit failed login and registration attempts |

Password login is limited to 10 failed attempts per email address in a 15-minute window. Registration is limited to 5 attempts per email address per hour. Redis is required for both flows; they fail closed if the rate-limit store is unavailable. Use a protected Redis instance in production.

## Google OAuth

1. In Google Cloud Console, configure the OAuth consent screen and add test users if the app remains in testing mode.
2. Create an OAuth client ID of type **Web application**.
3. Add `http://localhost:3000` as an authorized JavaScript origin.
4. Add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI.
5. Put the client ID and secret in `.env.local` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`. Do not commit `.env.local`.
6. For production, add the production origin and `https://YOUR_DOMAIN/api/auth/callback/google` to the OAuth client.

Google sign-in requires a verified Google email. Provider accounts are not automatically linked to an existing password account by matching email alone. If an email account already exists, use its original sign-in method. New users receive the `STUDENT` role; Google sign-in cannot grant `ADMIN`.

## Authentication scope

Email registration is available at `/register`. It creates a `STUDENT` account, hashes the password, and attempts to sign the new user in. The same email and password can then be used at `/login`. Google sign-in is available from both login and registration; first-time Google users are created as students. Password reset is not implemented yet. Create or promote admin accounts only through a trusted operator workflow, never through public input.

Protected Server Components must use `requireAuthenticatedUser` or `requireRole`. Route Handlers should call `authorizeApiRequest` and return its response when `authorized` is false; hiding a page or button in the UI is not authorization.

## Student portal

Authenticated students land on `/student/dashboard`, with navigation for quizzes, mock exams, previous papers, bookmarks, wrong answers, results, subscriptions, and profile. The NEC Computer Engineering question bank is available in quizzes and results; other study sections remain empty until their content is added. Subscription plans are informational only; checkout remains disabled until a payment provider is integrated and payment verification is implemented. No premium access is granted from a UI action.

The NEC Computer Engineering model examination is seeded as a 100-question, 100-mark quiz with a 120-minute limit. Its supplied answer key is explicitly non-official; questions accompanied by source verification notes are flagged in results. Re-run `npm run db:seed` to safely refresh that quiz's question data.

## Checks

```powershell
npm run lint
npm run build
```
