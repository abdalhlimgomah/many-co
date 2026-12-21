PLANE ADMIN (monitoring + deposit approval)

Order in the Supabase SQL Editor:
  1) the game's 001..006
  2) supabase/007_admin_readonly.sql  (this project)
  3) the game's supabase/008_deposits.sql  (deposit tables + receipt bucket)

Admin login:
  Create a normal Supabase Auth account (email/password), then run:
  insert into public.pg_admins(user_id)
  select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
  on conflict do nothing;

Tabs:
  - Overview, Rounds history, Admin activity: read-only (aggregate counts, past rounds).
  - Deposit requests: shows the player's data and receipt photo. "Approve" adds the amount to the
    player's balance once, inside one database transaction; "Reject" changes nothing. Both are logged in Admin activity.

Run: serve this folder from a static web server (not file://) and sign in.
config.js holds only the public anon key. Never place a service_role key in the browser.

Security notes:
- Every admin RPC checks pg_admins on the server for each request.
- This panel does not call pg_state() (it advances game state).
- No other balance editing, bet control, or round/result controls exist.
