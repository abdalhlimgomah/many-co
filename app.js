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
      `<tr><td>${esc(r.admin_label)}</td><td>${esc(ACT_LABEL[r.action] || r.action)}</td><td>${esc(date(r.created_at))}</td></tr>`
    ).join("") : '<tr><td colspan="3">لا توجد سجلات.</td></tr>';
  }

  const DEP_TABS = [["pending","قيد المراجعة"],["approved","تمت الموافقة"],["rejected","مرفوضة"]];
  const DEP_ST = {pending:"قيد المراجعة", approved:"تمت الموافقة", rejected:"مرفوض"};
  const ACT_LABEL = {dashboard_opened:"فتح اللوحة", rounds_exported:"تصدير الجولات", deposit_approved:"موافقة على إيداع", deposit_rejected:"رفض إيداع", withdrawal_approved:"موافقة على سحب", withdrawal_rejected:"رفض سحب"};
  const money = (n) => Number(n ?? 0).toLocaleString("en-US", {maximumFractionDigits:2});
  let depStatus = "pending";

  async function depCounts() {
    const rows = await rpc("pg_admin_deposits", {p_status:"all"});
    const c = {pending:0, approved:0, rejected:0};
    (rows || []).forEach(r => { if (c[r.status] !== undefined) c[r.status]++; });
    const b = $("depBadge"); b.textContent = c.pending; b.classList.toggle("hidden", !c.pending);
    return c;
  }

  async function loadDeposits() {
    const [rows, c] = await Promise.all([rpc("pg_admin_deposits", {p_status: depStatus}), depCounts()]);
    $("depTabs").innerHTML = DEP_TABS.map(([k,l]) =>
      `<button data-s="${k}" class="${k===depStatus?"active":""}">${l} (${c[k]})</button>`).join("");
    const list = rows || [];
    $("depList").innerHTML = list.length ? list.map(d => `
      <div class="dep ${esc(d.status)}" data-id="${esc(d.id)}">
        <div>
          <div class="dep-top"><span class="dep-who">${esc(d.username)}</span><span class="dep-st">${esc(DEP_ST[d.status])}</span></div>
          <div class="dep-amt">${money(d.amount)} <small>ج.م</small></div>
          <dl>
            <dt>الطريقة</dt><dd>${esc(d.provider_name)}</dd>
            <dt>حوّل إلى</dt><dd><span class="ltr">${esc(d.to_number)}</span></dd>
            <dt>حوّل من</dt><dd><span class="ltr">${esc(d.from_number)}</span></dd>
            <dt>رصيده الآن</dt><dd>${money(d.balance)} ج.م</dd>
            <dt>وقت الطلب</dt><dd>${esc(date(d.created_at))}</dd>
            ${d.note ? `<dt>ملاحظة</dt><dd>${esc(d.note)}</dd>` : ""}
          </dl>
        </div>
        <div class="dep-img" data-path="${esc(d.proof_path)}" title="تكبير الصورة"></div>
        ${d.status === "pending" ? `<div class="dep-acts"><button class="primary" data-a="ok">موافقة وإضافة الرصيد</button><button class="danger" data-a="no">رفض</button></div>` : ""}
      </div>`).join("") : '<p class="muted" style="margin-top:22px">لا توجد طلبات هنا.</p>';
    document.querySelectorAll(".dep-img").forEach(async el => {
      const {data} = await client.storage.from("deposit-proofs").createSignedUrl(el.dataset.path, 900);
      if (data && data.signedUrl) { el.style.backgroundImage = `url("${data.signedUrl}")`; el.dataset.url = data.signedUrl; }
    });
  }

  $("depTabs").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-s]"); if (!b) return;
    depStatus = b.dataset.s;
    try { await loadDeposits(); } catch (err) { say($("depStatus"), err.message, true); }
  });
  $("depRefresh").addEventListener("click", async () => {
    try { say($("depStatus"), ""); await loadDeposits(); } catch (err) { say($("depStatus"), err.message, true); }
  });
  $("depList").addEventListener("click", async (e) => {
    const img = e.target.closest(".dep-img");
    if (img && img.dataset.url) { $("lightbox").querySelector("img").src = img.dataset.url; $("lightbox").classList.remove("hidden"); return; }
    const btn = e.target.closest("[data-a]"); if (!btn) return;
    const card = btn.closest(".dep"), id = Number(card.dataset.id), ok = btn.dataset.a === "ok";
    const who = card.querySelector(".dep-who").textContent, amt = card.querySelector(".dep-amt").firstChild.textContent.trim();
    let note = null;
    if (ok) { if (!confirm(`تأكيد الموافقة؟\nسيُضاف ${amt} ج.م إلى رصيد ${who}.`)) return; }
    else { note = prompt("سبب الرفض (اختياري):"); if (note === null) return; }
    card.querySelectorAll("button").forEach(x => x.disabled = true);
    try {
      await rpc("pg_admin_review_deposit", {p_id:id, p_approve:ok, p_note:note || null});
      say($("depStatus"), ok ? "تمت الموافقة وأُضيف الرصيد." : "تم رفض الطلب.");
    } catch (err) {
      say($("depStatus"), /ALREADY_REVIEWED/.test(err.message) ? "تمت مراجعة هذا الطلب من قبل." : "تعذّر التنفيذ: " + err.message, true);
    }
    try { await loadDeposits(); await loadActivity(); } catch (_) {}
  });

  const WD_TABS = [["pending","قيد المراجعة"],["approved","تمت الموافقة"],["rejected","مرفوضة"],["cancelled","ملغاة"]];
  const WD_ST = {pending:"قيد المراجعة", approved:"تمت الموافقة", rejected:"مرفوض", cancelled:"ألغاه اللاعب"};
  let wdStatus = "pending";

  async function wdCounts() {
    const rows = await rpc("pg_admin_withdrawals", {p_status:"all"});
    const c = {pending:0, approved:0, rejected:0, cancelled:0};
    (rows || []).forEach(r => { if (c[r.status] !== undefined) c[r.status]++; });
    const b = $("wdBadge"); b.textContent = c.pending; b.classList.toggle("hidden", !c.pending);
    return c;
  }

  async function loadWithdrawals() {
    const [rows, c] = await Promise.all([rpc("pg_admin_withdrawals", {p_status: wdStatus}), wdCounts()]);
    $("wdTabs").innerHTML = WD_TABS.map(([k,l]) =>
      `<button data-s="${k}" class="${k===wdStatus?"active":""}">${l} (${c[k]})</button>`).join("");
    const list = rows || [];
    $("wdList").innerHTML = list.length ? list.map(d => `
      <div class="dep wd ${esc(d.status)}" data-id="${esc(d.id)}">
        <div>
          <div class="dep-top"><span class="dep-who">${esc(d.username)}</span><span class="dep-st">${esc(WD_ST[d.status])}</span></div>
          <div class="dep-amt">${money(d.amount)} <small>ج.م</small></div>
          <dl>
            <dt>الطريقة</dt><dd>${esc(d.provider_name)}</dd>
            <dt>حوّل إلى رقمه</dt><dd><span class="ltr">${esc(d.to_number)}</span></dd>
            <dt>رصيده الآن</dt><dd>${money(d.balance)} ج.م</dd>
            <dt>وقت الطلب</dt><dd>${esc(date(d.created_at))}</dd>
            ${d.note ? `<dt>ملاحظة</dt><dd>${esc(d.note)}</dd>` : ""}
          </dl>
        </div>
        ${d.status === "pending" ? `<div class="dep-acts"><button class="primary" data-a="ok">تم التحويل — موافقة</button><button class="danger" data-a="no">رفض وإرجاع المبلغ</button></div>` : ""}
      </div>`).join("") : '<p class="muted" style="margin-top:22px">لا توجد طلبات هنا.</p>';
  }

  $("wdTabs").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-s]"); if (!b) return;
    wdStatus = b.dataset.s;
    try { await loadWithdrawals(); } catch (err) { say($("wdStatus"), err.message, true); }
  });
  $("wdRefresh").addEventListener("click", async () => {
    try { say($("wdStatus"), ""); await loadWithdrawals(); } catch (err) { say($("wdStatus"), err.message, true); }
  });
  $("wdList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-a]"); if (!btn) return;
    const card = btn.closest(".dep"), id = Number(card.dataset.id), ok = btn.dataset.a === "ok";
    const who = card.querySelector(".dep-who").textContent, amt = card.querySelector(".dep-amt").firstChild.textContent.trim();
    const num = card.querySelector(".ltr").textContent;
    let note = null;
    if (ok) { if (!confirm(`هل حوّلت ${amt} ج.م إلى الرقم ${num} (${who})؟\nالموافقة تعني أن التحويل تم.`)) return; }
    else { note = prompt(`سبب الرفض (اختياري). سيعود ${amt} ج.م إلى رصيد ${who}:`); if (note === null) return; }
    card.querySelectorAll("button").forEach(x => x.disabled = true);
    try {
      await rpc("pg_admin_review_withdrawal", {p_id:id, p_approve:ok, p_note:note || null});
      say($("wdStatus"), ok ? "تمت الموافقة على السحب." : "تم رفض الطلب وأُرجع المبلغ للاعب.");
    } catch (err) {
      say($("wdStatus"), /ALREADY_REVIEWED/.test(err.message) ? "تمت مراجعة هذا الطلب من قبل (أو ألغاه اللاعب)." : "تعذّر التنفيذ: " + err.message, true);
    }
    try { await loadWithdrawals(); await loadActivity(); } catch (_) {}
  });
  $("lightbox").addEventListener("click", () => $("lightbox").classList.add("hidden"));

  async function openDashboard() {
    const allowed = await rpc("pg_is_admin");
    if (allowed !== true) throw new Error("الحساب ده مش مضاف كمشرف في قاعدة البيانات.");
    showLoggedIn(true);
    await logAction("dashboard_opened");
    await Promise.all([loadOverview(), loadRounds(), loadActivity(), depCounts().catch(() => {}), wdCounts().catch(() => {})]);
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
    try { await loadOverview(); await loadRounds(); await loadActivity(); await depCounts(); await wdCounts(); }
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
      if (btn.dataset.page === "deposits") await loadDeposits();
      if (btn.dataset.page === "withdrawals") await loadWithdrawals();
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