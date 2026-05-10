// ─── REGISTER ──────────────────────────────────────────────────────
const form = document.querySelector("#form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (validateInputs()) handleRegister();
});

function validateInputs() {
  const u = document.getElementById("username").value.trim();
  const e = document.getElementById("email").value.trim();
  const p = document.getElementById("password").value;
  const c = document.getElementById("cpassword").value;
  let ok = true;

  document.getElementById("errUsername").innerText  = u ? "" : "Username is required";
  document.getElementById("errEmail").innerText     = e ? "" : "Email is required";
  document.getElementById("errPassword").innerText  = p.length >= 6 ? "" : "Min 6 characters";
  document.getElementById("errCpassword").innerText = c === p ? "" : "Passwords don't match";

  if (!u || !e || p.length < 6 || c !== p) ok = false;
  return ok;
}

function handleRegister() {
  const username = document.getElementById("username").value.trim();
  const email    = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  const role     = document.getElementById("role").value;

  let users = JSON.parse(localStorage.getItem("users")) || [];
  if (users.find(u => u.email === email)) {
    showToast("Email already registered", "error"); return;
  }

  users.push({
    username, email, password, role,
    blocked: false,
    products: [], sales: [], suppliers: [],
    createdAt: new Date().toISOString()
  });
  localStorage.setItem("users", JSON.stringify(users));
  showToast("Registered! Please login.");
  showLogin();
}

// ─── LOGIN ─────────────────────────────────────────────────────────
function handleLogin() {
  const email    = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;
  const errEl    = document.getElementById("loginError");

  if (!email || !password) { errEl.innerText = "Fill in all fields"; return; }

  const users = JSON.parse(localStorage.getItem("users")) || [];
  const user  = users.find(u => u.email === email && u.password === password);

  if (!user)        { errEl.innerText = "Invalid email or password"; return; }
  if (user.blocked) { errEl.innerText = "Your account is blocked. Contact admin."; return; }

  errEl.innerText = "";
  localStorage.setItem("currentUser", email);

  // Route to correct dashboard
  if (user.role === "admin") {
    window.location.href = "admin/index.html";
  } else {
    window.location.href = "user/index.html";
  }
}

// Allow Enter on password
document.getElementById("loginPassword") &&
  document.getElementById("loginPassword").addEventListener("keydown", e => {
    if (e.key === "Enter") handleLogin();
  });

// ─── NAVIGATION ────────────────────────────────────────────────────
function showLogin() {
  document.getElementById("registerPage").classList.add("hidden");
  document.getElementById("loginPage").classList.remove("hidden");
}
function showRegister() {
  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("registerPage").classList.remove("hidden");
}

// ─── TOAST ─────────────────────────────────────────────────────────
function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.innerText = msg;
  t.className = "toast show " + type;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.className = "toast", 3000);
}

// ─── SESSION RESTORE ───────────────────────────────────────────────
(function () {
  const email = localStorage.getItem("currentUser");
  if (email) {
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user  = users.find(u => u.email === email);
    if (user && !user.blocked) {
      window.location.href = user.role === "admin" ? "admin/index.html" : "user/index.html";
    }
  }
})();
