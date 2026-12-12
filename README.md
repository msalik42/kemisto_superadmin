# Kemisto superadmin

A standalone Next.js app for platform administration, backed by the API and MySQL.

Copy .env.example to .env, configure API_URL and SUPERADMIN_ORIGIN, then run npm ci, npm run build and npm start. Local address is http://localhost:3003.

Use a separately provisioned PlatformAdmin account. Business usernames/passwords and business session cookies do not authenticate here. Public registration is unavailable. The requested account superadmin@yopmail.com is provisioned. Its initial password is saved in the API's ignored local .env. Use Password security to change it after signing in.

The application binds to /platform/state and /platform/commands through an allowlisted same-origin proxy. The proxy forwards only the platform cookie. Business API paths are unavailable through this app.

Manage pharmacy status and plans, view pharmacy details and activity, resolve support requests, and confirm externally verified payments with a receipt reference. Records use revision checks to prevent stale overwrites. Password changes revoke other platform sessions. Recovery requires the API's SMTP delivery worker.

No platform operation uses localStorage or sample-store fallback data. The business admin is a separate application and repository.

Run npm run build and npm run typecheck. See ../api/README.md for authentication, provisioning, migration and database integration tests.
