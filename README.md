# WST Final Examination

React + Vite frontend with Supabase authentication, database functions, and storage.

## Frontend development

The Vite application is in `frontend/`.

```bash
cd frontend
npm ci
npm run dev
```

The Vite configuration reads environment variables from the repository root. Create a local root `.env.local` file (it is ignored by Git) with:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

See [`.env.example`](.env.example) for the variable names. Only the Supabase URL and publishable/anon key belong in the frontend. Never put a service-role key in a `VITE_*` variable or commit it.

## Production build

```bash
cd frontend
npm ci
npm run build
```

The build output is `frontend/dist`.

The GitHub Actions workflow in `.github/workflows/frontend-build.yml` runs the same install and build commands on pushes and pull requests to `main`.

## Vercel deployment

Set the Vercel project's **Root Directory** to `frontend`. Use:

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci`

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Vercel project's Environment Variables for Preview and Production (and Development if used). Redeploy after changing environment variables.

## Supabase setup

Apply any migrations that are not yet applied, in filename order, from `supabase/migrations/`. Do not re-run migrations that have already been applied unless they are explicitly designed to be repeatable.

Deploy the Edge Functions after applying their required schema migrations:

```bash
supabase functions deploy create-instructor
supabase functions deploy student-auth
```

The functions require Supabase-managed `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` secrets. Keep the service-role key only in the Edge Function environment; never expose it to the browser.

The `student-auth` function is configured to require a valid JWT. It provisions and validates student Auth accounts, enforces temporary-password changes, and starts/resumes examination attempts only for the authenticated student's linked active registry record.

The `profile-photos` Storage bucket is configured by migration `202612180003_profile_photo_storage.sql`. Its write policies restrict each authenticated user to their own UUID folder.

## Important verification before release

- Confirm migrations `202612180003`, `202612180004`, and `202612180005` have been applied to the intended Supabase project.
- Confirm both Edge Functions are deployed and their secrets are configured.
- Confirm Vercel environment variables are set and the production deployment uses the `frontend` root directory.
- Test admin and instructor sign-in, student account provisioning, first-login password change, student sign-in, exam start/resume, answer saving, final submission, profile-photo upload, and sign-out.
- Confirm the GitHub Actions build workflow completes successfully before treating the repository as release-ready.
