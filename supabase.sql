-- LinkTTBNO1 database schema
-- Chạy toàn bộ file này trong Supabase > SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.short_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-zA-Z0-9_-]{5,24}$'),
  destination_url text not null check (destination_url ~ '^https?://'),
  clicks bigint not null default 0 check (clicks >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.short_links enable row level security;

drop policy if exists "Users can read own links" on public.short_links;
create policy "Users can read own links"
on public.short_links for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can create own links" on public.short_links;
create policy "Users can create own links"
on public.short_links for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own links" on public.short_links;
create policy "Users can delete own links"
on public.short_links for delete
to authenticated
using (auth.uid() = user_id);

-- Hàm công khai chỉ trả link đích và tăng lượt nhấp.
-- SECURITY DEFINER để khách chưa đăng nhập vẫn mở được link.
create or replace function public.resolve_short_link(p_slug text)
returns table(destination_url text)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.short_links s
     set clicks = s.clicks + 1
   where s.slug = p_slug
     and s.is_active = true
  returning s.destination_url;
end;
$$;

revoke all on function public.resolve_short_link(text) from public;
grant execute on function public.resolve_short_link(text) to anon, authenticated;
