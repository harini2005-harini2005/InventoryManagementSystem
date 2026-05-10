// ═══════════════════════════════════════════════
// ADMIN.JS
// ═══════════════════════════════════════════════

// ─── STORAGE HELPERS ───────────────────────────
function getUsers()      { return JSON.parse(localStorage.getItem("users"))     || []; }
function saveUsers(u)    { localStorage.setItem("users", JSON.stringify(u)); }
function getProducts()   { return JSON.parse(localStorage.getItem("products"))  || []; }
function saveProducts(p) { localStorage.setItem("products", JSON.stringify(p)); }
function getSuppliers()  { return JSON.parse(localStorage.getItem("suppliers")) || []; }
function saveSuppliers(s){ localStorage.setItem("suppliers", JSON.stringify(s)); }

function getCurrentUser() {
  const email = localStorage.getItem("currentUser");
  if (!email) return null;
  return getUsers().find(u => u.email === email) || null;
}

function fmt(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
function fmtDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleString("en-IN", {
    day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit"
  });
}

function showToast(msg, type) {
  type = type || "success";
  var t = document.getElementById("toast");
  t.innerText = msg;
  t.className = "toast show " + type;
  clearTimeout(t._t);
  t._t = setTimeout(function(){ t.className = "toast"; }, 3000);
}

// ─── PAGE NAVIGATION ───────────────────────────
var PAGES   = ["overviewPage","productPage","usersPage","salesPage","suppliersPage","reportsPage"];
var NAV_MAP = {
  overviewPage:"overview", productPage:"product", usersPage:"users",
  salesPage:"sales", suppliersPage:"suppliers", reportsPage:"reports"
};

function showPage(id) {
  // hide all pages
  for (var i = 0; i < PAGES.length; i++) {
    var el = document.getElementById(PAGES[i]);
    if (el) el.classList.add("hidden");
  }
  // show target
  var target = document.getElementById(id);
  if (target) target.classList.remove("hidden");

  // update sidebar active
  var keys = Object.keys(NAV_MAP);
  for (var k = 0; k < keys.length; k++) {
    var sn = document.getElementById("sn-" + NAV_MAP[keys[k]]);
    var hn = document.getElementById("hn-" + NAV_MAP[keys[k]]);
    if (sn) sn.classList.remove("active");
    if (hn) hn.classList.remove("active");
  }
  var activeSn = document.getElementById("sn-" + NAV_MAP[id]);
  var activeHn = document.getElementById("hn-" + NAV_MAP[id]);
  if (activeSn) activeSn.classList.add("active");
  if (activeHn) activeHn.classList.add("active");

  // load page data
  if (id === "overviewPage")  loadOverview();
  if (id === "productPage")   loadProducts();
  if (id === "usersPage")     filterUsers();
  if (id === "salesPage")     loadAllSales();
  if (id === "suppliersPage") loadSuppliers();
  if (id === "reportsPage")   loadReports();
}

function logout() {
  if (!confirm("Logout?")) return;
  localStorage.removeItem("currentUser");
  window.location.href = "../index.html";
}

// ─── INIT on DOM ready ─────────────────────────
document.addEventListener("DOMContentLoaded", function() {
  var user = getCurrentUser();
  if (!user || user.role !== "admin") {
    window.location.href = "../index.html";
    return;
  }
  var name = user.username || user.email;
  document.getElementById("headerUsername").innerText = name;
  document.getElementById("sidebarName").innerText    = name;
  document.getElementById("sidebarAvatar").innerText  = name.charAt(0).toUpperCase();
  document.getElementById("footerInfo").innerText     = "Logged in as: " + name;
  showPage("overviewPage");
});

// ─── OVERVIEW ──────────────────────────────────
function loadOverview() {
  var users    = getUsers();
  var products = getProducts();
  var allSales = [];
  for (var i = 0; i < users.length; i++) {
    var uSales = users[i].sales || [];
    for (var j = 0; j < uSales.length; j++) {
      allSales.push(Object.assign({}, uSales[j], { staff: users[i].username || users[i].email }));
    }
  }

  var hour  = new Date().getHours();
  var greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  var me    = getCurrentUser();
  document.getElementById("adminGreeting").innerText = greet + ", " + (me.username || me.email) + "!";

  document.getElementById("statUsers").innerText    = users.filter(function(u){ return u.role === "user"; }).length;
  document.getElementById("statAdmins").innerText   = users.filter(function(u){ return u.role === "admin"; }).length;
  document.getElementById("statProducts").innerText = products.length;
  document.getElementById("statSales").innerText    = allSales.length;
  document.getElementById("statRevenue").innerText  = fmt(allSales.reduce(function(s,x){ return s + x.price; }, 0));
  document.getElementById("statLow").innerText      = products.filter(function(p){ return p.qty < 5; }).length;

  // Low stock alert
  var lowItems = products.filter(function(p){ return p.qty < 5; });
  document.getElementById("lowStockAlerts").innerHTML = lowItems.length
    ? '<div class="alert-box">⚠️ Low stock: ' + lowItems.map(function(p){ return '<strong>' + p.name + '</strong> (' + p.qty + ' left)'; }).join(", ") + '</div>'
    : "";

  // Recent users
  var ru = users.slice().sort(function(a,b){ return new Date(b.createdAt) - new Date(a.createdAt); }).slice(0,4);
  document.getElementById("recentUsers").innerHTML = ru.length
    ? ru.map(function(u){
        return '<div class="mini-row"><span><strong>' + (u.username||u.email) + '</strong><br><small>' + u.email + '</small></span>'
          + '<span class="role-tag ' + (u.role==="admin"?"admin-tag":"user-tag") + '">' + u.role.toUpperCase() + '</span></div>';
      }).join("")
    : "<p class='empty-msg'>No users yet</p>";

  // Recent sales
  var rs = allSales.slice().sort(function(a,b){ return new Date(b.date)-new Date(a.date); }).slice(0,4);
  document.getElementById("recentSales").innerHTML = rs.length
    ? rs.map(function(s){
        return '<div class="mini-row"><span><strong>' + s.name + '</strong><br><small>' + s.cat + ' — by ' + s.staff + '</small></span>'
          + '<span style="color:#27ae60;font-weight:700;">' + fmt(s.price) + '</span></div>';
      }).join("")
    : "<p class='empty-msg'>No sales yet</p>";
}

// ─── PRODUCTS ──────────────────────────────────
var editIndex = -1;

function addProduct() {
  var name  = document.getElementById("pname").value.trim();
  var price = parseFloat(document.getElementById("price").value);
  var qty   = parseInt(document.getElementById("quantity").value);
  var cat   = document.getElementById("category").value;

  if (!name || isNaN(price) || price <= 0 || isNaN(qty) || qty < 0) {
    showToast("Fill all fields correctly", "error"); return;
  }

  var products = getProducts();
  if (editIndex === -1) {
    products.push({ id: Date.now(), name: name, price: price, qty: qty, cat: cat, addedAt: new Date().toISOString() });
    showToast("Product added!");
  } else {
    products[editIndex].name  = name;
    products[editIndex].price = price;
    products[editIndex].qty   = qty;
    products[editIndex].cat   = cat;
    editIndex = -1;
    document.getElementById("formTitle").innerText = "➕ Add New Product";
    document.getElementById("cancelBtn").classList.add("hidden");
    showToast("Product updated!");
  }
  saveProducts(products);
  clearForm();
  loadProducts();
}

function clearForm() {
  ["pname","price","quantity"].forEach(function(id){ document.getElementById(id).value = ""; });
}

function cancelEdit() {
  editIndex = -1;
  clearForm();
  document.getElementById("cancelBtn").classList.add("hidden");
  document.getElementById("formTitle").innerText = "➕ Add New Product";
}

function loadProducts() {
  var products = getProducts();
  var search   = (document.getElementById("search") ? document.getElementById("search").value : "").toLowerCase();
  var filter   = document.getElementById("filter")  ? document.getElementById("filter").value  : "all";
  var list     = document.getElementById("list");
  if (!list) return;

  var filtered = [];
  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    var matchSearch = search === "" || p.name.toLowerCase().includes(search) || p.cat.toLowerCase().includes(search);
    var matchFilter = filter === "all" || p.cat === filter;
    if (matchSearch && matchFilter) filtered.push({ p: p, i: i });
  }

  list.innerHTML = "";
  if (!filtered.length) {
    list.innerHTML = "<li class='empty-msg'>No products found.</li>"; return;
  }

  filtered.forEach(function(item) {
    var p  = item.p;
    var i  = item.i;
    var li = document.createElement("li");
    li.className = p.qty < 5 ? "low-stock" : "";
    li.innerHTML =
      '<span><strong>' + p.name + '</strong> <span class="badge">' + p.cat + '</span>'
      + ' — ' + fmt(p.price) + ' | Qty: <strong>' + p.qty + '</strong>'
      + (p.qty > 0 && p.qty < 5 ? ' <span class="low-badge">⚠️ Low</span>' : "")
      + (p.qty === 0 ? ' <span class="out-badge">⛔ Out of Stock</span>' : "")
      + '</span>'
      + '<div class="btn-group">'
      + '<button onclick="editProduct(' + i + ')">✏️ Edit</button>'
      + '<button onclick="deleteProduct(' + i + ')" class="btn-red">🗑️ Delete</button>'
      + '</div>';
    list.appendChild(li);
  });
}

function editProduct(i) {
  var products = getProducts();
  var p        = products[i];
  document.getElementById("pname").value    = p.name;
  document.getElementById("price").value    = p.price;
  document.getElementById("quantity").value = p.qty;
  document.getElementById("category").value = p.cat;
  editIndex = i;
  document.getElementById("formTitle").innerText = "✏️ Edit Product";
  document.getElementById("cancelBtn").classList.remove("hidden");
  document.getElementById("pname").scrollIntoView({ behavior: "smooth" });
}

function deleteProduct(i) {
  if (!confirm("Delete this product?")) return;
  var products = getProducts();
  products.splice(i, 1);
  saveProducts(products);
  showToast("Product deleted", "error");
  loadProducts();
}

// ─── MANAGE USERS ──────────────────────────────
function filterUsers() {
  var q    = document.getElementById("userSearch")     ? document.getElementById("userSearch").value.toLowerCase()    : "";
  var role = document.getElementById("userRoleFilter") ? document.getElementById("userRoleFilter").value : "all";
  var users = getUsers();
  if (q)              users = users.filter(function(u){ return (u.username||"").toLowerCase().includes(q) || u.email.toLowerCase().includes(q); });
  if (role !== "all") users = users.filter(function(u){ return u.role === role; });
  renderUsers(users);
}

function renderUsers(users) {
  var el = document.getElementById("usersList");
  var me = localStorage.getItem("currentUser");
  if (!users.length) { el.innerHTML = "<p class='empty-msg'>No users found.</p>"; return; }
  el.innerHTML = "";
  users.forEach(function(u) {
    var isMe = u.email === me;
    var div  = document.createElement("div");
    div.className = "user-card" + (u.blocked ? " blocked-user" : "");
    div.innerHTML =
      '<div class="user-card-left">'
      + '<div class="user-avatar-sm">' + (u.username||u.email).charAt(0).toUpperCase() + '</div>'
      + '<div><strong>' + (u.username||u.email) + '</strong>'
      + (u.blocked ? ' <span class="out-badge">Blocked</span>' : "")
      + (isMe ? ' <span style="font-size:11px;color:#888;">(You)</span>' : "")
      + '<br><small style="color:#888;">' + u.email + '</small>'
      + '<br><small style="color:#aaa;">🧾 ' + (u.sales||[]).length + ' sales | Joined: ' + fmtDate(u.createdAt) + '</small>'
      + '</div></div>'
      + '<div class="user-card-right">'
      + '<span class="role-tag ' + (u.role==="admin"?"admin-tag":"user-tag") + '">' + u.role.toUpperCase() + '</span>'
      + (!isMe
        ? '<button onclick="editUser(\'' + u.email + '\')">✏️ Edit</button>'
          + '<button onclick="toggleRole(\'' + u.email + '\')">' + (u.role==="admin"?"👤 Make User":"🛡️ Make Admin") + '</button>'
          + '<button onclick="resetPassword(\'' + u.email + '\')">🔑 Reset Pass</button>'
          + '<button onclick="toggleBlock(\'' + u.email + '\')" class="' + (u.blocked?"btn-green":"btn-orange") + '">' + (u.blocked?"✅ Unblock":"🚫 Block") + '</button>'
          + '<button onclick="deleteUser(\'' + u.email + '\')" class="btn-red">🗑️ Delete</button>'
        : "")
      + '</div>';
    el.appendChild(div);
  });
}

function editUser(email) {
  var users = getUsers();
  var u     = users.find(function(x){ return x.email === email; });
  var name  = prompt("Edit username:", u.username || "");
  if (name === null) return;
  if (!name.trim()) { showToast("Name cannot be empty", "error"); return; }
  u.username = name.trim();
  saveUsers(users);
  showToast("User updated!");
  filterUsers();
}

function toggleRole(email) {
  var users = getUsers();
  var idx   = users.findIndex(function(u){ return u.email === email; });
  users[idx].role = users[idx].role === "admin" ? "user" : "admin";
  saveUsers(users);
  showToast("Role changed to " + users[idx].role);
  filterUsers();
}

function resetPassword(email) {
  var newPass = prompt("New password for " + email + " (min 6 chars):");
  if (newPass === null) return;
  if (newPass.length < 6) { showToast("Min 6 characters required", "error"); return; }
  var users = getUsers();
  var idx   = users.findIndex(function(u){ return u.email === email; });
  users[idx].password = newPass;
  saveUsers(users);
  showToast("Password reset!");
}

function toggleBlock(email) {
  var users = getUsers();
  var idx   = users.findIndex(function(u){ return u.email === email; });
  users[idx].blocked = !users[idx].blocked;
  saveUsers(users);
  showToast(users[idx].blocked ? "User blocked" : "User unblocked", users[idx].blocked ? "error" : "success");
  filterUsers();
}

function deleteUser(email) {
  if (!confirm("Delete user " + email + " and all their data?")) return;
  saveUsers(getUsers().filter(function(u){ return u.email !== email; }));
  showToast("User deleted", "error");
  filterUsers();
}

// ─── ALL SALES ─────────────────────────────────
function loadAllSales() {
  var users    = getUsers();
  var allSales = [];
  users.forEach(function(u) {
    (u.sales || []).forEach(function(s) {
      allSales.push(Object.assign({}, s, { staff: u.username || u.email }));
    });
  });
  allSales.sort(function(a,b){ return new Date(b.date) - new Date(a.date); });

  var revenue = allSales.reduce(function(s,x){ return s + x.price; }, 0);
  var today   = allSales.filter(function(s){ return new Date(s.date).toDateString() === new Date().toDateString(); }).length;

  document.getElementById("salesSummary").innerHTML =
    '<div class="summary-chip"><strong>' + allSales.length + '</strong> Total Sales</div>'
    + '<div class="summary-chip"><strong>' + fmt(revenue) + '</strong> Revenue</div>'
    + '<div class="summary-chip"><strong>' + today + '</strong> Today</div>';

  var tbody = document.getElementById("salesBody");
  tbody.innerHTML = "";
  if (!allSales.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;color:#888;">No sales yet.</td></tr>';
    return;
  }
  allSales.forEach(function(s, i) {
    var tr = document.createElement("tr");
    tr.innerHTML = '<td>' + (i+1) + '</td><td><strong>' + s.name + '</strong></td>'
      + '<td><span class="badge">' + s.cat + '</span></td>'
      + '<td>' + fmt(s.price) + '</td><td>' + s.staff + '</td><td>' + fmtDate(s.date) + '</td>';
    tbody.appendChild(tr);
  });
}

// ─── SUPPLIERS ─────────────────────────────────
function addSupplier() {
  var name    = document.getElementById("sname").value.trim();
  var contact = document.getElementById("scontact").value.trim();
  var product = document.getElementById("sproduct").value.trim();
  var cat     = document.getElementById("scategory").value;
  if (!name || !contact || !product) { showToast("Fill all supplier fields", "error"); return; }
  var suppliers = getSuppliers();
  suppliers.push({ id: Date.now(), name: name, contact: contact, product: product, cat: cat, addedAt: new Date().toISOString() });
  saveSuppliers(suppliers);
  showToast("Supplier added!");
  ["sname","scontact","sproduct"].forEach(function(id){ document.getElementById(id).value = ""; });
  loadSuppliers();
}

function loadSuppliers() {
  var suppliers = getSuppliers();
  var list      = document.getElementById("supplierList");
  list.innerHTML = "";
  if (!suppliers.length) { list.innerHTML = "<li class='empty-msg'>No suppliers yet.</li>"; return; }
  suppliers.forEach(function(s, i) {
    var li = document.createElement("li");
    li.innerHTML = '<span><strong>' + s.name + '</strong> <span class="badge">' + s.cat + '</span> — ' + s.product + ' | 📞 ' + s.contact + '</span>'
      + '<button onclick="delSupplier(' + i + ')" class="btn-red">Remove</button>';
    list.appendChild(li);
  });
}

function delSupplier(i) {
  if (!confirm("Remove this supplier?")) return;
  var suppliers = getSuppliers();
  suppliers.splice(i, 1);
  saveSuppliers(suppliers);
  loadSuppliers();
  showToast("Supplier removed", "error");
}

// ─── REPORTS ───────────────────────────────────
function loadReports() {
  var users    = getUsers();
  var products = getProducts();
  var allSales = [];
  users.forEach(function(u){ (u.sales||[]).forEach(function(s){ allSales.push(s); }); });

  var cats    = ["Electronics","Clothing","Food","Furniture","Other"];
  var catSales = {}, catRev = {};
  allSales.forEach(function(s) {
    catSales[s.cat] = (catSales[s.cat] || 0) + 1;
    catRev[s.cat]   = (catRev[s.cat]   || 0) + s.price;
  });
  var maxS = Math.max.apply(null, cats.map(function(c){ return catSales[c]||0; }).concat([1]));
  var maxR = Math.max.apply(null, cats.map(function(c){ return catRev[c]||0;   }).concat([1]));

  var salesBars   = cats.map(function(c){
    return '<div class="bar-row"><span class="bar-label">' + c + '</span>'
      + '<div class="bar-track"><div class="bar-fill" style="width:' + (((catSales[c]||0)/maxS)*100).toFixed(0) + '%"></div></div>'
      + '<span class="bar-val">' + (catSales[c]||0) + '</span></div>';
  }).join("");

  var revBars = cats.map(function(c){
    return '<div class="bar-row"><span class="bar-label">' + c + '</span>'
      + '<div class="bar-track"><div class="bar-fill green-fill" style="width:' + (((catRev[c]||0)/maxR)*100).toFixed(0) + '%"></div></div>'
      + '<span class="bar-val">' + fmt(catRev[c]||0) + '</span></div>';
  }).join("");

  var staffRows = users.filter(function(u){ return u.role==="user"; }).map(function(u){
    return '<div class="mini-row"><span><strong>' + (u.username||u.email) + '</strong></span><span>' + (u.sales||[]).length + ' sales</span></div>';
  }).join("") || "<p class='empty-msg'>No staff yet</p>";

  var totalVal = products.reduce(function(s,p){ return s + p.price*p.qty; }, 0);

  document.getElementById("reportsContent").innerHTML =
    '<div class="two-col">'
    + '<div class="mini-card"><h3>📊 Sales by Category</h3>' + salesBars + '</div>'
    + '<div class="mini-card"><h3>💰 Revenue by Category</h3>' + revBars + '</div>'
    + '</div>'
    + '<div class="two-col" style="margin-top:20px;">'
    + '<div class="mini-card"><h3>👥 Staff Activity</h3>' + staffRows + '</div>'
    + '<div class="mini-card"><h3>📦 Inventory Summary</h3>'
    + '<div class="mini-row"><span>Total Products</span><strong>' + products.length + '</strong></div>'
    + '<div class="mini-row"><span>Total Stock Value</span><strong>' + fmt(totalVal) + '</strong></div>'
    + '<div class="mini-row"><span>Low Stock (&lt;5)</span><strong style="color:#e74c3c;">' + products.filter(function(p){ return p.qty<5; }).length + '</strong></div>'
    + '<div class="mini-row"><span>Out of Stock</span><strong style="color:#e74c3c;">' + products.filter(function(p){ return p.qty===0; }).length + '</strong></div>'
    + '<div class="mini-row"><span>Total Revenue</span><strong style="color:#27ae60;">' + fmt(allSales.reduce(function(s,x){ return s+x.price; },0)) + '</strong></div>'
    + '</div></div>';
}
