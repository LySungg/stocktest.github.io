// ================= DEFAULT DATA & STATE =================
const DEFAULT_CATEGORIES = [
  "សម្ភារៈជាងសំណង់",
  "គ្រឿងអគ្គិសនី",
  "សម្ភារៈទឹក និងបំពង់",
  "ឧបករណ៍ជាង (Tools)"
];

const DEFAULT_PRODUCTS = [
  { id: "p1", name: "ម៉ូទ័រកាត់ដែក 2400W", category: "សម្ភារៈជាងសំណង់", quantity: 8, image: "" },
  { id: "p2", name: "ម៉ាស៊ីនស្វានបុក 800W", category: "ឧបករណ៍ជាង (Tools)", quantity: 5, image: "" },
  { id: "p3", name: "កាំភ្លើងបាញ់កាវស៊ីលីកូន", category: "សម្ភារៈជាងសំណង់", quantity: 2, image: "" }
];

let state = {
  categories: JSON.parse(localStorage.getItem("neon_categories")) || [...DEFAULT_CATEGORIES],
  products: JSON.parse(localStorage.getItem("neon_products")) || [...DEFAULT_PRODUCTS],
  projects: JSON.parse(localStorage.getItem("neon_projects")) || [],
  members: JSON.parse(localStorage.getItem("neon_members")) || [],
  logs: JSON.parse(localStorage.getItem("neon_logs")) || [],
  settings: JSON.parse(localStorage.getItem("neon_settings")) || {
    companyName: "NEON STOCK MANAGEMENT",
    companySub: "ប្រព័ន្ធគ្រប់គ្រងស្តុកទំនិញ និងសម្ភារៈការដ្ឋាន",
    lowStock: 3,
    themeColor: "cyan",
    particles: "on"
  }
};

let tempProjectMaterials = []; // បញ្ជីសម្ភារៈបណ្តោះអាសន្នពេលបង្កើត/កែប្រែគម្រោង
let editingProjectId = null;
let activeDetailProjectId = null;

function saveState() {
  localStorage.setItem("neon_categories", JSON.stringify(state.categories));
  localStorage.setItem("neon_products", JSON.stringify(state.products));
  localStorage.setItem("neon_projects", JSON.stringify(state.projects));
  localStorage.setItem("neon_members", JSON.stringify(state.members));
  localStorage.setItem("neon_logs", JSON.stringify(state.logs));
  localStorage.setItem("neon_settings", JSON.stringify(state.settings));
}

function addStockLog(type, itemName, qty, source) {
  const now = new Date().toLocaleString("km-KH");
  state.logs.unshift({ time: now, type, itemName, qty, source });
  if (state.logs.length > 60) state.logs.pop();
  saveState();
}

// ================= IMAGE COMPRESSOR (ការពារពេញ LocalStorage) =================
function compressImage(file, maxWidth = 360) {
  return new Promise((resolve) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// ================= PARTICLE ANIMATION BACKGROUND =================
function initParticles() {
  const canvas = document.getElementById("particleCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  for (let i = 0; i < 65; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.65,
      vy: (Math.random() - 0.5) * 0.65
    });
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (state.settings.particles === "on") {
      const colorMap = {
        cyan: "#00f3ff",
        red: "#ff0055",
        gold: "#ffcc00",
        green: "#00ff88"
      };
      const pColor = colorMap[state.settings.themeColor] || "#00f3ff";

      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = pColor;
        ctx.fill();

        // Connect nearby particles
        for (let j = idx + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 115) {
            ctx.beginPath();
            ctx.strokeStyle = pColor;
            ctx.globalAlpha = 1 - dist / 115;
            ctx.lineWidth = 0.5;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      });
    }
    requestAnimationFrame(animate);
  }
  animate();
}

// ================= SPLASH SCREEN & NAVIGATION =================
document.getElementById("enterDashboardBtn").addEventListener("click", () => {
  const splash = document.getElementById("splashScreen");
  const app = document.getElementById("appWrapper");
  splash.classList.add("fade-out");
  app.classList.remove("hidden");
  renderAll();
});

document.getElementById("backToSplash").addEventListener("click", () => {
  document.getElementById("splashScreen").classList.remove("fade-out");
});

const navItems = document.querySelectorAll(".nav-item");
const views = document.querySelectorAll(".view-section");
const pageTitles = {
  dashboardView: "Stock Dashboard",
  productView: "Product & Inventory (ស្តុកទំនិញ)",
  projectView: "Project & Site Usage (ការដ្ឋាន)",
  memberView: "Team Members (សមាជិក)",
  settingView: "System Settings (ការកំណត់)"
};

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    navItems.forEach((b) => b.classList.remove("active"));
    views.forEach((v) => v.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.target;
    document.getElementById(target).classList.add("active");
    document.getElementById("pageTitle").textContent = pageTitles[target] || "Dashboard";
    if (target === "projectView") {
      showProjectMainSubView();
    }
    renderAll();
  });
});

// ================= 1. DASHBOARD RENDER =================
function renderDashboard() {
  const threshold = Number(state.settings.lowStock) || 3;
  document.getElementById("lowStockThresholdLabel").textContent = threshold;

  const totalProducts = state.products.length;
  const totalStock = state.products.reduce((sum, p) => sum + Number(p.quantity), 0);
  const lowStock = state.products.filter((p) => Number(p.quantity) <= threshold).length;
  const totalProjects = state.projects.length;

  document.getElementById("totalProducts").textContent = totalProducts;
  document.getElementById("totalStock").textContent = totalStock;
  document.getElementById("lowStock").textContent = lowStock;
  document.getElementById("totalProjects").textContent = totalProjects;

  const logBody = document.getElementById("stockLogBody");
  if (state.logs.length === 0) {
    logBody.innerHTML = `<tr><td colspan="5" class="empty-msg">មិនទាន់មានទិន្នន័យប្រតិបត្តិការនៅឡើយទេ</td></tr>`;
    return;
  }

  logBody.innerHTML = state.logs.map((l) => `
    <tr>
      <td>${l.time}</td>
      <td><span class="${l.type === 'OUT' ? 'badge-out' : 'badge-in'}">${l.type === 'OUT' ? '⬇ ដកចេញ' : '⬆ បញ្ចូលស្តុក'}</span></td>
      <td>${l.itemName}</td>
      <td><b>${l.qty}</b></td>
      <td>${l.source}</td>
    </tr>
  `).join("");
}

window.clearLogs = function () {
  if (confirm("តើអ្នកពិតជាចង់សម្អាតប្រវត្តិដកចេញ/ចូលស្តុកមែនទេ?")) {
    state.logs = [];
    saveState();
    renderDashboard();
  }
};

// ================= 2. CATEGORIES & PRODUCTS =================
function renderCategories() {
  const tagsBox = document.getElementById("categoryTags");
  const prodCatSelect = document.getElementById("productCategory");
  const filterCatSelect = document.getElementById("filterCategorySelect");
  const projCatFilter = document.getElementById("projCategoryFilter");
  const extCatSelect = document.getElementById("extItemCategory");

  tagsBox.innerHTML = state.categories.map((cat, idx) => `
    <span class="cat-tag">
      ${cat}
      <button type="button" onclick="deleteCategory(${idx})" title="លុបប្រភេទ">&times;</button>
    </span>
  `).join("");

  const optionsHtml = state.categories.map((c) => `<option value="${c}">${c}</option>`).join("");
  prodCatSelect.innerHTML = optionsHtml;
  extCatSelect.innerHTML = optionsHtml;
  filterCatSelect.innerHTML = `<option value="ALL">គ្រប់ប្រភេទទាំងអស់</option>` + optionsHtml;
  projCatFilter.innerHTML = `<option value="ALL">ផ្នែកសម្ភារៈ៖ ទាំងអស់</option>` + optionsHtml;
}

document.getElementById("categoryForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("newCategoryName");
  const val = input.value.trim();
  if (val && !state.categories.includes(val)) {
    state.categories.push(val);
    saveState();
    input.value = "";
    renderCategories();
  }
});

window.deleteCategory = function (index) {
  if (state.categories.length <= 1) return alert("ត្រូវរក្សាទុកយ៉ាងហោចណាស់ ១ ប្រភេទ!");
  state.categories.splice(index, 1);
  saveState();
  renderCategories();
};

// Add or Edit Product
document.getElementById("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = document.getElementById("editProductId").value;
  const name = document.getElementById("productName").value.trim();
  const category = document.getElementById("productCategory").value;
  const quantity = parseInt(document.getElementById("productQuantity").value, 10) || 0;
  const imageFile = document.getElementById("productImage").files[0];
  const compressedImg = await compressImage(imageFile);

  if (editId) {
    const prod = state.products.find((p) => p.id === editId);
    if (prod) {
      prod.name = name;
      prod.category = category;
      prod.quantity = quantity;
      if (compressedImg) prod.image = compressedImg;
      addStockLog("IN", name, quantity, "កែប្រែព័ត៌មានទំនិញក្នុងឃ្លាំង");
    }
    resetProductForm();
  } else {
    state.products.push({
      id: "prod_" + Date.now(),
      name,
      category,
      quantity,
      image: compressedImg
    });
    addStockLog("IN", name, quantity, "បន្ថែមទំនិញថ្មីចូលឃ្លាំង");
    e.target.reset();
  }

  saveState();
  renderAll();
});

function resetProductForm() {
  document.getElementById("productForm").reset();
  document.getElementById("editProductId").value = "";
  document.getElementById("productFormTitle").textContent = "+ បន្ថែមទំនិញថ្មីចូលឃ្លាំង";
  document.getElementById("saveProductBtn").textContent = "ADD PRODUCT";
  document.getElementById("cancelEditProductBtn").classList.add("hidden");
}

document.getElementById("cancelEditProductBtn").addEventListener("click", resetProductForm);

window.editProduct = function (id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  document.getElementById("editProductId").value = p.id;
  document.getElementById("productName").value = p.name;
  document.getElementById("productCategory").value = p.category;
  document.getElementById("productQuantity").value = p.quantity;
  document.getElementById("productFormTitle").textContent = "✏️ កែប្រែព័ត៌មានទំនិញ";
  document.getElementById("saveProductBtn").textContent = "UPDATE PRODUCT";
  document.getElementById("cancelEditProductBtn").classList.remove("hidden");
  document.getElementById("addProduct").scrollIntoView({ behavior: "smooth" });
};

window.deleteProduct = function (id) {
  if (!confirm("តើអ្នកចង់លុបទំនិញនេះចេញពីស្តុកមែនទេ?")) return;
  state.products = state.products.filter((p) => p.id !== id);
  saveState();
  renderAll();
};

window.adjustQuickStock = function (id, delta) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  const newQty = p.quantity + delta;
  if (newQty < 0) return alert("ស្តុកមិនអាចតិចជាង 0 បានទេ!");
  p.quantity = newQty;
  addStockLog(delta > 0 ? "IN" : "OUT", p.name, Math.abs(delta), "កែសម្រួលស្តុករហ័ស");
  saveState();
  renderAll();
};

function renderProducts() {
  const grid = document.getElementById("productList");
  const keyword = document.getElementById("searchInput").value.toLowerCase();
  const catFilter = document.getElementById("filterCategorySelect").value;
  const threshold = Number(state.settings.lowStock) || 3;

  const filtered = state.products.filter((p) => {
    const matchName = p.name.toLowerCase().includes(keyword);
    const matchCat = catFilter === "ALL" || p.category === catFilter;
    return matchName && matchCat;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="empty-msg">មិនមានទំនិញត្រូវនឹងការស្វែងរកទេ។</p>`;
    return;
  }

  grid.innerHTML = filtered.map((p) => `
    <div class="product-card">
      <div class="product-img-box">
        <span class="cat-badge">${p.category}</span>
        ${p.image ? `<img src="${p.image}" alt="${p.name}">` : `<span class="no-img-placeholder">គ្មានរូបភាព</span>`}
      </div>
      <div class="product-body">
        <h3>${p.name}</h3>
        <div class="stock-row">
          <span>ស្តុក៖ <b class="stock-count ${p.quantity <= threshold ? 'low' : ''}">${p.quantity}</b></span>
          <div class="quick-qty-btns">
            <button type="button" onclick="adjustQuickStock('${p.id}', -1)">-</button>
            <button type="button" onclick="adjustQuickStock('${p.id}', 1)">+</button>
          </div>
        </div>
        <div class="card-actions">
          <button type="button" class="btn-cyan" onclick="editProduct('${p.id}')">កែប្រែ</button>
          <button type="button" class="btn-danger" onclick="deleteProduct('${p.id}')">លុប</button>
        </div>
      </div>
    </div>
  `).join("");
}

document.getElementById("searchInput").addEventListener("input", renderProducts);
document.getElementById("filterCategorySelect").addEventListener("change", renderProducts);

// ================= 3. PROJECT / SITE MATERIAL USAGE =================
function populateProjectMaterialDropdown() {
  const cat = document.getElementById("projCategoryFilter").value;
  const select = document.getElementById("projMaterialSelect");

  const available = state.products.filter((p) => cat === "ALL" || p.category === cat);
  select.innerHTML = `<option value="">-- ជ្រើសរើសសម្ភារៈ --</option>` +
    available.map((p) => `<option value="${p.id}">${p.name} (មានក្នុងស្តុក៖ ${p.quantity})</option>`).join("");
}

document.getElementById("projCategoryFilter").addEventListener("change", populateProjectMaterialDropdown);

// Add item to temporary project list
document.getElementById("addToTempMaterialBtn").addEventListener("click", () => {
  const prodId = document.getElementById("projMaterialSelect").value;
  const qty = parseInt(document.getElementById("projMaterialQty").value, 10);

  if (!prodId) return alert("សូមជ្រើសរើសប្រភេទសម្ភារៈជាមុនសិន!");
  if (!qty || qty <= 0) return alert("សូមបញ្ចូលចំនួនឱ្យបានត្រឹមត្រូវ!");

  const product = state.products.find((p) => p.id === prodId);
  if (!product) return;

  // Calculate available stock considering existing temp items
  const existingTemp = tempProjectMaterials.find((item) => item.productId === prodId);
  const alreadyPicked = existingTemp ? existingTemp.qty : 0;

  if (qty + alreadyPicked > product.quantity) {
    return alert(`ស្តុកមិនគ្រប់គ្រាន់ទេ! "${product.name}" នៅសល់ក្នុងឃ្លាំងតែ ${product.quantity} ប៉ុណ្ណោះ។`);
  }

  if (existingTemp) {
    existingTemp.qty += qty;
  } else {
    tempProjectMaterials.push({
      productId: product.id,
      name: product.name,
      category: product.category,
      image: product.image,
      qty: qty
    });
  }

  document.getElementById("projMaterialQty").value = 1;
  renderTempMaterialList();
});

function renderTempMaterialList() {
  const container = document.getElementById("tempMaterialList");
  if (tempProjectMaterials.length === 0) {
    container.innerHTML = `<p class="empty-msg">មិនទាន់មានសម្ភារៈក្នុងបញ្ជីប្រើប្រាស់នេះទេ។</p>`;
    return;
  }

  container.innerHTML = tempProjectMaterials.map((item, idx) => `
    <div class="temp-item">
      <span>🔹 <b>${item.name}</b> (${item.category}) — ចំនួន៖ <b style="color:var(--neon-gold)">${item.qty}</b></span>
      <button type="button" class="btn-danger btn-sm" onclick="removeTempMaterial(${idx})">ដកចេញ</button>
    </div>
  `).join("");
}

window.removeTempMaterial = function (index) {
  tempProjectMaterials.splice(index, 1);
  renderTempMaterialList();
};

// Save Project Record & Auto Deduct Stock
document.getElementById("saveProjectRecordBtn").addEventListener("click", () => {
  const location = document.getElementById("projLocation").value.trim();
  const note = document.getElementById("projNote").value.trim();

  if (!location) return alert("សូមបញ្ចូល ទីតាំង / កន្លែងយកទៅប្រើប្រាស់!");
  if (tempProjectMaterials.length === 0) return alert("សូមជ្រើសរើសសម្ភារៈយ៉ាងហោចណាស់ ១ មុខ!");

  // If editing an existing project, first restore its previous warehouse stock before applying new list
  if (editingProjectId) {
    const oldProj = state.projects.find((pr) => pr.id === editingProjectId);
    if (oldProj) {
      oldProj.materials.forEach((m) => {
        const prod = state.products.find((p) => p.id === m.productId);
        if (prod) prod.quantity += m.qty;
      });
    }
  }

  // Deduct stock from warehouse automatically
  tempProjectMaterials.forEach((item) => {
    const prod = state.products.find((p) => p.id === item.productId);
    if (prod) {
      prod.quantity = Math.max(0, prod.quantity - item.qty);
      addStockLog("OUT", prod.name, item.qty, `គម្រោង៖ ${location}`);
    }
  });

  if (editingProjectId) {
    const proj = state.projects.find((pr) => pr.id === editingProjectId);
    proj.location = location;
    proj.note = note;
    proj.materials = JSON.parse(JSON.stringify(tempProjectMaterials));
    proj.updatedAt = new Date().toLocaleString("km-KH");
  } else {
    state.projects.unshift({
      id: "proj_" + Date.now(),
      location,
      note,
      date: new Date().toLocaleString("km-KH"),
      materials: JSON.parse(JSON.stringify(tempProjectMaterials)),
      externalPurchases: []
    });
  }

  resetProjectForm();
  saveState();
  renderAll();
});

function resetProjectForm() {
  editingProjectId = null;
  tempProjectMaterials = [];
  document.getElementById("projLocation").value = "";
  document.getElementById("projNote").value = "";
  document.getElementById("projectFormHeader").textContent = "🏗️ កត់ត្រាសម្ភារៈយកទៅប្រើតាមកន្លែង / គម្រោងថ្មី";
  document.getElementById("saveProjectRecordBtn").textContent = "💾 រក្សាទុកការកត់ត្រា";
  document.getElementById("cancelEditProjectBtn").classList.add("hidden");
  renderTempMaterialList();
}

document.getElementById("cancelEditProjectBtn").addEventListener("click", resetProjectForm);

// Edit Project
window.editProject = function (projId) {
  const proj = state.projects.find((p) => p.id === projId);
  if (!proj) return;

  // Temporarily restore stock in dropdown view so user sees real available stock
  proj.materials.forEach((m) => {
    const prod = state.products.find((p) => p.id === m.productId);
    if (prod) prod.quantity += m.qty;
  });

  editingProjectId = proj.id;
  document.getElementById("projLocation").value = proj.location;
  document.getElementById("projNote").value = proj.note;
  tempProjectMaterials = JSON.parse(JSON.stringify(proj.materials));

  // Re-deduct temporarily in memory until saved (or restored on cancel)
  proj.materials.forEach((m) => {
    const prod = state.products.find((p) => p.id === m.productId);
    if (prod) prod.quantity -= m.qty;
  });

  document.getElementById("projectFormHeader").textContent = `✏️ កែប្រែគម្រោង៖ ${proj.location}`;
  document.getElementById("saveProjectRecordBtn").textContent = "💾 រក្សាទុកការកែប្រែ";
  document.getElementById("cancelEditProjectBtn").classList.remove("hidden");
  renderTempMaterialList();
  document.getElementById("projectMainSubView").scrollIntoView({ behavior: "smooth" });
};

// Delete Project -> Return Warehouse Materials AND Auto-Add External Purchases to Warehouse!
window.deleteProject = function (projId) {
  const proj = state.projects.find((p) => p.id === projId);
  if (!proj) return;

  const confirmMsg = `តើអ្នកចង់លុបគម្រោង "${proj.location}" មែនទេ?\n- សម្ភារៈដកពីឃ្លាំងនឹងបង្វិលចូលស្តុកវិញ Auto។\n- ឥវ៉ាន់ទិញពីក្រៅក្នុងគម្រោងនេះ នឹងត្រូវកាត់បញ្ចូលទៅក្នុងស្តុកឃ្លាំងវិញ Auto ផងដែរ។`;
  if (!confirm(confirmMsg)) return;

  // 1. Return warehouse items back to stock
  proj.materials.forEach((m) => {
    const prod = state.products.find((p) => p.id === m.productId);
    if (prod) {
      prod.quantity += m.qty;
      addStockLog("IN", prod.name, m.qty, `បង្វិលចូលវិញពីការលុបគម្រោង៖ ${proj.location}`);
    }
  });

  // 2. Move external purchases into warehouse stock automatically
  if (proj.externalPurchases && proj.externalPurchases.length > 0) {
    proj.externalPurchases.forEach((ext) => {
      const existingProd = state.products.find(
        (p) => p.name.toLowerCase() === ext.name.toLowerCase()
      );
      if (existingProd) {
        existingProd.quantity += ext.qty;
      } else {
        state.products.push({
          id: "prod_" + Date.now() + Math.random().toString(36).slice(2, 6),
          name: ext.name,
          category: ext.category,
          quantity: ext.qty,
          image: ext.image || ""
        });
      }
      addStockLog("IN", ext.name, ext.qty, `ឥវ៉ាន់ទិញពីក្រៅចូលឃ្លាំង Auto (លុបគម្រោង៖ ${proj.location})`);
    });
  }

  state.projects = state.projects.filter((p) => p.id !== projId);
  saveState();
  renderAll();
};

function renderProjects() {
  const container = document.getElementById("projectListContainer");
  if (state.projects.length === 0) {
    container.innerHTML = `<p class="empty-msg">មិនទាន់មានទិន្នន័យកត់ត្រាសម្ភារៈតាមការដ្ឋាននៅឡើយទេ។</p>`;
    return;
  }

  container.innerHTML = state.projects.map((proj) => `
    <div class="project-card">
      <div class="project-card-top">
        <h3>📍 ${proj.location}</h3>
        <div class="project-meta">កាលបរិច្ឆេទ៖ ${proj.date}</div>
        ${proj.note ? `<div class="project-meta">ចំណាំ៖ ${proj.note}</div>` : ""}
      </div>

      <div class="project-mat-summary">
        <b>សម្ភារៈប្រើប្រាស់ (${proj.materials.length} មុខ)៖</b>
        <ul>
          ${proj.materials.map((m) => `<li>${m.name} — <b>${m.qty}</b></li>`).join("")}
        </ul>
        ${proj.externalPurchases && proj.externalPurchases.length > 0
          ? `<div style="margin-top:6px; color:var(--neon-gold);">🛒 ទិញបន្ថែមពីក្រៅ៖ ${proj.externalPurchases.length} មុខ</div>`
          : ""}
      </div>

      <div class="project-card-actions">
        <button type="button" class="btn-primary btn-sm" onclick="openProjectDetail('${proj.id}')">👁️ មើលលម្អិត / ទិញក្រៅ</button>
        <button type="button" class="btn-gold btn-sm" onclick="openReturnStockModal('${proj.id}')">↩️ បង្វិលស្តុកចូលឃ្លាំង</button>
        <button type="button" class="btn-cyan btn-sm" onclick="editProject('${proj.id}')">✏️ កែប្រែ</button>
        <button type="button" class="btn-danger btn-sm" onclick="deleteProject('${proj.id}')">🗑️ លុបគម្រោង</button>
      </div>
    </div>
  `).join("");
}

// ================= RETURN STOCK MODAL =================
window.openReturnStockModal = function (projId) {
  const proj = state.projects.find((p) => p.id === projId);
  if (!proj) return;

  document.getElementById("modalProjTitle").textContent = `បង្វិលស្តុកចូលឃ្លាំង៖ ${proj.location}`;
  const list = document.getElementById("modalMaterialList");

  if (proj.materials.length === 0) {
    list.innerHTML = `<p class="empty-msg">គ្មានសម្ភារៈនៅសល់សម្រាប់បង្វិលចូលឃ្លាំងទេ។</p>`;
  } else {
    list.innerHTML = proj.materials.map((m, idx) => `
      <div class="return-row">
        <div>
          <b>${m.name}</b><br>
          <small class="muted-text">កំពុងប្រើនៅការដ្ឋាន៖ ${m.qty}</small>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <input type="number" id="retQty_${idx}" min="1" max="${m.qty}" value="${m.qty}">
          <button type="button" class="btn-cyan btn-sm" onclick="processReturnStock('${proj.id}', ${idx})">បង្វិលចូល</button>
        </div>
      </div>
    `).join("");
  }

  document.getElementById("returnStockModal").classList.remove("hidden");
};

window.processReturnStock = function (projId, matIndex) {
  const proj = state.projects.find((p) => p.id === projId);
  if (!proj) return;
  const mat = proj.materials[matIndex];
  const returnVal = parseInt(document.getElementById(`retQty_${matIndex}`).value, 10);

  if (!returnVal || returnVal <= 0 || returnVal > mat.qty) {
    return alert("ចំនួនបង្វិលចូលមិនត្រឹមត្រូវ!");
  }

  // Add back to warehouse stock
  const prod = state.products.find((p) => p.id === mat.productId);
  if (prod) {
    prod.quantity += returnVal;
  }

  mat.qty -= returnVal;
  addStockLog("IN", mat.name, returnVal, `បង្វិលចូលស្តុកវិញពី៖ ${proj.location}`);

  if (mat.qty === 0) {
    proj.materials.splice(matIndex, 1);
  }

  saveState();
  renderAll();
  openReturnStockModal(projId); // Refresh modal
};

document.getElementById("closeReturnModal").addEventListener("click", () => {
  document.getElementById("returnStockModal").classList.add("hidden");
});

// ================= PROJECT DETAIL SUB-PAGE & EXTERNAL PURCHASES =================
window.openProjectDetail = function (projId) {
  activeDetailProjectId = projId;
  const proj = state.projects.find((p) => p.id === projId);
  if (!proj) return;

  document.getElementById("projectMainSubView").classList.add("hidden");
  document.getElementById("projectDetailSubView").classList.remove("hidden");

  document.getElementById("detailProjTitle").textContent = `📍 ការដ្ឋាន / គម្រោង៖ ${proj.location}`;
  document.getElementById("detailProjMeta").textContent = proj.note ? `កំណត់ចំណាំ៖ ${proj.note}` : "គ្មានកំណត់ចំណាំបន្ថែម";
  document.getElementById("detailProjDate").textContent = proj.date;

  renderProjectDetailGrids(proj);
};

function showProjectMainSubView() {
  activeDetailProjectId = null;
  document.getElementById("projectDetailSubView").classList.add("hidden");
  document.getElementById("projectMainSubView").classList.remove("hidden");
}

document.getElementById("backToProjectsBtn").addEventListener("click", showProjectMainSubView);

function renderProjectDetailGrids(proj) {
  // 1. Warehouse Materials Grid
  const whGrid = document.getElementById("detailWarehouseGrid");
  if (proj.materials.length === 0) {
    whGrid.innerHTML = `<p class="empty-msg">សម្ភារៈឃ្លាំងទាំងអស់ត្រូវបានបង្វិលចូលវិញអស់ហើយ។</p>`;
  } else {
    whGrid.innerHTML = proj.materials.map((m) => `
      <div class="product-card">
        <div class="product-img-box">
          <span class="cat-badge">${m.category}</span>
          ${m.image ? `<img src="${m.image}" alt="${m.name}">` : `<span class="no-img-placeholder">គ្មានរូបភាព</span>`}
        </div>
        <div class="product-body">
          <h3>${m.name}</h3>
          <p>ចំនួនដកប្រើ៖ <b style="color:var(--neon-primary); font-size:1.1rem;">${m.qty}</b></p>
        </div>
      </div>
    `).join("");
  }

  // 2. External Purchases Grid
  const extGrid = document.getElementById("detailExternalGrid");
  const extList = proj.externalPurchases || [];
  if (extList.length === 0) {
    extGrid.innerHTML = `<p class="empty-msg">មិនទាន់មានការកត់ត្រាទិញឥវ៉ាន់ពីខាងក្រៅនៅឡើយទេ។</p>`;
  } else {
    extGrid.innerHTML = extList.map((ext, idx) => `
      <div class="product-card" style="border-color: var(--neon-gold);">
        <div class="product-img-box">
          <span class="cat-badge" style="border-color:var(--neon-gold); color:var(--neon-gold);">ទិញពីក្រៅ</span>
          ${ext.image ? `<img src="${ext.image}" alt="${ext.name}">` : `<span class="no-img-placeholder">គ្មានរូបភាព</span>`}
        </div>
        <div class="product-body">
          <h3>${ext.name}</h3>
          <p class="muted-text">${ext.category}</p>
          <div class="stock-row" style="margin-top:8px;">
            <span>ចំនួនទិញ៖ <b style="color:var(--neon-gold);">${ext.qty}</b></span>
            <button type="button" class="btn-danger btn-sm" onclick="removeExternalPurchase(${idx})">លុប</button>
          </div>
        </div>
      </div>
    `).join("");
  }
}

document.getElementById("externalPurchaseForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!activeDetailProjectId) return;
  const proj = state.projects.find((p) => p.id === activeDetailProjectId);
  if (!proj) return;

  const name = document.getElementById("extItemName").value.trim();
  const category = document.getElementById("extItemCategory").value;
  const qty = parseInt(document.getElementById("extItemQty").value, 10) || 1;
  const file = document.getElementById("extItemImage").files[0];
  const image = await compressImage(file);

  if (!proj.externalPurchases) proj.externalPurchases = [];
  proj.externalPurchases.push({ name, category, qty, image });

  saveState();
  e.target.reset();
  renderProjectDetailGrids(proj);
  renderProjects();
});

window.removeExternalPurchase = function (idx) {
  const proj = state.projects.find((p) => p.id === activeDetailProjectId);
  if (!proj) return;
  proj.externalPurchases.splice(idx, 1);
  saveState();
  renderProjectDetailGrids(proj);
  renderProjects();
};

// ================= EXPORT A4 PAPER WITH CENTERED LOGO =================
document.getElementById("exportA4Btn").addEventListener("click", () => {
  const proj = state.projects.find((p) => p.id === activeDetailProjectId);
  if (!proj) return;

  const printBox = document.getElementById("printA4Container");
  const extItems = proj.externalPurchases || [];

  printBox.innerHTML = `
    <div class="a4-sheet">
      <!-- Centered Watermark Logo -->
      <img src="logo.png" class="a4-watermark" onerror="this.style.display='none'">

      <div class="a4-header">
        <img src="logo.png" class="a4-top-logo" onerror="this.style.display='none'">
        <h1>${state.settings.companyName}</h1>
        <p>${state.settings.companySub}</p>
        <h2 style="margin-top:8px; font-size:14pt;">បញ្ជីកត់ត្រាសម្ភារៈយកទៅប្រើប្រាស់តាមការដ្ឋាន (MATERIAL LIST NOTE)</h2>
      </div>

      <div class="a4-meta-box">
        <div>
          <p><strong>ទីតាំង / គម្រោង៖</strong> ${proj.location}</p>
          <p><strong>កំណត់ចំណាំ៖</strong> ${proj.note || "........................"}</p>
        </div>
        <div style="text-align:right;">
          <p><strong>កាលបរិច្ឆេទ៖</strong> ${proj.date}</p>
          <p><strong>លេខកូដឯកសារ៖</strong> #${proj.id.slice(-6).toUpperCase()}</p>
        </div>
      </div>

      <h3 style="margin-bottom:6px; font-size:11.5pt;">១. បញ្ជីសម្ភារៈដកចេញពីឃ្លាំង</h3>
      <table class="a4-table">
        <thead>
          <tr>
            <th style="width:45px;">ល.រ</th>
            <th>ឈ្មោះសម្ភារៈ</th>
            <th>ប្រភេទសម្ភារៈ</th>
            <th style="width:90px;">ចំនួន</th>
            <th style="width:120px;">ផ្សេងៗ</th>
          </tr>
        </thead>
        <tbody>
          ${proj.materials.map((m, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${m.name}</td>
              <td>${m.category}</td>
              <td><b>${m.qty}</b></td>
              <td></td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      ${extItems.length > 0 ? `
        <h3 style="margin-bottom:6px; font-size:11.5pt;">២. បញ្ជីសម្ភារៈទិញបន្ថែមពីខាងក្រៅ</h3>
        <table class="a4-table">
          <thead>
            <tr>
              <th style="width:45px;">ល.រ</th>
              <th>ឈ្មោះសម្ភារៈ</th>
              <th>ប្រភេទសម្ភារៈ</th>
              <th style="width:90px;">ចំនួន</th>
              <th style="width:120px;">ប្រភព</th>
            </tr>
          </thead>
          <tbody>
            ${extItems.map((ext, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${ext.name}</td>
                <td>${ext.category}</td>
                <td><b>${ext.qty}</b></td>
                <td>ទិញពីក្រៅ</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      ` : ""}

      <div class="a4-signatures">
        <div class="sig-box">
          <p>អ្នកបញ្ចេញស្តុក / ឃ្លាំង</p>
          <div class="sig-line">ហត្ថលេខា និងឈ្មោះ</div>
        </div>
        <div class="sig-box">
          <p>អ្នកទទួលសម្ភារៈ / មេជាង</p>
          <div class="sig-line">ហត្ថលេខា និងឈ្មោះ</div>
        </div>
      </div>
    </div>
  `;

  setTimeout(() => {
    window.print();
  }, 250);
});

// ================= 4. MEMBERS =================
document.getElementById("memberForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("memberName").value.trim();
  const role = document.getElementById("memberRole").value.trim();
  const phone = document.getElementById("memberPhone").value.trim();

  state.members.push({ id: "mem_" + Date.now(), name, role, phone });
  saveState();
  e.target.reset();
  renderMembers();
});

window.deleteMember = function (id) {
  state.members = state.members.filter((m) => m.id !== id);
  saveState();
  renderMembers();
};

function renderMembers() {
  const box = document.getElementById("memberList");
  if (state.members.length === 0) {
    box.innerHTML = `<p class="empty-msg">មិនទាន់មានសមាជិកនៅឡើយទេ។</p>`;
    return;
  }
  box.innerHTML = state.members.map((m) => `
    <div class="member-card">
      <div>
        <h3 style="color:var(--neon-primary);">${m.name}</h3>
        <p style="font-size:0.88rem;">តួនាទី៖ ${m.role}</p>
        <p class="muted-text" style="font-size:0.84rem;">📞 ${m.phone || "គ្មានលេខ"}</p>
      </div>
      <button type="button" class="btn-danger btn-sm" onclick="deleteMember('${m.id}')">លុប</button>
    </div>
  `).join("");
}

// ================= 5. SETTINGS =================
function applySettings() {
  document.getElementById("setCompanyName").value = state.settings.companyName;
  document.getElementById("setCompanySub").value = state.settings.companySub;
  document.getElementById("setLowStock").value = state.settings.lowStock;
  document.getElementById("setThemeColor").value = state.settings.themeColor;
  document.getElementById("setParticleToggle").value = state.settings.particles;

  document.getElementById("systemSubtitle").textContent = state.settings.companySub;

  document.body.classList.remove("theme-cyan", "theme-red", "theme-gold", "theme-green");
  document.body.classList.add(`theme-${state.settings.themeColor}`);
}

document.getElementById("settingForm").addEventListener("submit", (e) => {
  e.preventDefault();
  state.settings.companyName = document.getElementById("setCompanyName").value.trim() || "NEON STOCK MANAGEMENT";
  state.settings.companySub = document.getElementById("setCompanySub").value.trim();
  state.settings.lowStock = parseInt(document.getElementById("setLowStock").value, 10) || 3;
  state.settings.themeColor = document.getElementById("setThemeColor").value;
  state.settings.particles = document.getElementById("setParticleToggle").value;

  saveState();
  applySettings();
  renderAll();
  alert("រក្សាទុកការកំណត់ប្រព័ន្ធបានជោគជ័យ!");
});

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `neon-stock-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});

document.getElementById("resetAllDataBtn").addEventListener("click", () => {
  if (confirm("⚠️ ប្រយ័ត្ន! ទិន្នន័យស្តុក គម្រោង និងសមាជិកទាំងអស់នឹងត្រូវលុបចោល។ តើអ្នកយល់ព្រមទេ?")) {
    localStorage.clear();
    location.reload();
  }
});

// ================= INIT ALL =================
function renderAll() {
  applySettings();
  renderDashboard();
  renderCategories();
  renderProducts();
  populateProjectMaterialDropdown();
  renderTempMaterialList();
  renderProjects();
  renderMembers();
}

initParticles();
renderAll();