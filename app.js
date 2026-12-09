
const SUPABASE_URL = "https://yirmbmmqogcvwqgghabq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ePh_Dxgk0ny7BKIson6RWQ_nvJ3Qr76";

const { createClient } = supabase;

const db = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// Helpers
const $ = (id) => document.getElementById(id);

let currentUser = null;

function showMessage(message) {
  alert(message);
}

// Kiểm tra kết nối
async function checkSupabase() {
  try {
    const { error } = await db
      .from("short_links")
      .select("id")
      .limit(1);

    if (error) throw error;

    console.log("Supabase connected!");
    return true;
  } catch (error) {
    console.error("Supabase error:", error.message);
    return false;
  }
}

// Đăng ký
async function register(email, password) {
  const { data, error } = await db.auth.signUp({
    email,
    password
  });

  if (error) {
    showMessage(error.message);
    return;
  }

  showMessage("Đăng ký thành công! Hãy kiểm tra email nếu cần xác nhận.");
}

// Đăng nhập
async function login(email, password) {
  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage(error.message);
    return;
  }

  currentUser = data.user;
  await refreshSession();
}

// Đăng xuất
async function logout() {
  const { error } = await db.auth.signOut();

  if (error) {
    showMessage(error.message);
    return;
  }

  currentUser = null;
  location.reload();
}

// Lấy phiên đăng nhập
async function refreshSession() {
  const { data, error } = await db.auth.getSession();

  if (error || !data.session) {
    currentUser = null;

    if ($("userLabel")) {
      $("userLabel").textContent = "Chưa đăng nhập";
    }

    if ($("linksList")) {
      $("linksList").textContent = "Đăng nhập để quản lý link.";
    }

    return;
  }

  currentUser = data.session.user;

  if ($("userLabel")) {
    $("userLabel").textContent = currentUser.email;
  }

  await loadLinks();
}

// Tạo mã link
function generateSlug(length = 7) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let slug = "";

  for (let i = 0; i < length; i++) {
    slug += chars[Math.floor(Math.random() * chars.length)];
  }

  return slug;
}

// Tạo link rút gọn
async function createShortLink(destination) {
  if (!currentUser) {
    showMessage("Vui lòng đăng nhập!");
    return;
  }

  try {
    const url = new URL(destination);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("URL không hợp lệ");
    }

    const slug = generateSlug();

    const { error } = await db
      .from("short_links")
      .insert({
        user_id: currentUser.id,
        slug: slug,
        destination: url.href
      });

    if (error) throw error;

    showMessage("Tạo link thành công!");
    await loadLinks();

  } catch (error) {
    showMessage("Lỗi: " + error.message);
  }
}

// Tải danh sách link
async function loadLinks() {
  if (!currentUser) return;

  const { data, error } = await db
    .from("short_links")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error.message);
    return;
  }

  const list = $("linksList");

  if (list) {
    list.innerHTML = "";

    data.forEach(link => {
      const item = document.createElement("div");
      item.className = "link-item";

      const shortUrl = location.origin + location.pathname + "?r=" + encodeURIComponent(link.slug);

      item.innerHTML = `
        <p><strong>${escapeHTML(link.slug)}</strong></p>
        <p>${escapeHTML(link.destination)}</p>
        <p>Lượt click: ${Number(link.clicks || 0)}</p>
        <a href="${escapeHTML(shortUrl)}" target="_blank">Mở link</a>
        <button data-copy="${escapeHTML(shortUrl)}">Sao chép</button>
      `;

      item.querySelector("button").addEventListener("click", () => {
        navigator.clipboard.writeText(shortUrl)
          .then(() => showMessage("Đã sao chép link!"))
          .catch(() => showMessage("Không thể sao chép link."));
      });

      list.appendChild(item);
    });
  }

  if ($("totalLinks")) {
    $("totalLinks").textContent = data.length;
  }

  if ($("totalClicks")) {
    $("totalClicks").textContent = data.reduce(
      (sum, link) => sum + Number(link.clicks || 0), 0
    );
  }
}

// Chống chèn HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Chuyển hướng link
async function redirectShortLink() {
  const params = new URLSearchParams(location.search);
  const slug = params.get("r");

  if (!slug) return;

  const { data, error } = await db
    .rpc("resolve_short_link", { input_slug: slug });

  if (error || !data) {
    document.body.textContent = "Link không tồn tại hoặc đã bị xóa.";
    return;
  }

  location.replace(data);
}

// Khởi động
async function initLinkTTBNO1() {
  await redirectShortLink();

  const { data } = await db.auth.getSession();
  currentUser = data.session?.user || null;

  await refreshSession();

  db.auth.onAuthStateChange(async (_event, session) => {
    currentUser = session?.user || null;
    await refreshSession();
  });

  if ($("createLinkBtn")) {
    $("createLinkBtn").addEventListener("click", () => {
      createShortLink($("destinationInput").value.trim());
    });
  }

  if ($("logoutBtn")) {
    $("logoutBtn").addEventListener("click", logout);
  }

  if ($("loginBtn")) {
    $("loginBtn").addEventListener("click", () => {
      login($("emailInput").value.trim(), $("passwordInput").value);
    });
  }

  if ($("registerBtn")) {
    $("registerBtn").addEventListener("click", () => {
      register($("emailInput").value.trim(), $("passwordInput").value);
    });
  }
}

document.addEventListener("DOMContentLoaded", initLinkTTBNO1);
