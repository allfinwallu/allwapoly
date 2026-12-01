-- =====================================================================
-- Walliard - Toko Papan & Stik (pembelian diputuskan SERVER)
-- Jalankan SEKALI di Supabase -> SQL Editor -> Run. Aman dijalankan ulang.
-- Menjalankan ulang juga = cara mengubah harga/nama (edit bagian KATALOG di bawah).
--
-- Yang dijamin server:
--   * harga diambil dari tabel bil_catalog (klien tidak bisa menawar harga)
--   * koin dipotong dari data akun (auth.users.raw_user_meta_data.aw_g) dan
--     kepemilikan dicatat dalam SATU transaksi, baris akun dikunci (anti beli ganda)
--   * kepemilikan hanya bisa bertambah lewat bil_buy (tabel tidak bisa ditulis klien)
--   * stik pemain lain di mode online bisa diperiksa lewat bil_verify
--
-- Prasyarat: login Google aktif. Tidak mengubah tabel lain.
-- =====================================================================

-- ---------- 1. KATALOG (EDIT HARGA DI SINI) ---------------------------
create table if not exists public.bil_catalog (
  kind   text not null check (kind in ('b','c')),            -- b = papan, c = stik
  id     text not null check (id ~ '^[a-z0-9_]{2,16}$'),
  name   text not null,
  price  int  not null check (price >= 0 and price <= 1000000),
  active boolean not null default true,
  primary key (kind, id)
);

insert into public.bil_catalog (kind, id, name, price) values
  ('b','nus','Papan Nusantara',        0),
  ('b','cen','Hijau Cenderawasih',  5000),
  ('b','sag','Merah Saga',         10000),
  ('b','hit','Hitam Emas Yogyakarta',15000),
  ('b','wyg','Biru Hitam Gunungan',20000),
  ('c','nus','Stik Nusantara',         0),
  ('c','mgm','Stik Batik Mega Mendung',8000),
  ('c','kang_cukur','Stik Kang Cukur',8000),
  ('c','raja_kutukan','Stik Raja Kutukan',8000),
  ('c','mata_enam','Stik Mata Enam',8000),
  ('c','shonen','Stik Pahlawan Shonen',8000)
on conflict (kind, id) do update set name = excluded.name, price = excluded.price, active = true;

-- ---------- 2. KEPEMILIKAN & PEMAKAIAN --------------------------------
create table if not exists public.bil_items (
  uid        uuid not null references auth.users on delete cascade,
  kind       text not null check (kind in ('b','c')),
  item       text not null,
  paid       int  not null default 0,
  created_at timestamptz not null default now(),
  primary key (uid, kind, item)
);

create table if not exists public.bil_equip (
  uid        uuid primary key references auth.users on delete cascade,
  board      text not null default 'nus',
  cue        text not null default 'nus',
  updated_at timestamptz not null default now()
);

-- ---------- 3. RLS: klien hanya boleh MEMBACA miliknya ----------------
alter table public.bil_catalog enable row level security;
alter table public.bil_items   enable row level security;
alter table public.bil_equip   enable row level security;

drop policy if exists bil_catalog_select on public.bil_catalog;
create policy bil_catalog_select on public.bil_catalog for select to authenticated using (active);
drop policy if exists bil_items_select on public.bil_items;
create policy bil_items_select on public.bil_items for select to authenticated using (uid = auth.uid());
drop policy if exists bil_equip_select on public.bil_equip;
create policy bil_equip_select on public.bil_equip for select to authenticated using (uid = auth.uid());

revoke insert, update, delete on public.bil_catalog, public.bil_items, public.bil_equip from anon, authenticated;
revoke all on public.bil_catalog, public.bil_items, public.bil_equip from anon;

-- ---------- 4. FUNGSI -------------------------------------------------
-- Bersihkan versi lama (tipe kembalian tidak boleh berubah diam-diam)
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('bil_state','bil_buy','bil_equip_set','bil_verify')
  loop
    execute 'drop function if exists ' || r.sig || ' cascade';
  end loop;
end $$;

-- Satu panggilan: harga, barang yang dimiliki, dan yang sedang dipakai.
create or replace function public.bil_state()
returns jsonb
language plpgsql security definer stable set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'NOT_LOGGED_IN'; end if;
  return jsonb_build_object(
    'price', (select coalesce(jsonb_object_agg(k.kind, k.p), '{}'::jsonb)
                from (select kind, jsonb_object_agg(id, price) as p
                        from public.bil_catalog where active group by kind) k),
    'own',   jsonb_build_object(
               'b', coalesce((select jsonb_agg(item) from public.bil_items where uid = me and kind = 'b'), '[]'::jsonb),
               'c', coalesce((select jsonb_agg(item) from public.bil_items where uid = me and kind = 'c'), '[]'::jsonb)),
    'eq',    (select jsonb_build_object('b', board, 'c', cue) from public.bil_equip where uid = me)
  );
end $$;

-- Beli: potong koin + catat kepemilikan + langsung dipakai, dalam satu transaksi.
create or replace function public.bil_buy(p_kind text, p_item text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me    uuid := auth.uid();
  pr    int;
  m     jsonb;
  g     jsonb;
  coins bigint;
  rev   bigint;
begin
  if me is null then raise exception 'NOT_LOGGED_IN'; end if;
  select price into pr from public.bil_catalog where kind = p_kind and id = p_item and active;
  if pr is null then raise exception 'INVALID_ITEM'; end if;
  if pr = 0 then raise exception 'FREE_ITEM'; end if;

  -- kunci baris akun: dua pembelian bersamaan tidak bisa sama-sama lolos
  select coalesce(raw_user_meta_data, '{}'::jsonb) into m from auth.users where id = me for update;
  if not found then raise exception 'NOT_LOGGED_IN'; end if;

  if exists (select 1 from public.bil_items where uid = me and kind = p_kind and item = p_item) then
    raise exception 'ALREADY_OWNED';
  end if;

  g     := coalesce(m -> 'aw_g', '{}'::jsonb);
  coins := coalesce((g ->> 'coins')::bigint, 0);
  rev   := coalesce((g ->> 'rev')::bigint, 0);
  if coins < pr then raise exception 'NO_COINS'; end if;

  coins := coins - pr;
  rev   := rev + 1;                                   -- agar klien menerima saldo baru dari server
  g := jsonb_set(jsonb_set(g, '{coins}', to_jsonb(coins)), '{rev}', to_jsonb(rev));
  update auth.users
     set raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'::jsonb), '{aw_g}', g)
   where id = me;

  insert into public.bil_items (uid, kind, item, paid) values (me, p_kind, p_item, pr);
  insert into public.bil_equip (uid, board, cue)
  values (me, case when p_kind = 'b' then p_item else 'nus' end,
              case when p_kind = 'c' then p_item else 'nus' end)
  on conflict (uid) do update
    set board      = case when p_kind = 'b' then p_item else public.bil_equip.board end,
        cue        = case when p_kind = 'c' then p_item else public.bil_equip.cue end,
        updated_at = now();

  return jsonb_build_object('coins', coins, 'rev', rev);
end $$;

-- Ganti papan / stik yang dipakai (harus sudah dimiliki atau gratis).
create or replace function public.bil_equip_set(p_kind text, p_item text)
returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); pr int;
begin
  if me is null then raise exception 'NOT_LOGGED_IN'; end if;
  select price into pr from public.bil_catalog where kind = p_kind and id = p_item and active;
  if pr is null then raise exception 'INVALID_ITEM'; end if;
  if pr > 0 and not exists (select 1 from public.bil_items where uid = me and kind = p_kind and item = p_item) then
    raise exception 'NOT_OWNED';
  end if;
  insert into public.bil_equip (uid, board, cue)
  values (me, case when p_kind = 'b' then p_item else 'nus' end,
              case when p_kind = 'c' then p_item else 'nus' end)
  on conflict (uid) do update
    set board      = case when p_kind = 'b' then p_item else public.bil_equip.board end,
        cue        = case when p_kind = 'c' then p_item else public.bil_equip.cue end,
        updated_at = now();
end $$;

-- Periksa stik pemain lain (mode online): hasil sejajar dengan urutan masukan.
create or replace function public.bil_verify(p_uids uuid[], p_cues text[])
returns boolean[]
language plpgsql security definer stable set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_LOGGED_IN'; end if;
  if coalesce(array_length(p_uids, 1), 0) > 8 or coalesce(array_length(p_uids, 1), 0) <> coalesce(array_length(p_cues, 1), 0) then
    raise exception 'INVALID_ITEM';
  end if;
  return array(
    select ( exists (select 1 from public.bil_catalog k where k.kind = 'c' and k.id = t.c and k.price = 0)
          or exists (select 1 from public.bil_items i where i.uid = t.u and i.kind = 'c' and i.item = t.c) )
    from unnest(p_uids, p_cues) with ordinality as t(u, c, n)
    order by t.n
  );
end $$;

revoke all on function public.bil_state()                  from public, anon;
revoke all on function public.bil_buy(text, text)          from public, anon;
revoke all on function public.bil_equip_set(text, text)    from public, anon;
revoke all on function public.bil_verify(uuid[], text[])   from public, anon;
grant execute on function public.bil_state()                to authenticated;
grant execute on function public.bil_buy(text, text)        to authenticated;
grant execute on function public.bil_equip_set(text, text)  to authenticated;
grant execute on function public.bil_verify(uuid[], text[]) to authenticated;

notify pgrst, 'reload schema';
