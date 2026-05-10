// ═══════════════════════════════════════════════
// USER.JS — Staff dashboard
// ═══════════════════════════════════════════════

// ─── STORAGE HELPERS ───────────────────────────
function getUsers()      { return JSON.parse(localStorage.getItem("users"))    || []; }
function saveUsers(u)    { localStorage.setItem("users", JSON.stringify(u)); }
function getProducts()   { return JSON.parse(localStorage.getItem("products")) || []; }
function saveProducts(p) { localStorage.setItem("products", JSON.stringify(p)); }
function getSuppliers()  { return JSON.parse(localStorage.getItem("suppliers"))|| []; }

function getCurrentUser() {
  var email = localStorage.getItem("currentUser");
  if (!email) return null;
  return getUsers().find(function(u){ return u.email === email; }) || null;
}
function saveCurrentUser(user) {
  var users = getUsers();
  var idx   = users.findIndex(function(u){ return u.email === user.email; });
  if (idx !== -1) { users[idx] = user; saveUsers(users); }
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
var PAGES   = ["overviewPage","productPage","salesPage","suppliersPage"];
var NAV_MAP = {
  overviewPage:"overview", productPage:"product",
  salesPage:"sales", suppliersPage:"suppliers"
};

function showPage(id) {
  for (var i = 0; i < PAGES.length; i++) {
    var el = document.getElementById(PAGES[i]);
    if (el) el.classList.add("hidden");
  }
  var target = document.getElementById(id);
  if (target) target.classList.remove("hidden");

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

  if (id === "overviewPage")  loadOverview();
  if (id === "productPage")   loadProducts();
  if (id === "salesPage")     loadSales();
  if (id === "suppliersPage") loadSuppliers();
}

function logout() {
  if (!confirm("Logout?")) return;
  localStorage.removeItem("currentUser");
  window.location.href = "../index.html";
}

// ─── INIT on DOM ready ─────────────────────────
document.addEventListener("DOMContentLoaded", function() {
  var user = getCurrentUser();
  if (!user || user.role !== "user") {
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
  var user     = getCurrentUser();
  var products = getProducts();
  var mySales  = user.sales || [];
  var hour     = new Date().getHours();
  var greet    = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  document.getElementById("userGreeting").innerText = greet + ", " + (user.username || user.email) + "!";

  var totalVal = 0, catSet = {}, low = 0;
  products.forEach(function(p) {
    totalVal += p.price * p.qty;
    catSet[p.cat] = true;
    if (p.qty < 5) low++;
  });
  var revenue = mySales.reduce(function(s,x){ return s + x.price; }, 0);

  document.getElementById("statProducts").innerText = products.length;
  document.getElementById("statValue").innerText    = fmt(totalVal);
  document.getElementById("statSales").innerText    = mySales.length;
  document.getElementById("statRevenue").innerText  = fmt(revenue);
  document.getElementById("statLow").innerText      = low;
  document.getElementById("statCats").innerText     = Object.keys(catSet).length;

  // Low stock alert
  var lowItems = products.filter(function(p){ return p.qty < 5; });
  document.getElementById("lowStockAlerts").innerHTML = lowItems.length
    ? '<div class="alert-box">⚠️ Low stock — notify admin: ' + lowItems.map(function(p){ return '<strong>' + p.name + '</strong> (' + p.qty + ' left)'; }).join(", ") + '</div>'
    : "";

  // Recent my sales
  var rs = mySales.slice(0, 4);
  document.getElementById("recentSales").innerHTML = rs.length
    ? rs.map(function(s){
        return '<div class="mini-row"><span><strong>' + s.name + '</strong><br><small>' + s.cat + '</small></span>'
          + '<span style="color:#27ae60;font-weight:700;">' + fmt(s.price) + '</span></div>';
      }).join("")
    : "<p class='empty-msg'>No sales yet</p>";

  // Top products
  var top = products.slice().sort(function(a,b){ return (b.price*b.qty) - (a.price*a.qty); }).slice(0,4);
  document.getElementById("topProducts").innerHTML = top.length
    ? top.map(function(p){
        return '<div class="mini-row"><span><strong>' + p.name + '</strong><br><small>' + p.cat + ' | Qty: ' + p.qty + '</small></span>'
          + '<span style="color:#2980b9;font-weight:700;">' + fmt(p.price) + '</span></div>';
      }).join("")
    : "<p class='empty-msg'>No products yet</p>";
}

// ─── PRODUCTS (view + sell + update qty) ───────
function loadProducts() {
  var products = getProducts();
  var search   = document.getElementById("search") ? document.getElementById("search").value.toLowerCase() : "";
  var filter   = document.getElementById("filter") ? document.getElementById("filter").value : "all";
  var list     = document.getElementById("list");
  if (!list) return;

  var filtered = [];
  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    var ms = search === "" || p.name.toLowerCase().includes(search) || p.cat.toLowerCase().includes(search);
    var mf = filter === "all" || p.cat === filter;
    if (ms && mf) filtered.push({ p: p, i: i });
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
      + '<button onclick="sellProduct(' + i + ')"' + (p.qty === 0 ? ' disabled' : '') + '>🛒 Sell</button>'
      + '<button onclick="openQtyModal(' + i + ')" class="btn-orange">🔢 Update Qty</button>'
      + '</div>';
    list.appendChild(li);
  });
}

// ─── SELL ──────────────────────────────────────
function sellProduct(i) {
  var products = getProducts();
  var p        = products[i];
  if (p.qty <= 0) { showToast("Out of stock!", "error"); return; }
  products[i].qty--;
  saveProducts(products);

  var user = getCurrentUser();
  if (!user.sales) user.sales = [];
  user.sales.unshift({ name: p.name, cat: p.cat, price: p.price, date: new Date().toISOString() });
  saveCurrentUser(user);

  showToast("Sold: " + p.name);
  loadProducts();
}

// ─── UPDATE QTY MODAL ──────────────────────────
var qtyEditIndex = -1;

function openQtyModal(i) {
  var products = getProducts();
  var p        = products[i];
  qtyEditIndex = i;
  document.getElementById("qtyProductName").innerText = "Product: " + p.name + " | Current Qty: " + p.qty;
  document.getElementById("qtyInput").value = p.qty;
  document.getElementById("qtyModal").classList.remove("hidden");
}

function closeQtyModal() {
  qtyEditIndex = -1;
  document.getElementById("qtyModal").classList.add("hidden");
}

function saveQty() {
  var newQty = parseInt(document.getElementById("qtyInput").value);
  if (isNaN(newQty) || newQty < 0) { showToast("Enter a valid quantity", "error"); return; }
  var products = getProducts();
  products[qtyEditIndex].qty = newQty;
  saveProducts(products);
  showToast("Stock updated!");
  closeQtyModal();
  loadProducts();
}

// ─── MY SALES ──────────────────────────────────
function loadSales() {
  var user    = getCurrentUser();
  var sales   = user ? (user.sales || []) : [];
  var revenue = sales.reduce(function(s,x){ return s + x.price; }, 0);
  var today   = sales.filter(function(s){ return new Date(s.date).toDateString() === new Date().toDateString(); }).length;

  document.getElementById("salesSummary").innerHTML =
    '<div class="summary-chip"><strong>' + sales.length + '</strong> My Sales</div>'
    + '<div class="summary-chip"><strong>' + fmt(revenue) + '</strong> My Revenue</div>'
    + '<div class="summary-chip"><strong>' + today + '</strong> Today</div>';

  var tbody = document.getElementById("salesBody");
  tbody.innerHTML = "";
  if (!sales.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;color:#888;">No sales yet.</td></tr>';
    return;
  }
  sales.forEach(function(s, i) {
    var tr = document.createElement("tr");
    tr.innerHTML = '<td>' + (i+1) + '</td><td><strong>' + s.name + '</strong></td>'
      + '<td><span class="badge">' + s.cat + '</span></td>'
      + '<td>' + fmt(s.price) + '</td><td>' + fmtDate(s.date) + '</td>';
    tbody.appendChild(tr);
  });
}

// ─── SUPPLIERS (view only) ─────────────────────
function loadSuppliers() {
  var suppliers = getSuppliers();
  var list      = document.getElementById("supplierList");
  list.innerHTML = "";
  if (!suppliers.length) {
    list.innerHTML = "<li class='empty-msg'>No suppliers added by admin yet.</li>"; return;
  }
  suppliers.forEach(function(s) {
    var li = document.createElement("li");
    li.innerHTML = '<span><strong>' + s.name + '</strong> <span class="badge">' + s.cat + '</span> — ' + s.product + ' | 📞 ' + s.contact + '</span>';
    list.appendChild(li);
  });
}
