PLANE ADMIN — READ-ONLY SECURE STARTER

1) Supabase SQL Editor:
   Run supabase/007_admin_readonly.sql AFTER the project's existing SQL migrations.

2) Create the admin login:
   Create a normal account using Supabase Auth (email/password).
   In SQL Editor, add that account to pg_admins:
   insert into public.pg_admins(user_id)
   select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
   on conflict do nothing;

   Replace YOUR_ADMIN_EMAIL with the email of the intended admin account.
   The dashboard rejects accounts not present in pg_admins.

3) Configure:
   config.js already contains the project's Supabase URL and public anon key.
   The anon key is intended for browser use. Never place a service_role key here.

4) Run:
   Serve this folder from a local/static web server (not by opening file:// directly),
   then sign in with the admin email and password.

Security notes:
- This panel does not call pg_state(). In this project pg_state() calls pg_advance(),
  which can advance game state; it is therefore unsuitable for a read-only dashboard.
- Dashboard RPCs check pg_admins server-side on every request.
- Only aggregate account counts and historical round information are shown.
- No account balance editing, bet control, deposits/withdrawals, or round/result controls.
- The activity log records dashboard opening and CSV export.
- Do not grant service_role credentials to the browser or commit secrets to source control.
