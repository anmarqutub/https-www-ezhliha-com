# Architecture rules
- Provider visit reports use security-invoker RPCs with explicit admin checks and existing RLS; visitor identities must never be available to non-admins.
- Keep the provider visit reporting UI in its focused component and Saudi-calendar date conversion in a shared helper so ranking and details always use identical inclusive calendar-day bounds.
- Paginate visitor details in the database to avoid silently losing rows to the Data API response limit.
- Register customer devices through a service-only, per-user transaction-locked RPC after verifying caller identity; keep browser device IDs stable across sign-out to avoid false device inflation.
- Keep rejected-device errors in shared auth state and withhold the client session until device validation succeeds so login redirects cannot hide the rejection.
- Render account-access messages with the shared AccountAccessMessage component so the support phone links to WhatsApp in both login errors and toasts.
