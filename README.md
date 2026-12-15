# Kemisto superadmin

A standalone Next.js app for platform administration, backed by the API and MySQL.

Copy .env.example to .env, configure API_URL and SUPERADMIN_ORIGIN, then run npm ci, npm run build and npm start. Local address is http://localhost:3003.

Use a separately provisioned PlatformAdmin account. Business usernames/passwords and business session cookies do not authenticate here. Public registration is unavailable. The requested account superadmin@yopmail.com is provisioned. Its initial password is saved in the API's ignored local .env. Use Password security to change it after signing in.

The application binds to /platform/state and /platform/commands through an allowlisted same-origin proxy. The proxy forwards only the platform cookie. Business API paths are unavailable through this app.

Manage pharmacy status and the current plan, view pharmacy details and activity, resolve support requests, and confirm externally verified payments with a receipt reference. Records use revision checks to prevent stale overwrites. Password changes revoke other platform sessions. Recovery requires the API's SMTP delivery worker.

No platform operation uses localStorage or sample-store fallback data. The business admin is a separate application and repository.

Run npm run build and npm run typecheck. See ../api/README.md for authentication, provisioning, migration and database integration tests.

## Create a business Admin account

Open **Pharmacies > Create business account**. Enter the pharmacy name, available website address, store phone number, optional city, the Kemisto Complete plan, owner name and owner email. The address is checked automatically while typing and is checked again by the API at creation.

Choose **Owner sets their password** to create an invited owner with a one-time setup link valid for one hour. Copy the link from the success dialog and share it with the owner. The invitation is also queued in the existing mail outbox; email is not claimed as sent. If SMTP is not configured, the dialog explicitly explains that the link must be shared manually. Closing the dialog clears the displayed link from memory.

Choose **Set an initial password** to create an active owner who can immediately use the business Admin login. Passwords must have at least 12 characters. The password is cleared after creation, is not returned by the API and is never included in audit entries or email.

A successful creation refreshes the pharmacy list. The business, draft pharmacy, owner, audit entry and optional invitation records are created atomically. Creation does not sign in as the owner, grant platform access, publish the website, mark the phone verified or record WhatsApp consent. Existing business registration remains available separately.

Verification: `npm test`, `npm run typecheck`, `npm run build`.

## Routes

- `/` redirects to `/overview`.
- `/login` handles platform sign-in. A whitelisted `next` destination returns users to the intended module after sign-in.
- `/overview`: platform totals and navigation shortcuts.
- `/pharmacies`: search/filter pharmacies, manage plans/status and create business accounts.
- `/pharmacies/:id`: pharmacy details and the business-wide maximum store allowance.
- `/partner-applications`: applicant filters, details and manual reviews/interviews.
- `/support`: support requests and resolution.
- `/payments`: external payment confirmation.
- `/subscriptions`: subscription overview.
- `/activity`: all recent activity supplied by the API.
- `/password-security`: platform password management.
- `/recovery`: existing recovery and invitation-token flow.

The `(workspace)` route group uses a shared persistent shell so navigation preserves authenticated workspace state. Sidebar links use `next/link`, expose the active module, close the mobile menu and use real paths instead of hash anchors. Direct requests/refresh load the requested module. A 401 redirects to `/login` with a safe internal return path; protected content is not rendered until the platform state request succeeds. API authorization remains authoritative. Page titles describe the active module. Unknown routes use Next.js 404 handling.

`npm test`, `npm run typecheck`, `npm run build`.

## Single current subscription plan

Subscriptions displays only Kemisto Complete using the API catalog: INR 500 one-time registration per branch, promotional INR 0 monthly subscription for the first 6 months (first 1,000 stores; eligibility confirmed manually), then INR 299/month per branch. There is no yearly choice or tier selector. New business provisioning uses the same plan.

Business owners can send an activation request from Admin > Subscription. Review these under Subscriptions; contact the owner to establish eligibility and payment arrangements for the per-branch registration fee, then mark the request reviewed. Review does not collect money or falsely activate a paid period. Current branch limits remain independently controlled in pharmacy details. Legacy invoices retain their original data; pending obsolete tier requests cannot be marked paid to reactivate an old plan.


## QR inventory

`/qr-codes` generates 1-100 permanent display IDs, lists/searches codes, selects codes across pages and downloads vector A5 PDFs or A4 PDFs with one display (portrait), two displays (landscape), or four labels (portrait). Reprint any selection without generating new IDs. Manage a display to assign/unassign a branch, disable/enable it or inspect assignment history. Reassignment of an existing printed display needs acknowledgement and a fresh server revision. Only active Superadmin accounts may modify mappings. Generation and print errors are shown; no destination is embedded permanently in the QR. Install the API printing dependencies and configure its permanent `QR_PUBLIC_ORIGIN` before printing.
