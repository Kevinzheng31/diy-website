"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supabase_js_1 = require("@supabase/supabase-js");
const productAiEnrichment_1 = require("../lib/ai/productAiEnrichment");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const PAGE_SIZE = 500;
const UPDATE_CHUNK = 25;
function loadLocalEnv() {
    const envCandidates = ['.env.local', '.env'];
    for (const file of envCandidates) {
        const abs = node_path_1.default.resolve(process.cwd(), file);
        if (!node_fs_1.default.existsSync(abs))
            continue;
        const raw = node_fs_1.default.readFileSync(abs, 'utf8');
        raw.split(/\r?\n/).forEach((line) => {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#'))
                return;
            const idx = trimmed.indexOf('=');
            if (idx <= 0)
                return;
            const k = trimmed.slice(0, idx).trim();
            let v = trimmed.slice(idx + 1).trim();
            if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
                v = v.slice(1, -1);
            }
            if (!process.env[k])
                process.env[k] = v;
        });
    }
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function diffPatch(source, target) {
    const patch = {};
    for (const [key, value] of Object.entries(target)) {
        if (value === undefined)
            continue;
        const current = source[key];
        if (current === null || current === undefined || current === '') {
            patch[key] = value;
            continue;
        }
        if (key === 'value_score') {
            const currentNum = Number(current);
            const nextNum = Number(value);
            if (Number.isFinite(currentNum) && Number.isFinite(nextNum) && Math.abs(currentNum - nextNum) > 0.0001) {
                patch[key] = nextNum;
            }
            continue;
        }
        if (typeof current === 'number' && typeof value === 'number' && current !== value) {
            patch[key] = value;
        }
    }
    return patch;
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
    let from = 0;
    let totalRead = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;
    let totalFailed = 0;
    console.log('[backfill-ai] start');
    while (true) {
        const to = from + PAGE_SIZE - 1;
        const { data, error } = await supabase
            .from('products')
            .select(`
        id,name,brand,subtitle,description,domain,type_code,specs,
        component_type,socket,chipset,ram_type,ram_speed,capacity_gb,form_factor,pcie_version,vram_gb,tdp,psu_wattage,
        performance_score,benchmark_score,value_score,is_latest,is_deprecated,
        price_current,price_last_updated,price_source,is_active
      `)
            .order('id', { ascending: true })
            .range(from, to);
        if (error) {
            throw error;
        }
        if (!data || data.length === 0)
            break;
        totalRead += data.length;
        console.log(`[backfill-ai] loaded rows ${from}-${to}, batch=${data.length}`);
        const updates = [];
        for (const row of data) {
            const enriched = (0, productAiEnrichment_1.enrichProductForAi)(row);
            const patch = diffPatch(row, enriched);
            if (Object.keys(patch).length === 0) {
                totalSkipped += 1;
                continue;
            }
            updates.push({ id: row.id, patch });
        }
        for (let i = 0; i < updates.length; i += UPDATE_CHUNK) {
            const chunk = updates.slice(i, i + UPDATE_CHUNK);
            await Promise.all(chunk.map(async ({ id, patch }) => {
                try {
                    const { error: updateError } = await supabase.from('products').update(patch).eq('id', id);
                    if (updateError) {
                        totalFailed += 1;
                        console.error(`[backfill-ai] update failed id=${id}:`, updateError.message);
                        return;
                    }
                    totalUpdated += 1;
                }
                catch (e) {
                    totalFailed += 1;
                    console.error(`[backfill-ai] update exception id=${id}:`, e);
                }
            }));
            await sleep(30);
        }
        from += PAGE_SIZE;
    }
    console.log('[backfill-ai] done', {
        totalRead,
        totalUpdated,
        totalSkipped,
        totalFailed,
    });
}
main().catch((err) => {
    console.error('[backfill-ai] fatal', err);
    process.exit(1);
});
