-- Itinerario Eduardo Morales Franco · NRF 2027
-- Correr en Supabase: SQL Editor → New query → pegar todo → Run.
-- Tabla única de notas/pendientes. RLS activado; el rol anon (la anon key
-- pública del navegador) solo puede leer/escribir ESTA tabla.

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'pendiente' check (tipo in ('nota', 'pendiente')),
  texto text not null check (char_length(texto) between 1 and 280),
  hecho boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;

drop policy if exists "notes anon select" on public.notes;
drop policy if exists "notes anon insert" on public.notes;
drop policy if exists "notes anon update" on public.notes;
drop policy if exists "notes anon delete" on public.notes;

create policy "notes anon select" on public.notes
  for select to anon using (true);

create policy "notes anon insert" on public.notes
  for insert to anon with check (true);

create policy "notes anon update" on public.notes
  for update to anon using (true) with check (true);

create policy "notes anon delete" on public.notes
  for delete to anon using (true);
