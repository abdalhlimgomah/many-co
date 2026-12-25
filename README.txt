PLANE ADMIN (monitoring + deposit approval + withdrawal review)

Order in the Supabase SQL Editor:
  1) the game's 001..006
  2) supabase/007_admin_readonly.sql  (this project)
  3) the game's supabase/008_deposits.sql  (deposit tables + receipt bucket)
  4) the game's supabase/009_withdrawals.sql  (withdrawal table + functions)

Admin login:
  Create a normal Supabase Auth account (email/password), then run:
  insert into public.pg_admins(user_id)
  select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
  on conflict do nothing;

Tabs:
  - Overview, Rounds history, Admin activity: read-only (aggregate counts, past rounds).
  - Deposit requests: shows the player's data and receipt photo. "Approve" adds the amount to the
    player's balance once, inside one database transaction; "Reject" changes nothing. Both are logged in Admin activity.

  - Withdrawal requests: the amount is already taken from the player's balance when he asks. Send the money by hand to the
    number shown, then "Approve" (nothing changes in the balance). "Reject" returns the amount to the player. A player can also cancel
    his own pending request (shown as cancelled). Approve/Reject are logged in Admin activity.

Run: serve this folder from a static web server (not file://) and sign in.
config.js holds only the public anon key. Never place a service_role key in the browser.

Security notes:
- Every admin RPC checks pg_admins on the server for each request.
- This panel does not call pg_state() (it advances game state).
- No other balance editing, bet control, or round/result controls exist.

الأدوار (010_roles_permissions.sql، شغّله بعد 009):
  owner = كل شيء + الفريق | finance = مراجعة الإيداع والسحب | viewer = نظرة عامة وجولات ونشاط.
  حماية المراجعة (موافقة/رفض) مفروضة في قاعدة البيانات. إخفاء الصفحات في الواجهة تنظيم فقط.
  معاينة بدون صلاحيات: pages/overview.html?demo=1&role=finance (أو viewer / owner).

إيقاف/تشغيل اللعبة (011_game_pause.sql، شغّله بعد كل ما سبق):
  صفحة pages/game.html (للمالك فقط). الإيقاف بعد انتهاء الجولة الحالية، والتشغيل يبدأ جولة جديدة تلقائيًا.
  لازم تستبدل ملفات اللعبة بنسخة plane-game-v55 عشان اللاعبين يشوفوا رسالة الإيقاف.

غرف الرصيد (012_rooms.sql، شغّله بعد 011): 9 غرف، كل غرفة بجولاتها المستقلة. اللاعب يُنقل تلقائيًا بين الجولات حسب رصيده.
  قبل التشغيل: أوقف اللعبة من صفحة «التحكم باللعبة» وانتظر نهاية الجولة، ثم شغّل الملف، ثم شغّل اللعبة.
  حدود الرهان لكل غرفة: update public.pg_rooms set min_bet = 10, max_bet = 500 where code = 'room_1000';
