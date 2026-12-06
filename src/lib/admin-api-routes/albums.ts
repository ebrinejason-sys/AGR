import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminSupabase } from '../supabase.server.js';

const MISSING_TABLE_HINT = 'Albums are not set up yet. Run supabase/2026-12-albums-and-products.sql in the Supabase SQL editor.';

function cleanText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function isMissingTable(message: string | undefined): boolean {
    return Boolean(message && /albums|album_id/i.test(message) && /(does not exist|schema cache|could not find)/i.test(message));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const supabase = getAdminSupabase();

    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('albums')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });
        if (error) {
            if (isMissingTable(error.message)) return res.json({ albums: [], setupRequired: true, hint: MISSING_TABLE_HINT });
            return res.status(500).json({ error: error.message });
        }
        return res.json({ albums: data || [] });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
        const body = (req.body || {}) as Record<string, unknown>;
        const title = cleanText(body.title);
        if (!title) return res.status(400).json({ error: 'Album title is required.' });

        const record = {
            title,
            description: cleanText(body.description) || null,
            sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
        };

        const query = req.method === 'POST'
            ? supabase.from('albums').insert(record)
            : supabase.from('albums').update(record).eq('id', cleanText(body.id));
        if (req.method === 'PUT' && !cleanText(body.id)) return res.status(400).json({ error: 'Album id is required.' });

        const { data, error } = await query.select('*').single();
        if (error) {
            return res.status(isMissingTable(error.message) ? 503 : 500).json({ error: isMissingTable(error.message) ? MISSING_TABLE_HINT : error.message });
        }
        return res.status(req.method === 'POST' ? 201 : 200).json({ album: data });
    }

    if (req.method === 'DELETE') {
        const id = cleanText((req.body || {}).id) || cleanText(req.query.id);
        if (!id) return res.status(400).json({ error: 'Album id is required.' });
        // Photos are kept; ON DELETE SET NULL moves them back to "Unsorted".
        const { error } = await supabase.from('albums').delete().eq('id', id);
        if (error) return res.status(500).json({ error: error.message });
        return res.json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
}
