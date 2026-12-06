-- ============================================================
-- AFRICAN GIRL RISE — ALBUMS + PRODUCT CATALOGUE
-- Run once in Supabase → SQL Editor. Safe to re-run.
-- ============================================================

-- ALBUMS: admin groups gallery uploads into named albums.
CREATE TABLE IF NOT EXISTS public.albums (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT,
    sort_order  INTEGER DEFAULT 0,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.media
    ADD COLUMN IF NOT EXISTS album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS media_album_id_idx ON public.media(album_id);

-- PRODUCTS: catalogue of what AGR makes (pads, kits, accessories…).
CREATE TABLE IF NOT EXISTS public.products (
    id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name        TEXT NOT NULL,
    category    TEXT NOT NULL DEFAULT 'Reusable Pads',
    description TEXT,
    features    TEXT,              -- one feature per line
    sizes       TEXT,              -- comma separated, e.g. "Regular, Heavy, Night"
    price       TEXT,              -- free text, e.g. "UGX 15,000 / pack of 4"
    image_url   TEXT,
    status      TEXT DEFAULT 'published' CHECK (status IN ('published', 'draft')),
    sort_order  INTEGER DEFAULT 0,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.albums   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY "Public read albums"
        ON public.albums FOR SELECT TO anon, authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN END; $$;

DO $$ BEGIN
    CREATE POLICY "Public read published products"
        ON public.products FOR SELECT TO anon, authenticated USING (status = 'published');
EXCEPTION WHEN duplicate_object THEN END; $$;
