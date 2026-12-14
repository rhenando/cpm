-- Run after cms.sql. Drafts and revisions are private; published overrides remain public.
alter table public.page_overrides add column if not exists layout_fields jsonb not null default '{}'::jsonb;

create table if not exists public.page_drafts (
  slug text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.page_revisions (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists page_revisions_slug_created on public.page_revisions(slug, created_at desc);
alter table public.page_drafts enable row level security;
alter table public.page_revisions enable row level security;
grant select, insert, update, delete on public.page_drafts, public.page_revisions to authenticated;
drop policy if exists "Admins manage page drafts" on public.page_drafts;
create policy "Admins manage page drafts" on public.page_drafts for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage page revisions" on public.page_revisions;
create policy "Admins manage page revisions" on public.page_revisions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Keep publish and history changes atomic, including removal of the matching draft.
create or replace function public.publish_website_page(page jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  insert into public.page_revisions(slug, payload)
    select slug, to_jsonb(p) from public.page_overrides p where slug = page->>'slug';
  insert into public.page_overrides(slug, title, description, content, image, layout_fields, updated_at)
    values(page->>'slug', page->>'title', page->>'description', page->>'content', page->>'image', coalesce(page->'layout_fields', '{}'::jsonb), now())
    on conflict(slug) do update set title=excluded.title, description=excluded.description,
      content=excluded.content, image=excluded.image, layout_fields=excluded.layout_fields, updated_at=now();
  delete from public.page_drafts where slug=page->>'slug';
end;
$$;
revoke all on function public.publish_website_page(jsonb) from public;
grant execute on function public.publish_website_page(jsonb) to authenticated;

drop policy if exists "Admins can view media records" on storage.objects;
create policy "Admins can view media records" on storage.objects for select to authenticated
  using (bucket_id='blog-assets' and public.is_admin());
