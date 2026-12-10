CREATE TABLE IF NOT EXISTS public.subjects (
    name TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

INSERT INTO public.subjects (name)
VALUES ('Accountancy'), ('Economics'), ('Statistics'), ('Business Studies'), ('English')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.subjects (name)
SELECT DISTINCT BTRIM(subject)
FROM public.sessions
WHERE BTRIM(subject) <> ''
ON CONFLICT (name) DO NOTHING;
