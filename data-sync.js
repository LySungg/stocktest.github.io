/**
 * Data Synchronization Layer (LocalStorage + Optional Supabase Sync)
 * រក្សាទុកទិន្នន័យស្តុក ការដ្ឋាន ប្រវត្តិចលនា និងការកំណត់ (គ្មានតម្លៃ)
 */
const DB_KEY = 'nlg_stock_management_db_v1';

const DEFAULT_PLACEHOLDER_IMG =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 200'><rect width='300' height='200' fill='%230d162c'/><rect x='110' y='60' width='80' height='80' rx='14' fill='none' stroke='%2300f2fe' stroke-width='4'/><circle cx='135' cy='85' r='8' fill='%2300f2fe'/><path d='M115 130 L145 100 L165 118 L185 95 L185 130 Z' fill='%234facfe'/></svg>";

const DataSync = {
    state: {
        products: [],
        projects: [],
        allocations: [], // { id, projectId, productId, qty, updatedAt }
        movements: [],   // { id, time, productName, type: 'IN'|'OUT', qty, target }
        settings: {
            lowStockThreshold: 10
        }
    },

    load() {
        const raw = localStorage.getItem(DB_KEY);
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                this.state = {
                    products: parsed.products || [],
                    projects: parsed.projects || [],
                    allocations: parsed.allocations || [],
                    movements: parsed.movements || [],
                    settings: parsed.settings || { lowStockThreshold: 10 }
                };
            } catch (e) {
                console.error('Failed to parse local DB:', e);
                this.seedInitialData();
            }
        } else {
            this.seedInitialData();
        }
        return this.state;
    },

    seedInitialData() {
        this.state = {
            products: [
                {
                    id: 'prod_1',
                    name: 'ស៊ីម៉ង់ត៍ អូដ្ឋ (Cement)',
                    sku: 'MAT-001',
                    unit: 'បាវ',
                    qty: 120,
                    image: DEFAULT_PLACEHOLDER_IMG
                },
                {
                    id: 'prod_2',
                    name: 'ដែកថ្នាំងអំពៅ 12mm',
                    sku: 'MAT-002',
                    unit: 'ដើម',
                    qty: 85,
                    image: DEFAULT_PLACEHOLDER_IMG
                },
                {
                    id: 'prod_3',
                    name: 'ឥដ្ឋប្រហោង',
                    sku: 'MAT-003',
                    unit: 'ដុំ',
                    qty: 8,
                    image: DEFAULT_PLACEHOLDER_IMG
                }
            ],
            projects: [
                {
                    id: 'proj_1',
                    name: 'ការដ្ឋានសាងសង់វីឡាទោល A1',
                    location: 'ខណ្ឌពោធិ៍សែនជ័យ, ភ្នំពេញ',
                    manager: 'លោក សុខា'
                }
            ],
            allocations: [],
            movements: [
                {
                    id: 'mov_init',
                    time: new Date().toLocaleString('km-KH'),
                    productName: 'ស៊ីម៉ង់ត៍ អូដ្ឋ (Cement)',
                    type: 'IN',
                    qty: 120,
                    target: 'បញ្ចូលស្តុកឃ្លាំងដំបូង'
                }
            ],
            settings: {
                lowStockThreshold: 10
            }
        };
        this.save();
    },

    async save() {
        localStorage.setItem(DB_KEY, JSON.stringify(this.state));

        // Sync to Supabase if connected (table: app_state_backup)
        if (typeof supabaseClient !== 'undefined' && supabaseClient) {
            try {
                await supabaseClient
                    .from('app_state_backup')
                    .upsert({ id: 'main_stock_state', payload: this.state, updated_at: new Date().toISOString() });
            } catch (err) {
                console.warn('Cloud sync skipped/pending:', err.message);
            }
        }
    },

    logMovement(productName, type, qty, target) {
        this.state.movements.unshift({
            id: 'mov_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            time: new Date().toLocaleString('km-KH', {
                hour: '2-digit',
                minute: '2-digit',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            }),
            productName,
            type, // 'IN' or 'OUT'
            qty: Number(qty),
            target
        });
        // Keep latest 50 live records
        if (this.state.movements.length > 50) {
            this.state.movements.length = 50;
        }
    }
};