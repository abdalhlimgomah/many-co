(() => {
  const cfg = window.PG_ADMIN_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const loginCard = $("loginCard"), dashboard = $("dashboard");
  const loginMessage = $("loginMessage"), statusEl = $("status");
  let client, roundsCache = [];

  const say = (el, msg, bad=false) => { el.textContent = msg || ""; el.className = "message" + (bad ? " error" : ""); };
  const esc = (v) => String(v ?? "—").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const date = (v) => v ? new Date(v).toLocaleString("ar-EG") : "—";

  function showLoggedIn(on) {
    loginCard.classList.toggle("hidden", on);
    dashboard.classList.toggle("hidden", !on);
    $("logout").classList.toggle("hidden", !on);
  }

  async function rpc(name, args={}) {
    const {data,error} = await client.rpc(name,args);
    if (error) throw error;
    return data;
  }

  async function logAction(action) {
    try { await rpc("pg_admin_log", {p_action: action}); } catch (_) {}
  }

  async function loadOverview() {
    say(statusEl, "جارٍ تحميل الإحصائيات…");
    const data = await rpc("pg_admin_overview");
    $("usersCount").textContent = Number(data.users_count ?? 0).toLocaleString("ar-EG");
    $("roundsCount").textContent = Number(data.rounds_count ?? 0).toLocaleString("ar-EG");
    $("crashedCount").textContent = Number(data.crashed_count ?? 0).toLocaleString("ar-EG");
    $("betsCount").textContent = Number(data.bets_count ?? 0).toLocaleString("ar-EG");
    say(statusEl, "تم التحديث بنجاح.");
  }

  async function loadRounds() {
    const data = await rpc("pg_admin_rounds", {p_limit: 100});
    roundsCache = Array.isArray(data) ? data : [];
    $("roundRows").innerHTML = roundsCache.length ? roundsCache.map(r =>
      `<tr><td>${esc(r.id)}</td><td>${esc(r.status)}</td><td>${esc(date(r.started_at))}</td><td>${esc(date(r.crashed_at))}</td><td>${r.crash_point == null ? "—" : esc(r.crash_point)}</td></tr>`
    ).join("") : '<tr><td colspan="5">لا توجد جولات.</td></tr>';
  }

  async function loadActivity() {
    const data = await rpc("pg_admin_activity", {p_limit: 100});
    $("activityRows").innerHTML = data?.length ? data.map(r =>
      `<tr><td>${esc(r.admin_label)}</td><td>${esc(r.action)}</td><td>${esc(date(r.created_at))}</td></tr>`
    ).join("") : '<tr><td colspan="3">لا توجد سجلات.</td></tr>';
  }

  async function openDashboard() {
    const allowed = await rpc("pg_is_admin");
    if (allowed !== true) throw new Error("الحساب ده مش مضاف كمشرف في قاعدة البيانات.");
    showLoggedIn(true);
    await logAction("dashboard_opened");
    await Promise.all([loadOverview(), loadRounds(), loadActivity()]);
  }

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    say(loginMessage, "جارٍ تسجيل الدخول…");
    try {
      const {error} = await client.auth.signInWithPassword({
        email: $("email").value.trim(), password: $("password").value
      });
      if (error) throw error;
      await openDashboard();
    } catch (err) {
      await client.auth.signOut();
      showLoggedIn(false);
      say(loginMessage, err.message || "تعذر تسجيل الدخول.", true);
    }
  });

  $("logout").addEventListener("click", async () => {
    await client.auth.signOut();
    showLoggedIn(false);
    say(loginMessage, "تم تسجيل الخروج.");
  });

  $("refresh").addEventListener("click", async () => {
    try { await loadOverview(); await loadRounds(); await loadActivity(); }
    catch (err) { say(statusEl, err.message, true); }
  });

  $("export").addEventListener("click", async () => {
    try {
      const rows = roundsCache;
      const header = ["id","status","started_at","crashed_at","crash_point"];
      const csv = [header.join(","), ...rows.map(r => header.map(k => `"${String(r[k] ?? "").replace(/"/g,'""')}"`).join(","))].join("\n");
      const blob = new Blob(["\uFEFF" + csv], {type:"text/csv;charset=utf-8"});
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = "plane-rounds.csv"; a.click(); URL.revokeObjectURL(a.href);
      await logAction("rounds_exported");
      await loadActivity();
    } catch (err) { say(statusEl, err.message, true); }
  });

  document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", async () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
    $(btn.dataset.page + "Page").classList.remove("hidden");
    try {
      if (btn.dataset.page === "rounds") await loadRounds();
      if (btn.dataset.page === "activity") await loadActivity();
    } catch (err) { say(statusEl, err.message, true); }
  }));

  async function init() {
    if (!cfg.url || !cfg.anonKey || !window.supabase) {
      say(loginMessage, "راجع إعدادات config.js ومكتبة Supabase.", true); return;
    }
    client = window.supabase.createClient(cfg.url, cfg.anonKey);
    const {data:{session}} = await client.auth.getSession();
    if (session) {
      try { await openDashboard(); }
      catch (err) { await client.auth.signOut(); showLoggedIn(false); say(loginMessage, err.message, true); }
    }
    client.auth.onAuthStateChange(async (_event, sessionNow) => {
      if (!sessionNow) showLoggedIn(false);
    });
  }
  init();
})();