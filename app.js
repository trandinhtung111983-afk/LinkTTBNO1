/*
  LinkTTBNO1 - frontend starter.
  1) Tạo project Supabase.
  2) Chạy supabase.sql trong SQL Editor.
  3) Điền URL và anon key bên dưới.
*/
const SUPABASE_URL = "https://yirmbmmqogcvwqgghabq.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_ePh_Dxgk0ny7BKIson6RWQ_nvJ3Qr76";
const SITE_URL = window.location.origin + window.location.pathname;
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PASTE_") && !SUPABASE_ANON_KEY.includes("PASTE_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (id) => document.getElementById(id);
let currentUser = null;
let authMode = "login";
let latestCreated = "";

function message(id, text, error=false) {
  const el = $(id); el.textContent = text; el.style.color = error ? "#ff9c9c" : "#43f59a";
}
function slug(length=8) {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, b => chars[b % chars.length]).join("");
}
function validDestination(value) {
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol);
  } catch { return false; }
}
function shortUrl(code) {
  return `${SITE_URL}?r=${encodeURIComponent(code)}`;
}
function showAuth() {
  $("authDialog").showModal();
}
async function refreshSession() {
  if (!db) {
    $("userLabel").textContent = "Chưa cấu hình Supabase";
    $("linksList").textContent = "Mở README.md để kết nối Supabase trước khi sử dụng.";
    $("totalLinks").textContent = "—"; $("totalClicks").textContent = "—";
    return;
  }
  const { data } = await db.auth.getSession();
  currentUser = data.session?.user || null;
  $("authButton").textContent = currentUser ? "Đăng xuất" : "Đăng nhập";
  $("userLabel").textContent = currentUser ? currentUser.email : "Chưa đăng nhập";
  if (currentUser) await loadLinks();
  else {
    $("linksList").textContent = "Đăng nhập để xem các link của bạn.";
    $("totalLinks").textContent = "0"; $("totalClicks").textContent = "0";
  }
}
async function loadLinks() {
  const { data, error } = await db.from("short_links")
    .select("id,slug,destination_url,clicks,created_at")
    .order("created_at", { ascending: false }).limit(50);
  if (error) { $("linksList").textContent = error.message; return; }
  $("totalLinks").textContent = data.length;
  $("totalClicks").textContent = data.reduce((sum, x) => sum + (x.clicks || 0), 0);
  const box = $("linksList"); box.replaceChildren();
  if (!data.length) { box.textContent = "Bạn chưa tạo link nào."; return; }
  data.forEach(item => {
    const row = document.createElement("div"); row.className = "link-row";
    const info = document.createElement("div");
    const strong = document.createElement("strong"); strong.textContent = shortUrl(item.slug);
    const small = document.createElement("small"); small.textContent = item.destination_url;
    info.append(strong, small);
    const count = document.createElement("span"); count.className = "click-count"; count.textContent = `${item.clicks || 0} lượt nhấp`;
    const copy = document.createElement("button"); copy.className = "btn btn-small btn-ghost"; copy.textContent = "Sao chép";
    copy.onclick = () => copyText(shortUrl(item.slug));
    row.append(info, count, copy); box.append(row);
  });
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); alert("Đã sao chép link!"); }
  catch { prompt("Sao chép link:", text); }
}
async function createLink() {
  if (!db) { message("createMessage", "Bạn cần cấu hình Supabase theo README.md trước.", true); return; }
  if (!currentUser) { showAuth(); message("authMessage", "Đăng nhập trước khi tạo link.", true); return; }
  const destination = $("destination").value.trim();
  if (!validDestination(destination)) { message("createMessage", "Vui lòng nhập URL bắt đầu bằng http:// hoặc https://.", true); return; }
  $("createButton").disabled = true;
  message("createMessage", "Đang tạo link...");
  let code = slug();
  for (let attempt=0; attempt<4; attempt++) {
    const { data, error } = await db.from("short_links").insert({
      user_id: currentUser.id, slug: code, destination_url: destination
    }).select("slug").single();
    if (!error) {
      latestCreated = shortUrl(data.slug);
      $("createdUrl").textContent = latestCreated;
      $("resultDialog").showModal();
      $("destination").value = "";
      message("createMessage", "Tạo link thành công.");
      await loadLinks(); $("createButton").disabled = false; return;
    }
    if (error.code !== "23505") {
      message("createMessage", error.message, true);
      $("createButton").disabled = false; return;
    }
    code = slug();
  }
  message("createMessage", "Không tạo được mã link. Thử lại nhé.", true);
  $("createButton").disabled = false;
}
async function authSubmit() {
  if (!db) { message("authMessage", "Hãy cấu hình Supabase trong app.js trước.", true); return; }
  const email = $("email").value.trim(), password = $("password").value;
  if (!email || password.length < 6) { message("authMessage", "Nhập email và mật khẩu ít nhất 6 ký tự.", true); return; }
  $("submitAuth").disabled = true;
  const result = authMode === "login"
    ? await db.auth.signInWithPassword({ email, password })
    : await db.auth.signUp({ email, password });
  $("submitAuth").disabled = false;
  if (result.error) { message("authMessage", result.error.message, true); return; }
  message("authMessage", authMode === "login" ? "Đăng nhập thành công." : "Đã gửi email xác nhận nếu dự án yêu cầu xác nhận.");
  if (authMode === "login") { $("authDialog").close(); await refreshSession(); }
}
async function routeVisitor() {
  const code = new URLSearchParams(location.search).get("r");
  if (!code) return;
  document.body.innerHTML = `<main style="font-family:Arial;max-width:560px;margin:12vh auto;padding:25px;color:#fff;background:#0b1b11;border:1px solid #31543e;border-radius:20px"><h2 style="color:#43f59a">LinkTTBNO1</h2><p id="routeStatus" style="margin:20px 0">Đang kiểm tra đường dẫn...</p><div id="routeInfo" style="color:#9bb2a3;font-size:13px">Vui lòng chờ.</div></main>`;
  if (!db) { document.getElementById("routeStatus").textContent = "Website chưa được cấu hình."; return; }
  const { data, error } = await db.rpc("resolve_short_link", { p_slug: code });
  if (error || !data || !data.destination_url) {
    document.getElementById("routeStatus").textContent = "Không tìm thấy link hoặc link đã bị tắt.";
    return;
  }
  const destination = data.destination_url;
  document.getElementById("routeStatus").textContent = "Đã tìm thấy link đích.";
  document.getElementById("routeInfo").textContent = "Bạn sẽ được chuyển đến trang đích sau 3 giây.";
  setTimeout(() => location.replace(destination), 3000);
}
$("authButton").addEventListener("click", async () => {
  if (currentUser && db) { await db.auth.signOut(); await refreshSession(); }
  else showAuth();
});
$("createButton").addEventListener("click", createLink);
$("refreshButton").addEventListener("click", () => currentUser && loadLinks());
$("submitAuth").addEventListener("click", authSubmit);
$("toggleAuth").addEventListener("click", () => {
  authMode = authMode === "login" ? "signup" : "login";
  $("authTitle").textContent = authMode === "login" ? "Đăng nhập" : "Tạo tài khoản";
  $("submitAuth").textContent = authMode === "login" ? "Đăng nhập" : "Đăng ký";
  $("toggleAuth").textContent = authMode === "login" ? "Chưa có tài khoản? Đăng ký" : "Đã có tài khoản? Đăng nhập";
  message("authMessage", "");
});
$("copyCreated").addEventListener("click", () => copyText(latestCreated));
(async () => {
  if (new URLSearchParams(location.search).has("r")) await routeVisitor();
  else await refreshSession();
})();
