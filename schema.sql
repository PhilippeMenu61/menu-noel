-- Table des choix du réveillon (Supabase > SQL Editor > New query > coller > Run)
create table public.noel_choix (
  personne text primary key check (personne in ('laura','gaetan','sebastien','chloe','fanny','eva','mickael','philippe','patricia')),
  e1 text check (e1 is null or e1 in ('f1','f2','f3','f4','c1','c2','c3','c4')),
  e2 text check (e2 is null or e2 in ('f1','f2','f3','f4','c1','c2','c3','c4')),
  plat text check (plat is null or plat in ('p1','p2','p3','p4')),
  absent boolean not null default false,
  maj timestamptz not null default now()
);
alter table public.noel_choix enable row level security;
create policy "tribu lit" on public.noel_choix for select to anon, authenticated using (true);
create policy "tribu ajoute" on public.noel_choix for insert to anon, authenticated with check (true);
create policy "tribu modifie" on public.noel_choix for update to anon, authenticated using (true) with check (true);
grant select, insert, update on public.noel_choix to anon, authenticated;
alter publication supabase_realtime add table public.noel_choix;
