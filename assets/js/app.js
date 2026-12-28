(() => {
const cfg = window.PG_ADMIN_CONFIG || {}, $ = (s) => document.querySelector(s);
const ROOT = document.body.dataset.root || "", PAGE = document.body.dataset.page;
let DEMO = false, client;
try { if (location.search.includes("demo=1")) sessionStorage.pgdemo = "1"; if (location.search.includes("demo=0")) sessionStorage.removeItem("pgdemo"); DEMO = sessionStorage.pgdemo === "1"; } catch (_) {}
let MISSING = false, ROLE = "owner"; try { const r = new URLSearchParams(location.search).get("role"); if (r) sessionStorage.pgrole = r; if (DEMO) ROLE = sessionStorage.pgrole || "owner"; } catch (_) {}
const RL = {owner:"مالك", finance:"مالية", viewer:"مشاهد"};
const ACC = {overview:"ofv", deposits:"of", withdrawals:"of", rounds:"ofv", activity:"ofv", team:"o", accounts:"of", profiles:"of", profile:"of", predictions:"of", messages:"of", numbers:"o", game:"o", rooms:"ofv"};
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
  rooms: [1000,2000,3000,4000,5000,17000,20000,27000,34000].map((n, i) => ({room_id:i + 1, code:"room_" + n, label:"غرفة " + n, paused:false, players:[120,85,60,41,33,12,7,4,2][i], rounds_24h:[480,470,455,430,400,300,210,120,60][i], bets_24h:[2400,1900,1300,900,700,210,120,60,22][i], staked_24h:n * [30,22,15,9,6,4,3,2,1][i], paid_24h:n * [28.4,21.1,14.7,8.5,6.3,3.7,2.8,1.9,.9][i]})),
  game: {paused:false, round_id:5041, round_status:"flying"},
  team: [{user_id:"u1",email:"manager@company.com",role:"owner",created_at:ago(900)},{user_id:"u2",email:"support1@company.com",role:"finance",created_at:ago(300)},{user_id:"u3",email:"auditor@company.com",role:"viewer",created_at:ago(50)}],
  activity: [
    {admin_label:"manager@company.com",action:"deposit_approved",created_at:ago(.5)},
    {admin_label:"support1@company.com",action:"withdrawal_approved",created_at:ago(2)},
    {admin_label:"manager@company.com",action:"dashboard_opened",created_at:ago(5)}],
  profiles: [
    {user_id:"a0",username:"mostafa_88",email:"mostafa_88@example.com",full_name:"مصطفى محمد علي",balance:120,account_created_at:ago(1200),frozen:false,
      family_name:"علي",first_name:"مصطفى",other_family_name:"محمد",birth_calendar:"gregorian",birth_date:"1995-04-12",
      region:"القاهرة",city:"مدينة نصر",address:"شارع عباس العقاد، عمارة 12، الدور الثالث",doc_type:"بطاقة الهوية الشخصية",
      doc_serial:"A1234567",doc_number:"29805123456789",issue_date:"2021-06-01",issue_authority:"مصلحة الأحوال المدنية",tax_id:"512345678901",
      created_at:ago(30),updated_at:ago(2)},
    {user_id:"a1",username:"sara.k",email:"sara.k@example.com",full_name:"سارة كريم محمود",balance:0,account_created_at:ago(700),frozen:false,
      family_name:"محمود",first_name:"سارة",other_family_name:"كريم",birth_calendar:"gregorian",birth_date:"1998-11-03",
      region:"الجيزة",city:"6 أكتوبر",address:"الحي السابع، شارع النخيل، فيلا 5",doc_type:"رخصة القيادة",
      doc_serial:"D9876543",doc_number:"29911031234567",issue_date:"2022-02-14",issue_authority:"إدارة مرور الجيزة",tax_id:null,
      created_at:ago(20),updated_at:ago(26)},
    {user_id:"a2",username:"nour_m",email:"nour_m@example.com",full_name:"نور منصور السيد",balance:15,account_created_at:ago(300),frozen:true,
      family_name:"السيد",first_name:"نور",other_family_name:"منصور",birth_calendar:"hijri",birth_date:"1416-07-21",
      region:"الإسكندرية",city:"المنتزه",address:"شارع الجلاء، برج اللؤلؤة، شقة 8",doc_type:"جواز سفر المواطنين",
      doc_serial:"P5566778",doc_number:"A12345678",issue_date:"2020-09-10",issue_authority:"مصلحة الجوازات والهجرة",tax_id:"298765432101",
      created_at:ago(10),updated_at:ago(50)}]
};
const DEMO_ACC = ["mostafa_88","sara.k","nour_m"].map((u, i) => ({user_id:"a" + i, username:u, email:u + "@example.com", balance:[120,0,15][i], created_at:ago(50 * (i + 1)), frozen:i === 2, reason:i === 2 ? "إيصال مزيف" : null}));
const DEMO_PRED = [];
let DEMO_RULES = {};
const DEMO_BHIST = [];
const DEMO_MSGS = [{id:1, user_id:"a0", username:"mostafa_88", email:"mostafa_88@example.com", body:"تمت مراجعة طلبك بنجاح.", created_at:ago(2), read_at:null, admin_label:"معاينة تجريبية"}];
const DEMO_NUMS = [
  {id:1, provider:"vf", number:"01012345678", active:true},
  {id:2, provider:"vf", number:"01098765432", active:true},
  {id:3, provider:"insta", number:"01122334455", active:true},
  {id:4, provider:"insta", number:"01555667788", active:true},
  {id:5, provider:"et", number:"01233445566", active:true},
  {id:6, provider:"og", number:"01066554433", active:false}];
let DEMO_NUM_SEQ = 100;
const demoCurrentDepositNumber = (provider) => {
  const list = DEMO_NUMS.filter(n => n.provider === provider && n.active).sort((a, b) => a.id - b.id);
  if (!list.length) return null;
  return list[Math.floor(Date.now() / 900000) % list.length].number;
};
const demoPredAccount = (ident) => DEMO_ACC.find(x => x.user_id === ident || x.username === ident || x.email === ident);
const demoRpc = (name, a) => {
  if (name === "pg_admin_accounts") { const q = a.p_search.toLowerCase(); return DEMO_ACC.filter(x => (!a.p_only_frozen || x.frozen) && (x.username + " " + x.email).includes(q)); }
  if (name === "pg_admin_set_frozen") { const q = a.p_ident.toLowerCase(), t = DEMO_ACC.find(x => [x.user_id, x.username, x.email].includes(q)); if (!t) throw new Error("USER_NOT_FOUND"); t.frozen = a.p_frozen; t.reason = a.p_reason; return t.username; }
  if (name === "pg_is_admin") return true;
  if (name === "pg_admin_role") return ROLE;
  if (name === "pg_admin_rooms_stats") return D.rooms;
  if (name === "pg_admin_set_room_paused") { const t = D.rooms.find(x => x.room_id === a.p_room); if (t) t.paused = a.p_paused; return null; }
  if (name === "pg_admin_game_status") return D.game;
  if (name === "pg_admin_set_paused") { D.game.paused = a.p_paused; if (a.p_paused) setTimeout(() => D.game.round_status = "crashed", 4000); else D.game.round_status = "waiting"; return null; }
  if (name === "pg_admin_team") return D.team;
  if (name === "pg_admin_set_role") { const t = D.team.find(x => x.user_id === a.p_user); if (t) t.role = a.p_role; return null; }
  if (name === "pg_admin_add") { D.team.push({user_id:"u" + Date.now(), email:a.p_email, role:a.p_role, created_at:new Date().toISOString()}); return null; }
  if (name === "pg_admin_remove") { D.team = D.team.filter(x => x.user_id !== a.p_user); return null; }
  if (name === "pg_admin_overview") return {users_count:1284, rounds_count:5040, crashed_count:5039, bets_count:18732};
  if (name === "pg_admin_rounds") return D.rounds;
  if (name === "pg_admin_activity") return D.activity;
  if (name === "pg_admin_deposits") return a.p_status === "all" ? D.deposits : D.deposits.filter(x => x.status === a.p_status);
  if (name === "pg_admin_withdrawals") return a.p_status === "all" ? D.withdrawals : D.withdrawals.filter(x => x.status === a.p_status);
  if (name === "pg_admin_review_deposit" || name === "pg_admin_review_withdrawal") {
    const r = (name === "pg_admin_review_deposit" ? D.deposits : D.withdrawals).find(x => x.id === a.p_id);
    if (r) { r.status = a.p_approve ? "approved" : "rejected"; D.activity.unshift({admin_label:"معاينة تجريبية", action:(name === "pg_admin_review_deposit" ? "deposit" : "withdrawal") + (a.p_approve ? "_approved" : "_rejected"), created_at:new Date().toISOString()}); }
    return null;
  }
  if (name === "pg_admin_broadcast_list") return D.rooms.map(r => {
    const b = DEMO_RULES[r.room_id];
    return {room_id:r.room_id, code:r.code, label:r.label, paused:r.paused, players:r.players, enabled:!!(b && b.enabled),
      max_multiplier:b?.max_multiplier ?? 4.54, min_multiplier:b?.min_multiplier ?? 1.01,
      confidence_percent:b?.confidence_percent ?? 100, chance_percent:b?.chance_percent ?? 30,
      lead_seconds:b?.lead_seconds ?? 4, max_balance:b?.max_balance ?? null, min_balance:b?.min_balance ?? null,
      balance_ranges:(b?.balance_ranges || []).map(x => ({id:x.id, min_balance:x.min_balance, max_balance:x.max_balance, enabled:x.enabled !== false})),
      smart_balance:false, updated_at:b?.updated_at || null,
      sent_24h:DEMO_BHIST.filter(h => h.room_id === r.room_id).length};
  });
  if (name === "pg_admin_save_broadcast_room") {
    const id = Number(a.p_room);
    const rm = D.rooms.find(x => x.room_id === id);
    if (!rm) throw new Error("ROOM_NOT_FOUND");
    if (!(a.p_max_multiplier >= 1.01 && a.p_max_multiplier <= 1000)) throw new Error("BAD_MULTIPLIER");
    if (!(a.p_min_multiplier >= 1.01 && a.p_min_multiplier <= a.p_max_multiplier)) throw new Error("BAD_MIN_MULTIPLIER");
    if (!(a.p_confidence >= 1 && a.p_confidence <= 100)) throw new Error("BAD_CONFIDENCE");
    if (!(a.p_chance >= 1 && a.p_chance <= 100)) throw new Error("BAD_CHANCE");
    if (!(a.p_lead_seconds >= 1 && a.p_lead_seconds <= 60)) throw new Error("BAD_LEAD");
    if (a.p_max_balance !== null && a.p_max_balance !== undefined && !(a.p_max_balance > 0)) throw new Error("BAD_BALANCE");
    if (a.p_min_balance !== null && a.p_min_balance !== undefined && !(a.p_min_balance > 0)) throw new Error("BAD_BALANCE");
    if (a.p_min_balance != null && a.p_max_balance != null && a.p_min_balance > a.p_max_balance) throw new Error("BAD_BALANCE_RANGE");
    const rawRanges = Array.isArray(a.p_balance_ranges) ? a.p_balance_ranges : [];
    const balance_ranges = rawRanges.map(x => {
      const mn = x.min_balance == null || x.min_balance === "" ? null : Number(x.min_balance);
      const mx = x.max_balance == null || x.max_balance === "" ? null : Number(x.max_balance);
      if (mn === null && mx === null) throw new Error("BAD_BALANCE");
      if (mn !== null && !(mn > 0)) throw new Error("BAD_BALANCE");
      if (mx !== null && !(mx > 0)) throw new Error("BAD_BALANCE");
      if (mn !== null && mx !== null && mn > mx) throw new Error("BAD_BALANCE_RANGE");
      return {min_balance:mn, max_balance:mx, enabled:x.enabled !== false};
    });
    const now = new Date().toISOString();
    const enabled = a.p_enabled !== false;
    DEMO_RULES[id] = {enabled, max_multiplier:a.p_max_multiplier, min_multiplier:a.p_min_multiplier, confidence_percent:a.p_confidence,
      chance_percent:a.p_chance, lead_seconds:a.p_lead_seconds, max_balance:a.p_max_balance ?? null, min_balance:a.p_min_balance ?? null,
      balance_ranges, smart_balance:false, updated_at:now};
    if (enabled) {
      DEMO_BHIST.unshift({room_id:id, room_label:rm.label, round_id:D.game.round_id, round_status:D.game.round_status,
        crash_point:null, min_target:a.p_min_multiplier, max_target:Math.max(a.p_min_multiplier, Math.min(a.p_max_multiplier, 4.53)),
        players_count:rm.players, created_at:now});
    }
    D.activity.unshift({admin_label:"معاينة تجريبية", action:"prediction_broadcast_saved", created_at:now});
    return {room_id:id, room_label:rm.label, enabled, max_multiplier:a.p_max_multiplier, min_multiplier:a.p_min_multiplier,
      max_balance:a.p_max_balance ?? null, min_balance:a.p_min_balance ?? null, balance_ranges};
  }
  if (name === "pg_admin_disable_broadcast_room") {
    const id = Number(a.p_room);
    if (!D.rooms.some(x => x.room_id === id)) throw new Error("ROOM_NOT_FOUND");
    if (DEMO_RULES[id]) DEMO_RULES[id].enabled = false;
    D.activity.unshift({admin_label:"معاينة تجريبية", action:"prediction_broadcast_room_stopped", created_at:new Date().toISOString()});
    return null;
  }
  if (name === "pg_admin_clear_broadcast") {
    for (const k of Object.keys(DEMO_RULES)) DEMO_RULES[k].enabled = false;
    D.activity.unshift({admin_label:"معاينة تجريبية", action:"prediction_broadcast_stopped", created_at:new Date().toISOString()});
    return null;
  }
  if (name === "pg_admin_broadcast_history") return DEMO_BHIST.slice(0, Math.max(1, Math.min(Number(a.p_limit) || 50, 100)));
  if (name === "pg_admin_lookup_prediction_target") {
    const acc = DEMO_ACC.find(x => [x.user_id, x.username, x.email].map(s => String(s).toLowerCase()).includes(String(a.p_ident || "").trim().toLowerCase()));
    if (!acc) throw new Error("USER_NOT_FOUND");
    const room = D.rooms[0], rid = D.game.round_id, active = DEMO_PRED.find(x => x.active && x.user_id === acc.user_id);
    return {user_id:acc.user_id, username:acc.username, email:acc.email, balance:acc.balance, room_id:room.room_id, room_label:room.label, round_id:rid, round_status:D.game.round_status, round_started_at:new Date(Date.now() + 6000).toISOString(), now:Date.now(), active_prediction:active ? {id:active.id, target_multiplier:active.target_multiplier, confidence_percent:active.confidence_percent, round_id:active.round_id, after_round_id:active.after_round_id, created_at:active.created_at} : null};
  }
  if (name === "pg_admin_set_prediction") {
    const acc = DEMO_ACC.find(x => [x.user_id, x.username, x.email].map(s => String(s).toLowerCase()).includes(String(a.p_ident || "").trim().toLowerCase()));
    if (!acc) throw new Error("USER_NOT_FOUND");
    const mult = Math.round(Number(a.p_multiplier) * 100) / 100, conf = Math.round(Number(a.p_confidence));
    if (!(mult >= 1.01 && mult <= 1000)) throw new Error("BAD_MULTIPLIER");
    if (!(conf >= 1 && conf <= 100)) throw new Error("BAD_CONFIDENCE");
    DEMO_PRED.forEach(x => { if (x.user_id === acc.user_id) x.active = false; });
    const room = D.rooms[0], waiting = D.game.round_status === "waiting";
    const row = {id:(DEMO_PRED.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1), user_id:acc.user_id, username:acc.username, room_id:room.room_id, room_label:room.label, round_id:waiting ? D.game.round_id : null, after_round_id:waiting ? null : D.game.round_id, round_status:D.game.round_status, target_multiplier:mult, confidence_percent:conf, active:true, created_at:new Date().toISOString(), created_by_email:"preview@example.com"};
    DEMO_PRED.unshift(row);
    D.activity.unshift({admin_label:"معاينة تجريبية", action:"prediction_set", created_at:new Date().toISOString()});
    return row;
  }
  if (name === "pg_admin_list_predictions") return DEMO_PRED.slice(0, Math.max(1, Math.min(Number(a.p_limit) || 100, 200)));
  if (name === "pg_admin_delete_prediction") {
    const i = DEMO_PRED.findIndex(x => x.id === Number(a.p_id));
    if (i < 0) throw new Error("PREDICTION_NOT_FOUND");
    DEMO_PRED.splice(i, 1);
    D.activity.unshift({admin_label:"معاينة تجريبية", action:"prediction_deleted", created_at:new Date().toISOString()});
    return null;
  }
  if (name === "pg_admin_profiles") {
    const q = String(a.p_search || "").trim().toLowerCase();
    return D.profiles
      .filter(x => !q || [x.user_id, x.username, x.email, x.full_name, x.doc_number, x.doc_serial, x.region, x.city].some(v => String(v || "").toLowerCase().includes(q)))
      .map(x => ({user_id:x.user_id, username:x.username, email:x.email, full_name:x.full_name, doc_type:x.doc_type, doc_number:x.doc_number, region:x.region, city:x.city, updated_at:x.updated_at}));
  }
  if (name === "pg_admin_profile") {
    const r = D.profiles.find(x => x.user_id === a.p_user);
    if (!r) throw new Error("PROFILE_NOT_FOUND");
    return r;
  }
  if (name === "pg_admin_lookup_message_target") {
    const q = String(a.p_ident || "").trim().toLowerCase();
    if (!q) throw new Error("USER_NOT_FOUND");
    const acc = DEMO_ACC.find(x => [x.user_id, x.username, x.email].some(s => String(s).toLowerCase() === q));
    if (!acc) throw new Error("USER_NOT_FOUND");
    return {user_id:acc.user_id, username:acc.username, email:acc.email, balance:acc.balance, frozen:!!acc.frozen, created_at:acc.created_at};
  }
  if (name === "pg_admin_send_user_message") {
    const msg = String(a.p_message || "").trim();
    if (!msg) throw new Error("EMPTY_MESSAGE");
    if (msg.length > 2000) throw new Error("MESSAGE_TOO_LONG");
    const q = String(a.p_ident || "").trim().toLowerCase();
    const acc = DEMO_ACC.find(x => [x.user_id, x.username, x.email].some(s => String(s).toLowerCase() === q));
    if (!acc) throw new Error("USER_NOT_FOUND");
    const row = {id:(DEMO_MSGS.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1), user_id:acc.user_id, username:acc.username, email:acc.email, body:msg, created_at:new Date().toISOString(), read_at:null, admin_label:"معاينة تجريبية"};
    DEMO_MSGS.unshift(row);
    D.activity.unshift({admin_label:"معاينة تجريبية", action:"message_sent", created_at:row.created_at});
    return row;
  }
  if (name === "pg_admin_messages_log") return DEMO_MSGS.slice(0, Math.max(1, Math.min(Number(a.p_limit) || 100, 200)));
  if (name === "pg_admin_deposit_numbers") {
    if (ROLE !== "owner") throw new Error("FORBIDDEN");
    return DEMO_NUMS.slice().sort((a, b) => a.provider.localeCompare(b.provider) || a.id - b.id)
      .map(n => ({id:n.id, provider:n.provider, number:n.number, active:n.active, is_current:n.number === demoCurrentDepositNumber(n.provider)}));
  }
  if (name === "pg_admin_add_deposit_number") {
    if (ROLE !== "owner") throw new Error("FORBIDDEN");
    if (!["vf","et","og","insta"].includes(a.p_provider)) throw new Error("BAD_PROVIDER");
    const num = String(a.p_number || "").trim();
    if (!/^01[0-9]{9}$/.test(num)) throw new Error("BAD_NUMBER");
    if (DEMO_NUMS.some(n => n.provider === a.p_provider && n.number === num)) throw new Error("DUPLICATE_NUMBER");
    DEMO_NUMS.push({id:++DEMO_NUM_SEQ, provider:a.p_provider, number:num, active:true});
    return null;
  }
  if (name === "pg_admin_set_deposit_number") {
    if (ROLE !== "owner") throw new Error("FORBIDDEN");
    const t = DEMO_NUMS.find(n => n.id === Number(a.p_id));
    if (t) t.active = !!a.p_active;
    return null;
  }
  if (name === "pg_admin_delete_deposit_number") {
    if (ROLE !== "owner") throw new Error("FORBIDDEN");
    const i = DEMO_NUMS.findIndex(n => n.id === Number(a.p_id));
    if (i >= 0) DEMO_NUMS.splice(i, 1);
    return null;
  }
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
  ["numbers","أرقام التحويل","M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM10.5 18h3"],
  ["accounts","الحسابات والتجميد","M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z"],
  ["profiles","الملفات الشخصية","M4 5h16v14H4zM8 9h3M8 13h8M8 16h5"],
  ["predictions","توقعات المشرف","M12 2l2.4 7.2H22l-6 4.5 2.3 7.3-6.3-4.5L5.7 21 8 13.7 2 9.2h7.6z"],
  ["messages","رسائل المستخدمين","M4 4h16v12H8l-4 4V4z"],
  ["rounds","سجل الجولات","M4 20V10m6 10V4m6 16v-7m4 7H2"],
  ["activity","نشاط المشرفين","M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z"],
  ["rooms","الغرف","M3 5h7v7H3zM14 5h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z"],
  ["game","التحكم باللعبة","M8 5v14l11-7z"],
  ["team","الفريق والصلاحيات","M16 19v-1a4 4 0 00-4-4H8a4 4 0 00-4 4v1M10 11a3 3 0 100-6 3 3 0 000 6zM20 19v-1a3 3 0 00-2-2.8"]];
function shell(title, sub, actions = "") {
  $("#app").innerHTML = `<nav class="side"><div class="brand">لوحة الإدارة<small>Plane</small></div>
    ${NAV.filter(n => allowed(n[0])).map(([k,l,p]) => `<a href="${ROOT}pages/${k}.html" class="${k === PAGE ? "on" : ""}">${ic(p)}${l}${k === "deposits" || k === "withdrawals" ? `<span class="badge hidden" id="b-${k}"></span>` : ""}</a>`).join("")}
    <div class="sp"></div><button id="logout">تسجيل الخروج</button></nav>
    <main class="main">${DEMO ? `<div class="demo">وضع المعاينة: البيانات تجريبية ولا يتم الاتصال بقاعدة البيانات. <a href="?demo=0">إيقاف</a> — الدور: ${Object.keys(RL).map(r => `<a href="?role=${r}">${RL[r]}</a>`).join(" | ")}</div>` : ""}
    ${MISSING ? `<div class="demo">قاعدة البيانات لسه ما اتحدّثتش بملف 010_roles_permissions.sql، فالأدوار غير مفعّلة وكل المشرفين بصلاحيات كاملة.</div>` : ""}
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
    const L = {dashboard_opened:"فتح اللوحة", rounds_exported:"تصدير الجولات", deposit_approved:"موافقة على إيداع", deposit_rejected:"رفض إيداع", withdrawal_approved:"موافقة على سحب", withdrawal_rejected:"رفض سحب", game_paused:"إيقاف اللعبة", game_resumed:"تشغيل اللعبة", room_paused:"إيقاف غرفة", room_resumed:"تشغيل غرفة", account_frozen:"تجميد حساب", account_unfrozen:"فك تجميد حساب", prediction_set:"إرسال توقع مشرف", prediction_deleted:"حذف توقع مشرف", prediction_broadcast_saved:"تفعيل بث توقع لغرف", prediction_broadcast_stopped:"إيقاف بث توقع الغرف", message_sent:"إرسال رسالة لمستخدم"};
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
pages.rooms = async function () {
  shell("الغرف", "إحصائيات آخر 24 ساعة. كل غرفة بجولاتها ونتائجها المستقلة، وبنفس معادلة الاحتمالات.", `<button class="btn" onclick="location.reload()">تحديث</button>`);
  const rows = (await rpc("pg_admin_rooms_stats")) || [];
  $("#view").innerHTML = `<p class="msg" id="msg" aria-live="polite"></p><div class="tw"><table><thead><tr><th>الغرفة</th><th>اللاعبون</th><th>الجولات</th><th>الرهانات</th><th>إجمالي الرهانات</th><th>المدفوع</th><th>الفرق</th><th>الحالة</th><th></th></tr></thead><tbody>${rows.map(r => `<tr data-id="${esc(r.room_id)}"><td>${esc(r.label)}</td><td>${num(r.players)}</td><td>${num(r.rounds_24h)}</td><td>${num(r.bets_24h)}</td><td>${money(r.staked_24h)}</td><td>${money(r.paid_24h)}</td><td>${money(Number(r.staked_24h) - Number(r.paid_24h))}</td><td>${r.paused ? "موقوفة" : "تعمل"}</td><td>${ROLE === "owner" ? `<button class="btn ${r.paused ? "pri" : "bad"}" data-p="${r.paused ? 0 : 1}">${r.paused ? "تشغيل" : "إيقاف"}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
  $("#view").onclick = async (e) => { const b = e.target.closest("[data-p]"); if (!b) return; const tr = b.closest("tr"), to = b.dataset.p === "1";
    if (!confirm((to ? "إيقاف " : "تشغيل ") + tr.children[0].textContent + "؟" + (to ? " ستتوقف بعد انتهاء الجولة الحالية." : ""))) return;
    try { await rpc("pg_admin_set_room_paused", {p_room:Number(tr.dataset.id), p_paused:to}); await pages.rooms(); } catch (x) { say($("#msg"), x.message, 1); } };
  badges();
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
pages.accounts = async function () {
  shell("الحسابات والتجميد", "الحساب المجمّد لا يقدر يراهن ولا يودع ولا يسحب.", `<button class="btn" id="rf">تحديث</button>`);
  $("#view").innerHTML = `<div class="panel"><h2>تجميد حساب</h2><form id="ff" style="display:flex;gap:10px;flex-wrap:wrap"><input id="fi" placeholder="ID أو اسم المستخدم أو البريد" required style="flex:1;min-width:220px"><input id="fr" placeholder="السبب (اختياري)" style="flex:1;min-width:180px"><button class="btn bad">تجميد</button></form></div>
    <p class="msg" id="msg" aria-live="polite"></p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px;align-items:center"><input id="fs" type="search" placeholder="بحث في الحسابات" style="flex:1;min-width:220px"><label><input type="checkbox" id="fo"> المجمّدة فقط</label></div>
    <div class="tw"><table><thead><tr><th>الحساب</th><th>البريد</th><th>الرصيد</th><th>تاريخ التسجيل</th><th>الحالة</th><th></th></tr></thead><tbody id="al"></tbody></table></div><p class="mute">يظهر أول 200 حساب. استخدم البحث للوصول لأي حساب.</p>`;
  const ERR = {USER_NOT_FOUND:"مفيش حساب بالبيانات دي.", AMBIGUOUS_USER:"في أكتر من حساب مطابق، استخدم البريد.", FORBIDDEN:"ليس لديك صلاحية."};
  const fail = (e) => say($("#msg"), ERR[(e.message || "").match(/[A-Z_]{6,}/)?.[0]] || e.message, 1);
  let seq = 0, timer;
  const load = async () => { const n = ++seq, rows = (await rpc("pg_admin_accounts", {p_search:$("#fs").value.trim(), p_only_frozen:$("#fo").checked})) || []; if (n !== seq) return;
    $("#al").innerHTML = rows.length ? rows.map(r => `<tr data-u="${esc(r.user_id)}" data-n="${esc(r.username)}"><td>${esc(r.username)}</td><td>${/@players\.pgame\.app$/.test(r.email || "") ? "—" : esc(r.email)}</td><td>${money(r.balance)}</td><td>${esc(date(r.created_at))}</td><td>${r.frozen ? `<b style="color:#e5405a">مجمّد</b>${r.reason ? `<br><small class="mute">${esc(r.reason)}</small>` : ""}` : "نشط"}</td><td><button class="btn ${r.frozen ? "pri" : "bad"}" data-f="${r.frozen ? 0 : 1}">${r.frozen ? "فك التجميد" : "تجميد"}</button></td></tr>`).join("") : `<tr><td colspan="6" class="empty">لا توجد حسابات.</td></tr>`; };
  const set = async (ident, to, reason) => { const name = await rpc("pg_admin_set_frozen", {p_ident:ident, p_frozen:to, p_reason:reason || null}); say($("#msg"), (to ? "تم تجميد الحساب " : "تم فك تجميد الحساب ") + name); await load(); };
  $("#ff").onsubmit = async (e) => { e.preventDefault(); const id = $("#fi").value.trim(); if (!confirm("تجميد الحساب " + id + "؟")) return; try { await set(id, true, $("#fr").value); $("#fi").value = $("#fr").value = ""; } catch (x) { fail(x); } };
  $("#al").onclick = async (e) => { const b = e.target.closest("[data-f]"); if (!b) return; const tr = b.closest("tr"), to = b.dataset.f === "1";
    if (!confirm((to ? "تجميد " : "فك تجميد ") + tr.dataset.n + "؟")) return; b.disabled = true; try { await set(tr.dataset.u, to); } catch (x) { fail(x); b.disabled = false; } };
  $("#fs").oninput = () => { clearTimeout(timer); timer = setTimeout(() => load().catch(fail), 300); };
  $("#fo").onchange = $("#rf").onclick = () => load().catch(fail);
  await load(); badges();
};
pages.profiles = async function () {
  shell("الملفات الشخصية", "اللاعبون الذين أكملوا الملف الشخصي من صفحة الأمان. اضغط على أي شخص لعرض كل بياناته للمراجعة.");
  $("#view").innerHTML = `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
      <input id="ps" type="search" placeholder="بحث بالاسم أو اسم المستخدم أو البريد أو رقم الوثيقة" style="flex:1;min-width:240px">
      <button class="btn" id="rf">تحديث</button>
    </div>
    <p class="msg" id="msg" aria-live="polite"></p>
    <div class="tw"><table class="plist"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>البريد الإلكتروني</th><th>نوع الوثيقة</th><th>رقم الوثيقة</th><th>المنطقة / المدينة</th><th>آخر تحديث</th><th></th></tr></thead><tbody id="pl"></tbody></table></div>
    <p class="mute">يظهر أول 200 حساب. استخدم البحث للوصول لأي حساب.</p>`;
  const href = (id) => `profile.html?u=${encodeURIComponent(id)}`;
  const dbHint = "قاعدة البيانات لسه ما اتحدّثتش بملف 022_admin_player_profiles.sql.";
  let seq = 0, timer;
  const load = async () => {
    const n = ++seq;
    let rows = [];
    try { rows = (await rpc("pg_admin_profiles", {p_search:$("#ps").value.trim()})) || []; }
    catch (x) {
      if (n !== seq) return;
      say($("#msg"), /Could not find the function|schema cache|does not exist/i.test(x.message || "") ? dbHint : (x.message || "تعذّر التحميل."), 1);
      return;
    }
    if (n !== seq) return;
    say($("#msg"), "");
    $("#pl").innerHTML = rows.length ? rows.map(r => `<tr data-u="${esc(r.user_id)}">
        <td><a class="plink" href="${href(r.user_id)}">${esc(r.full_name || r.username || "—")}</a></td>
        <td>${esc(r.username || "—")}</td>
        <td class="ltr">${/@players\.pgame\.app$/.test(r.email || "") ? "—" : esc(r.email || "—")}</td>
        <td>${esc(r.doc_type || "—")}</td>
        <td class="ltr">${esc(r.doc_number || "—")}</td>
        <td>${esc([r.region, r.city].filter(Boolean).join(" / ") || "—")}</td>
        <td>${esc(date(r.updated_at))}</td>
        <td><a class="btn" href="${href(r.user_id)}">عرض</a></td>
      </tr>`).join("") : `<tr><td colspan="8" class="empty">لا توجد ملفات شخصية مكتملة.</td></tr>`;
  };
  $("#pl").onclick = (e) => {
    if (e.target.closest("a")) return;
    const tr = e.target.closest("tr[data-u]"); if (!tr) return;
    location.href = href(tr.dataset.u);
  };
  $("#ps").oninput = () => { clearTimeout(timer); timer = setTimeout(() => load(), 300); };
  $("#rf").onclick = () => load();
  await load();
};
pages.profile = async function () {
  const id = new URLSearchParams(location.search).get("u");
  shell("مراجعة الملف الشخصي", "كل البيانات التي أدخلها اللاعب في صفحة «أكمل الملف الشخصي».", `<a class="btn" href="profiles.html">رجوع للقائمة</a>`);
  if (!id) { $("#view").innerHTML = `<p class="empty">لم يتم تحديد حساب. ارجع لقائمة الملفات الشخصية.</p>`; return; }
  let r;
  try { r = await rpc("pg_admin_profile", {p_user:id}); }
  catch (x) {
    const code = ((x.message || "").match(/[A-Z_]{6,}/) || [])[0], msg = x.message || "";
    const m = /Could not find the function|schema cache|does not exist/i.test(msg) ? "قاعدة البيانات لسه ما اتحدّثتش بملف 022_admin_player_profiles.sql."
      : /invalid input syntax for type uuid/i.test(msg) ? "رقم الحساب غير صحيح."
      : code === "PROFILE_NOT_FOUND" ? "الملف الشخصي غير موجود."
      : code === "FORBIDDEN" ? "ليس لديك صلاحية." : (msg || "تعذّر التحميل.");
    $("#view").innerHTML = `<p class="msg err">${esc(m)}</p>`;
    return;
  }
  if (!r) { $("#view").innerHTML = `<p class="empty">لا توجد بيانات.</p>`; return; }
  const dmy = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? "")); return m ? `${m[3]}/${m[2]}/${m[1]}` : "—"; };
  const val = (v) => (v === null || v === undefined || String(v).trim() === "") ? "—" : String(v);
  const cal = r.birth_calendar === "hijri" ? "هجري" : r.birth_calendar === "gregorian" ? "ميلادي" : "—";
  const kv = (k, v, ltr) => `<dt>${k}</dt><dd${ltr ? ' class="ltr"' : ""}>${esc(val(v))}</dd>`;
  const fullName = r.full_name || r.username || "—";
  const initial = String(r.first_name || r.family_name || r.username || "?").trim().charAt(0) || "?";
  const privateMail = /@players\.pgame\.app$/.test(r.email || "");
  $("#view").innerHTML = `
    <div class="panel rhead">
      <div class="rwho"><span class="ravatar">${esc(initial)}</span>
        <div><h2>${esc(fullName)}</h2>
          <span class="mute">${esc(r.username || "—")}${r.frozen ? ' • <b style="color:var(--bad)">الحساب مجمّد</b>' : ""}</span></div>
      </div>
      <dl>
        ${kv("اسم المستخدم", r.username)}
        ${kv("البريد الإلكتروني", privateMail ? null : r.email, true)}
        ${kv("الرصيد الحالي", money(r.balance) + " ج.م")}
        ${kv("تاريخ تسجيل الحساب", date(r.account_created_at))}
        ${kv("آخر تحديث للملف الشخصي", date(r.updated_at))}
        ${kv("تاريخ إنشاء الملف الشخصي", date(r.created_at))}
      </dl>
    </div>
    <h3 class="rsec">التفاصيل الرئيسية</h3>
    <div class="panel rpanel"><dl>
      ${kv("اسم العائلة", r.family_name)}
      ${kv("الاسم", r.first_name)}
      ${kv("اسم العائلة (إن وجد)", r.other_family_name)}
      ${kv("التقويم", cal)}
      ${kv("تاريخ الميلاد", dmy(r.birth_date))}
    </dl></div>
    <h3 class="rsec">عنوان الإقامة</h3>
    <div class="panel rpanel"><dl>
      ${kv("المنطقة", r.region)}
      ${kv("المدينة", r.city)}
      ${kv("عنوان الإقامة", r.address)}
    </dl></div>
    <h3 class="rsec">الوثيقة</h3>
    <div class="panel rpanel"><dl>
      ${kv("نوع الوثيقة", r.doc_type)}
      ${kv("الرقم التسلسلي للوثيقة", r.doc_serial, true)}
      ${kv("الرقم", r.doc_number, true)}
      ${kv("تاريخ الإصدار", dmy(r.issue_date))}
      ${kv("صادرة عن", r.issue_authority)}
      ${kv("رقم التعريف الضريبي", r.tax_id, true)}
    </dl></div>`;
};
pages.predictions = async function () {
  shell("توقعات المشرف", "بث تلقائي ذكي لغرف كاملة (السيرفر يختار الجولات الآمنة ويحلل أرصدة اللاعبين)، أو إرسال توقع مخصص لحساب واحد.", `<button class="btn" id="rf">تحديث</button>`);
  $("#view").innerHTML = `<div class="panel"><h2>بث توقعات تلقائي للغرف</h2>
      <p class="mute">لكل غرفة إعداداتها المستقلة (الحد الأعلى للمضاعف، أقل مضاعف، الثقة، احتمال الإرسال، وقت الإرسال قبل الإقلاع، ونطاق رصيد اللاعب من/إلى، بالإضافة إلى شرائح رصيد متعددة اختيارية). اضغط على أي غرفة لتعديل إعداداتها وتفعيلها أو إيقافها دون التأثير على باقي الغرف. السيرفر يرسل فقط للجولات التي نقطة انتهائها (pg_round_secrets) لا تتجاوز الحد الأعلى، ويستبعد اللاعبين المجمّدين ومن رصيده خارج النطاق أو خارج الشرائح المفعلة. كل لاعب يستقبل توقعًا بمضاعف آمن أقل من نقطة الانفجار.</p>
      <div id="brooms" class="brooms"></div>
      <form id="bf" style="display:grid;gap:12px;margin-top:14px">
        <div id="bselHead" class="mute">اضغط على غرفة من القائمة بالأعلى لتعديل إعداداتها.</div>
        <fieldset id="bfields" disabled style="border:0;padding:0;margin:0;display:grid;gap:12px;min-width:0">
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
            <label style="flex:1;min-width:140px">الحد الأعلى للمضاعف (x)<input id="bmax" type="number" step="0.01" min="1.01" max="1000" value="4.54" required></label>
            <label style="flex:1;min-width:140px">أقل مضاعف مقبول (x)<input id="bmin" type="number" step="0.01" min="1.01" max="1000" value="1.01" required></label>
            <label style="flex:1;min-width:140px">نسبة الثقة %<input id="bconf" type="number" step="1" min="1" max="100" value="100" required></label>
            <label style="flex:1;min-width:140px">احتمال إرسال الجولة %<input id="bchance" type="number" step="1" min="1" max="100" value="30" required></label>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
            <label style="flex:1;min-width:140px">الإرسال قبل الإقلاع (ثانية)<input id="blead" type="number" step="1" min="1" max="60" value="4" required></label>
            <label style="flex:1;min-width:140px">أقل رصيد للاعب (اختياري)<input id="bbalmin" type="number" step="0.01" min="0.01" placeholder="بدون حد أدنى"></label>
            <label style="flex:1;min-width:140px">أقصى رصيد للاعب (اختياري)<input id="bbal" type="number" step="0.01" min="0.01" placeholder="بدون حد أقصى"></label>
          </div>
          <div style="border:1px solid var(--line);border-radius:8px;padding:10px;display:grid;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div><b>شرائح الرصيد المتعددة (اختياري)</b>
                <div class="mute" style="font-size:12px">أضف شريحة أو أكثر (مثل 0–100، 100–500، 500+). لو أضفت شرائح، السيرفر يعتمد على الشرائح المفعلة بدل حقلي أقل/أقصى رصيد الأساسيين بالأعلى، والتوقع يروح لأي لاعب رصيده داخل أي شريحة مفعلة.</div>
              </div>
              <button class="btn" type="button" id="baddrange">+ إضافة شريحة</button>
            </div>
            <div id="branges" style="display:grid;gap:8px"></div>
          </div>
        </fieldset>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn pri" id="bsave" disabled>حفظ وتفعيل لهذه الغرفة</button>
          <button class="btn" type="button" id="bdisable" disabled>إيقاف بث هذه الغرفة (مع حفظ الإعدادات)</button>
          <button class="btn bad" type="button" id="bstop">إيقاف البث لكل الغرف (مع حفظ الإعدادات)</button>
        </div>
      </form>
      <p class="mute" id="bhint">المضاعف المرسل = نقطة انفجار الجولة ناقص 0.01 (أعلى قيمة آمنة مضمونة 100%). التوقع يظل ظاهرًا للاعب طول الجولة ويختفي فور الانفجار. الأرصدة تُحسب لحظة الإرسال: لو للغرفة شرائح رصيد محفوظة، يستهدف السيرفر أصحاب الرصيد الواقع داخل أي شريحة مفعلة (ولو مفيش شرائح، يستخدم حقلي أقل/أقصى رصيد الأساسيين). اللاعبون المجمّدون لا يستقبلون توقعات. الغرف الموقوفة يمكن ضبط إعداداتها مسبقًا وتعمل عند تشغيلها.</p>
    </div>
    <p class="msg" id="msg" aria-live="polite"></p>
    <div class="panel"><h2>آخر عمليات البث التلقائي</h2><div class="tw" id="bhist"></div></div>
    <div class="panel"><h2>اختيار الحساب (توقع يدوي)</h2>
      <form id="lf" style="display:flex;gap:10px;flex-wrap:wrap">
        <input id="li" placeholder="ID أو اسم المستخدم أو البريد الإلكتروني" required style="flex:1;min-width:220px">
        <button class="btn pri">بحث</button>
      </form>
      <div id="target"></div>
    </div>
    <div class="panel hidden" id="setPanel"><h2>إرسال توقع</h2>
      <form id="pf" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="flex:1;min-width:150px">المضاعف المستهدف (x)<input id="pm" type="number" step="0.01" min="1.01" max="1000" value="2.00" required></label>
        <label style="flex:1;min-width:150px">نسبة الثقة %<input id="pc" type="number" step="1" min="1" max="100" value="75" required></label>
        <button class="btn pri">إرسال التوقع</button>
      </form>
      <p class="mute" id="phint"></p>
    </div>
    <div class="panel"><h2>التوقعات اليدوية الأخيرة</h2><div class="tw" id="pl"></div></div>`;
  let target = null;
  const ERR = {USER_NOT_FOUND:"لا يوجد حساب بهذه البيانات.", AMBIGUOUS_USER:"أكثر من حساب مطابق، استخدم البريد الإلكتروني.", BAD_MULTIPLIER:"المضاعف يجب أن يكون بين 1.01 و 1000.", BAD_MIN_MULTIPLIER:"أقل مضاعف يجب أن يكون بين 1.01 ولا يتجاوز الحد الأعلى.", BAD_CONFIDENCE:"نسبة الثقة يجب أن تكون بين 1 و 100.", BAD_CHANCE:"احتمال إرسال الجولة يجب أن يكون بين 1 و 100.", BAD_LEAD:"مدة الإرسال قبل الإقلاع يجب أن تكون بين 1 و 60 ثانية.", BAD_BALANCE:"الرصيد المحدد يجب أن يكون رقمًا موجبًا أو فارغًا.", BAD_BALANCE_RANGE:"أقل رصيد يجب أن يكون أقل من أو يساوي أقصى رصيد.", BAD_BALANCE_RANGE_EMPTY:"كل شريحة رصيد لازم يكون فيها حد أدنى أو حد أقصى على الأقل.", BAD_ROOMS:"اختر غرفة واحدة على الأقل.", ROOM_NOT_FOUND:"إحدى الغرف المختارة غير موجودة.", FORBIDDEN:"ليس لديك صلاحية.", PREDICTION_NOT_FOUND:"التوقع غير موجود."};
  const fail = (e) => say($("#msg"), ERR[(e.message || "").match(/[A-Z_]{6,}/)?.[0]] || e.message, 1);
  let bRooms = [], bSel = null, bRanges = [];
  const bRoom = (id) => bRooms.find(r => Number(r.room_id) === Number(id));
  const renderBRanges = () => {
    const box = $("#branges"); if (!box) return;
    box.innerHTML = bRanges.length ? bRanges.map((r, i) => `<div class="brange" data-idx="${i}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--bg)">
      <label style="flex:1;min-width:120px">من رصيد (اختياري)<input class="rmin" data-k="min" type="number" step="0.01" min="0.01" value="${esc(r.min)}" placeholder="بدون حد أدنى"></label>
      <label style="flex:1;min-width:120px">إلى رصيد (اختياري)<input class="rmax" data-k="max" type="number" step="0.01" min="0.01" value="${esc(r.max)}" placeholder="بدون حد أقصى"></label>
      <label style="display:flex;align-items:center;gap:6px;min-width:auto;color:var(--ink);padding-bottom:10px"><input class="ren" data-k="enabled" type="checkbox" ${r.enabled ? "checked" : ""} style="width:auto;padding:0"> مفعلة</label>
      <button class="btn bad rdel" type="button" data-k="del">حذف</button>
    </div>`).join("") : `<div class="mute" style="font-size:12px">لا توجد شرائح — السيرفر يستخدم حقلي أقل/أقصى رصيد الأساسيين بالأعلى (أو كل اللاعبين لو فاضيين).</div>`;
  };
  const setBFormEnabled = (on) => {
    const fs = $("#bfields"); if (fs) fs.disabled = !on;
    const sv = $("#bsave"), ds = $("#bdisable");
    if (sv) sv.disabled = !on;
    if (ds) ds.disabled = !on || !(bRoom(bSel) && bRoom(bSel).enabled);
  };
  const fillBForm = (id) => {
    const r = bRoom(id);
    if (!r) {
      bSel = null; bRanges = []; renderBRanges(); setBFormEnabled(false);
      $("#bselHead").textContent = "اضغط على غرفة من القائمة بالأعلى لتعديل إعداداتها.";
      return;
    }
    bSel = Number(r.room_id);
    $("#bmax").value = Number(r.max_multiplier).toFixed(2);
    $("#bmin").value = Number(r.min_multiplier).toFixed(2);
    $("#bconf").value = r.confidence_percent;
    $("#bchance").value = r.chance_percent;
    $("#blead").value = r.lead_seconds;
    $("#bbalmin").value = r.min_balance == null ? "" : r.min_balance;
    $("#bbal").value = r.max_balance == null ? "" : r.max_balance;
    bRanges = (Array.isArray(r.balance_ranges) ? r.balance_ranges : []).map(x => ({
      min: x.min_balance == null ? "" : String(x.min_balance),
      max: x.max_balance == null ? "" : String(x.max_balance),
      enabled: x.enabled !== false
    }));
    renderBRanges();
    const st = r.enabled ? "البث مفعل" : (r.updated_at ? "البث متوقف (الإعدادات محفوظة)" : "غير مفعل بعد");
    $("#bselHead").innerHTML = `إعدادات الغرفة: <b>${esc(r.label)}</b> <span class="mute">— ${num(r.players)} لاعب${r.paused ? " • الغرفة موقوفة" : ""} • ${st}</span>`;
    setBFormEnabled(true);
  };
  const renderBRooms = () => {
    $("#brooms").innerHTML = bRooms.length ? bRooms.map(r => {
      const on = !!r.enabled, configured = r.updated_at != null, sel = Number(bSel) === Number(r.room_id);
      const ranges = Array.isArray(r.balance_ranges) ? r.balance_ranges : [];
      const balRange = ranges.length
        ? ` • شرائح: ${ranges.map(x => `${x.min_balance != null ? esc(Number(x.min_balance).toFixed(2)) : "0"}–${x.max_balance != null ? esc(Number(x.max_balance).toFixed(2)) : "∞"}${x.enabled ? "" : " (موقوفة)"}`).join("، ")}`
        : (r.min_balance != null || r.max_balance != null)
          ? ` • رصيد ${r.min_balance != null ? esc(Number(r.min_balance).toFixed(2)) : "0"}–${r.max_balance != null ? esc(Number(r.max_balance).toFixed(2)) : "∞"}`
          : "";
      const st = on ? `مفعل ≤ ${esc(Number(r.max_multiplier).toFixed(2))}x • ثقة ${esc(r.confidence_percent)}% • احتمال ${esc(r.chance_percent)}%`
        : configured ? `متوقف (محفوظ ≤ ${esc(Number(r.max_multiplier).toFixed(2))}x)`
        : "غير مفعل";
      return `<button type="button" class="broom ${on ? "on" : ""} ${sel ? "sel" : ""}" data-room="${esc(r.room_id)}"><span><b>${esc(r.label)}</b><small>${num(r.players)} لاعب • ${st}${balRange}${r.paused ? " • الغرفة موقوفة" : ""}</small></span></button>`;
    }).join("") : `<p class="empty">لا توجد غرف.</p>`;
  };
  const loadBroadcast = async () => {
    const rows = (await rpc("pg_admin_broadcast_list")) || [];
    bRooms = rows;
    if (!bSel || !bRoom(bSel)) {
      const pick = rows.find(r => r.enabled) || rows[0];
      bSel = pick ? Number(pick.room_id) : null;
    }
    renderBRooms();
    if (bSel) fillBForm(bSel); else setBFormEnabled(false);
    const hist = (await rpc("pg_admin_broadcast_history", {p_limit:50})) || [];
    $("#bhist").innerHTML = `<table><thead><tr><th>الغرفة</th><th>الجولة</th><th>المضاعف المرسل</th><th>عدد اللاعبين</th><th>حالة الجولة</th><th>النتيجة</th><th>وقت الإرسال</th></tr></thead><tbody>${hist.length ? hist.map(h => `<tr><td>${esc(h.room_label || h.room_id)}</td><td>#${esc(h.round_id)}</td><td>${esc(Number(h.min_target).toFixed(2))}x${Number(h.min_target) !== Number(h.max_target) ? ` — ${esc(Number(h.max_target).toFixed(2))}x` : ""}</td><td>${num(h.players_count)}</td><td>${esc(h.round_status || "—")}</td><td>${h.crash_point == null ? "—" : esc(Number(h.crash_point).toFixed(2)) + "x"}</td><td>${esc(date(h.created_at))}</td></tr>`).join("") : `<tr><td colspan="7" class="empty">لم يُرسل أي بث تلقائي بعد.</td></tr>`}</tbody></table>`;
  };
  const renderTarget = (t) => {
    target = t;
    if (!t) { $("#target").innerHTML = ""; $("#setPanel").classList.add("hidden"); return; }
    const ap = t.active_prediction;
    $("#target").innerHTML = `<dl style="margin-top:14px">
       <dt>الحساب</dt><dd>${esc(t.username)} <span class="mute">(${esc(t.user_id)})</span></dd>
       <dt>البريد</dt><dd class="ltr">${esc(t.email)}</dd>
       <dt>الرصيد</dt><dd>${money(t.balance)} ج.م</dd>
       <dt>الغرفة الحالية</dt><dd>${esc(t.room_label)} <span class="mute">#${esc(t.room_id)}</span></dd>
       <dt>الجولة الحالية</dt><dd>#${esc(t.round_id)} — ${esc(t.round_status)}</dd>
       <dt>توقع نشط</dt><dd>${ap ? `${esc(Number(ap.target_multiplier).toFixed(2))}x — ${esc(ap.confidence_percent)}%${ap.round_id ? ` (جولة #${esc(ap.round_id)})` : " (تُربط بأول جولة قادمة)"}` : "لا يوجد"}</dd>
     </dl>`;
    $("#setPanel").classList.remove("hidden");
    if (ap) { $("#pm").value = Number(ap.target_multiplier).toFixed(2); $("#pc").value = ap.confidence_percent; }
    $("#phint").textContent = t.round_status === "waiting"
      ? `الحساب حالياً في غرفة ${t.room_label} وجولتها #${t.round_id} في وضع الانتظار. سيظهر التوقع له أثناء الانتظار (قبل الإقلاع) فقط.`
      : `الجولة الحالية #${t.round_id} حالتها ${t.round_status}. سيُطبَّق التوقع على أول جولة انتظار قادمة في غرفة ${t.room_label}.`;
  };
  const loadList = async () => {
    const rows = (await rpc("pg_admin_list_predictions", {p_limit:100})) || [];
    $("#pl").innerHTML = `<table><thead><tr><th>الحساب</th><th>الغرفة</th><th>المضاعف</th><th>الثقة</th><th>الجولة</th><th>نشط</th><th>أُنشئ</th><th></th></tr></thead><tbody>${rows.length ? rows.map(r => `<tr data-id="${esc(r.id)}"><td>${esc(r.username)}</td><td>${esc(r.room_label || r.room_id)}</td><td>${esc(Number(r.target_multiplier).toFixed(2))}x</td><td>${esc(r.confidence_percent)}%</td><td>${r.active ? (r.round_id ? `#${esc(r.round_id)} (${esc(r.round_status || "—")})` : "بانتظار جولة") : (r.round_id ? `#${esc(r.round_id)}` : "—")}</td><td>${r.active ? "نشط" : "منتهي"}</td><td>${esc(date(r.created_at))}</td><td><button class="btn bad" data-del="${esc(r.id)}">حذف</button></td></tr>`).join("") : `<tr><td colspan="8" class="empty">لا توجد توقعات.</td></tr>`}</tbody></table>`;
  };
  const lookup = async (ident) => {
    const t = await rpc("pg_admin_lookup_prediction_target", {p_ident: ident});
    renderTarget(t); await loadList(); return t;
  };
  $("#brooms").onclick = (e) => {
    const card = e.target.closest(".broom[data-room]"); if (!card) return;
    fillBForm(Number(card.dataset.room)); renderBRooms();
  };
  $("#branges").oninput = (e) => {
    const row = e.target.closest(".brange"); if (!row) return;
    const i = Number(row.dataset.idx), k = e.target.dataset.k;
    if (!bRanges[i]) return;
    if (k === "min") bRanges[i].min = e.target.value;
    else if (k === "max") bRanges[i].max = e.target.value;
    else if (k === "enabled") bRanges[i].enabled = e.target.checked;
  };
  $("#branges").onchange = (e) => {
    if (e.target.dataset.k !== "enabled") return;
    const row = e.target.closest(".brange"); if (!row) return;
    const i = Number(row.dataset.idx); if (bRanges[i]) bRanges[i].enabled = e.target.checked;
  };
  $("#branges").onclick = (e) => {
    const del = e.target.closest(".rdel"); if (!del) return;
    const row = del.closest(".brange"); if (!row) return;
    bRanges.splice(Number(row.dataset.idx), 1); renderBRanges();
  };
  $("#baddrange").onclick = () => { bRanges.push({min:"", max:"", enabled:true}); renderBRanges(); };
  $("#bf").onsubmit = async (e) => {
    e.preventDefault();
    if (!bSel) return say($("#msg"), "اختر غرفة أولًا.", 1);
    const max = Number($("#bmax").value), min = Number($("#bmin").value);
    const conf = Math.round(Number($("#bconf").value)), chance = Math.round(Number($("#bchance").value)), lead = Math.round(Number($("#blead").value));
    const balRaw = $("#bbal").value.trim(), bal = balRaw === "" ? null : Number(balRaw);
    const balMinRaw = $("#bbalmin").value.trim(), balMin = balMinRaw === "" ? null : Number(balMinRaw);
    if (!(max >= 1.01 && max <= 1000)) return say($("#msg"), ERR.BAD_MULTIPLIER, 1);
    if (!(min >= 1.01 && min <= max)) return say($("#msg"), ERR.BAD_MIN_MULTIPLIER, 1);
    if (!(conf >= 1 && conf <= 100)) return say($("#msg"), ERR.BAD_CONFIDENCE, 1);
    if (!(chance >= 1 && chance <= 100)) return say($("#msg"), ERR.BAD_CHANCE, 1);
    if (!(lead >= 1 && lead <= 60)) return say($("#msg"), ERR.BAD_LEAD, 1);
    if (bal !== null && !(bal > 0)) return say($("#msg"), ERR.BAD_BALANCE, 1);
    if (balMin !== null && !(balMin > 0)) return say($("#msg"), ERR.BAD_BALANCE, 1);
    if (balMin !== null && bal !== null && balMin > bal) return say($("#msg"), ERR.BAD_BALANCE_RANGE, 1);
    const ranges = bRanges.map(x => ({
      min_balance: String(x.min).trim() === "" ? null : Number(x.min),
      max_balance: String(x.max).trim() === "" ? null : Number(x.max),
      enabled: !!x.enabled
    }));
    for (const rr of ranges) {
      if (rr.min_balance === null && rr.max_balance === null) return say($("#msg"), ERR.BAD_BALANCE_RANGE_EMPTY, 1);
      if ((rr.min_balance !== null && !(rr.min_balance > 0)) || (rr.max_balance !== null && !(rr.max_balance > 0))) return say($("#msg"), ERR.BAD_BALANCE, 1);
      if (rr.min_balance !== null && rr.max_balance !== null && rr.min_balance > rr.max_balance) return say($("#msg"), ERR.BAD_BALANCE_RANGE, 1);
    }
    try {
      const r = await rpc("pg_admin_save_broadcast_room", {p_room:bSel, p_enabled:true, p_max_multiplier:max, p_min_multiplier:min,
        p_confidence:conf, p_chance:chance, p_lead_seconds:lead, p_max_balance:bal, p_min_balance:balMin, p_balance_ranges:ranges});
      say($("#msg"), `تم حفظ وتفعيل البث الذكي لغرفة ${r.room_label || bSel}.`);
      await loadBroadcast();
    } catch (x) { fail(x); }
  };
  $("#bdisable").onclick = async () => {
    const r = bRoom(bSel); if (!r) return;
    if (!confirm(`إيقاف بث التوقعات لغرفة ${r.label}؟ (سيتم حفظ الإعدادات)`)) return;
    try {
      await rpc("pg_admin_disable_broadcast_room", {p_room:bSel});
      say($("#msg"), `تم إيقاف بث غرفة ${r.label} مع حفظ إعداداتها.`);
      await loadBroadcast();
    } catch (x) { fail(x); }
  };
  $("#bstop").onclick = async () => {
    if (!confirm("إيقاف البث التلقائي لكل الغرف مع حفظ إعداداتها؟")) return;
    try { await rpc("pg_admin_clear_broadcast"); say($("#msg"), "تم إيقاف البث التلقائي لكل الغرف مع حفظ الإعدادات."); await loadBroadcast(); }
    catch (x) { fail(x); }
  };
  $("#lf").onsubmit = async (e) => { e.preventDefault(); const ident = $("#li").value.trim(); if (!ident) return;
    try { await lookup(ident); say($("#msg"), "تم العثور على الحساب."); } catch (x) { renderTarget(null); fail(x); } };
  $("#pf").onsubmit = async (e) => {
    e.preventDefault();
    if (!target) return;
    const mult = Number($("#pm").value), conf = Math.round(Number($("#pc").value));
    if (!(mult >= 1.01 && mult <= 1000)) return say($("#msg"), ERR.BAD_MULTIPLIER, 1);
    if (!(conf >= 1 && conf <= 100)) return say($("#msg"), ERR.BAD_CONFIDENCE, 1);
    try {
      const r = await rpc("pg_admin_set_prediction", {p_ident: target.user_id, p_multiplier: mult, p_confidence: conf});
      say($("#msg"), r.round_id ? `تم إرسال التوقع ${Number(r.target_multiplier).toFixed(2)}x بنسبة ثقة ${r.confidence_percent}% للجولة #${r.round_id}.` : `تم حفظ التوقع ${Number(r.target_multiplier).toFixed(2)}x بنسبة ثقة ${r.confidence_percent}% وسيُطبَّق على أول جولة انتظار قادمة.`);
      await lookup(target.user_id);
    } catch (x) { fail(x); }
  };
  $("#pl").onclick = async (e) => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    if (!confirm("حذف هذا التوقع؟")) return;
    b.disabled = true;
    try { await rpc("pg_admin_delete_prediction", {p_id: Number(b.dataset.del)}); say($("#msg"), "تم حذف التوقع."); await loadList(); if (target) await lookup(target.user_id); }
    catch (x) { fail(x); b.disabled = false; }
  };
  $("#rf").onclick = () => { loadBroadcast().catch(fail); loadList().catch(fail); if (target) lookup(target.user_id).catch(fail); };
  await loadBroadcast();
  await loadList();
};
pages.messages = async function () {
  shell("رسائل المستخدمين", "أرسل رسالة نظام لحساب معيّن عن طريق ايدي الحساب الشخصي (ID). الرسالة تظهر للاعب في صفحة الإشعارات داخل التطبيق.", `<button class="btn" id="rf">تحديث</button>`);
  $("#view").innerHTML = `<div class="panel"><h2>إرسال رسالة نظام</h2>
      <form id="mf" style="display:grid;gap:12px">
        <label>ايدي الحساب الشخصي (ID)
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <input id="mi" placeholder="مثال: 3f2a1c4e-8b7d-4a1f-9c2e-1234567890ab" required autocomplete="off" dir="ltr" style="flex:1;min-width:240px">
            <button class="btn" type="button" id="mcheck">بحث</button>
          </div>
        </label>
        <div id="mtarget"></div>
        <label>محتوى الرسالة
          <textarea id="mm" rows="5" maxlength="2000" placeholder="اكتب محتوى الرسالة التي ستظهر للاعب في الإشعارات..." required></textarea>
        </label>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
          <small class="mute" id="mcount">0 / 2000</small>
          <button class="btn pri" id="msend">إرسال الرسالة</button>
        </div>
      </form>
      <p class="mute" style="margin-top:12px">تُحفظ الرسالة في جدول <span class="ltr">pg_notifications</span> بنوع <span class="ltr">admin_message</span>، وتظهر للاعب في صفحة الإشعارات وتُحسب ضمن الرسائل غير المقروءة.</p>
    </div>
    <p class="msg" id="msg" aria-live="polite"></p>
    <div class="panel"><h2>آخر الرسائل المرسلة</h2><div class="tw" id="ml"></div></div>`;
  const ERR = {USER_NOT_FOUND:"لا يوجد حساب بهذا الـ ID.", AMBIGUOUS_USER:"أكثر من حساب مطابق، استخدم ID الحساب الشخصي.", EMPTY_MESSAGE:"اكتب محتوى الرسالة أولًا.", MESSAGE_TOO_LONG:"الرسالة طويلة جدًا (الحد الأقصى 2000 حرف).", FORBIDDEN:"ليس لديك صلاحية."};
  const errText = (e) => {
    const m = e.message || "";
    if (/Could not find the function|schema cache/i.test(m)) return "قاعدة البيانات لسه ما اتحدّثتش بملف 021_admin_messages.sql.";
    return ERR[(m.match(/[A-Z_]{6,}/) || [])[0]] || m;
  };
  let target = null, seq = 0, timer;
  const renderTarget = (t, errMsg) => {
    const box = $("#mtarget");
    if (errMsg) { box.innerHTML = `<p class="msg err" style="margin:0">${esc(errMsg)}</p>`; return; }
    if (!t) { box.innerHTML = ""; return; }
    box.innerHTML = `<dl style="margin-top:0;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:12px 14px">
      <dt>الحساب</dt><dd>${esc(t.username)} <span class="mute ltr">${esc(t.user_id)}</span></dd>
      <dt>البريد</dt><dd class="ltr">${/@players\.pgame\.app$/.test(t.email || "") ? "—" : esc(t.email)}</dd>
      <dt>الرصيد</dt><dd>${money(t.balance)} ج.م</dd>
      <dt>الحالة</dt><dd>${t.frozen ? `<b style="color:var(--bad)">مجمّد</b>` : "نشط"}</dd>
      <dt>تاريخ التسجيل</dt><dd>${esc(date(t.created_at))}</dd>
    </dl>`;
  };
  const lookup = async (ident) => {
    const q = String(ident || "").trim(), n = ++seq;
    if (!q) { target = null; renderTarget(null); return null; }
    try {
      const t = await rpc("pg_admin_lookup_message_target", {p_ident:q});
      if (n !== seq) return null;
      target = t; renderTarget(t); return t;
    } catch (e) {
      if (n !== seq) return null;
      target = null; renderTarget(null, errText(e)); return null;
    }
  };
  const loadLog = async () => {
    const rows = (await rpc("pg_admin_messages_log", {p_limit:100})) || [];
    $("#ml").innerHTML = `<table><thead><tr><th>الحساب</th><th>الرسالة</th><th>وقت الإرسال</th><th>قرأها؟</th><th>أرسلها</th></tr></thead><tbody>${rows.length ? rows.map(r => `<tr><td>${esc(r.username || "—")}<br><small class="mute ltr">${esc(r.user_id)}</small></td><td class="msg-body">${esc(r.body)}</td><td>${esc(date(r.created_at))}</td><td>${r.read_at ? "نعم" : "لم تُقرأ بعد"}</td><td>${esc(r.admin_label || "—")}</td></tr>`).join("") : `<tr><td colspan="5" class="empty">لم تُرسل أي رسائل بعد.</td></tr>`}</tbody></table>`;
  };
  $("#mi").oninput = () => {
    clearTimeout(timer);
    const v = $("#mi").value.trim();
    if (!v) { seq++; target = null; renderTarget(null); return; }
    timer = setTimeout(() => lookup(v), 400);
  };
  $("#mcheck").onclick = () => { clearTimeout(timer); const v = $("#mi").value.trim(); if (!v) return say($("#msg"), "اكتب ايدي الحساب الشخصي (ID) أولًا.", 1); say($("#msg"), ""); lookup(v); };
  $("#mm").oninput = () => { $("#mcount").textContent = $("#mm").value.length + " / 2000"; };
  $("#mf").onsubmit = async (e) => {
    e.preventDefault();
    const ident = $("#mi").value.trim(), msg = $("#mm").value.trim();
    if (!ident) return say($("#msg"), "اكتب ايدي الحساب الشخصي (ID) أولًا.", 1);
    if (!msg) return say($("#msg"), ERR.EMPTY_MESSAGE, 1);
    if (msg.length > 2000) return say($("#msg"), ERR.MESSAGE_TOO_LONG, 1);
    const btn = $("#msend"); btn.disabled = true;
    try {
      const r = await rpc("pg_admin_send_user_message", {p_ident:ident, p_message:msg});
      say($("#msg"), `تم إرسال الرسالة إلى ${r.username || ident} وستظهر له في صفحة الإشعارات.`);
      $("#mm").value = ""; $("#mcount").textContent = "0 / 2000";
      await loadLog();
      await lookup(ident);
    } catch (x) { say($("#msg"), errText(x), 1); }
    finally { btn.disabled = false; }
  };
  $("#rf").onclick = () => { loadLog().catch(x => say($("#msg"), errText(x), 1)); const v = $("#mi").value.trim(); if (v) lookup(v); };
  await loadLog();
  badges();
};
pages.numbers = async function () {
  shell("أرقام التحويل", "الأرقام التي تظهر للاعبين في صفحة الإيداع بالتطبيق. لكل محفظة قائمة أرقام، والسيرفر يبدّل الرقم الظاهر تلقائيًا كل 15 دقيقة بين الأرقام المفعّلة.", `<button class="btn" id="rf">تحديث</button>`);
  const PROV = [["vf","فودافون كاش"],["insta","انستا باي"],["et","اتصالات كاش"],["og","أورنج كاش"]];
  const PMAP = Object.fromEntries(PROV);
  const ERR = {FORBIDDEN:"إدارة أرقام التحويل متاحة للمالك فقط.", BAD_PROVIDER:"اختر محفظة صحيحة.", BAD_NUMBER:"الرقم لازم يكون 11 رقم ويبدأ بـ 01 (مثال: 01012345678).", DUPLICATE_NUMBER:"الرقم ده مضاف بالفعل لنفس المحفظة."};
  const errText = (e) => {
    const m = e.message || "";
    if (/Could not find the function|schema cache/i.test(m)) return "قاعدة البيانات لسه ما اتحدّثتش بملف 012_deposit_numbers.sql من مشروع اللعبة.";
    if (/duplicate key|unique constraint|23505/i.test(m)) return ERR.DUPLICATE_NUMBER;
    if (/check constraint|violates check/i.test(m)) return ERR.BAD_NUMBER;
    return ERR[(m.match(/[A-Z_]{6,}/) || [])[0]] || m;
  };
  $("#view").innerHTML = `<div class="panel"><h2>إضافة رقم تحويل</h2>
      <form id="nf" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="flex:1;min-width:180px">المحفظة / الطريقة
          <select id="np" class="btn">${PROV.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>
        </label>
        <label style="flex:1;min-width:220px">رقم التحويل
          <input id="nn" inputmode="numeric" dir="ltr" maxlength="11" placeholder="01xxxxxxxxx" autocomplete="off" required>
        </label>
        <button class="btn pri">إضافة الرقم</button>
      </form>
      <p class="mute" style="margin-top:10px">الرقم لازم يكون 11 رقم ويبدأ بـ 01. الرقم المضاف يتفعّل تلقائيًا ويشارك في التبديل مع باقي أرقام نفس المحفظة. لازم يكون فيه رقم واحد مفعّل على الأقل لكل محفظة عشان صفحة الإيداع تعرض رقمًا.</p>
    </div>
    <p class="msg" id="msg" aria-live="polite"></p>
    <div id="nums"></div>`;
  let rows = [];
  const render = () => {
    const activeByP = {};
    rows.forEach(r => { if (r.active) activeByP[r.provider] = (activeByP[r.provider] || 0) + 1; });
    $("#nums").innerHTML = PROV.map(([code, label]) => {
      const list = rows.filter(r => r.provider === code);
      const cur = list.find(r => r.is_current);
      const act = activeByP[code] || 0;
      const hint = !act ? "لا يوجد رقم مفعّل لهذه المحفظة — صفحة الإيداع في التطبيق مش هتعرض رقم تحويل."
        : act === 1 ? "رقم واحد مفعّل حاليًا؛ أضف أرقامًا أخرى مفعّلة عشان يعمل التبديل التلقائي كل 15 دقيقة."
        : `التبديل التلقائي كل 15 دقيقة بين ${num(act)} أرقام مفعّلة.`;
      return `<div class="panel" data-provider="${esc(code)}">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center">
          <h2 style="margin:0">${label} <span class="mute" style="font-weight:400;font-size:13px">(${esc(code)})</span></h2>
          <div>${cur ? `<span class="pill" style="background:var(--ok-bg);color:var(--brand-d)">الرقم الظاهر الآن للاعبين: <b class="ltr">${esc(cur.number)}</b></span>` : `<span class="pill" style="background:var(--bad-bg);color:var(--bad)">لا يوجد رقم مفعّل</span>`}</div>
        </div>
        <p class="mute" style="margin:8px 0 12px">${hint}</p>
        ${list.length ? `<div class="tw"><table><thead><tr><th>الرقم</th><th>الحالة</th><th>الظاهر حاليًا</th><th></th></tr></thead><tbody>${list.map(r => `<tr data-id="${esc(r.id)}">
          <td><b class="ltr" style="font-size:16px">${esc(r.number)}</b></td>
          <td>${r.active ? `<b style="color:var(--brand-d)">مفعّل</b>` : `<span class="mute">موقوف</span>`}</td>
          <td>${r.is_current ? `<span class="pill" style="background:var(--ok-bg);color:var(--brand-d)">ظاهر الآن</span>` : "—"}</td>
          <td><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button class="btn ${r.active ? "bad" : "pri"}" data-t="${r.active ? 0 : 1}">${r.active ? "إيقاف" : "تفعيل"}</button><button class="btn bad" data-del="1">حذف</button></div></td>
        </tr>`).join("")}</tbody></table></div>` : `<p class="empty">لا توجد أرقام لهذه المحفظة بعد.</p>`}
      </div>`;
    }).join("");
  };
  const load = async () => { rows = (await rpc("pg_admin_deposit_numbers")) || []; render(); };
  const fail = (e) => say($("#msg"), errText(e), 1);
  $("#rf").onclick = () => { say($("#msg"), ""); load().catch(fail); };
  $("#nf").onsubmit = async (e) => {
    e.preventDefault();
    const provider = $("#np").value, raw = $("#nn").value.replace(/\s+/g, "").trim();
    if (!PMAP[provider]) return say($("#msg"), ERR.BAD_PROVIDER, 1);
    if (!/^01[0-9]{9}$/.test(raw)) return say($("#msg"), ERR.BAD_NUMBER, 1);
    const btn = e.submitter || $("#nf button");
    if (btn) btn.disabled = true;
    try {
      await rpc("pg_admin_add_deposit_number", {p_provider:provider, p_number:raw});
      say($("#msg"), `تمت إضافة الرقم ${raw} لمحفظة ${PMAP[provider]}.`);
      $("#nn").value = "";
      await load();
    } catch (x) { fail(x); }
    finally { if (btn) btn.disabled = false; }
  };
  $("#nums").onclick = async (e) => {
    const btn = e.target.closest("button[data-t],button[data-del]"); if (!btn) return;
    const tr = btn.closest("tr[data-id]"); if (!tr) return;
    const row = rows.find(r => String(r.id) === String(tr.dataset.id)); if (!row) return;
    const label = PMAP[row.provider] || row.provider;
    if (btn.dataset.del) {
      if (!confirm(`حذف الرقم ${row.number} نهائيًا من محفظة ${label}؟`)) return;
      btn.disabled = true;
      try { await rpc("pg_admin_delete_deposit_number", {p_id:Number(row.id)}); say($("#msg"), `تم حذف الرقم ${row.number} من محفظة ${label}.`); await load(); }
      catch (x) { fail(x); btn.disabled = false; }
      return;
    }
    const to = btn.dataset.t === "1";
    if (!to && row.active && rows.filter(r => r.provider === row.provider && r.active).length <= 1) {
      if (!confirm(`الرقم ${row.number} هو آخر رقم مفعّل لمحفظة ${label}. إيقافه هيخلي صفحة الإيداع مش قادرة تعرض رقم تحويل. تكمل؟`)) return;
    } else if (!confirm((to ? "تفعيل" : "إيقاف") + ` الرقم ${row.number} لمحفظة ${label}؟` + (to ? " هيشارك في التبديل التلقائي." : " مش هيظهر للاعبين لحد ما ترجّعه."))) return;
    btn.disabled = true;
    try { await rpc("pg_admin_set_deposit_number", {p_id:Number(row.id), p_active:to}); say($("#msg"), (to ? "تم تفعيل الرقم " : "تم إيقاف الرقم ") + row.number + "."); await load(); }
    catch (x) { fail(x); btn.disabled = false; }
  };
  await load();
  badges();
  setInterval(() => { if (document.getElementById("nums")) load().catch(() => {}); }, 60000);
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
    if (PAGE !== "login") { if (!DEMO) { try { ROLE = (await rpc("pg_admin_role")) || "viewer"; } catch (e) { if (!/Could not find the function/.test(e.message)) throw e; ROLE = "owner"; MISSING = true; } } if (!allowed(PAGE)) return location.replace(ROOT + "pages/overview.html"); }
    await pages[PAGE]();
  } catch (err) { const v = $("#view") || $("#app"); v.insertAdjacentHTML("afterbegin", `<p class="msg err">${esc(err.message)}</p>`); }
})();
})();
