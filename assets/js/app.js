(() => {
const cfg = window.PG_ADMIN_CONFIG || {}, $ = (s) => document.querySelector(s);
const ROOT = document.body.dataset.root || "", PAGE = document.body.dataset.page;
let DEMO = false, client;
try { if (location.search.includes("demo=1")) sessionStorage.pgdemo = "1"; if (location.search.includes("demo=0")) sessionStorage.removeItem("pgdemo"); DEMO = sessionStorage.pgdemo === "1"; } catch (_) {}
let ROLE = "owner"; try { const r = new URLSearchParams(location.search).get("role"); if (r) sessionStorage.pgrole = r; if (DEMO) ROLE = sessionStorage.pgrole || "owner"; } catch (_) {}
const RL = {owner:"مالك", finance:"مالية", viewer:"مشاهد"};
const ACC = {overview:"ofv", deposits:"of", withdrawals:"of", rounds:"ofv", activity:"ofv", team:"o", game:"o", numbers:"o"};
const allowed = (k) => ACC[k].includes(ROLE[0]), CAN = {get req() { return ROLE !== "viewer"; }};
if (PAGE === "login") { DEMO = false; try { sessionStorage.removeItem("pgdemo"); } catch (_) {} }
const RECOVERY = /type=recovery/.test(location.hash), LINKERR = /error_code=|error=access_denied/.test(location.hash);
const esc = (v) => String(v ?? "—").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date = (v) => v ? new Date(v).toLocaleString("ar-EG") : "—";
const money = (n) => Number(n ?? 0).toLocaleString("en-US", {maximumFractionDigits:2});
const num = (n) => Number(n ?? 0).toLocaleString("ar-EG");
const say = (el, m, bad) => { el.textContent = m || ""; el.className = "msg" + (bad ? " err" : ""); };

/* ---------- بيانات تجريبية (للمعاينة بدون صلاحيات) ---------- */
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
const D = {
  numbers: [{id:1,provider:"vf",number:"01000000001",active:true,is_current:true}],
  deposits: [
    {id:1,username:"mostafa_88",amount:500,status:"pending",provider_name:"فودافون كاش",to_number:"01012345678",from_number:"01155544433",balance:120,created_at:ago(1),note:null},
    {id:2,username:"sara.k",amount:1200,status:"pending",provider_name:"انستا باي",to_number:"01012345678",from_number:"01287654321",balance:0,created_at:ago(3),note:"تحويل من حساب أختي"},
    {id:3,username:"ahmed_f",amount:300,status:"approved",provider_name:"فودافون كاش",to_number:"01012345678",from_number:"01099988877",balance:940,created_at:ago(20)},
    {id:4,username:"nour_m",amount:2000,status:"rejected",provider_name:"انستا باي",to_number:"01012345678",from_number:"01233322211",balance:15,created_at:ago(26),note:"الإيصال غير واضح"}],
  withdrawals: [
    {id:1,username:"omar_z",amount:750,status:"pending",provider_name:"فودافون كاش",to_number:"01122233344",balance:60,created_at:ago(2)},
    {id:2,username:"hana_a",amount:400,status:"approved",provider_name:"انستا باي",to_number:"01544433322",balance:10,created_at:ago(30)},
    {id:3,username:"yasser_t",amount:150,status:"cancelled",provider_name:"فودافون كاش",to_number:"01077766655",balance:210,created_at:ago(40)}],
  rounds: Array.from({length:40}, (_, i) => { const p = i % 7 === 3 ? 1.04 : +(1 + ((i * 37) % 90) / 10 + (i % 5) * .6).toFixed(2); return {id:5040 - i, status:"crashed", started_at:ago(i * .1 + .1), crashed_at:ago(i * .1), crash_point:p}; }),
  game: {paused:false, round_id:5041, round_status:"flying"},
  team: [{user_id:"u1",email:"manager@company.com",role:"owner",created_at:ago(900)},{user_id:"u2",email:"support1@company.com",role:"finance",created_at:ago(300)},{user_id:"u3",email:"auditor@company.com",role:"viewer",created_at:ago(50)}],
  activity: [
    {admin_label:"manager@company.com",action:"deposit_approved",created_at:ago(.5)},
    {admin_label:"support1@company.com",action:"withdrawal_approved",created_at:ago(2)},
    {admin_label:"manager@company.com",action:"dashboard_opened",created_at:ago(5)}]
};
const demoRpc = (name, a) => {
  if (name === "pg_is_admin") return true;
  if (name === "pg_admin_deposit_numbers") return D.numbers;
  if (name === "pg_admin_add_deposit_number") { D.numbers.push({id:Date.now(), provider:a.p_provider, number:a.p_number, active:true}); return null; }
  if (name === "pg_admin_set_deposit_number") { D.numbers.find(x => x.id === a.p_id).active = a.p_active; return null; }
  if (name === "pg_admin_delete_deposit_number") { D.numbers = D.numbers.filter(x => x.id !== a.p_id); return null; }
  if (name === "pg_admin_role") return ROLE;
  if (name === "pg_admin_game_status") return D.game;
  if (name === "pg_admin_set_paused") { D.game.paused = a.p_paused; if (a.p_paused) setTimeout(() => D.game.round_status = "crashed", 4000); else D.game.round_status = "waiting"; return null; }
  if (name === "pg_admin_team") return D.team;
  if (name === "pg_admin_set_role") { const t = D.team.find(x => x.user_id === a.p_user); if (t) t.role = a.p_role; return null; }
  if (name === "pg_admin_add") { D.team.push({user_id:"u" + Date.now(), email:a.p_email, role:a.p_role, created_at:new Date().toISOString()}); return null; }
  if (name === "pg_admin_remove") { D.team = D.team.filter(x => x.user_id !== a.p_user); return null; }
  if (name === "pg_admin_overview") return {users_count:1284, rounds_count:5040, crashed_count:5039, bets_count:18732};
  if (name === "pg_admin_rounds") return D.rounds;
  if (name === "pg_admin_activity") return D.activity;
  if (name === "pg_admin_deposits" || name === "pg_admin_withdrawals") { const l = D[name.slice(9)]; return a.p_status === "all" ? l : l.filter(x => x.status === a.p_status); }
  if (name.startsWith("pg_admin_review_")) { const r = D[name.slice(16) + "s"].find(x => x.id === a.p_id); if (r) { r.status = a.p_approve ? "approved" : "rejected"; D.activity.unshift({admin_label:"معاينة تجريبية", action:(name.slice(16)) + (a.p_approve ? "_approved" : "_rejected"), created_at:new Date().toISOString()}); } return null; }
  return null;
};
async function rpc(name, args = {}) {
  if (DEMO) return demoRpc(name, args);
  const {data, error} = await client.rpc(name, args); if (error) throw error; return data;
}
const logAction = async (a) => { try { await rpc("pg_admin_log", {p_action:a}); } catch (_) {} };

/* ---------- الهيكل العام ---------- */
const ic = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const NAV = [
  ["overview","نظرة عامة","M3 12l9-8 9 8M5 10v10h14V10"],
  ["deposits","طلبات الإيداع","M12 4v12m0 0l-4-4m4 4l4-4M5 20h14"],
  ["withdrawals","طلبات السحب","M12 20V8m0 0l-4 4m4-4l4 4M5 4h14"],
  ["rounds","سجل الجولات","M4 20V10m6 10V4m6 16v-7m4 7H2"],
  ["activity","نشاط المشرفين","M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z"],
  ["numbers","أرقام الإيداع","M7 3h10v18H7zM11 18h2"],
  ["game","التحكم باللعبة","M8 5v14l11-7z"],
  ["team","الفريق والصلاحيات","M16 19v-1a4 4 0 00-4-4H8a4 4 0 00-4 4v1M10 11a3 3 0 100-6 3 3 0 000 6zM20 19v-1a3 3 0 00-2-2.8"]];
function shell(title, sub, actions = "") {
  $("#app").innerHTML = `<nav class="side"><div class="brand">لوحة الإدارة<small>Plane</small></div>
    ${NAV.filter(n => allowed(n[0])).map(([k,l,p]) => `<a href="${ROOT}pages/${k}.html" class="${k === PAGE ? "on" : ""}">${ic(p)}${l}${k === "deposits" || k === "withdrawals" ? `<span class="badge hidden" id="b-${k}"></span>` : ""}</a>`).join("")}
    <div class="sp"></div><button id="logout">تسجيل الخروج</button></nav>
    <main class="main">${DEMO ? `<div class="demo">وضع المعاينة: البيانات تجريبية ولا يتم الاتصال بقاعدة البيانات. <a href="?demo=0">إيقاف</a> — الدور: ${Object.keys(RL).map(r => `<a href="?role=${r}">${RL[r]}</a>`).join(" | ")}</div>` : ""}
    <div class="head"><div><h1>${title}</h1><p class="mute">${sub}</p></div><div>${actions}</div></div><div id="view"></div></main>`;
  $("#logout").onclick = async () => { if (client) await client.auth.signOut(); sessionStorage.removeItem("pgdemo"); location.href = ROOT + "index.html"; };
  $("#lightbox").onclick = () => $("#lightbox").classList.add("hidden");
}
async function badges() { if (!CAN.req) return;
  for (const k of ["deposits", "withdrawals"]) { try { const n = ((await rpc("pg_admin_" + k, {p_status:"pending"})) || []).length; const b = $("#b-" + k); b.textContent = n; b.classList.toggle("hidden", !n); } catch (_) {} }
}

/* ---------- الصفحات ---------- */
const pages = {
  async overview() {
    shell("نظرة عامة", "إحصائيات مجمّعة فقط، دون بيانات حسابات فردية.", `<button class="btn" onclick="location.reload()">تحديث</button>`);
    const [o, r, dp, wd] = await Promise.all([rpc("pg_admin_overview"), rpc("pg_admin_rounds", {p_limit:30}), CAN.req ? rpc("pg_admin_deposits", {p_status:"pending"}) : [], CAN.req ? rpc("pg_admin_withdrawals", {p_status:"pending"}) : []]);
    const rs = (r || []).slice().reverse();
    $("#view").innerHTML = `${CAN.req ? `<div class="todo">
        <a href="deposits.html">${num((dp || []).length)} طلب إيداع ينتظر المراجعة</a><a href="withdrawals.html">${num((wd || []).length)} طلب سحب ينتظر المراجعة</a></div>` : ""}
      <div class="stats" style="margin-top:16px">${[["الحسابات", o.users_count],["الجولات", o.rounds_count],["الجولات المكتملة", o.crashed_count],["سجلات الرهانات", o.bets_count]].map(([l, v]) => `<div class="stat"><span>${l}</span><b>${num(v)}</b></div>`).join("")}</div>
      <div class="panel"><h2>نقاط الانتهاء في آخر ${num(rs.length)} جولة</h2><div class="bars">${rs.map(x => `<i class="${x.crash_point < 1.5 ? "lo" : ""}" style="height:${Math.min(100, Math.sqrt(x.crash_point) * 32)}%" title="جولة ${x.id}: ${x.crash_point}x"></i>`).join("")}</div>
      <p class="mute">الأحمر: جولة انتهت قبل 1.5x.</p></div>`;
    badges();
  },
  async rounds() {
    shell("سجل الجولات", "عرض النتائج السابقة فقط.", `<button class="btn" id="exp">تصدير CSV</button>`);
    const rows = (await rpc("pg_admin_rounds", {p_limit:100})) || [];
    $("#view").innerHTML = `<div class="tw"><table><thead><tr><th>الجولة</th><th>الحالة</th><th>البداية</th><th>الانتهاء</th><th>النتيجة</th></tr></thead><tbody>${rows.length ? rows.map(r => `<tr><td>${esc(r.id)}</td><td>${esc(r.status)}</td><td>${esc(date(r.started_at))}</td><td>${esc(date(r.crashed_at))}</td><td>${r.crash_point == null ? "—" : esc(r.crash_point) + "x"}</td></tr>`).join("") : `<tr><td colspan="5" class="empty">لا توجد جولات.</td></tr>`}</tbody></table></div>`;
    $("#exp").onclick = async () => {
      const h = ["id","status","started_at","crashed_at","crash_point"];
      const csv = [h.join(","), ...rows.map(r => h.map(k => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], {type:"text/csv;charset=utf-8"})); a.download = "plane-rounds.csv"; a.click(); await logAction("rounds_exported");
    };
    badges();
  },
  async activity() {
    shell("نشاط المشرفين", "سجل بعمليات المراجعة وفتح اللوحة والتصدير.");
    const L = {dashboard_opened:"فتح اللوحة", rounds_exported:"تصدير الجولات", deposit_approved:"موافقة على إيداع", deposit_rejected:"رفض إيداع", withdrawal_approved:"موافقة على سحب", withdrawal_rejected:"رفض سحب", game_paused:"إيقاف اللعبة", game_resumed:"تشغيل اللعبة"};
    const rows = (await rpc("pg_admin_activity", {p_limit:100})) || [];
    $("#view").innerHTML = `<div class="tw"><table><thead><tr><th>المشرف</th><th>النشاط</th><th>التوقيت</th></tr></thead><tbody>${rows.length ? rows.map(r => `<tr><td>${esc(r.admin_label)}</td><td>${esc(L[r.action] || r.action)}</td><td>${esc(date(r.created_at))}</td></tr>`).join("") : `<tr><td colspan="3" class="empty">لا توجد سجلات.</td></tr>`}</tbody></table></div>`;
    badges();
  }
};
const REQ = {
  deposits: {title:"طلبات الإيداع", sub:"راجع بيانات التحويل وصورة الإيصال ثم وافق أو ارفض. الموافقة تضيف المبلغ لرصيد اللاعب مرة واحدة.", tabs:[["pending","قيد المراجعة"],["approved","تمت الموافقة"],["rejected","مرفوضة"]], st:{pending:"قيد المراجعة",approved:"تمت الموافقة",rejected:"مرفوض"}, ok:"موافقة وإضافة الرصيد", no:"رفض", rev:"pg_admin_review_deposit"},
  withdrawals: {title:"طلبات السحب", sub:"المبلغ يُخصم من رصيد اللاعب لحظة الطلب. حوّل المبلغ يدويًا للرقم المعروض ثم اضغط «تم التحويل». الرفض يرجّع المبلغ للاعب.", tabs:[["pending","قيد المراجعة"],["approved","تمت الموافقة"],["rejected","مرفوضة"],["cancelled","ملغاة"]], st:{pending:"قيد المراجعة",approved:"تمت الموافقة",rejected:"مرفوض",cancelled:"ألغاه اللاعب"}, ok:"تم التحويل — موافقة", no:"رفض وإرجاع المبلغ", rev:"pg_admin_review_withdrawal"}
};
for (const kind of ["deposits", "withdrawals"]) pages[kind] = async function () {
  const C = REQ[kind], isDep = kind === "deposits"; let cur = "pending";
  shell(C.title, C.sub, `<button class="btn" id="rf">تحديث</button>`);
  $("#view").innerHTML = `<div class="tabs" id="tabs"></div><div id="list"></div><p class="msg" id="msg" aria-live="polite"></p>`;
  const load = async () => {
    const [rows, all] = await Promise.all([rpc("pg_admin_" + kind, {p_status:cur}), rpc("pg_admin_" + kind, {p_status:"all"})]);
    const c = {}; (all || []).forEach(r => c[r.status] = (c[r.status] || 0) + 1);
    $("#tabs").innerHTML = C.tabs.map(([k, l]) => `<button data-s="${k}" class="${k === cur ? "on" : ""}">${l} (${num(c[k] || 0)})</button>`).join("");
    const b = $("#b-" + kind); b.textContent = c.pending || 0; b.classList.toggle("hidden", !c.pending);
    $("#list").innerHTML = (rows || []).length ? rows.map(d => `<div class="req ${esc(d.status)}" data-id="${esc(d.id)}"><div>
      <div class="top"><span class="who">${esc(d.username)}</span><span class="pill">${esc(C.st[d.status])}</span></div>
      <div class="amt">${money(d.amount)} <small>ج.م</small></div>
      <dl><dt>الطريقة</dt><dd>${esc(d.provider_name)}</dd><dt>${isDep ? "حوّل إلى" : "حوّل إلى رقمه"}</dt><dd><span class="ltr">${esc(d.to_number)}</span></dd>
      ${isDep ? `<dt>حوّل من</dt><dd><span class="ltr">${esc(d.from_number)}</span></dd>` : ""}<dt>رصيده الآن</dt><dd>${money(d.balance)} ج.م</dd><dt>وقت الطلب</dt><dd>${esc(date(d.created_at))}</dd>${d.note ? `<dt>ملاحظة</dt><dd>${esc(d.note)}</dd>` : ""}</dl></div>
      ${isDep ? `<div class="shot" data-path="${esc(d.proof_path)}">${DEMO ? "الإيصال" : ""}</div>` : ""}
      ${d.status === "pending" ? `<div class="acts"><button class="btn pri" data-a="ok">${C.ok}</button><button class="btn bad" data-a="no">${C.no}</button></div>` : ""}</div>`).join("") : `<p class="empty">لا توجد طلبات هنا.</p>`;
    if (isDep && !DEMO) document.querySelectorAll(".shot").forEach(async el => { const {data} = await client.storage.from("deposit-proofs").createSignedUrl(el.dataset.path, 900); if (data?.signedUrl) { el.style.backgroundImage = `url("${data.signedUrl}")`; el.dataset.url = data.signedUrl; } });
  };
  $("#tabs").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) { cur = b.dataset.s; load().catch(x => say($("#msg"), x.message, 1)); } };
  $("#rf").onclick = () => load().catch(x => say($("#msg"), x.message, 1));
  $("#list").onclick = async (e) => {
    const sh = e.target.closest(".shot"); if (sh?.dataset.url) { $("#lightbox img").src = sh.dataset.url; $("#lightbox").classList.remove("hidden"); return; }
    const btn = e.target.closest("[data-a]"); if (!btn) return;
    const card = btn.closest(".req"), ok = btn.dataset.a === "ok", who = card.querySelector(".who").textContent, amt = card.querySelector(".amt").firstChild.textContent.trim(); let note = null;
    if (ok) { if (!confirm(isDep ? `تأكيد الموافقة؟\nسيُضاف ${amt} ج.م إلى رصيد ${who}.` : `هل حوّلت ${amt} ج.م إلى ${card.querySelector(".ltr").textContent} (${who})؟`)) return; }
    else { note = prompt(isDep ? "سبب الرفض (اختياري):" : `سبب الرفض (اختياري). سيعود ${amt} ج.م إلى رصيد ${who}:`); if (note === null) return; }
    card.querySelectorAll("button").forEach(x => x.disabled = true);
    try { await rpc(C.rev, {p_id:Number(card.dataset.id), p_approve:ok, p_note:note || null}); say($("#msg"), ok ? "تمت الموافقة." : "تم رفض الطلب."); }
    catch (err) { say($("#msg"), /ALREADY_REVIEWED/.test(err.message) ? "تمت مراجعة هذا الطلب من قبل." : "تعذّر التنفيذ: " + err.message, 1); }
    load().catch(() => {});
  };
  await load();
};
pages.game = async function () {
  shell("التحكم باللعبة", "إيقاف الطيارة وتشغيلها من السيرفر. الإيقاف يحصل بعد انتهاء الجولة الحالية.");
  $("#view").innerHTML = `<div class="panel"><h2 id="gs">…</h2><p class="mute" id="gd"></p><div style="margin-top:14px"><button class="btn" id="gb"></button></div></div><p class="msg" id="msg" aria-live="polite"></p>`;
  let st = null;
  const load = async () => { st = await rpc("pg_admin_game_status"); const stopped = st.paused && st.round_status === "crashed";
    $("#gs").textContent = stopped ? "اللعبة متوقفة" : st.paused ? "ستتوقف بعد انتهاء الجولة الحالية" : "اللعبة تعمل";
    $("#gd").textContent = `آخر جولة: ${num(st.round_id)} (${st.round_status}).` + (st.paused ? " اللاعبون يشاهدون رسالة «اللعبة متوقفة مؤقتًا»." : "");
    $("#gb").textContent = st.paused ? "تشغيل اللعبة" : "إيقاف اللعبة"; $("#gb").className = "btn " + (st.paused ? "pri" : "bad"); };
  $("#gb").onclick = async () => { const to = !st.paused;
    if (!confirm(to ? "إيقاف اللعبة بعد انتهاء الجولة الحالية؟" : "تشغيل اللعبة وبدء جولة جديدة؟")) return;
    try { await rpc("pg_admin_set_paused", {p_paused:to}); say($("#msg"), to ? "تم طلب الإيقاف." : "تم التشغيل."); await load(); } catch (x) { say($("#msg"), x.message, 1); } };
  await load(); const t = setInterval(() => load().catch(() => clearInterval(t)), 3000);
};
pages.numbers = async function () {
  shell("أرقام الإيداع", "الأرقام اللي اللاعب بيحوّل عليها. لو المحفظة فيها أكتر من رقم شغال، بيتبدلوا كل 15 دقيقة.");
  const W = [["vf","فودافون كاش"],["et","اتصالات كاش"],["og","أورنج كاش"],["insta","انستا باي"]];
  $("#view").innerHTML = `<p class="msg" id="msg" aria-live="polite"></p>` + W.map(([k, l]) => `<div class="panel" data-p="${k}"><h2>${l}</h2>
    <form style="display:flex;gap:10px;flex-wrap:wrap"><input type="tel" inputmode="numeric" maxlength="11" pattern="01[0-9]{9}" title="11 رقم يبدأ بـ 01" placeholder="01xxxxxxxxx" required style="flex:1;min-width:200px"><button class="btn pri">إضافة رقم</button></form><div class="tw" style="margin-top:12px"><table><tbody></tbody></table></div></div>`).join("");
  const load = async () => { const rows = (await rpc("pg_admin_deposit_numbers")) || [];
    W.forEach(([k]) => { const l = rows.filter(r => r.provider === k);
      $(`[data-p="${k}"] tbody`).innerHTML = l.length ? l.map(r => `<tr data-id="${esc(r.id)}"><td><span class="ltr">${esc(r.number)}</span></td><td>${!r.active ? "متوقف" : r.is_current ? "ظاهر للاعبين الآن" : "في الانتظار"}</td><td><button class="btn" data-a="t" data-on="${r.active ? 1 : ""}">${r.active ? "إيقاف" : "تشغيل"}</button> <button class="btn bad" data-a="d">حذف</button></td></tr>`).join("") : `<tr><td class="empty">مفيش أرقام، اللاعب مش هيقدر يحوّل على المحفظة دي.</td></tr>`; }); };
  const run = async (name, args) => { try { await rpc(name, args); say($("#msg"), "تم الحفظ."); await load(); return true; }
    catch (x) { say($("#msg"), /duplicate/.test(x.message) ? "الرقم ده مضاف قبل كده." : x.message, 1); return false; } };
  $("#view").onsubmit = async (e) => { e.preventDefault(); const i = e.target.querySelector("input"); if (await run("pg_admin_add_deposit_number", {p_provider:e.target.closest("[data-p]").dataset.p, p_number:i.value.trim()})) i.value = ""; };
  $("#view").onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) return; const id = Number(b.closest("tr").dataset.id);
    if (b.dataset.a === "t") run("pg_admin_set_deposit_number", {p_id:id, p_active:!b.dataset.on});
    else if (confirm("حذف الرقم؟")) run("pg_admin_delete_deposit_number", {p_id:id}); };
  await load(); setInterval(() => load().catch(() => {}), 30000);
};
pages.team = async function () {
  shell("الفريق والصلاحيات", "أضف مشرفين وحدد ما يستطيع كل واحد فعله.");
  const opts = (s) => Object.keys(RL).map(r => `<option value="${r}" ${r === s ? "selected" : ""}>${RL[r]}</option>`).join("");
  const ERR = {LAST_OWNER:"لازم يفضل مالك واحد على الأقل.", USER_NOT_FOUND:"مفيش حساب بالبريد ده. لازم يسجّل الأول في Supabase.", CANNOT_REMOVE_SELF:"مينفعش تحذف نفسك.", FORBIDDEN:"ليس لديك صلاحية."};
  const fail = (e) => say($("#msg"), ERR[(e.message || "").match(/[A-Z_]{6,}/)?.[0]] || e.message, 1);
  $("#view").innerHTML = `<div class="panel"><h2>ماذا يستطيع كل دور؟</h2><dl><dt>مالك</dt><dd>كل شيء، وإدارة الفريق</dd><dt>مالية</dt><dd>مراجعة الإيداع والسحب، وكل صفحات المشاهدة</dd><dt>مشاهد</dt><dd>النظرة العامة وسجل الجولات والنشاط فقط</dd></dl></div>
    <div class="panel"><h2>إضافة مشرف</h2><form id="af" style="display:flex;gap:10px;flex-wrap:wrap"><input id="ae" type="email" placeholder="البريد الإلكتروني" required style="flex:1;min-width:220px"><select id="ar" class="btn">${opts("viewer")}</select><button class="btn pri">إضافة</button></form></div>
    <p class="msg" id="msg" aria-live="polite"></p><div class="tw"><table><thead><tr><th>المشرف</th><th>الدور</th><th>أُضيف</th><th></th></tr></thead><tbody id="tl"></tbody></table></div>`;
  const load = async () => { const rows = (await rpc("pg_admin_team")) || [];
    $("#tl").innerHTML = rows.map(r => `<tr data-u="${esc(r.user_id)}"><td>${esc(r.email)}</td><td><select class="btn" data-r>${opts(r.role)}</select></td><td>${esc(date(r.created_at))}</td><td><button class="btn bad" data-rm>حذف</button></td></tr>`).join(""); };
  $("#af").onsubmit = async (e) => { e.preventDefault(); try { await rpc("pg_admin_add", {p_email:$("#ae").value, p_role:$("#ar").value}); say($("#msg"), "تمت الإضافة."); $("#ae").value = ""; await load(); } catch (x) { fail(x); } };
  $("#tl").onchange = async (e) => { const t = e.target.closest("[data-r]"); if (!t) return; try { await rpc("pg_admin_set_role", {p_user:t.closest("tr").dataset.u, p_role:t.value}); say($("#msg"), "تم تحديث الدور."); } catch (x) { fail(x); await load(); } };
  $("#tl").onclick = async (e) => { if (!e.target.closest("[data-rm]")) return; const tr = e.target.closest("tr"); if (!confirm("حذف " + tr.children[0].textContent + " من المشرفين؟")) return; try { await rpc("pg_admin_remove", {p_user:tr.dataset.u}); await load(); } catch (x) { fail(x); } };
  await load();
};
async function recoveryView() {
  $("#app").innerHTML = `<section class="login"><h1>كلمة مرور جديدة</h1><p class="mute">اكتب كلمة المرور الجديدة لحسابك.</p>
    <form id="f"><label>كلمة المرور الجديدة<input id="p1" type="password" minlength="8" autocomplete="new-password" required></label><label>تأكيد كلمة المرور<input id="p2" type="password" minlength="8" autocomplete="new-password" required></label><button class="btn pri" type="submit">حفظ كلمة المرور</button></form>
    <p class="msg" id="m" aria-live="polite"></p><a class="btn" href="index.html" style="width:100%;text-align:center">الرجوع لتسجيل الدخول</a></section>`;
  const dead = (t) => { say($("#m"), t, 1); $("#f").remove(); };
  if (LINKERR) return dead("الرابط انتهت صلاحيته أو اتستخدم قبل كده. اطلب رابط جديد من Supabase.");
  const {data:{session}} = await client.auth.getSession();
  if (!session) return dead("الرابط مش صالح. اطلب رابط جديد.");
  $("#f").onsubmit = async (e) => { e.preventDefault();
    if ($("#p1").value !== $("#p2").value) return say($("#m"), "كلمتا المرور مش متطابقتين.", 1);
    const {error} = await client.auth.updateUser({password:$("#p1").value});
    if (error) return say($("#m"), error.message, 1);
    await client.auth.signOut(); history.replaceState(null, "", location.pathname);
    say($("#m"), "تم تغيير كلمة المرور. جارٍ التحويل لتسجيل الدخول…"); setTimeout(() => location.replace(location.pathname), 1500); };
}
pages.login = async function () {
  if (RECOVERY || LINKERR) return recoveryView();
  $("#app").innerHTML = `<section class="login"><h1>دخول المشرف</h1><p class="mute">استخدم حسابًا مضافًا إلى قائمة المشرفين.</p>
    <form id="f"><label>البريد الإلكتروني<input id="em" type="email" autocomplete="username" required></label><label>كلمة المرور<input id="pw" type="password" autocomplete="current-password" required></label><button class="btn pri" type="submit">دخول</button></form>
    <p class="msg" id="m" aria-live="polite"></p><a class="btn" href="pages/overview.html?demo=1" style="width:100%;text-align:center">معاينة بيانات تجريبية</a></section>`;
  if (location.search.includes("denied")) say($("#m"), "الحساب ده مش مضاف كمشرف في قاعدة البيانات.", 1);
  $("#f").onsubmit = async (e) => { e.preventDefault(); say($("#m"), "جارٍ الدخول…");
    const {error} = await client.auth.signInWithPassword({email:$("#em").value.trim(), password:$("#pw").value});
    if (error) return say($("#m"), error.message, 1);
    try { if ((await rpc("pg_is_admin")) !== true) throw 0; await logAction("dashboard_opened"); location.href = "pages/overview.html"; }
    catch (_) { await client.auth.signOut(); say($("#m"), "الحساب ده مش مضاف كمشرف في قاعدة البيانات.", 1); } };
};

(async () => {
  try {
    if (!DEMO) {
      if (!cfg.url || !window.supabase) { document.body.innerHTML = "<p style='padding:24px'>راجع config.js ومكتبة Supabase.</p>"; return; }
      client = window.supabase.createClient(cfg.url, cfg.anonKey);
      if (PAGE !== "login") { const {data:{session}} = await client.auth.getSession(); if (!session) return location.replace(ROOT + "index.html"); try { if ((await rpc("pg_is_admin")) !== true) throw 0; } catch (_) { await client.auth.signOut(); return location.replace(ROOT + "index.html?denied=1"); } }
    }
    if (PAGE !== "login") { if (!DEMO) ROLE = (await rpc("pg_admin_role")) || "viewer"; if (!allowed(PAGE)) return location.replace(ROOT + "pages/overview.html"); }
    await pages[PAGE]();
  } catch (err) { const v = $("#view") || $("#app"); v.insertAdjacentHTML("afterbegin", `<p class="msg err">${esc(err.message)}</p>`); }
})();
})();
