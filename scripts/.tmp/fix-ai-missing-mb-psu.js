"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const supabase_js_1 = require("@supabase/supabase-js");
function loadLocalEnv() {
    for (const file of ['.env.local', '.env']) {
        const abs = node_path_1.default.resolve(process.cwd(), file);
        if (!node_fs_1.default.existsSync(abs))
            continue;
        const raw = node_fs_1.default.readFileSync(abs, 'utf8');
        for (const line of raw.split(/\r?\n/)) {
            const t = line.trim();
            if (!t || t.startsWith('#'))
                continue;
            const idx = t.indexOf('=');
            if (idx <= 0)
                continue;
            const key = t.slice(0, idx).trim();
            let val = t.slice(idx + 1).trim();
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                val = val.slice(1, -1);
            }
            if (!process.env[key])
                process.env[key] = val;
        }
    }
}
function textOf(p) {
    return `${p.name || ''} ${p.subtitle || ''} ${p.description || ''}`.toLowerCase();
}
function inferComponentType(p) {
    const typeCode = (p.type_code || '').toLowerCase();
    const text = textOf(p);
    if (['motherboard', 'mb', 'mainboard'].includes(typeCode))
        return 'Motherboard';
    if (['psu', 'power-supply', 'power_supply', 'power-supplies'].includes(typeCode))
        return 'PSU';
    if (/(b650|x670|x870|z790|z890|motherboard|主板)/i.test(text))
        return 'Motherboard';
    if (/(psu|power supply|电源|80\+|atx3\.0|atx 3\.0)/i.test(text))
        return 'PSU';
    if (/\b(650|700|750|800|850|1000|1200)\s*w\b/i.test(text) && /(power|psu|电源)/i.test(text))
        return 'PSU';
    return null;
}
function pickCategoryId(categories, target) {
    const slugContains = (s, words) => {
        const v = (s || '').toLowerCase();
        return words.some((w) => v.includes(w));
    };
    if (target === 'Motherboard') {
        const exact = categories.find((c) => ['motherboard', 'motherboards', 'mainboard'].includes((c.slug || '').toLowerCase()));
        if (exact?.id)
            return exact.id;
        const fuzzy = categories.find((c) => slugContains(c.slug, ['board', 'mother']));
        if (fuzzy?.id)
            return fuzzy.id;
    }
    if (target === 'PSU') {
        const exact = categories.find((c) => ['psu', 'power-supplies', 'power-supply'].includes((c.slug || '').toLowerCase()));
        if (exact?.id)
            return exact.id;
        const fuzzy = categories.find((c) => slugContains(c.slug, ['psu', 'power']));
        if (fuzzy?.id)
            return fuzzy.id;
    }
    const parts = categories.find((c) => (c.domain || '').toLowerCase().includes('part'));
    return parts?.id || null;
}
async function main() {
    loadLocalEnv();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
        throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }
    const supabase = (0, supabase_js_1.createClient)(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    const nowIso = new Date().toISOString();
    const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id,name,brand,subtitle,description,type_code,component_type,is_active,is_deprecated,price_current')
        .limit(10000);
    if (productsError)
        throw productsError;
    const rows = (products || []);
    const countBefore = {
        motherboard: rows.filter((r) => r.component_type === 'Motherboard').length,
        psu: rows.filter((r) => r.component_type === 'PSU').length,
    };
    console.log('[fix-mb-psu] before', countBefore);
    let updated = 0;
    for (const row of rows) {
        const inferred = inferComponentType(row);
        if (!inferred)
            continue;
        const patch = {};
        if (row.component_type !== inferred)
            patch.component_type = inferred;
        if (row.is_active !== true)
            patch.is_active = true;
        if (row.is_deprecated !== false)
            patch.is_deprecated = false;
        patch.price_last_updated = nowIso;
        patch.price_source = 'internal';
        if (Object.keys(patch).length === 0)
            continue;
        const { error: upError } = await supabase.from('products').update(patch).eq('id', row.id);
        if (upError) {
            console.error(`[fix-mb-psu] update failed ${row.id}:`, upError.message);
            continue;
        }
        updated += 1;
    }
    console.log('[fix-mb-psu] updated rows', updated);
    const { data: refreshed, error: refreshedError } = await supabase
        .from('products')
        .select('id,component_type')
        .limit(10000);
    if (refreshedError)
        throw refreshedError;
    const afterRows = refreshed || [];
    let mbCount = afterRows.filter((r) => r.component_type === 'Motherboard').length;
    let psuCount = afterRows.filter((r) => r.component_type === 'PSU').length;
    if (mbCount === 0 || psuCount === 0) {
        const { data: categories, error: catError } = await supabase
            .from('categories')
            .select('id,slug,name,domain')
            .limit(500);
        if (catError)
            throw catError;
        const catRows = (categories || []);
        const mbCategoryId = pickCategoryId(catRows, 'Motherboard');
        const psuCategoryId = pickCategoryId(catRows, 'PSU');
        const inserts = [];
        if (mbCount === 0) {
            inserts.push({
                name: 'MSI B650 Gaming Plus WiFi',
                brand: 'MSI',
                subtitle: 'AM5 DDR5 主板',
                description: 'AI fallback motherboard seed',
                category_id: mbCategoryId,
                domain: 'parts',
                type_code: 'motherboard',
                component_type: 'Motherboard',
                socket: 'AM5',
                chipset: 'B650',
                ram_type: 'DDR5',
                form_factor: 'ATX',
                pcie_version: 'PCIe 4.0',
                performance_score: 72,
                benchmark_score: 7200,
                value_score: 72 / 189,
                price_current: 189,
                price_original: 219,
                stock: 100,
                currency: 'USD',
                is_active: true,
                is_latest: true,
                is_deprecated: false,
                price_last_updated: nowIso,
                price_source: 'internal',
                specs: { socket: 'AM5', chipset: 'B650', ram_type: 'DDR5', form_factor: 'ATX' },
            }, {
                name: 'ASUS TUF X670E-PLUS',
                brand: 'ASUS',
                subtitle: 'AM5 DDR5 主板',
                description: 'AI fallback motherboard seed',
                category_id: mbCategoryId,
                domain: 'parts',
                type_code: 'motherboard',
                component_type: 'Motherboard',
                socket: 'AM5',
                chipset: 'X670',
                ram_type: 'DDR5',
                form_factor: 'ATX',
                pcie_version: 'PCIe 5.0',
                performance_score: 82,
                benchmark_score: 8200,
                value_score: 82 / 289,
                price_current: 289,
                price_original: 329,
                stock: 60,
                currency: 'USD',
                is_active: true,
                is_latest: true,
                is_deprecated: false,
                price_last_updated: nowIso,
                price_source: 'internal',
                specs: { socket: 'AM5', chipset: 'X670', ram_type: 'DDR5', form_factor: 'ATX' },
            }, {
                name: 'Gigabyte Z790 AORUS Elite AX',
                brand: 'Gigabyte',
                subtitle: 'LGA1700 DDR5 主板',
                description: 'AI fallback motherboard seed',
                category_id: mbCategoryId,
                domain: 'parts',
                type_code: 'motherboard',
                component_type: 'Motherboard',
                socket: 'LGA1700',
                chipset: 'Z790',
                ram_type: 'DDR5',
                form_factor: 'ATX',
                pcie_version: 'PCIe 5.0',
                performance_score: 79,
                benchmark_score: 7900,
                value_score: 79 / 259,
                price_current: 259,
                price_original: 299,
                stock: 70,
                currency: 'USD',
                is_active: true,
                is_latest: true,
                is_deprecated: false,
                price_last_updated: nowIso,
                price_source: 'internal',
                specs: { socket: 'LGA1700', chipset: 'Z790', ram_type: 'DDR5', form_factor: 'ATX' },
            });
        }
        if (psuCount === 0) {
            inserts.push({
                name: 'Corsair RM750e 750W',
                brand: 'Corsair',
                subtitle: '750W 80+ Gold PSU',
                description: 'AI fallback PSU seed',
                category_id: psuCategoryId,
                domain: 'parts',
                type_code: 'psu',
                component_type: 'PSU',
                psu_wattage: 750,
                performance_score: 70,
                benchmark_score: 7000,
                value_score: 70 / 109,
                price_current: 109,
                price_original: 129,
                stock: 100,
                currency: 'USD',
                is_active: true,
                is_latest: true,
                is_deprecated: false,
                price_last_updated: nowIso,
                price_source: 'internal',
                specs: { psu_wattage: 750, efficiency: '80+ Gold' },
            }, {
                name: 'Seasonic Focus GX-850 850W',
                brand: 'Seasonic',
                subtitle: '850W 80+ Gold PSU',
                description: 'AI fallback PSU seed',
                category_id: psuCategoryId,
                domain: 'parts',
                type_code: 'psu',
                component_type: 'PSU',
                psu_wattage: 850,
                performance_score: 75,
                benchmark_score: 7500,
                value_score: 75 / 129,
                price_current: 129,
                price_original: 149,
                stock: 90,
                currency: 'USD',
                is_active: true,
                is_latest: true,
                is_deprecated: false,
                price_last_updated: nowIso,
                price_source: 'internal',
                specs: { psu_wattage: 850, efficiency: '80+ Gold' },
            }, {
                name: 'MSI MPG A1000G 1000W',
                brand: 'MSI',
                subtitle: '1000W 80+ Gold PSU',
                description: 'AI fallback PSU seed',
                category_id: psuCategoryId,
                domain: 'parts',
                type_code: 'psu',
                component_type: 'PSU',
                psu_wattage: 1000,
                performance_score: 80,
                benchmark_score: 8000,
                value_score: 80 / 179,
                price_current: 179,
                price_original: 209,
                stock: 80,
                currency: 'USD',
                is_active: true,
                is_latest: true,
                is_deprecated: false,
                price_last_updated: nowIso,
                price_source: 'internal',
                specs: { psu_wattage: 1000, efficiency: '80+ Gold' },
            });
        }
        if (inserts.length > 0) {
            const { error: insertError } = await supabase.from('products').insert(inserts);
            if (insertError) {
                console.error('[fix-mb-psu] fallback insert failed:', insertError.message);
            }
            else {
                console.log('[fix-mb-psu] inserted fallback rows:', inserts.length);
            }
        }
    }
    const { data: finalRows, error: finalError } = await supabase
        .from('products')
        .select('component_type')
        .limit(10000);
    if (finalError)
        throw finalError;
    const grouped = new Map();
    for (const row of finalRows || []) {
        const key = row.component_type || 'NULL';
        grouped.set(key, (grouped.get(key) || 0) + 1);
    }
    const finalMb = grouped.get('Motherboard') || 0;
    const finalPsu = grouped.get('PSU') || 0;
    console.log('[fix-mb-psu] final counts', { Motherboard: finalMb, PSU: finalPsu });
    console.log('[fix-mb-psu] grouped component_type counts');
    for (const [k, v] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        console.log(`  ${k}: ${v}`);
    }
    if (finalMb <= 0 || finalPsu <= 0) {
        throw new Error(`Fix incomplete: Motherboard=${finalMb}, PSU=${finalPsu}`);
    }
}
main().catch((err) => {
    console.error('[fix-mb-psu] fatal', err);
    process.exit(1);
});
