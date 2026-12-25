# Off Campus

Off Campus is a career outreach workspace for students and early-career candidates. Organize contacts, tailor outreach to a role and résumé, and follow up from one workspace.

- **Contacts and Discover** support manual entry, CSV import, and limited discovery from public profile sources.
- **Résumé Library** stores private, versioned PDFs so each draft can use the intended attachment.
- **Email Studio** supports templates and batch AI drafting with OpenAI, Gemini, OpenRouter, 9Router, or a local Ollama model. Users review drafts before queuing Gmail sends.
- **Outreach Tracker** records sent emails, manual reply outcomes, and follow-up dates.

Built with Next.js, TypeScript, Tailwind CSS, and Supabase. The landing page runs locally without credentials. Workspace features require Supabase, and Gmail and AI integrations are optional.

## Local development

Use Node 24 and pnpm 11.25.0 from this directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` to verify changes. Copy `.env.example` to `.env.local` to configure the workspace and apply the SQL files under `supabase/migrations` in order to a new development database.

## Project layout

- `src/app` contains routes, API endpoints, and global design tokens.
- `src/components` contains the workspace and marketing UI.
- `src/server` contains server-side workspace services and provider integrations.
- `supabase/migrations` defines the database schema, private résumé storage, and access policies.
- `scripts/send-worker.mjs` runs background Gmail sending.

## Supabase Auth setup

1. Create or open your development project in the [Supabase Dashboard](https://supabase.com/dashboard). From **Connect**, copy the Project URL and publishable key into `.env.local` in this directory. Account access does not require the service-role or secret key.

   ```dotenv
   APP_BASE_URL=http://127.0.0.1:3091
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   AUTH_GOOGLE_ENABLED=false
   ```

2. In **Authentication → URL Configuration**, set **Site URL** to the same value as `APP_BASE_URL`. Add `http://127.0.0.1:3091/auth/callback` and `http://127.0.0.1:3091/auth/callback?flow=recovery` under **Redirect URLs**. Use the same host and port in your browser. Keep the Email provider and **Confirm email** enabled. [Redirect URL settings](https://supabase.com/docs/guides/auth/redirect-urls)
3. In **Authentication → Emails → Templates**, replace the confirmation and password-reset link targets with the following. The token links work from another browser and open a page that asks the recipient to continue before the app uses the token. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

   | Template | Link target |
   | --- | --- |
   | Confirm signup | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email` |
   | Reset password | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery` |

   Paste the target inside the template’s existing `href="…"`. The default templates can also use the callback links when opened in the browser that initiated the request.

4. Restart the app on the configured origin. For the example above, run `pnpm dev --hostname 127.0.0.1 --port 3091` after stopping any server already using that port. Test sign-up with your Supabase organization team email, confirm it, sign out, and log back in. Supabase’s built-in mail service sends only to team addresses. Set up [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting outside testers.

### Optional Google sign-in

Enable Google in the Supabase authentication providers. Create a Google OAuth web client, copy the **Supabase callback URL shown on the provider page** to its allowed redirect URIs, and save the Google client ID and secret in Supabase. Set `AUTH_GOOGLE_ENABLED=true` in `.env.local` and restart. This uses identity scopes. Gmail sending is a separate integration. [Supabase Google provider setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## Workspace integrations

Public discovery covers a limited set of indexed profiles. Users can also save profile links manually. The app keeps email enrichment separate from profile discovery. Gmail sends require explicit draft approval and queue submission. Reply outcomes are recorded manually.

### Gmail sending

1. In Google Cloud, enable the Gmail API. Configure Google Auth Platform, add the `https://www.googleapis.com/auth/gmail.send` scope, and add your sending Gmail account as a test user if the OAuth app is in Testing.
2. Create a Web application OAuth client and register the exact `GOOGLE_REDIRECT_URI` as an authorized redirect URI. For the local preview use `http://localhost:3091/api/gmail/callback` and open the app at `http://localhost:3091`. Match `APP_BASE_URL` to that origin.
3. In `.env.local`, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, and the project's server-only `SUPABASE_SECRET_KEY`. Generate `CREDENTIAL_ENCRYPTION_KEY` with `openssl rand -base64 32`. Keep the same encryption key across restarts and keep all secrets server-side.
4. Apply the Supabase migrations and restart the app. In Email Studio, approve a draft, open **Send**, connect Gmail, then select the draft and confirm. Set `DAILY_SEND_LIMIT=50` in the server environment to allow 50 submissions per user per UTC day, counting sent and unresolved attempts. The app falls back to 10 when the setting is missing or invalid.

**Sent** means Gmail accepted the message. For **Uncertain**, check Gmail Sent. The same approved revision is blocked from resubmission after a sent or uncertain attempt to avoid duplicates. [Google Gmail OAuth setup](https://developers.google.com/workspace/gmail/api/auth/web-server)

### AI drafting

1. Apply the AI connections migration and set the server-only `SUPABASE_SECRET_KEY` and `CREDENTIAL_ENCRYPTION_KEY` used for Gmail. Preserve the encryption key across restarts.
2. In workspace **Settings**, connect a personal OpenAI API key or a Gemini API key from Google AI Studio. Each user can connect both and choose a provider for each generation. Provider API usage is billed separately from consumer chat plans.
3. In Email Studio, select up to 20 contacts for an AI batch, optionally choose a résumé version per contact, and set the objective and tone. Generation processes one recipient at a time and saves each result as an editable draft. Keep the tab open and use **Retry failed** to rerun only failed recipients. To regenerate a saved draft, explicitly confirm replacement and review the result again. **Create drafts** remains available for templates and batch setup.

#### Routers and local models

Open **Connect AI models** in Email Studio. For OpenRouter, enter an API key and the exact model ID from its model catalog. For 9Router, configure an upstream provider in its dashboard, then enter its API key and the model or combo ID. Set the server-side `NINEROUTER_BASE_URL` to its OpenAI-compatible URL (for example, `http://127.0.0.1:20128/v1`).

For Ollama, run it in local-only mode (`OLLAMA_NO_CLOUD=1`), install a model, and set the server-side `OLLAMA_BASE_URL` (for example, `http://127.0.0.1:11434`). Connect using the tag shown by `ollama list`. The server must be able to reach the configured endpoint. Loopback refers to the machine or container running Off Campus. Hosted deployments need a server-reachable model service. Keep local endpoints private.

The router and Ollama connections send extracted text from a selected PDF résumé. Scanned PDFs need a selectable text layer for this path. Hosted routers apply their own model pricing and quotas.

### Background email sending

Apply the send queue migration and set a shared server-only `SEND_WORKER_SECRET` (at least 32 characters). Run the web app and `pnpm worker:send` as separate long-running processes. If the worker runs on another machine, set `SEND_WORKER_URL` to the app origin. Supervise both processes so they restart after failures. The browser displays progress and can be closed after confirming a batch.

Queue up to 20 approved drafts per batch. The queue respects the existing UTC daily send cap and resumes deferred items on the next UTC day. Retry is available for confirmed failures. An interrupted Gmail submission with an unknown outcome stays blocked for that revision to avoid duplicate email. Check Gmail Sent for those cases. Draft edits or sender changes can require a fresh approval and queue submission.
