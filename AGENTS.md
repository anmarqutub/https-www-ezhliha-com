# Architecture rules
- Provider visit reports use security-invoker RPCs with explicit admin checks and existing RLS; visitor identities must never be available to non-admins.
- Keep the provider visit reporting UI in its focused component and Saudi-calendar date conversion in a shared helper so ranking and details always use identical inclusive calendar-day bounds.
- Paginate visitor details in the database to avoid silently losing rows to the Data API response limit.
