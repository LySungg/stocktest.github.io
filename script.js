/**
 * Main Application Logic - Stock & Project Material Management
 * - Splash Logo Click -> Stock Dashboard
 * - No Prices Anywhere
 * - Auto Deduct on Withdrawal & Auto Restore on Delete/Edit
 * - Bulk Withdrawal List for Fast Project Allocation
 */

let currentSelectedProjectId = null;

// ==========================================================================
// 1. INITIALIZATION & SPLASH SCREEN NAVIGATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    DataSync.load();
    loadSettingsToForm();
    refreshAllUI();

    // Click on logo.png to enter Stock Dashboard
    const logoTrigger = document.getElementById('logo-trigger');
    if (logoTrigger) {
        logoTrigger.addEventListener('click', enterStockDashboard);
    }
});

function enterStockDashboard() {
    const splash = document.getElementById('splash-screen');
    const mainApp = document.getElementById('main-app');

    splash.classList.add('fade-out');
    setTimeout(() => {
        splash.classList.add('hidden');
        mainApp.classList.remove('hidden');
        refreshAllUI();
    }, 550);
}

function returnToSplash() {
    const splash = document.getElementById('splash-screen');
    const mainApp = document.getElementById('main-app');

    mainApp.classList.add('hidden');
    splash.classList.remove('hidden');
    requestAnimationFrame(() => {
        splash.classList.remove('fade-out');
    });
}

// ==========================================================================
// 2. TAB NAVIGATION & UI REFRESH
// ==========================================================================
function switchTab(tabName) {
    document.querySelectorAll('.nlg-nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    document.querySelectorAll('.nlg-tab-section').forEach(sec => {
        sec.classList.remove('active');
    });

    const targetSection = document.getElementById(`tab-${tabName}`);
    if (targetSection) targetSection.classList.add('active');

    const titles = {
        dashboard: 'Dashboard (ផ្ទាំងគ្រប់គ្រង)',
        products: 'Product (ស្តុកទំនិញ)',
        projects: 'Projects (ការដ្ឋាន)',
        settings: 'Settings (ការកំណត់)'
    };
    document.getElementById('page-title').textContent = titles[tabName] || 'Stock Dashboard';

    if (tabName === 'projects') {
        closeProjectDetail();
    }

    // Close sidebar on mobile after click
    document.querySelector('.nlg-sidebar').classList.remove('open');
    refreshAllUI();
}

function toggleMobileSidebar() {
    document.querySelector('.nlg-sidebar').classList.toggle('open');
}

function refreshAllUI() {
    renderDashboard();
    renderProducts();
    renderProjects();
    if (currentSelectedProjectId) {
        renderProjectDetail(currentSelectedProjectId);
    }
}

// ==========================================================================
// 3. DASHBOARD (LIVE STOCK MOVEMENT & LOW STOCK ITEMS)
// ==========================================================================
function renderDashboard() {
    const { products, projects, movements, settings } = DataSync.state;
    const threshold = Number(settings.lowStockThreshold) || 10;

    const totalStockQty = products.reduce((sum, p) => sum + Number(p.qty || 0), 0);
    const lowStockItems = products.filter(p => Number(p.qty) <= threshold);

    // Top & Summary Counters (No Prices)
    document.getElementById('top-total-items').textContent = products.length;
    document.getElementById('top-total-projects').textContent = projects.length;
    document.getElementById('dash-total-products').textContent = products.length;
    document.getElementById('dash-total-stock-qty').textContent = totalStockQty.toLocaleString();
    document.getElementById('dash-active-projects').textContent = projects.length;
    document.getElementById('dash-low-stock-count').textContent = lowStockItems.length;

    // Live Stock Movement Table
    const moveTbody = document.getElementById('dash-movement-list');
    if (movements.length === 0) {
        moveTbody.innerHTML = `<tr><td colspan="5" class="nlg-muted-text">មិនទាន់មានប្រវត្តិចលនាស្តុកនៅឡើយទេ</td></tr>`;
    } else {
        moveTbody.innerHTML = movements.slice(0, 15).map(m => {
            const isOut = m.type === 'OUT';
            return `
                <tr>
                    <td style="font-size:0.8rem; color:#94a3b8;">${escapeHtml(m.time)}</td>
                    <td><strong>${escapeHtml(m.productName)}</strong></td>
                    <td>
                        <span class="nlg-move-badge ${isOut ? 'nlg-move-out' : 'nlg-move-in'}">
                            ${isOut ? '<i class="fa-solid fa-arrow-up-right-from-square"></i> ដកចេញ' : '<i class="fa-solid fa-arrow-down"></i> ចូលឃ្លាំង'}
                        </span>
                    </td>
                    <td><strong>${isOut ? '-' : '+'}${m.qty}</strong></td>
                    <td>${escapeHtml(m.target)}</td>
                </tr>
            `;
        }).join('');
    }

    // Low Stock Alert List
    const lowList = document.getElementById('dash-low-stock-list');
    if (lowStockItems.length === 0) {
        lowList.innerHTML = `<p class="nlg-muted-text">ស្តុកសម្ភារៈទាំងអស់មានចំនួនគ្រប់គ្រាន់ល្អ!</p>`;
    } else {
        lowList.innerHTML = lowStockItems.map(item => `
            <div class="nlg-low-item">
                <div class="nlg-low-item-left">
                    <img src="${item.image || DEFAULT_PLACEHOLDER_IMG}" alt="${escapeHtml(item.name)}" class="nlg-thumb-sm">
                    <div>
                        <strong>${escapeHtml(item.name)}</strong>
                        <div class="nlg-muted-text" style="font-size:0.8rem;">កូដ៖ ${escapeHtml(item.sku || 'N/A')}</div>
                    </div>
                </div>
                <span class="nlg-stock-tag low" style="position:static;">នៅសល់ ${item.qty} ${escapeHtml(item.unit)}</span>
            </div>
        `).join('');
    }
}

// ==========================================================================
// 4. PRODUCTS MANAGEMENT (WITH IMAGES, NO PRICES)
// ==========================================================================
function renderProducts() {
    const query = (document.getElementById('product-search')?.value || '').toLowerCase().trim();
    const threshold = Number(DataSync.state.settings.lowStockThreshold) || 10;
    const grid = document.getElementById('products-grid');

    const filtered = DataSync.state.products.filter(p =>
        p.name.toLowerCase().includes(query) || (p.sku && p.sku.toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="glass-panel nlg-panel-box">មិនមានសម្ភារៈដែលត្រូវនឹងការស្វែងរកទេ។</div>`;
        return;
    }

    grid.innerHTML = filtered.map(p => {
        const isLow = Number(p.qty) <= threshold;
        return `
            <div class="nlg-card-item glass-panel">
                <div class="nlg-card-img-wrap">
                    <img src="${p.image || DEFAULT_PLACEHOLDER_IMG}" alt="${escapeHtml(p.name)}">
                    <span class="nlg-stock-tag ${isLow ? 'low' : ''}">
                        ស្តុក៖ ${p.qty} ${escapeHtml(p.unit)}
                    </span>
                </div>
                <div class="nlg-card-body">
                    <div>
                        <h4 class="nlg-card-title">${escapeHtml(p.name)}</h4>
                        <p class="nlg-muted-text">កូដសម្ភារៈ៖ ${escapeHtml(p.sku || 'គ្មាន')}</p>
                    </div>
                    <div class="nlg-card-actions">
                        <button class="nlg-btn-edit" style="flex:1;" onclick="openProductModal('${p.id}')">
                            <i class="fa-solid fa-pen"></i> កែប្រែ
                        </button>
                        <button class="nlg-btn-danger" onclick="deleteProduct('${p.id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function openProductModal(productId = null) {
    const form = document.getElementById('product-form');
    form.reset();
    document.getElementById('prod-id').value = '';
    const preview = document.getElementById('prod-img-preview');
    const placeholder = document.getElementById('prod-img-placeholder');
    preview.classList.add('hidden');
    placeholder.classList.remove('hidden');

    if (productId) {
        const prod = DataSync.state.products.find(p => p.id === productId);
        if (!prod) return;
        document.getElementById('product-modal-title').textContent = 'កែប្រែព័ត៌មានសម្ភារៈ';
        document.getElementById('prod-id').value = prod.id;
        document.getElementById('prod-name').value = prod.name;
        document.getElementById('prod-sku').value = prod.sku || '';
        document.getElementById('prod-unit').value = prod.unit;
        document.getElementById('prod-qty').value = prod.qty;
        document.getElementById('prod-image-url').value = prod.image || '';

        if (prod.image) {
            preview.src = prod.image;
            preview.classList.remove('hidden');
            placeholder.classList.add('hidden');
        }
    } else {
        document.getElementById('product-modal-title').textContent = 'បន្ថែមសម្ភារៈថ្មី';
    }

    openModal('product-modal');
}

function previewProductImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        const base64 = e.target.result;
        document.getElementById('prod-image-url').value = base64;
        previewProductUrl(base64);
    };
    reader.readAsDataURL(file);
}

function previewProductUrl(url) {
    const preview = document.getElementById('prod-img-preview');
    const placeholder = document.getElementById('prod-img-placeholder');
    if (url && url.trim() !== '') {
        preview.src = url.trim();
        preview.classList.remove('hidden');
        placeholder.classList.add('hidden');
    } else {
        preview.classList.add('hidden');
        placeholder.classList.remove('hidden');
    }
}

function handleProductSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('prod-id').value;
    const name = document.getElementById('prod-name').value.trim();
    const sku = document.getElementById('prod-sku').value.trim();
    const unit = document.getElementById('prod-unit').value.trim();
    const qty = Number(document.getElementById('prod-qty').value);
    const image = document.getElementById('prod-image-url').value.trim() || DEFAULT_PLACEHOLDER_IMG;

    if (id) {
        const idx = DataSync.state.products.findIndex(p => p.id === id);
        if (idx !== -1) {
            const oldQty = Number(DataSync.state.products[idx].qty);
            const diff = qty - oldQty;
            DataSync.state.products[idx] = { ...DataSync.state.products[idx], name, sku, unit, qty, image };

            if (diff !== 0) {
                DataSync.logMovement(
                    name,
                    diff > 0 ? 'IN' : 'OUT',
                    Math.abs(diff),
                    'កែសម្រួលចំនួនស្តុកក្នុងឃ្លាំង'
                );
            }
            showToast('បានកែប្រែសម្ភារៈដោយជោគជ័យ!');
        }
    } else {
        const newProd = {
            id: 'prod_' + Date.now(),
            name,
            sku,
            unit,
            qty,
            image
        };
        DataSync.state.products.unshift(newProd);
        if (qty > 0) {
            DataSync.logMovement(name, 'IN', qty, 'បញ្ចូលសម្ភារៈថ្មីចូលឃ្លាំង');
        }
        showToast('បានបន្ថែមសម្ភារៈថ្មីចូលស្តុក!');
    }

    DataSync.save();
    closeModal('product-modal');
    refreshAllUI();
}

function deleteProduct(productId) {
    const prod = DataSync.state.products.find(p => p.id === productId);
    if (!prod) return;
    if (!confirm(`តើអ្នកពិតជាចង់លុប "${prod.name}" ចេញពីស្តុកមែនទេ?`)) return;

    DataSync.state.products = DataSync.state.products.filter(p => p.id !== productId);
    DataSync.save();
    refreshAllUI();
    showToast('បានលុបសម្ភារៈរួចរាល់');
}

// ==========================================================================
// 5. PROJECTS MANAGEMENT & AUTO STOCK RESTORE ON DELETE
// ==========================================================================
function renderProjects() {
    const query = (document.getElementById('project-search')?.value || '').toLowerCase().trim();
    const grid = document.getElementById('projects-grid');

    const filtered = DataSync.state.projects.filter(proj =>
        proj.name.toLowerCase().includes(query) ||
        (proj.location && proj.location.toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="glass-panel nlg-panel-box">មិនទាន់មានការដ្ឋាននៅឡើយទេ។ សូមចុច "បង្កើតការដ្ឋានថ្មី"។</div>`;
        return;
    }

    grid.innerHTML = filtered.map(proj => {
        const projAllocs = DataSync.state.allocations.filter(a => a.projectId === proj.id);
        const totalUnitsUsed = projAllocs.reduce((sum, a) => sum + Number(a.qty), 0);

        return `
            <div class="nlg-card-item nlg-project-card glass-panel" onclick="openProjectDetail('${proj.id}')">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <h3 class="nlg-card-title" style="color:var(--neon-cyan);">
                        <i class="fa-solid fa-helmet-safety"></i> ${escapeHtml(proj.name)}
                    </h3>
                    <span class="nlg-pill">${projAllocs.length} មុខ</span>
                </div>
                <p class="nlg-muted-text mt-8"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(proj.location || 'មិនបានបញ្ជាក់ទីតាំង')}</p>
                <p class="nlg-muted-text"><i class="fa-solid fa-user-tie"></i> មេការ៖ ${escapeHtml(proj.manager || 'មិនបានបញ្ជាក់')}</p>
                <div class="nlg-card-actions" onclick="event.stopPropagation()">
                    <button class="nlg-btn-primary" style="flex:1;" onclick="openProjectDetail('${proj.id}')">
                        <i class="fa-solid fa-eye"></i> ចូលមើល & ដកសម្ភារៈ (${totalUnitsUsed})
                    </button>
                    <button class="nlg-btn-edit" onclick="openProjectModal('${proj.id}')" title="កែប្រែ">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="nlg-btn-danger" onclick="deleteProjectWithAutoRestore('${proj.id}')" title="លុបការដ្ឋាន">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function openProjectModal(projectId = null) {
    document.getElementById('project-form').reset();
    document.getElementById('proj-id').value = '';

    if (projectId) {
        const proj = DataSync.state.projects.find(p => p.id === projectId);
        if (!proj) return;
        document.getElementById('project-modal-title').textContent = 'កែប្រែព័ត៌មានការដ្ឋាន';
        document.getElementById('proj-id').value = proj.id;
        document.getElementById('proj-name').value = proj.name;
        document.getElementById('proj-location').value = proj.location || '';
        document.getElementById('proj-manager').value = proj.manager || '';
    } else {
        document.getElementById('project-modal-title').textContent = 'បង្កើតការដ្ឋានថ្មី';
    }

    openModal('project-modal');
}

function handleProjectSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('proj-id').value;
    const name = document.getElementById('proj-name').value.trim();
    const location = document.getElementById('proj-location').value.trim();
    const manager = document.getElementById('proj-manager').value.trim();

    if (id) {
        const idx = DataSync.state.projects.findIndex(p => p.id === id);
        if (idx !== -1) {
            DataSync.state.projects[idx] = { ...DataSync.state.projects[idx], name, location, manager };
            showToast('បានកែប្រែព័ត៌មានការដ្ឋាន!');
        }
    } else {
        DataSync.state.projects.unshift({
            id: 'proj_' + Date.now(),
            name,
            location,
            manager
        });
        showToast('បានបង្កើតការដ្ឋានថ្មីដោយជោគជ័យ!');
    }

    DataSync.save();
    closeModal('project-modal');
    refreshAllUI();
}

/**
 * លុបការដ្ឋាន និងបង្វិលសម្ភារៈទាំងអស់ចូលឃ្លាំងវិញដោយស្វ័យប្រវត្តិ (AUTO-RESTORE)
 */
function deleteProjectWithAutoRestore(projectId) {
    const proj = DataSync.state.projects.find(p => p.id === projectId);
    if (!proj) return;

    const projAllocs = DataSync.state.allocations.filter(a => a.projectId === projectId);
    const confirmMsg = projAllocs.length > 0
        ? `ការដ្ឋាន "${proj.name}" មានសម្ភារៈចំនួន ${projAllocs.length} មុខ។ ពេលលុបការដ្ឋាន សម្ភារៈទាំងអស់នឹងត្រូវបង្វិលចូលស្តុកឃ្លាំងវិញដោយស្វ័យប្រវត្តិ! តើអ្នកយល់ព្រមទេ?`
        : `តើអ្នកពិតជាចង់លុបការដ្ឋាន "${proj.name}" មែនទេ?`;

    if (!confirm(confirmMsg)) return;

    // Restore each allocated material back to warehouse stock
    projAllocs.forEach(alloc => {
        const prod = DataSync.state.products.find(p => p.id === alloc.productId);
        if (prod) {
            prod.qty = Number(prod.qty) + Number(alloc.qty);
            DataSync.logMovement(
                prod.name,
                'IN',
                alloc.qty,
                `បង្វិលចូលឃ្លាំងវិញ (លុបការដ្ឋាន៖ ${proj.name})`
            );
        }
    });

    // Remove allocations and project
    DataSync.state.allocations = DataSync.state.allocations.filter(a => a.projectId !== projectId);
    DataSync.state.projects = DataSync.state.projects.filter(p => p.id !== projectId);

    DataSync.save();
    if (currentSelectedProjectId === projectId) {
        closeProjectDetail();
    }
    refreshAllUI();
    showToast('បានលុបការដ្ឋាន និងបង្វិលសម្ភារៈចូលឃ្លាំងវិញ Auto រួចរាល់!');
}

// ==========================================================================
// 6. DEDICATED PROJECT DETAIL PAGE & BULK WITHDRAWAL LIST
// ==========================================================================
function openProjectDetail(projectId) {
    currentSelectedProjectId = projectId;
    document.getElementById('projects-list-view').classList.add('hidden');
    document.getElementById('project-detail-view').classList.remove('hidden');
    renderProjectDetail(projectId);
}

function closeProjectDetail() {
    currentSelectedProjectId = null;
    document.getElementById('project-detail-view').classList.add('hidden');
    document.getElementById('projects-list-view').classList.remove('hidden');
    renderProjects();
}

function renderProjectDetail(projectId) {
    const proj = DataSync.state.projects.find(p => p.id === projectId);
    if (!proj) return closeProjectDetail();

    document.getElementById('detail-project-name').textContent = proj.name;
    document.getElementById('detail-project-meta').textContent =
        `ទីតាំង៖ ${proj.location || 'មិនបញ្ជាក់'} • អ្នកគ្រប់គ្រង៖ ${proj.manager || 'មិនបញ្ជាក់'}`;

    document.getElementById('detail-edit-project-btn').onclick = () => openProjectModal(proj.id);
    document.getElementById('detail-delete-project-btn').onclick = () => deleteProjectWithAutoRestore(proj.id);

    const grid = document.getElementById('project-materials-grid');
    const projAllocs = DataSync.state.allocations.filter(a => a.projectId === projectId);

    if (projAllocs.length === 0) {
        grid.innerHTML = `<p class="nlg-muted-text">មិនទាន់មានសម្ភារៈដកចូលការដ្ឋាននេះនៅឡើយទេ។ សូមចុចប៊ូតុង "ដកសម្ភារៈចូលការដ្ឋាន (បញ្ជីរួម)" ខាងលើ។</p>`;
        return;
    }

    grid.innerHTML = projAllocs.map(alloc => {
        const prod = DataSync.state.products.find(p => p.id === alloc.productId);
        const prodName = prod ? prod.name : 'សម្ភារៈត្រូវបានលុប';
        const prodUnit = prod ? prod.unit : '';
        const prodImg = prod && prod.image ? prod.image : DEFAULT_PLACEHOLDER_IMG;

        return `
            <div class="nlg-card-item glass-panel">
                <div class="nlg-card-img-wrap">
                    <img src="${prodImg}" alt="${escapeHtml(prodName)}">
                    <span class="nlg-stock-tag">បានដក៖ ${alloc.qty} ${escapeHtml(prodUnit)}</span>
                </div>
                <div class="nlg-card-body">
                    <div>
                        <h4 class="nlg-card-title">${escapeHtml(prodName)}</h4>
                        <p class="nlg-muted-text" style="font-size:0.82rem;">ធ្វើបច្ចុប្បន្នភាព៖ ${escapeHtml(alloc.updatedAt || '')}</p>
                    </div>
                    <div class="nlg-card-actions">
                        <button class="nlg-btn-edit" style="flex:1;" onclick="openEditAllocationModal('${alloc.id}')">
                            <i class="fa-solid fa-pen"></i> កែចំនួន
                        </button>
                        <button class="nlg-btn-danger" onclick="deleteAllocationItem('${alloc.id}')" title="លុប និងបង្វិលចូលឃ្លាំង">
                            <i class="fa-solid fa-rotate-left"></i> លុប/បង្វិលស្តុក
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * បើកតារាងបញ្ជីសម្ភារៈទាំងអស់ ដើម្បីងាយស្រួលដកសម្ភារៈចូលការដ្ឋានព្រមគ្នាតែម្តង (Bulk List)
 */
function openBulkWithdrawModal() {
    if (!currentSelectedProjectId) return;
    document.getElementById('bulk-search-input').value = '';
    renderBulkWithdrawTable();
    openModal('bulk-withdraw-modal');
}

function renderBulkWithdrawTable() {
    const query = (document.getElementById('bulk-search-input')?.value || '').toLowerCase().trim();
    const tbody = document.getElementById('bulk-withdraw-tbody');

    const filtered = DataSync.state.products.filter(p =>
        p.name.toLowerCase().includes(query) || (p.sku && p.sku.toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="nlg-muted-text">មិនមានសម្ភារៈក្នុងឃ្លាំងទេ</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(p => `
        <tr>
            <td><img src="${p.image || DEFAULT_PLACEHOLDER_IMG}" class="nlg-thumb-sm" alt=""></td>
            <td>
                <strong>${escapeHtml(p.name)}</strong>
                <div class="nlg-muted-text" style="font-size:0.78rem;">${escapeHtml(p.sku || '')}</div>
            </td>
            <td>
                <span class="nlg-pill">${p.qty} ${escapeHtml(p.unit)}</span>
            </td>
            <td>
                <input
                    type="number"
                    class="nlg-input bulk-qty-input"
                    data-product-id="${p.id}"
                    min="0"
                    max="${p.qty}"
                    placeholder="0"
                    ${Number(p.qty) <= 0 ? 'disabled' : ''}
                >
            </td>
        </tr>
    `).join('');
}

function filterBulkWithdrawList() {
    renderBulkWithdrawTable();
}

/**
 * បញ្ជាក់ការដកសម្ភារៈទាំងអស់ដែលបានបញ្ចូល និងកាត់ស្តុកឃ្លាំង Auto
 */
function submitBulkWithdrawal() {
    const proj = DataSync.state.projects.find(p => p.id === currentSelectedProjectId);
    if (!proj) return;

    const inputs = document.querySelectorAll('.bulk-qty-input');
    const withdrawals = [];

    for (const input of inputs) {
        const val = Number(input.value);
        if (val > 0) {
            const prodId = input.dataset.productId;
            const prod = DataSync.state.products.find(p => p.id === prodId);
            if (!prod) continue;

            if (val > Number(prod.qty)) {
                alert(`សម្ភារៈ "${prod.name}" មានក្នុងស្តុកត្រឹមតែ ${prod.qty} ${prod.unit} ប៉ុណ្ណោះ!`);
                return;
            }
            withdrawals.push({ prod, qty: val });
        }
    }

    if (withdrawals.length === 0) {
        showToast('សូមបញ្ចូលចំនួនសម្ភារៈយ៉ាងតិច ១ មុខ!');
        return;
    }

    const nowStr = new Date().toLocaleString('km-KH');

    withdrawals.forEach(({ prod, qty }) => {
        // 1. Auto deduct from warehouse
        prod.qty = Number(prod.qty) - qty;

        // 2. Add or update allocation in this project
        const existingAlloc = DataSync.state.allocations.find(
            a => a.projectId === proj.id && a.productId === prod.id
        );
        if (existingAlloc) {
            existingAlloc.qty = Number(existingAlloc.qty) + qty;
            existingAlloc.updatedAt = nowStr;
        } else {
            DataSync.state.allocations.unshift({
                id: 'alloc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                projectId: proj.id,
                productId: prod.id,
                qty: qty,
                updatedAt: nowStr
            });
        }

        // 3. Log live movement
        DataSync.logMovement(prod.name, 'OUT', qty, `ដកទៅការដ្ឋាន៖ ${proj.name}`);
    });

    DataSync.save();
    closeModal('bulk-withdraw-modal');
    refreshAllUI();
    showToast(`បានដកសម្ភារៈចំនួន ${withdrawals.length} មុខ និងកាត់ស្តុក Auto រួចរាល់!`);
}

/**
 * កែប្រែចំនួនសម្ភារៈក្នុងការដ្ឋាន (កែសម្រួលស្តុកឃ្លាំង Auto)
 */
function openEditAllocationModal(allocId) {
    const alloc = DataSync.state.allocations.find(a => a.id === allocId);
    if (!alloc) return;
    const prod = DataSync.state.products.find(p => p.id === alloc.productId);

    document.getElementById('edit-alloc-id').value = alloc.id;
    document.getElementById('edit-alloc-name').value = prod ? prod.name : 'សម្ភារៈ';
    document.getElementById('edit-alloc-qty').value = alloc.qty;
    openModal('edit-allocation-modal');
}

function handleEditAllocationSubmit(e) {
    e.preventDefault();
    const allocId = document.getElementById('edit-alloc-id').value;
    const newQty = Number(document.getElementById('edit-alloc-qty').value);

    const alloc = DataSync.state.allocations.find(a => a.id === allocId);
    if (!alloc) return;

    const prod = DataSync.state.products.find(p => p.id === alloc.productId);
    const proj = DataSync.state.projects.find(p => p.id === alloc.projectId);
    const oldQty = Number(alloc.qty);
    const diff = newQty - oldQty; // Positive = withdraw more, Negative = return to stock

    if (prod) {
        if (diff > 0 && diff > Number(prod.qty)) {
            alert(`ស្តុកក្នុងឃ្លាំងមិនគ្រប់គ្រាន់ទេ! នៅសល់ត្រឹម ${prod.qty} ${prod.unit}។`);
            return;
        }
        prod.qty = Number(prod.qty) - diff;

        if (diff !== 0) {
            DataSync.logMovement(
                prod.name,
                diff > 0 ? 'OUT' : 'IN',
                Math.abs(diff),
                diff > 0
                    ? `ដកបន្ថែមទៅការដ្ឋាន៖ ${proj ? proj.name : ''}`
                    : `បង្វិលសល់ចូលឃ្លាំងពីការដ្ឋាន៖ ${proj ? proj.name : ''}`
            );
        }
    }

    alloc.qty = newQty;
    alloc.updatedAt = new Date().toLocaleString('km-KH');

    DataSync.save();
    closeModal('edit-allocation-modal');
    refreshAllUI();
    showToast('បានកែប្រែចំនួន និងធ្វើបច្ចុប្បន្នភាពស្តុក Auto!');
}

/**
 * លុបសម្ភារៈមួយមុខចេញពីការដ្ឋាន និងបង្វិលចំនួនចូលឃ្លាំងវិញ Auto
 */
function deleteAllocationItem(allocId) {
    const alloc = DataSync.state.allocations.find(a => a.id === allocId);
    if (!alloc) return;

    const prod = DataSync.state.products.find(p => p.id === alloc.productId);
    const proj = DataSync.state.projects.find(p => p.id === alloc.projectId);

    if (!confirm('តើអ្នកចង់លុបសម្ភារៈនេះចេញពីការដ្ឋាន ហើយបង្វិលចំនួនចូលឃ្លាំងវិញមែនទេ?')) return;

    if (prod) {
        prod.qty = Number(prod.qty) + Number(alloc.qty);
        DataSync.logMovement(
            prod.name,
            'IN',
            alloc.qty,
            `បង្វិលចូលឃ្លាំងវិញពីការដ្ឋាន៖ ${proj ? proj.name : ''}`
        );
    }

    DataSync.state.allocations = DataSync.state.allocations.filter(a => a.id !== allocId);
    DataSync.save();
    refreshAllUI();
    showToast('បានលុប និងបង្វិលសម្ភារៈចូលឃ្លាំងវិញ Auto!');
}

// ==========================================================================
// 7. SETTINGS & HELPERS
// ==========================================================================
function loadSettingsToForm() {
    document.getElementById('setting-low-stock').value = DataSync.state.settings.lowStockThreshold || 10;
    document.getElementById('setting-sb-url').value = localStorage.getItem(SUPABASE_STORAGE_KEYS.URL) || '';
    document.getElementById('setting-sb-key').value = localStorage.getItem(SUPABASE_STORAGE_KEYS.KEY) || '';
}

function saveGeneralSettings() {
    const limit = Number(document.getElementById('setting-low-stock').value) || 10;
    DataSync.state.settings.lowStockThreshold = limit;
    DataSync.save();
    refreshAllUI();
    showToast('បានរក្សាទុកការកំណត់កម្រិតស្តុក!');
}

function saveSupabaseSettings() {
    const url = document.getElementById('setting-sb-url').value.trim();
    const key = document.getElementById('setting-sb-key').value.trim();
    localStorage.setItem(SUPABASE_STORAGE_KEYS.URL, url);
    localStorage.setItem(SUPABASE_STORAGE_KEYS.KEY, key);
    initSupabaseClient();
    DataSync.save();
    showToast('បានរក្សាទុកការកំណត់ Supabase Cloud!');
}

function exportBackupJSON() {
    const blob = new Blob([JSON.stringify(DataSync.state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
}

function showToast(msg) {
    const toast = document.getElementById('nlg-toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
    }, 3200);
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
