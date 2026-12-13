# Kemisto superadmin

A standalone Next.js app for platform administration, backed by the API and MySQL.

Copy .env.example to .env, configure API_URL and SUPERADMIN_ORIGIN, then run npm ci, npm run build and npm start. Local address is http://localhost:3003.

Use a separately provisioned PlatformAdmin account. Business usernames/passwords and business session cookies do not authenticate here. Public registration is unavailable. The requested account superadmin@yopmail.com is provisioned. Its initial password is saved in the API's ignored local .env. Use Password security to change it after signing in.

The application binds to /platform/state and /platform/commands through an allowlisted same-origin proxy. The proxy forwards only the platform cookie. Business API paths are unavailable through this app.

Manage pharmacy status and plans, view pharmacy details and activity, resolve support requests, and confirm externally verified payments with a receipt reference. Records use revision checks to prevent stale overwrites. Password changes revoke other platform sessions. Recovery requires the API's SMTP delivery worker.

No platform operation uses localStorage or sample-store fallback data. The business admin is a separate application and repository.

Run npm run build and npm run typecheck. See ../api/README.md for authentication, provisioning, migration and database integration tests.

## Create a business Admin account

Open **Pharmacies > Create business account**. Enter the pharmacy name, available website address, store phone number, optional city, plan, owner name and owner email. The address is checked automatically while typing and is checked again by the API at creation.

Choose **Owner sets their password** to create an invited owner with a one-time setup link valid for one hour. Copy the link from the success dialog and share it with the owner. The invitation is also queued in the existing mail outbox; email is not claimed as sent. If SMTP is not configured, the dialog explicitly explains that the link must be shared manually. Closing the dialog clears the displayed link from memory.

Choose **Set an initial password** to create an active owner who can immediately use the business Admin login. Passwords must have at least 12 characters. The password is cleared after creation, is not returned by the API and is never included in audit entries or email.

A successful creation refreshes the pharmacy list. The business, draft pharmacy, owner, audit entry and optional invitation records are created atomically. Creation does not sign in as the owner, grant platform access, publish the website, mark the phone verified or record WhatsApp consent. Existing business registration remains available separately.

Verification: `npm test`, `npm run typecheck`, `npm run build`.
