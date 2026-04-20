const LOCAL_KEYS = {
  users: "lx_xiters_users",
  products: "lx_xiters_products",
  createdLicenses: "lx_xiters_created_licenses",
  stock: "lx_xiters_stock"
};

const DURATIONS = ["1 día", "7 días", "15 días", "30 días"];

let state = {
  currentUser: null,
  users: [],
  products: [],
  createdLicenses: [],
  stock: {},
  deleteTargetId: null,
  editAccessUserId: null,
  editTimeUserId: null
};
let lastCreatedKeys = [];

const $ = (id) => document.getElementById(id);
const qsa = (selector) => document.querySelectorAll(selector);

function uid(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function addDays(dateStr, days) {
  const date = new Date((dateStr || todayISO()) + "T00:00:00");
  date.setDate(date.getDate() + Number(days));
  return date.toISOString().split("T")[0];
}

function formatDate(dateStr) {
  if (!dateStr) return "--";
  return new Date(dateStr + "T00:00:00").toLocaleDateString("es-ES");
}

function isExpired(dateStr) {
  if (!dateStr) return false;
  return new Date(dateStr + "T00:00:00").getTime() < new Date(todayISO() + "T00:00:00").getTime();
}

function setLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getLocal(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function persistLocal() {
  setLocal(LOCAL_KEYS.users, state.users);
  setLocal(LOCAL_KEYS.products, state.products);
  setLocal(LOCAL_KEYS.createdLicenses, state.createdLicenses);
  setLocal(LOCAL_KEYS.stock, state.stock);
}

function showToast(message, type = "info") {
  const box = $("toastContainer");
  if (!box) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  box.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2200);
}

function createParticles() {
  const wrap = $("particles");
  if (!wrap) return;

  wrap.innerHTML = "";
  for (let i = 0; i < 26; i++) {
    const dot = document.createElement("span");
    dot.className = "particle";
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.animationDuration = `${8 + Math.random() * 10}s`;
    dot.style.animationDelay = `${Math.random() * 8}s`;
    dot.style.opacity = `${0.15 + Math.random() * 0.35}`;
    dot.style.transform = `scale(${0.6 + Math.random() * 1.1})`;
    wrap.appendChild(dot);
  }
}

function seedLocalData() {
  const existingUsers = getLocal(LOCAL_KEYS.users, null);
  const existingProducts = getLocal(LOCAL_KEYS.products, null);
  const existingLicenses = getLocal(LOCAL_KEYS.createdLicenses, null);
  const existingStock = getLocal(LOCAL_KEYS.stock, null);

  if (!existingProducts) {
    const products = [
      { id: uid("prod"), name: "Producto 1", status: "activo", description: "Acceso premium 1" },
      { id: uid("prod"), name: "Producto 2", status: "activo", description: "Acceso premium 2" },
      { id: uid("prod"), name: "Producto 3", status: "activo", description: "Acceso premium 3" },
      { id: uid("prod"), name: "Producto 4", status: "activo", description: "Acceso premium 4" },
      { id: uid("prod"), name: "Producto 5", status: "activo", description: "Acceso premium 5" }
    ];
    setLocal(LOCAL_KEYS.products, products);
  }

  const products = getLocal(LOCAL_KEYS.products, []);

  if (!existingUsers) {
    const adminAllowed = products.map((p) => p.id);
    const adminLimits = {};
    adminAllowed.forEach((id) => {
      adminLimits[id] = 9999;
    });

    const userAllowed = products.slice(0, 3).map((p) => p.id);
    const userLimits = {};
    userAllowed.forEach((id) => {
      userLimits[id] = 20;
    });

    const users = [
      {
        id: uid("user"),
        username: "admin",
        password: "admin123",
        role: "admin",
        status: "active",
        expiryDate: addDays(todayISO(), 365),
        allowedProducts: adminAllowed,
        productLimits: adminLimits
      },
      {
        id: uid("user"),
        username: "revendedor01",
        password: "123456",
        role: "user",
        status: "active",
        expiryDate: addDays(todayISO(), 30),
        allowedProducts: userAllowed,
        productLimits: userLimits
      }
    ];
    setLocal(LOCAL_KEYS.users, users);
  }

  if (!existingLicenses) {
    setLocal(LOCAL_KEYS.createdLicenses, []);
  }

  if (!existingStock) {
    const stock = {};
    products.forEach((p) => {
      stock[p.id] = {
        "1 día": [],
        "7 días": [],
        "15 días": [],
        "30 días": []
      };
    });
    setLocal(LOCAL_KEYS.stock, stock);
  }
}

function loadData() {
  seedLocalData();
  state.users = getLocal(LOCAL_KEYS.users, []);
  state.products = getLocal(LOCAL_KEYS.products, []);
  state.createdLicenses = getLocal(LOCAL_KEYS.createdLicenses, []);
  state.stock = getLocal(LOCAL_KEYS.stock, {});

  state.products.forEach((product) => {
    if (!state.stock[product.id]) {
      state.stock[product.id] = {};
    }

    DURATIONS.forEach((duration) => {
      const value = state.stock[product.id][duration];
      if (!Array.isArray(value)) {
        state.stock[product.id][duration] = [];
      }
    });
  });

  persistLocal();
}

function saveSession(user) {
  state.currentUser = user;
  sessionStorage.setItem("lx_xiters_session", JSON.stringify(user));
}

function restoreSession() {
  const raw = sessionStorage.getItem("lx_xiters_session");
  if (!raw) return false;

  try {
    const parsed = JSON.parse(raw);
    const fresh = state.users.find((u) => u.id === parsed.id);
    if (!fresh) return false;
    if (fresh.status !== "active") return false;
    if (isExpired(fresh.expiryDate)) return false;
    state.currentUser = fresh;
    return true;
  } catch {
    return false;
  }
}

function logout() {
  sessionStorage.removeItem("lx_xiters_session");
  state.currentUser = null;
  $("appView").classList.add("hidden");
  $("loginView").classList.remove("hidden");
  $("floatingMenuBtn").classList.add("hidden");
  $("loginForm").reset();
  showToast("Sesión cerrada", "info");
}

function canUseProduct(user, productId) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return (user.allowedProducts || []).includes(productId);
}

function getVisibleLicenses() {
  if (!state.currentUser) return [];
  if (state.currentUser.role === "admin") return [...state.createdLicenses];
  return state.createdLicenses.filter((l) => l.createdById === state.currentUser.id);
}

function openPage(pageId) {
  qsa(".page").forEach((page) => page.classList.remove("active-page"));
  qsa(".nav-item").forEach((btn) => btn.classList.remove("active"));

  const targetPage = $(pageId);
  if (targetPage) targetPage.classList.add("active-page");

  const activeBtn = [...qsa(".nav-item")].find((btn) => btn.dataset.page === pageId);
  if (activeBtn) activeBtn.classList.add("active");

  const titles = {
    dashboardPage: ["Dashboard", "Bienvenido al panel de control"],
    licensesPage: ["Licencias", "Crea licencias por producto y cantidad"],
    createdLicensesPage: ["Licencias creadas", "Copia o elimina las licencias generadas"],
    productsPage: ["Productos", "Administra los productos disponibles"],
    usersPage: ["Usuarios", "Asigna productos y límites a cada usuario"],
    adminKeysPage: ["Rellenar keys", "Pega tus keys reales por producto y duración"]
  };

  $("pageTitle").textContent = titles[pageId]?.[0] || "Panel";
  $("pageSubtitle").textContent = titles[pageId]?.[1] || "";
}

function renderRoleUI() {
  const isAdmin = state.currentUser?.role === "admin";
  qsa(".admin-only").forEach((el) => {
    el.style.display = isAdmin ? "" : "none";
  });

  if (!isAdmin) {
    ["productsPage", "usersPage", "adminKeysPage"].forEach((id) => {
      const page = $(id);
      if (page && page.classList.contains("active-page")) {
        openPage("dashboardPage");
      }
    });
  }
}

function renderUserHeader() {
  const user = state.currentUser;
  if (!user) return;

  $("currentUsername").textContent = user.username;
  $("currentUserRole").textContent = user.role;
  $("sidebarRoleText").textContent = user.role === "admin" ? "Panel de administrador" : "Panel de usuario";
  $("userAvatar").textContent = user.username.slice(0, 1).toUpperCase();
  $("userExpiryText").textContent = `Vigencia: ${formatDate(user.expiryDate)}`;

  $("summaryUsername").textContent = user.username;
  $("summaryRole").textContent = user.role;
  $("summaryStatus").textContent = user.status;
  $("summaryExpiry").textContent = formatDate(user.expiryDate);
}

function renderStats() {
  if (!state.currentUser) return;

  let totalStock = 0;
  const visibleProducts = state.currentUser.role === "admin"
    ? state.products
    : state.products.filter((p) => canUseProduct(state.currentUser, p.id));

  visibleProducts.forEach((product) => {
    const stockData = state.stock[product.id] || {};
    DURATIONS.forEach((d) => {
      totalStock += Array.isArray(stockData[d]) ? stockData[d].length : 0;
    });
  });

  $("statAvailableKeys").textContent = totalStock;
  $("statCreatedLicenses").textContent = getVisibleLicenses().length;
  $("statUsers").textContent = state.users.length;
  $("statProducts").textContent = state.products.length;
}

function renderAssignedProducts() {
  const box = $("assignedProductsList");
  box.innerHTML = "";

  const list = state.currentUser.role === "admin"
    ? state.products
    : state.products.filter((p) => canUseProduct(state.currentUser, p.id));

  if (!list.length) {
    box.innerHTML = `<span class="muted-text">No hay productos asignados</span>`;
    return;
  }

  list.forEach((product) => {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = product.name;
    box.appendChild(pill);
  });
}

function renderRecentActivity() {
  const box = $("recentActivity");
  box.innerHTML = "";

  const list = getVisibleLicenses().slice(0, 8);

  if (!list.length) {
    box.innerHTML = `
      <div class="activity-item">
        <h4>Sin actividad reciente</h4>
        <p>Aún no se han generado licencias.</p>
      </div>
    `;
    return;
  }

  list.forEach((item) => {
    const div = document.createElement("div");
    div.className = "activity-item";
    div.innerHTML = `
      <h4>${item.productName} • ${item.duration}</h4>
      <p>${item.createdBy} • ${formatDate(item.createdAt)}</p>
    `;
    box.appendChild(div);
  });
}

function renderLicenseProductSelect() {
  const select = $("licenseProductSelect");
  select.innerHTML = "";

  const visibleProducts = state.currentUser.role === "admin"
    ? state.products.filter((p) => p.status === "activo")
    : state.products.filter((p) => p.status === "activo" && canUseProduct(state.currentUser, p.id));

  if (!visibleProducts.length) {
    select.innerHTML = `<option value="">No hay productos</option>`;
    return;
  }

  visibleProducts.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = product.name;
    select.appendChild(option);
  });
}

function renderFillProductSelect() {
  const select = $("fillProduct");
  select.innerHTML = `<option value="">Selecciona producto</option>`;

  state.products.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = product.name;
    select.appendChild(option);
  });
}

function renderStockOverview() {
  const wrap = $("stockOverview");
  wrap.innerHTML = "";

  const products = state.currentUser.role === "admin"
    ? state.products
    : state.products.filter((p) => canUseProduct(state.currentUser, p.id));

  if (!products.length) {
    wrap.innerHTML = `<div class="stock-card"><p>No hay stock disponible.</p></div>`;
    return;
  }

  products.forEach((product) => {
    const stockData = state.stock[product.id] || {};
    const div = document.createElement("div");
    div.className = "stock-card";
    div.innerHTML = `
      <h4>${product.name}</h4>
      <p>1 día: <strong>${(stockData["1 día"] || []).length}</strong></p>
      <p>7 días: <strong>${(stockData["7 días"] || []).length}</strong></p>
      <p>15 días: <strong>${(stockData["15 días"] || []).length}</strong></p>
      <p>30 días: <strong>${(stockData["30 días"] || []).length}</strong></p>
    `;
    wrap.appendChild(div);
  });
}

function renderCreatedLicenses() {
  const tbody = $("createdLicensesTable");
  const search = $("searchCreatedLicenses").value.trim().toLowerCase();

  let list = getVisibleLicenses();

  if (search) {
    list = list.filter((item) =>
      item.licenseCode.toLowerCase().includes(search) ||
      item.productName.toLowerCase().includes(search) ||
      item.createdBy.toLowerCase().includes(search)
    );
  }

  tbody.innerHTML = "";

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6">No hay licencias creadas.</td></tr>`;
    return;
  }

  list.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.licenseCode}</td>
      <td>${item.productName}</td>
      <td><span class="badge badge-gold">${item.duration}</span></td>
      <td>${item.createdBy}</td>
      <td>${formatDate(item.createdAt)}</td>
      <td>
        <div class="table-actions">
          <button type="button" class="mini-btn gold copy-license-btn" data-code="${item.licenseCode}">Copiar</button>
          <button type="button" class="mini-btn red delete-license-btn" data-id="${item.id}">Eliminar</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  qsa(".copy-license-btn").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.code);
        showToast("Copiado", "success");
      } catch {
        showToast("No se pudo copiar", "error");
      }
    };
  });

  qsa(".delete-license-btn").forEach((btn) => {
    btn.onclick = () => {
      state.createdLicenses = state.createdLicenses.filter((l) => l.id !== btn.dataset.id);
      persistLocal();
      refreshUI();
      showToast("Licencia eliminada", "success");
    };
  });
}

function renderProductsTable() {
  const tbody = $("productsTable");
  tbody.innerHTML = "";

  if (!state.products.length) {
    tbody.innerHTML = `<tr><td colspan="4">No hay productos registrados.</td></tr>`;
    return;
  }

  state.products.forEach((product) => {
    const stockData = state.stock[product.id] || {};
    const total = DURATIONS.reduce((acc, duration) => acc + (stockData[duration] || []).length, 0);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${product.name}</td>
      <td>${product.status}</td>
      <td>${total}</td>
      <td>
        <div class="table-actions">
          <button type="button" class="mini-btn gold edit-product-btn" data-id="${product.id}">Editar</button>
          <button type="button" class="mini-btn red delete-product-btn" data-id="${product.id}">Eliminar</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  qsa(".edit-product-btn").forEach((btn) => {
    btn.onclick = () => {
      const product = state.products.find((p) => p.id === btn.dataset.id);
      if (!product) return;

      $("productName").value = product.name;
      $("productStatus").value = product.status;
      $("productDescription").value = product.description || "";
      $("productForm").dataset.editId = product.id;

      showToast("Producto cargado para editar", "info");
      openPage("productsPage");
    };
  });

  qsa(".delete-product-btn").forEach((btn) => {
    btn.onclick = () => {
      if (!confirm("¿Eliminar producto?")) return;

      state.products = state.products.filter((p) => p.id !== btn.dataset.id);
      delete state.stock[btn.dataset.id];

      state.users = state.users.map((user) => {
        const allowedProducts = (user.allowedProducts || []).filter((id) => id !== btn.dataset.id);
        const productLimits = { ...(user.productLimits || {}) };
        delete productLimits[btn.dataset.id];
        return { ...user, allowedProducts, productLimits };
      });

      persistLocal();
      refreshUI();
      showToast("Producto eliminado", "success");
    };
  });
}

function renderUserChecksAndLimits() {
  const checks = $("userProductChecks");
  const limits = $("userLimitsGrid");

  checks.innerHTML = "";
  limits.innerHTML = "";

  state.products.forEach((product) => {
    const label = document.createElement("label");
    label.innerHTML = `
      <input type="checkbox" class="user-product-check" value="${product.id}">
      ${product.name}
    `;
    checks.appendChild(label);

    const item = document.createElement("div");
    item.className = "limit-item";
    item.innerHTML = `
      <h5>${product.name}</h5>
      <input type="number" min="0" value="0" data-limit-id="${product.id}">
    `;
    limits.appendChild(item);
  });
}

function renderUsersTable() {
  const tbody = $("usersTable");
  tbody.innerHTML = "";

  if (!state.users.length) {
    tbody.innerHTML = `<tr><td colspan="6">No hay usuarios.</td></tr>`;
    return;
  }

  state.users.forEach((user) => {
    const productNames = (user.allowedProducts || [])
      .map((id) => state.products.find((p) => p.id === id)?.name)
      .filter(Boolean);

    let statusLabel = "Activo";
    let statusClass = "badge-success";

    if (isExpired(user.expiryDate)) {
      statusLabel = "Vencido";
      statusClass = "badge-danger";
    }

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${user.username}</td>
      <td>${user.role}</td>
      <td>${formatDate(user.expiryDate)}</td>
      <td><span class="badge ${statusClass}">${statusLabel}</span></td>
      <td>${productNames.length ? productNames.join(", ") : "--"}</td>
      <td>
        <div class="table-actions">
          <button type="button" class="mini-btn gold edit-time-btn" data-id="${user.id}">Tiempo</button>
          <button type="button" class="mini-btn gold edit-access-btn" data-id="${user.id}">Acceso</button>
          <button type="button" class="mini-btn red delete-user-btn" data-id="${user.id}">Eliminar</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  qsa(".edit-time-btn").forEach((btn) => {
    btn.onclick = () => {
      state.editTimeUserId = btn.dataset.id;
      openModal("timeModal");
    };
  });

  qsa(".edit-access-btn").forEach((btn) => {
    btn.onclick = () => openAccessModal(btn.dataset.id);
  });

  qsa(".delete-user-btn").forEach((btn) => {
    btn.onclick = () => {
      state.deleteTargetId = btn.dataset.id;
      openModal("deleteModal");
    };
  });
}

function renderAdminStockTable() {
  const wrap = $("adminStockTableWrap");

  if (!state.products.length) {
    wrap.innerHTML = `<p>No hay stock para mostrar.</p>`;
    return;
  }

  let html = `
    <div class="table-wrap">
      <table class="pro-table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>1 día</th>
            <th>7 días</th>
            <th>15 días</th>
            <th>30 días</th>
          </tr>
        </thead>
        <tbody>
  `;

  state.products.forEach((product) => {
    const stockData = state.stock[product.id] || {};
    html += `
      <tr>
        <td>${product.name}</td>
        <td>${(stockData["1 día"] || []).length}</td>
        <td>${(stockData["7 días"] || []).length}</td>
        <td>${(stockData["15 días"] || []).length}</td>
        <td>${(stockData["30 días"] || []).length}</td>
      </tr>
    `;
  });

  html += `
        </tbody>
      </table>
    </div>
  `;

  wrap.innerHTML = html;
}

function refreshUI() {
  if (!state.currentUser) return;

  const fresh = state.users.find((u) => u.id === state.currentUser.id);
  if (fresh) {
    state.currentUser = fresh;
    sessionStorage.setItem("lx_xiters_session", JSON.stringify(fresh));
  }

  renderRoleUI();
  renderUserHeader();
  renderStats();
  renderAssignedProducts();
  renderRecentActivity();
  renderLicenseProductSelect();
  renderFillProductSelect();
  renderStockOverview();
  renderCreatedLicenses();
  renderProductsTable();
  renderUserChecksAndLimits();
  renderUsersTable();
  renderAdminStockTable();

  $("floatingMenuBtn").classList.remove("hidden");
}

function openModal(id) {
  $(id).classList.remove("hidden");
}

function closeModal(id) {
  $(id).classList.add("hidden");
}
function showCreatedKeysModal(keys) {
  lastCreatedKeys = [...keys];

  const title = $("createdKeyTitle");
  const box = $("createdKeyResultBox");
  const copyBtn = $("copyCreatedKeyBtn");

  if (!title || !box || !copyBtn) return;

  if (keys.length === 1) {
    title.textContent = "Key creada";
    box.innerHTML = `
      <div class="created-key-single">${keys[0]}</div>
    `;
    copyBtn.textContent = "Copiar";
  } else {
    title.textContent = "Keys creadas";
    box.innerHTML = `
      <div class="created-key-list">
        ${keys.map(key => `<div class="created-key-item">${key}</div>`).join("")}
      </div>
    `;
    copyBtn.textContent = "Copiar todas";
  }

  openModal("createdKeyModal");
}

async function copyLastCreatedKeys() {
  if (!lastCreatedKeys.length) {
    showToast("No hay keys para copiar", "error");
    return;
  }

  try {
    const text = lastCreatedKeys.join("\n");
    await navigator.clipboard.writeText(text);
    showToast(lastCreatedKeys.length === 1 ? "Key copiada" : "Keys copiadas", "success");
  } catch {
    showToast("No se pudo copiar", "error");
  }
}

function openAccessModal(userId) {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return;

  state.editAccessUserId = userId;

  const productsGrid = $("accessProductsGrid");
  const limitsGrid = $("accessLimitsGrid");
  productsGrid.innerHTML = "";
  limitsGrid.innerHTML = "";

  state.products.forEach((product) => {
    const checked = (user.allowedProducts || []).includes(product.id);

    const label = document.createElement("label");
    label.innerHTML = `
      <input type="checkbox" class="access-product-check" value="${product.id}" ${checked ? "checked" : ""}>
      ${product.name}
    `;
    productsGrid.appendChild(label);

    const item = document.createElement("div");
    item.className = "limit-item";
    item.innerHTML = `
      <h5>${product.name}</h5>
      <input type="number" min="0" value="${user.productLimits?.[product.id] ?? 0}" data-access-limit-id="${product.id}">
    `;
    limitsGrid.appendChild(item);
  });

  openModal("accessModal");
}

function handleLogin(e) {
  e.preventDefault();

  const username = $("loginUsername").value.trim();
  const password = $("loginPassword").value.trim();

  const user = state.users.find((u) => u.username.toLowerCase() === username.toLowerCase());

  if (!user) return showToast("Usuario incorrecto", "error");
  if (user.password !== password) return showToast("Contraseña incorrecta", "error");
  if (user.status !== "active") return showToast("Usuario inactivo", "error");
  if (isExpired(user.expiryDate)) return showToast("Tu usuario ya venció", "error");

  saveSession(user);
  $("loginView").classList.add("hidden");
  $("appView").classList.remove("hidden");
  refreshUI();
  openPage("dashboardPage");
  showToast(`Bienvenido ${user.username}`, "success");
}

function handleCreateUser(e) {
  e.preventDefault();

  const username = $("newUsername").value.trim();
  const password = $("newPassword").value.trim();
  const role = $("newRole").value;
  const duration = Number($("newDuration").value || 30);

  if (!username || !password) {
    showToast("Completa usuario y contraseña", "error");
    return;
  }

  const exists = state.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    showToast("Ese usuario ya existe", "error");
    return;
  }

  const allowedProducts = [...qsa(".user-product-check")]
    .filter((check) => check.checked)
    .map((check) => check.value);

  const productLimits = {};
  qsa("[data-limit-id]").forEach((input) => {
    productLimits[input.dataset.limitId] = Number(input.value || 0);
  });

  state.users.push({
    id: uid("user"),
    username,
    password,
    role,
    status: "active",
    expiryDate: addDays(todayISO(), duration),
    allowedProducts,
    productLimits
  });

  persistLocal();
  $("userForm").reset();
  refreshUI();
  showToast("Usuario creado correctamente", "success");
}

function handleProductSave(e) {
  e.preventDefault();

  const editId = $("productForm").dataset.editId || "";
  const name = $("productName").value.trim();
  const status = $("productStatus").value;
  const description = $("productDescription").value.trim();

  if (!name) {
    showToast("Ingresa un nombre para el producto", "error");
    return;
  }

  if (editId) {
    const index = state.products.findIndex((p) => p.id === editId);
    if (index >= 0) {
      state.products[index] = {
        ...state.products[index],
        name,
        status,
        description
      };
    }
  } else {
    const id = uid("prod");
    state.products.push({
      id,
      name,
      status,
      description
    });

    state.stock[id] = {
      "1 día": [],
      "7 días": [],
      "15 días": [],
      "30 días": []
    };
  }

  persistLocal();
  $("productForm").reset();
  $("productForm").dataset.editId = "";
  refreshUI();
  showToast(editId ? "Producto actualizado" : "Producto creado", "success");
}

function handleFillKeys(e) {
  e.preventDefault();

  const productId = $("fillProduct").value;
  const duration = $("fillDuration").value;
  const keysText = $("fillKeysText").value.trim();

  if (!productId || !duration || !keysText) {
    showToast("Completa producto, duración y pega las keys", "error");
    return;
  }

  const keysArray = keysText
    .split("\n")
    .map((key) => key.trim())
    .filter((key) => key.length > 0);

  if (!state.stock[productId]) {
    state.stock[productId] = {};
  }

  if (!state.stock[productId][duration]) {
    state.stock[productId][duration] = [];
  }

  state.stock[productId][duration].push(...keysArray);

  persistLocal();
  $("fillKeysForm").reset();
  refreshUI();
  showToast(`${keysArray.length} keys agregadas`, "success");
}

function handleGenerateLicense(e) {
  e.preventDefault();

  const productId = $("licenseProductSelect").value;
  const duration = $("licenseDurationSelect").value;
  const qty = Number($("licenseQtyInput").value || 1);

  if (!productId || !duration) {
    showToast("Completa producto y duración", "error");
    return;
  }

  const product = state.products.find((p) => p.id === productId);
  if (!product) {
    showToast("Producto no encontrado", "error");
    return;
  }

  const stockData = state.stock[productId] || {};
  const keysArray = stockData[duration] || [];

  if (keysArray.length < qty) {
    showToast("No hay suficientes keys reales", "error");
    return;
  }

  if (state.currentUser.role !== "admin") {
    const limit = Number(state.currentUser.productLimits?.[productId] || 0);
    const alreadyCreated = state.createdLicenses.filter(
      (l) => l.createdById === state.currentUser.id && l.productId === productId
    ).length;

    if (alreadyCreated + qty > limit) {
      showToast("Límite alcanzado para este producto", "error");
      return;
    }
  }

  const createdKeysNow = [];

  for (let i = 0; i < qty; i++) {
    const realKey = keysArray.shift();
    createdKeysNow.push(realKey);

    state.createdLicenses.unshift({
      id: uid("lic"),
      productId,
      productName: product.name,
      duration,
      licenseCode: realKey,
      createdBy: state.currentUser.username,
      createdById: state.currentUser.id,
      createdAt: todayISO()
    });
  }

  state.stock[productId][duration] = keysArray;

  persistLocal();
  refreshUI();
  showCreatedKeysModal(createdKeysNow);
  showToast(`${qty} licencia(s) creada(s)`, "success");
}
function handleSaveTime() {
  const userId = state.editTimeUserId;
  if (!userId) return;

  const user = state.users.find((u) => u.id === userId);
  if (!user) return;

  const action = $("timeAction").value;
  const days = Number($("timeDays").value || 0);
  const exactDate = $("timeExactDate").value;

  let newDate = user.expiryDate;

  if (action === "set" && exactDate) {
    newDate = exactDate;
  } else if (action === "add" && days > 0) {
    const base = isExpired(user.expiryDate) ? todayISO() : user.expiryDate;
    newDate = addDays(base, days);
  } else if (action === "subtract" && days > 0) {
    newDate = addDays(user.expiryDate, -days);
  } else {
    showToast("Completa los datos del tiempo", "error");
    return;
  }

  const index = state.users.findIndex((u) => u.id === userId);
  if (index >= 0) {
    state.users[index].expiryDate = newDate;
  }

  persistLocal();
  refreshUI();
  closeModal("timeModal");
  showToast("Tiempo actualizado", "success");
}
function handleSaveAccess() {
  const userId = state.editAccessUserId;
  if (!userId) return;

  const index = state.users.findIndex((u) => u.id === userId);
  if (index < 0) return;

  const allowedProducts = [...qsa(".access-product-check")]
    .filter((check) => check.checked)
    .map((check) => check.value);

  const productLimits = {};
  qsa("[data-access-limit-id]").forEach((input) => {
    productLimits[input.dataset.accessLimitId] = Number(input.value || 0);
  });

  state.users[index] = {
    ...state.users[index],
    allowedProducts,
    productLimits
  };

  persistLocal();
  refreshUI();
  closeModal("accessModal");
  showToast("Acceso actualizado", "success");
}

function handleConfirmDelete() {
  if (!state.deleteTargetId) return;

  state.users = state.users.filter((u) => u.id !== state.deleteTargetId);
  state.deleteTargetId = null;

  persistLocal();
  refreshUI();
  closeModal("deleteModal");
  showToast("Usuario eliminado", "success");
}

function bindEvents() {
  $("loginForm").addEventListener("submit", handleLogin);
  $("logoutBtn").addEventListener("click", logout);
  $("userForm").addEventListener("submit", handleCreateUser);
  $("productForm").addEventListener("submit", handleProductSave);
  $("generateLicenseForm").addEventListener("submit", handleGenerateLicense);
  $("fillKeysForm").addEventListener("submit", handleFillKeys);

  $("saveTimeBtn").addEventListener("click", handleSaveTime);
$("saveAccessBtn").addEventListener("click", handleSaveAccess);
$("confirmDeleteBtn").addEventListener("click", handleConfirmDelete);
$("copyCreatedKeyBtn")?.addEventListener("click", copyLastCreatedKeys);

  $("searchCreatedLicenses").addEventListener("input", renderCreatedLicenses);

  $("togglePassword").addEventListener("click", () => {
    const input = $("loginPassword");
    const icon = $("togglePassword").querySelector("i");
    if (input.type === "password") {
      input.type = "text";
      icon.className = "fa-solid fa-eye-slash";
    } else {
      input.type = "password";
      icon.className = "fa-solid fa-eye";
    }
  });

  qsa(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      openPage(btn.dataset.page);
      $("sidebar").classList.remove("show");
    });
  });

  $("closeSidebar")?.addEventListener("click", () => {
    $("sidebar").classList.remove("show");
  });

  $("floatingMenuBtn")?.addEventListener("click", () => {
    $("sidebar").classList.toggle("show");
  });

  qsa("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  qsa(".modal").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  });
}

function init() {
  createParticles();
  loadData();
  bindEvents();

  if (restoreSession()) {
    $("loginView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    refreshUI();
    openPage("dashboardPage");
  } else {
    $("loginView").classList.remove("hidden");
    $("appView").classList.add("hidden");
    $("floatingMenuBtn").classList.add("hidden");
  }
}

init();