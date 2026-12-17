-- NEXT STORE: dados de perfil e endereço do cliente.
-- Execute no SQL Editor do projeto Supabase da NEXT STORE.
alter table public.profiles
  add column if not exists email text not null default '',
  add column if not exists postal_code text not null default '',
  add column if not exists shipping_address text not null default '',
  add column if not exists shipping_number text not null default '',
  add column if not exists shipping_complement text not null default '',
  add column if not exists shipping_city text not null default '',
  add column if not exists shipping_state text not null default '';

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
 insert into public.profiles (id, full_name, phone, email)
 values (
   new.id,
   coalesce(new.raw_user_meta_data->>'full_name',''),
   coalesce(new.raw_user_meta_data->>'phone',''),
   coalesce(new.email,'')
 )
 on conflict (id) do update set
   email = excluded.email,
   full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end,
   phone = case when public.profiles.phone = '' then excluded.phone else public.profiles.phone end;
 return new;
end;
$$;

-- O cliente só pode consultar e atualizar o próprio perfil.
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
 for select to authenticated using (id = auth.uid() or public.is_store_admin());
drop policy if exists "profiles update own contact" on public.profiles;
create policy "profiles update own contact" on public.profiles
 for update to authenticated using (id = auth.uid())
 with check (id = auth.uid() and role = 'customer');
