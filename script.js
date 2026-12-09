/* ================= STATE & REAL-TIME SYNC CONFIG ================= */
const STORAGE_KEY = 'NEON_LIQUID_STOCK_DB_V3';
const syncChannel = new BroadcastChannel('NEON_STOCK_REALTIME_CHANNEL');

let appData = {
  categories: ['សម្ភារៈជាងសំណង់', 'សម្ភារៈអគ្គិសនី', 'ឧបករណ៍ជាង'],
  products: [
    {
      id: 'PRD-101',
      name: 'ម៉ូទ័រកាត់ដែក 2400W',
      category: 'សម្ភារៈជាងសំណង់',
      quantity: 8,
      image: ''
    }
  ],
  projects: [],
  members: [
    { id: 'MEM-1', name: 'LONG Dany', role: 'អ្នកគ្រប់គ្រងគម្រោង', phone: '012 345 678' }
  ],
  logs: [],
  settings: {
    companyName: 'NEON LIQUID STOCK',
    lowStockLimit: 5,
    theme: 'theme-cyan',
    particles: 'on',
    cloudSyncUrl: ''
  },
  lastUpdated: Date.now()
};

let projectDraftItems = [];
let currentDetailProjectId = null;

/* ================= INITIALIZATION ================= */
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  initParticles();
  applySettingsUI();
  renderAll();
  setupFileLabels();
  initRealtimeListeners();
});

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      appData = { ...appData, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Load error:', e);
    }
  }
}

/* ================= REAL-TIME MULTI-USER SYNC ENGINE ================= */
function saveData(broadcast = true) {
  appData.lastUpdated = Date.now();
  const serialized = JSON.stringify(appData);
  localStorage.setItem(STORAGE_KEY, serialized);

  if (broadcast) {
    // 1. Instant sync across open tabs / windows on the same device
    syncChannel.postMessage({ type: 'SYNC_UPDATE', payload: appData });

    // 2. Optional Cloud Realtime Sync (Firebase REST URL) across iOS / Android / PC
    if (appData.settings.cloudSyncUrl) {
      pushToCloud(appData.settings.cloudSyncUrl, appData);
    }
  }

  renderAll();
}

function initRealtimeListeners() {
  // Listen from BroadcastChannel (Instant sub-millisecond update)
  syncChannel.onmessage = (event) => {
    if (event.data && event.data.type === 'SYNC_UPDATE') {
      appData = event.data.payload;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      applySettingsUI();
      renderAll();
      showSyncToast('ទិន្នន័យត្រូវបានធ្វើបច្ចុប្បន្នភាពភ្លាមៗពីអ្នកប្រើប្រាស់ផ្សេង!');
    }
  };

  // Listen from localStorage event fallback
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      appData = JSON.parse(e.newValue);
      applySettingsUI();
      renderAll();
      showSyncToast('ទិន្នន័យត្រូវបានធ្វើបច្ចុប្បន្នភាពភ្លាមៗ!');
    }
  });

  // Poll Cloud endpoint every 3 seconds if configured
  setInterval(() => {
    if (appData.settings.cloudSyncUrl) {
      pullFromCloud(appData.settings.cloudSyncUrl);
    }
  }, 3000);
}

async function pushToCloud(url, data) {
  try {
    await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  } catch (err) {
    console.warn('Cloud push skipped:', err);
  }
}

async function pullFromCloud(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return;
    const remoteData = await res.json();
    if (remoteData && remoteData.lastUpdated > appData.lastUpdated) {
      appData = remoteData;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      applySettingsUI();
      renderAll();
      showSyncToast('ទិន្នន័យថ្មីពី Cloud ត្រូវបានបង្ហាញភ្លាមៗ!');
    }
  } catch (err) {
    console.warn('Cloud pull skipped:', err);
  }
}

function showSyncToast(msg) {
  const toast = document.getElementById('syncToast');
  document.getElementById('syncToastText').textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function renderAll() {
  renderDashboard();
  renderCategories();
  renderProducts();
  populateProjectProductDropdown();
  renderProjects();
  renderMembers();
  if (currentDetailProjectId) {
    renderProjectDetail(currentDetailProjectId);
  }
}

/* ================= SPLASH & NAVIGATION ================= */
function enterSystem() {
  document.getElementById('splashScreen').classList.add('hidden');
}

function returnToSplash() {
  document.getElementById('splashScreen').classList.remove('hidden');
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

  document.getElementById(`tab-${tabName}`).classList.add('active');
  document.querySelector(`.nav-btn[data-tab="${tabName}"]`).classList.add('active');

  const titles = {
    dashboard: ['STOCK DASHBOARD', 'ប្រព័ន្ធគ្រប់គ្រងស្តុកទំនិញ និងសម្ភារៈការដ្ឋាន (REAL-TIME)'],
    products: ['WAREHOUSE PRODUCTS', 'គ្រប់គ្រងប្រភេទ និងស្តុកទំនិញក្នុងឃ្លាំង'],
    projects: ['PROJECT MATERIALS', 'កត់ត្រាសម្ភារៈយកទៅប្រើតាមការដ្ឋាន / គម្រោង'],
    members: ['TEAM MEMBERS', 'គ្រប់គ្រងសមាជិក និងអ្នកទទួលខុសត្រូវ'],
    settings: ['SYSTEM SETTINGS', 'ការកំណត់ប្រព័ន្ធ និង LIVE MULTI-USER SYNC']
  };

  document.getElementById('pageTitle').textContent = titles[tabName][0];
  document.getElementById('pageSubtitle').textContent = titles[tabName][1];

  document.getElementById('sidebar').classList.remove('open');
  if (tabName === 'projects') closeProjectDetail();
}

function toggleMobileSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function setViewport(mode, btn) {
  const vp = document.getElementById('appViewport');
  vp.className = `app-viewport mode-${mode}`;
  document.querySelectorAll('.dev-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

/* ================= LOGGING HELPER ================= */
function addLog(type, text) {
  const now = new Date();
  const timeStr = now.toLocaleDateString('km-KH') + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  appData.logs.unshift({ type, text, time: timeStr });
  if (appData.logs.length > 40) appData.logs.pop();
}

/* ================= IMAGE COMPRESSION HELPER ================= */
function readAndCompressImage(file) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 400;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function setupFileLabels() {
  document.getElementById('productImage').addEventListener('change', (e) => {
    document.getElementById('fileNameLabel').textContent = e.target.files[0]?.name || 'ជ្រើសរើសរូបភាពទំនិញ';
  });
  document.getElementById('extItemImage').addEventListener('change', (e) => {
    document.getElementById('extFileLabel').textContent = e.target.files[0]?.name || 'រូបភាព';
  });
}

/* ================= DASHBOARD RENDER ================= */
function renderDashboard() {
  const limit = Number(appData.settings.lowStockLimit) || 5;
  const totalProducts = appData.products.length;
  const totalStock = appData.products.reduce((sum, p) => sum + Number(p.quantity), 0);
  const lowStockItems = appData.products.filter(p => Number(p.quantity) <= limit);

  document.getElementById('totalProducts').textContent = totalProducts;
  document.getElementById('totalStock').textContent = totalStock;
  document.getElementById('lowStock').textContent = lowStockItems.length;
  document.getElementById('totalProjectsCount').textContent = appData.projects.length;

  const logsEl = document.getElementById('recentLogsList');
  if (appData.logs.length === 0) {
    logsEl.innerHTML = '<p class="empty-msg">មិនទាន់មានសកម្មភាពនៅឡើយទេ។</p>';
  } else {
    logsEl.innerHTML = appData.logs.slice(0, 12).map(l => `
      <div class="log-item ${l.type}">
        <span>${l.text}</span>
        <small style="color:var(--text-muted)">${l.time}</small>
      </div>
    `).join('');
  }

  const alertEl = document.getElementById('lowStockAlertList');
  if (lowStockItems.length === 0) {
    alertEl.innerHTML = '<p class="empty-msg">ស្តុកទំនិញទាំងអស់មានចំនួនគ្រប់គ្រាន់។</p>';
  } else {
    alertEl.innerHTML = lowStockItems.map(p => `
      <div class="log-item out">
        <span><strong>${p.name}</strong> (${p.category})</span>
        <span style="color:var(--neon-secondary)">នៅសល់៖ ${p.quantity}</span>
      </div>
    `).join('');
  }
}

/* ================= CATEGORIES & PRODUCTS ================= */
document.getElementById('categoryForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('newCategoryName').value.trim();
  if (name && !appData.categories.includes(name)) {
    appData.categories.push(name);
    document.getElementById('newCategoryName').value = '';
    saveData();
  }
});

function deleteCategory(catName) {
  if (confirm(`តើអ្នកចង់លុបប្រភេទ "${catName}" មែនទេ?`)) {
    appData.categories = appData.categories.filter(c => c !== catName);
    saveData();
  }
}

function renderCategories() {
  const tagsEl = document.getElementById('categoryTagsList');
  tagsEl.innerHTML = appData.categories.map(c => `
    <span class="cat-tag">${c} <button onclick="deleteCategory('${c}')">&times;</button></span>
  `).join('');

  const prodCatSel = document.getElementById('productCategory');
  const filterCatSel = document.getElementById('filterProductCategory');
  const projCatSel = document.getElementById('projCategoryFilter');
  const extCatSel = document.getElementById('extItemCategory');

  const optionsHTML = appData.categories.map(c => `<option value="${c}">${c}</option>`).join('');

  prodCatSel.innerHTML = `<option value="">-- ជ្រើសរើសប្រភេទទំនិញ --</option>${optionsHTML}`;
  filterCatSel.innerHTML = `<option value="ALL">គ្រប់ប្រភេទទំនិញ</option>${optionsHTML}`;
  projCatSel.innerHTML = `<option value="ALL">ផ្នែកសម្ភារៈ៖ ទាំងអស់</option>${optionsHTML}`;
  extCatSel.innerHTML = optionsHTML;
}

document.getElementById('productForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('productName').value.trim();
  const category = document.getElementById('productCategory').value;
  const quantity = parseInt(document.getElementById('productQuantity').value, 10);
  const file = document.getElementById('productImage').files[0];

  const imageBase64 = await readAndCompressImage(file);

  const existing = appData.products.find(p => p.name.toLowerCase() === name.toLowerCase() && p.category === category);
  if (existing) {
    existing.quantity += quantity;
    if (imageBase64) existing.image = imageBase64;
    addLog('in', `បន្ថែមស្តុក៖ ${name} (+${quantity})`);
  } else {
    appData.products.push({
      id: 'PRD-' + Date.now(),
      name,
      category,
      quantity,
      image: imageBase64
    });
    addLog('in', `បង្កើតទំនិញថ្មី៖ ${name} (${quantity})`);
  }

  e.target.reset();
  document.getElementById('fileNameLabel').textContent = 'ជ្រើសរើសរូបភាពទំនិញ';
  saveData();
});

function adjustStock(productId, delta) {
  const prod = appData.products.find(p => p.id === productId);
  if (!prod) return;
  const newQty = prod.quantity + delta;
  if (newQty < 0) return alert('ចំនួនស្តុកមិនអាចតិចជាង 0 បានទេ!');
  prod.quantity = newQty;
  addLog(delta > 0 ? 'in' : 'out', `${delta > 0 ? 'បញ្ចូលស្តុក' : 'ដកស្តុក'}៖ ${prod.name} (${delta > 0 ? '+' + delta : delta})`);
  saveData();
}

function deleteProduct(productId) {
  if (confirm('តើអ្នកពិតជាចង់លុបទំនិញនេះចេញពីឃ្លាំងមែនទេ?')) {
    appData.products = appData.products.filter(p => p.id !== productId);
    saveData();
  }
}

function renderProducts() {
  const listEl = document.getElementById('productList');
  const search = document.getElementById('searchInput').value.toLowerCase();
  const catFilter = document.getElementById('filterProductCategory').value;
  const limit = Number(appData.settings.lowStockLimit) || 5;

  const filtered = appData.products.filter(p => {
    const matchName = p.name.toLowerCase().includes(search);
    const matchCat = catFilter === 'ALL' || p.category === catFilter;
    return matchName && matchCat;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<p class="empty-msg">មិនមានទំនិញក្នុងបញ្ជីទេ។</p>';
    return;
  }

  const placeholderImg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"><rect width="200" height="140" fill="%23060a16"/><text x="50%" y="52%" font-family="monospace" font-size="14" fill="%2300f3ff" text-anchor="middle">NO IMAGE</text></svg>`;

  listEl.innerHTML = filtered.map(p => `
    <div class="product-card">
      <div class="product-img-wrap">
        <span class="cat-badge">${p.category}</span>
        <img src="${p.image || placeholderImg}" alt="${p.name}">
      </div>
      <div class="product-info">
        <h4>${p.name}</h4>
        <div class="stock-control-bar">
          <button class="qty-btn" onclick="adjustStock('${p.id}', -1)" title="ដក 1">-</button>
          <span class="stock-val ${p.quantity <= limit ? 'low' : ''}">ស្តុក៖ ${p.quantity}</span>
          <button class="qty-btn" onclick="adjustStock('${p.id}', 1)" title="ថែម 1">+</button>
        </div>
        <button class="btn-danger-sm full-width" onclick="deleteProduct('${p.id}')">
          <i class="fa-solid fa-trash"></i> លុបទំនិញ
        </button>
      </div>
    </div>
  `).join('');
}

/* ================= PROJECTS & MATERIAL ALLOCATION ================= */
function populateProjectProductDropdown() {
  const cat = document.getElementById('projCategoryFilter').value;
  const selectEl = document.getElementById('projProductSelect');

  const items = appData.products.filter(p => cat === 'ALL' || p.category === cat);
  if (items.length === 0) {
    selectEl.innerHTML = '<option value="">-- មិនមានសម្ភារៈក្នុងផ្នែកនេះទេ --</option>';
    return;
  }

  selectEl.innerHTML = items.map(p => `
    <option value="${p.id}">${p.name} (មានក្នុងស្តុក៖ ${p.quantity})</option>
  `).join('');
}

function addItemToProjectDraft() {
  const prodId = document.getElementById('projProductSelect').value;
  const qty = parseInt(document.getElementById('projItemQty').value, 10);

  if (!prodId || isNaN(qty) || qty <= 0) {
    return alert('សូមជ្រើសរើសសម្ភារៈ និងបញ្ចូលចំនួនឱ្យបានត្រឹមត្រូវ!');
  }

  const product = appData.products.find(p => p.id === prodId);
  if (!product) return;

  const alreadyInDraft = projectDraftItems.find(i => i.productId === prodId);
  const currentDraftQty = alreadyInDraft ? alreadyInDraft.quantity : 0;

  if (currentDraftQty + qty > product.quantity) {
    return alert(`ស្តុកមិនគ្រប់គ្រាន់ទេ! "${product.name}" មានក្នុងស្តុកតែ ${product.quantity} ប៉ុណ្ណោះ។`);
  }

  if (alreadyInDraft) {
    alreadyInDraft.quantity += qty;
  } else {
    projectDraftItems.push({
      productId: product.id,
      name: product.name,
      category: product.category,
      quantity: qty,
      image: product.image || ''
    });
  }

  document.getElementById('projItemQty').value = 1;
  renderProjectDraft();
}

function removeDraftItem(index) {
  projectDraftItems.splice(index, 1);
  renderProjectDraft();
}

function renderProjectDraft() {
  const container = document.getElementById('projectDraftList');
  if (projectDraftItems.length === 0) {
    container.innerHTML = '<p class="empty-msg">មិនទាន់មានសម្ភារៈក្នុងបញ្ជីប្រើប្រាស់នេះទេ។</p>';
    return;
  }

  container.innerHTML = projectDraftItems.map((item, idx) => `
    <div class="draft-row">
      <span><strong>${item.name}</strong> <small style="color:var(--text-muted)">(${item.category})</small></span>
      <div>
        <span style="margin-right:12px; color:var(--neon-primary)">ចំនួន៖ ${item.quantity}</span>
        <button type="button" class="btn-danger-sm" onclick="removeDraftItem(${idx})">&times;</button>
      </div>
    </div>
  `).join('');
}

document.getElementById('projectRecordForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const location = document.getElementById('projLocation').value.trim();
  const note = document.getElementById('projNote').value.trim();
  const editId = document.getElementById('editProjectId').value;

  if (projectDraftItems.length === 0) {
    return alert('សូមជ្រើសរើសសម្ភារៈយ៉ាងតិច ១ មុខ!');
  }

  if (editId) {
    const oldProj = appData.projects.find(p => p.id === editId);
    if (oldProj) {
      oldProj.items.forEach(oldItem => {
        const prod = appData.products.find(p => p.id === oldItem.productId);
        if (prod) prod.quantity += oldItem.quantity;
      });

      projectDraftItems.forEach(newItem => {
        const prod = appData.products.find(p => p.id === newItem.productId);
        if (prod) prod.quantity = Math.max(0, prod.quantity - newItem.quantity);
      });

      oldProj.location = location;
      oldProj.note = note;
      oldProj.items = JSON.parse(JSON.stringify(projectDraftItems));
      addLog('out', `កែប្រែគម្រោង៖ ${location}`);
    }
  } else {
    projectDraftItems.forEach(item => {
      const prod = appData.products.find(p => p.id === item.productId);
      if (prod) {
        prod.quantity = Math.max(0, prod.quantity - item.quantity);
      }
    });

    const newProject = {
      id: 'PRJ-' + Date.now(),
      location,
      note,
      date: new Date().toLocaleDateString('km-KH'),
      items: JSON.parse(JSON.stringify(projectDraftItems)),
      externalPurchases: []
    };

    appData.projects.unshift(newProject);
    addLog('out', `ដកសម្ភារៈទៅការដ្ឋាន៖ ${location} (${projectDraftItems.length} មុខ)`);
  }

  resetProjectForm();
  saveData();
});

function editProject(projId) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return;

  document.getElementById('editProjectId').value = proj.id;
  document.getElementById('projLocation').value = proj.location;
  document.getElementById('projNote').value = proj.note;
  document.getElementById('projectFormTitle').innerHTML = `<i class="fa-solid fa-pen-to-square"></i> កែប្រែទិន្នន័យគម្រោង៖ ${proj.location}`;
  document.getElementById('cancelEditProjectBtn').style.display = 'inline-block';

  projectDraftItems = JSON.parse(JSON.stringify(proj.items));
  renderProjectDraft();
  document.getElementById('projectRecordForm').scrollIntoView({ behavior: 'smooth' });
}

function resetProjectForm() {
  document.getElementById('projectRecordForm').reset();
  document.getElementById('editProjectId').value = '';
  document.getElementById('projectFormTitle').innerHTML = `<i class="fa-solid fa-clipboard-list"></i> កត់ត្រាសម្ភារៈយកទៅប្រើតាមកន្លែង`;
  document.getElementById('cancelEditProjectBtn').style.display = 'none';
  projectDraftItems = [];
  renderProjectDraft();
}

function deleteProject(projId) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return;

  const msg = `តើអ្នកចង់លុបគម្រោង "${proj.location}" មែនទេ?\n- សម្ភារៈដែលនៅសល់ក្នុងគម្រោងនឹងបង្វិលចូលឃ្លាំងវិញ។\n- ឥវ៉ាន់ដែលបានទិញពីក្រៅក្នុងគម្រោងនេះ នឹងត្រូវកាត់បញ្ចូលទៅក្នុងស្តុកឃ្លាំង Auto!`;
  if (!confirm(msg)) return;

  proj.items.forEach(item => {
    const prod = appData.products.find(p => p.id === item.productId);
    if (prod) {
      prod.quantity += Number(item.quantity);
    }
  });

  if (proj.externalPurchases && proj.externalPurchases.length > 0) {
    proj.externalPurchases.forEach(ext => {
      const existingProd = appData.products.find(p => p.name.toLowerCase() === ext.name.toLowerCase());
      if (existingProd) {
        existingProd.quantity += Number(ext.quantity);
        if (!existingProd.image && ext.image) existingProd.image = ext.image;
      } else {
        appData.products.push({
          id: 'PRD-' + Date.now() + Math.floor(Math.random() * 100),
          name: ext.name,
          category: ext.category || appData.categories[0] || 'ទូទៅ',
          quantity: Number(ext.quantity),
          image: ext.image || ''
        });
      }
      addLog('in', `បង្វិលឥវ៉ាន់ទិញពីក្រៅចូលឃ្លាំង Auto៖ ${ext.name} (+${ext.quantity})`);
    });
  }

  appData.projects = appData.projects.filter(p => p.id !== projId);
  addLog('in', `លុបគម្រោង & បង្វិលស្តុកចូលឃ្លាំង៖ ${proj.location}`);
  saveData();
}

function renderProjects() {
  const container = document.getElementById('projectsListContainer');
  const query = document.getElementById('searchProjectInput').value.toLowerCase();

  const filtered = appData.projects.filter(p => p.location.toLowerCase().includes(query));

  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-msg">មិនទាន់មានទិន្នន័យកត់ត្រាការដ្ឋាននៅឡើយទេ។</p>';
    return;
  }

  container.innerHTML = filtered.map(proj => `
    <div class="project-card">
      <div class="project-card-top">
        <div>
          <h4 onclick="openProjectDetail('${proj.id}')" title="ចុចដើម្បីមើលរូបភាព និងទិញឥវ៉ាន់បន្ថែម">
            <i class="fa-solid fa-location-dot"></i> ${proj.location}
          </h4>
          <small style="color:var(--text-muted)">${proj.note || 'គ្មានកំណត់ចំណាំ'} • ${proj.date}</small>
        </div>
        <span class="cat-badge">${proj.items.length} មុខ</span>
      </div>

      <ul class="project-items-preview">
        ${proj.items.map(i => `
          <li>
            <span>${i.name}</span>
            <strong style="color:var(--neon-primary)">x${i.quantity}</strong>
          </li>
        `).join('')}
      </ul>

      <div class="project-actions">
        <button class="btn-neon" onclick="openProjectDetail('${proj.id}')">
          <i class="fa-solid fa-eye"></i> ចូលមើល/ទិញថែម
        </button>
        <button class="btn-outline" onclick="openReturnModal('${proj.id}')">
          <i class="fa-solid fa-rotate-left"></i> បង្វិលស្តុក
        </button>
        <button class="btn-gold" onclick="exportProjectA4('${proj.id}')">
          <i class="fa-solid fa-file-pdf"></i> A4
        </button>
        <button class="btn-outline" onclick="editProject('${proj.id}')">
          <i class="fa-solid fa-pen"></i> កែ
        </button>
        <button class="btn-danger" onclick="deleteProject('${proj.id}')">
          <i class="fa-solid fa-trash"></i> លុប
        </button>
      </div>
    </div>
  `).join('');
}

/* ================= RETURN STOCK MODAL ================= */
function openReturnModal(projId) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return;

  document.getElementById('modalProjTitle').textContent = `បង្វិលស្តុកចូលឃ្លាំងវិញ៖ ${proj.location}`;
  const body = document.getElementById('modalItemsBody');

  if (proj.items.length === 0) {
    body.innerHTML = '<p class="empty-msg">សម្ភារៈទាំងអស់ត្រូវបានបង្វិលចូលឃ្លាំងរួចរាល់ហើយ។</p>';
  } else {
    body.innerHTML = proj.items.map((item, idx) => `
      <div class="return-item-row">
        <div>
          <strong>${item.name}</strong><br>
          <small>កំពុងប្រើនៅការដ្ឋាន៖ <span>${item.quantity}</span></small>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <input type="number" id="retQty_${idx}" min="1" max="${item.quantity}" value="${item.quantity}" style="width:75px;">
          <button class="btn-neon" onclick="executeReturnStock('${proj.id}', ${idx})">បង្វិលចូល</button>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('returnStockModal').classList.add('open');
}

function closeReturnModal() {
  document.getElementById('returnStockModal').classList.remove('open');
}

function executeReturnStock(projId, itemIndex) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return;

  const item = proj.items[itemIndex];
  const retQty = parseInt(document.getElementById(`retQty_${itemIndex}`).value, 10);

  if (isNaN(retQty) || retQty <= 0 || retQty > item.quantity) {
    return alert('ចំនួនបង្វិលមិនត្រឹមត្រូវ!');
  }

  const prod = appData.products.find(p => p.id === item.productId);
  if (prod) {
    prod.quantity += retQty;
  }

  item.quantity -= retQty;
  if (item.quantity === 0) {
    proj.items.splice(itemIndex, 1);
  }

  addLog('in', `បង្វិលស្តុកពី ${proj.location}៖ ${item.name} (+${retQty})`);
  saveData();
  openReturnModal(projId);
}

/* ================= PROJECT DETAIL SUB-PAGE ================= */
function openProjectDetail(projId) {
  currentDetailProjectId = projId;
  document.getElementById('projectMainView').style.display = 'none';
  document.getElementById('projectDetailView').style.display = 'block';
  renderProjectDetail(projId);
}

function closeProjectDetail() {
  currentDetailProjectId = null;
  document.getElementById('projectDetailView').style.display = 'none';
  document.getElementById('projectMainView').style.display = 'block';
}

function renderProjectDetail(projId) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return closeProjectDetail();

  document.getElementById('detailProjTitle').textContent = `ការដ្ឋាន / គម្រោង៖ ${proj.location}`;
  document.getElementById('detailProjNote').textContent = `${proj.note || 'គ្មានកំណត់ចំណាំ'} • កាលបរិច្ឆេទ៖ ${proj.date}`;

  const placeholderImg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"><rect width="200" height="140" fill="%23060a16"/><text x="50%" y="52%" font-family="monospace" font-size="14" fill="%2300f3ff" text-anchor="middle">NO IMAGE</text></svg>`;

  const whContainer = document.getElementById('detailWarehouseItems');
  whContainer.innerHTML = proj.items.map(item => {
    const liveProd = appData.products.find(p => p.id === item.productId);
    const imgSrc = (liveProd && liveProd.image) || item.image || placeholderImg;
    return `
      <div class="product-card">
        <div class="product-img-wrap">
          <span class="cat-badge">${item.category}</span>
          <img src="${imgSrc}" alt="${item.name}">
        </div>
        <div class="product-info">
          <h4>${item.name}</h4>
          <p style="color:var(--neon-primary)">ចំនួនយកប្រើ៖ ${item.quantity}</p>
        </div>
      </div>
    `;
  }).join('');

  const extContainer = document.getElementById('detailExternalItems');
  const extList = proj.externalPurchases || [];
  if (extList.length === 0) {
    extContainer.innerHTML = '<p class="empty-msg">មិនទាន់មានការទិញឥវ៉ាន់បន្ថែមពីក្រៅសម្រាប់គម្រោងនេះទេ។</p>';
  } else {
    extContainer.innerHTML = extList.map((ext, idx) => `
      <div class="product-card">
        <div class="product-img-wrap">
          <span class="cat-badge" style="border-color:var(--neon-gold); color:var(--neon-gold);">ទិញពីក្រៅ</span>
          <img src="${ext.image || placeholderImg}" alt="${ext.name}">
        </div>
        <div class="product-info">
          <h4>${ext.name}</h4>
          <p style="color:var(--neon-gold)">ចំនួនទិញ៖ ${ext.quantity}</p>
          <button class="btn-danger-sm full-width" style="margin-top:8px;" onclick="removeExternalItem('${proj.id}', ${idx})">លុបចេញ</button>
        </div>
      </div>
    `).join('');
  }
}

document.getElementById('externalPurchaseForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentDetailProjectId) return;
  const proj = appData.projects.find(p => p.id === currentDetailProjectId);
  if (!proj) return;

  const name = document.getElementById('extItemName').value.trim();
  const category = document.getElementById('extItemCategory').value;
  const quantity = parseInt(document.getElementById('extItemQty').value, 10);
  const file = document.getElementById('extItemImage').files[0];
  const imageBase64 = await readAndCompressImage(file);

  if (!proj.externalPurchases) proj.externalPurchases = [];
  proj.externalPurchases.push({ name, category, quantity, image: imageBase64 });

  e.target.reset();
  document.getElementById('extFileLabel').textContent = 'រូបភាព';
  saveData();
});

function removeExternalItem(projId, idx) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return;
  proj.externalPurchases.splice(idx, 1);
  saveData();
}

/* ================= EXPORT NOTE PAPER A4 WITH CENTER LOGO.PNG ================= */
function exportProjectA4(projId) {
  const proj = appData.projects.find(p => p.id === projId);
  if (!proj) return;

  const printArea = document.getElementById('a4PrintArea');
  const allRows = proj.items.map((item, i) => `
    <tr>
      <td style="text-align:center;">${i + 1}</td>
      <td>${item.name}</td>
      <td>${item.category}</td>
      <td style="text-align:center; font-weight:bold;">${item.quantity}</td>
      <td>ស្តុកឃ្លាំង</td>
    </tr>
  `).join('');

  const extRows = (proj.externalPurchases || []).map((ext, i) => `
    <tr>
      <td style="text-align:center;">${proj.items.length + i + 1}</td>
      <td>${ext.name}</td>
      <td>${ext.category}</td>
      <td style="text-align:center; font-weight:bold;">${ext.quantity}</td>
      <td>ទិញបន្ថែមពីក្រៅ</td>
    </tr>
  `).join('');

  printArea.innerHTML = `
    <img src="logo.png" class="a4-watermark" alt="Watermark" onerror="this.style.display='none'">
    <div class="a4-content">
      <div class="a4-header">
        <img src="logo.png" alt="Logo" onerror="this.style.display='none'">
        <h2 style="margin:0; font-size:20px;">${appData.settings.companyName}</h2>
        <h3 style="margin:6px 0 0; font-size:15px;">ប័ណ្ណបញ្ចេញសម្ភារៈប្រើប្រាស់តាមការដ្ឋាន (MATERIAL DELIVERY NOTE)</h3>
      </div>

      <div style="display:flex; justify-content:space-between; margin-bottom:14px; font-size:14px;">
        <div>
          <p><strong>ទីតាំង / គម្រោង៖</strong> ${proj.location}</p>
          <p><strong>កំណត់ចំណាំ៖</strong> ${proj.note || '..................................................'}</p>
        </div>
        <div style="text-align:right;">
          <p><strong>លេខកូដឯកសារ៖</strong> ${proj.id}</p>
          <p><strong>កាលបរិច្ឆេទ៖</strong> ${proj.date}</p>
        </div>
      </div>

      <table class="a4-table">
        <thead>
          <tr>
            <th style="width:50px; text-align:center;">ល.រ</th>
            <th>ឈ្មោះសម្ភារៈ</th>
            <th>ប្រភេទសម្ភារៈ</th>
            <th style="width:90px; text-align:center;">ចំនួន</th>
            <th style="width:140px;">ប្រភពសម្ភារៈ</th>
          </tr>
        </thead>
        <tbody>
          ${allRows}
          ${extRows}
        </tbody>
      </table>

      <div class="a4-signatures">
        <div>
          <p><strong>អ្នកប្រគល់សម្ភារៈ (អ្នកកាន់ឃ្លាំង)</strong></p>
          <br><br><br>
          <p>ហត្ថលេខា និងឈ្មោះ</p>
        </div>
        <div>
          <p><strong>អ្នកទទួលសម្ភារៈ (តំណាងការដ្ឋាន)</strong></p>
          <br><br><br>
          <p>ហត្ថលេខា និងឈ្មោះ</p>
        </div>
      </div>
    </div>
  `;

  window.print();
}

/* ================= MEMBERS ================= */
document.getElementById('memberForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('memberName').value.trim();
  const role = document.getElementById('memberRole').value.trim();
  const phone = document.getElementById('memberPhone').value.trim();

  appData.members.push({ id: 'MEM-' + Date.now(), name, role, phone });
  e.target.reset();
  saveData();
});

function deleteMember(id) {
  appData.members = appData.members.filter(m => m.id !== id);
  saveData();
}

function renderMembers() {
  const list = document.getElementById('membersList');
  if (appData.members.length === 0) {
    list.innerHTML = '<p class="empty-msg">មិនទាន់មានសមាជិកនៅឡើយទេ។</p>';
    return;
  }
  list.innerHTML = appData.members.map(m => `
    <div class="member-card">
      <div>
        <h4 style="color:var(--neon-primary)">${m.name}</h4>
        <p style="font-size:0.88rem;">${m.role}</p>
        <small style="color:var(--text-muted)"><i class="fa-solid fa-phone"></i> ${m.phone}</small>
      </div>
      <button class="btn-danger-sm" onclick="deleteMember('${m.id}')"><i class="fa-solid fa-trash"></i></button>
    </div>
  `).join('');
}

/* ================= SETTINGS & BACKUP ================= */
function applySettingsUI() {
  document.getElementById('setCompanyName').value = appData.settings.companyName;
  document.getElementById('setLowStockLimit').value = appData.settings.lowStockLimit;
  document.getElementById('setThemeColor').value = appData.settings.theme;
  document.getElementById('setParticles').value = appData.settings.particles;
  document.getElementById('setCloudSyncUrl').value = appData.settings.cloudSyncUrl || '';

  applyTheme(appData.settings.theme);
  toggleParticles(appData.settings.particles);
}

function applyTheme(themeClass) {
  document.body.className = themeClass;
  appData.settings.theme = themeClass;
}

function toggleParticles(state) {
  appData.settings.particles = state;
  document.getElementById('particleCanvas').style.display = state === 'on' ? 'block' : 'none';
}

document.getElementById('settingsForm').addEventListener('submit', (e) => {
  e.preventDefault();
  appData.settings.companyName = document.getElementById('setCompanyName').value.trim();
  appData.settings.lowStockLimit = parseInt(document.getElementById('setLowStockLimit').value, 10) || 5;
  appData.settings.theme = document.getElementById('setThemeColor').value;
  appData.settings.particles = document.getElementById('setParticles').value;
  appData.settings.cloudSyncUrl = document.getElementById('setCloudSyncUrl').value.trim();
  saveData();
  alert('ការកំណត់ត្រូវបានរក្សាទុកដោយជោគជ័យ!');
});

function exportBackupJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData));
  const a = document.createElement('a');
  a.href = dataStr;
  a.download = `NEON_STOCK_BACKUP_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function importBackupJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      appData = JSON.parse(e.target.result);
      saveData();
      applySettingsUI();
      alert('បញ្ចូលទិន្នន័យបានជោគជ័យ!');
    } catch (err) {
      alert('ឯកសារ JSON មិនត្រឹមត្រូវ!');
    }
  };
  reader.readAsText(file);
}

function factoryReset() {
  if (confirm('តើអ្នកពិតជាចង់លុបទិន្នន័យទាំងអស់ចេញពីប្រព័ន្ធមែនទេ?')) {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  }
}

/* ================= PARTICLE BACKGROUND ANIMATION ================= */
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  for (let i = 0; i < 65; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.65,
      vy: (Math.random() - 0.5) * 0.65,
      size: Math.random() * 2 + 1
    });
  }

  function animate() {
    if (appData.settings.particles === 'on') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const color = getComputedStyle(document.body).getPropertyValue('--neon-primary').trim() || '#00f3ff';

      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        for (let j = idx + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 115) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = color;
            ctx.globalAlpha = 1 - dist / 115;
            ctx.lineWidth = 0.5;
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
