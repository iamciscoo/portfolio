-- No application role gets access to the owner list or the server key hash.
create schema portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
create table portfolio_private.settings (
  singleton boolean primary key default true check(singleton),
  owner_id uuid not null references auth.users on delete cascade,
  key_hash text not null check(length(key_hash)=64)
);
create table portfolio_private.limits (
  bucket text primary key, expires timestamptz not null, hits integer not null
);
alter table portfolio_private.settings enable row level security;
alter table portfolio_private.limits enable row level security;
create function public.blog_owner() returns boolean language sql stable
security definer set search_path = '' as $$
  select exists (select from portfolio_private.settings where owner_id = auth.uid())
$$;
revoke all on function public.blog_owner() from public, anon;
grant execute on function public.blog_owner() to authenticated;

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check(slug ~ '^[a-z0-9-]{1,120}$'),
  title text not null check(length(title) between 1 and 150),
  body text not null default '' check(length(body)<=60000),
  description text not null default '' check(length(description)<=200),
  category text not null default '' check(length(category)<=45),
  tags text[] not null default '{}' check(cardinality(tags)<=10),
  images jsonb not null default '[]' check(jsonb_array_length(images)<=10),
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  check(published_at is null or length(trim(body))>0 or jsonb_array_length(images)>0)
);
create index blog_feed on public.blog_posts(published_at desc, id desc);
create index blog_gallery on public.blog_posts using gin(images jsonb_path_ops);

create table public.blog_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts on delete cascade,
  name text not null check(length(trim(name)) between 1 and 50),
  message text not null check(length(trim(message)) between 1 and 1500),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index blog_thread on public.blog_comments(post_id, created_at desc);
create table public.blog_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts on delete cascade,
  visitor text not null check(length(visitor)=64),
  kind text not null check(kind in ('like','👏','🔥','💡','😂')),
  created_at timestamptz not null default now(),
  unique(post_id,visitor,kind)
);
alter table public.blog_posts enable row level security;
alter table public.blog_comments enable row level security;
alter table public.blog_reactions enable row level security;
revoke all on public.blog_posts,public.blog_comments,public.blog_reactions from public,anon,authenticated;
grant select on public.blog_posts, public.blog_comments to anon,authenticated;
grant insert,update,delete on public.blog_posts to authenticated;
grant update(approved),delete on public.blog_comments to authenticated;
grant select,delete on public.blog_reactions to authenticated;

create policy blog_live on public.blog_posts for select to anon,authenticated
  using (published_at <= now());
create policy blog_edit on public.blog_posts for all to authenticated
  using ((select public.blog_owner())) with check ((select public.blog_owner()));
create policy blog_discussion on public.blog_comments for select to anon,authenticated
  using (approved and exists(select from public.blog_posts p where p.id=post_id and p.published_at<=now()));
create policy blog_moderate on public.blog_comments for all to authenticated
  using ((select public.blog_owner())) with check ((select public.blog_owner()));
create policy blog_review on public.blog_reactions for all to authenticated
  using ((select public.blog_owner()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-journal','portfolio-journal',false,4194304,array['image/webp']);
create policy blog_media_edit on storage.objects for all to authenticated
  using (bucket_id='portfolio-journal' and (select public.blog_owner()))
  with check (bucket_id='portfolio-journal' and (select public.blog_owner()));
create policy blog_media_read on storage.objects for select to anon,authenticated
  using (bucket_id='portfolio-journal' and exists(
    select from public.blog_posts p where p.published_at<=now()
    and p.images @> jsonb_build_array(jsonb_build_object('path',objects.name))
  ));

-- Aggregate only published content. Never return visitor identifiers to readers.
create function public.blog_counts(ids uuid[], reader text default null)
returns table(post_id uuid, kind text, total bigint, mine boolean)
language sql stable security definer set search_path = '' as $$
  with live as (
    select id from public.blog_posts where id=any(ids[1:50]) and published_at<=now()
  )
  select r.post_id,r.kind,count(*),coalesce(bool_or(r.visitor=reader),false)
    from public.blog_reactions r join live on live.id=r.post_id group by 1,2
  union all
  select c.post_id,'comments',count(*),false from public.blog_comments c
    join live on live.id=c.post_id where c.approved group by 1
$$;
revoke all on function public.blog_counts from public;
grant execute on function public.blog_counts to anon,authenticated;

-- Server-only operations use a separate random capability, never a service role key.
create function public.blog_submit(
  secret text, network text, action text, target uuid default null,
  reader text default null, reaction text default null,
  author text default null, content text default null
) returns text language plpgsql security definer set search_path = '' as $$
declare
  used integer;
  ceiling integer;
begin
  if not exists(select from portfolio_private.settings
    where key_hash=encode(sha256(convert_to(secret,'UTF8')),'hex'))
    or length(network) is distinct from 64 then return 'denied'; end if;
  ceiling := case action when 'login' then 10 when 'comment' then 5
    when 'add' then 90 when 'remove' then 90 else 0 end;
  if ceiling=0 then return 'denied'; end if;
  delete from portfolio_private.limits where expires<=now();
  insert into portfolio_private.limits as l values(action||network,now()+interval '10 minutes',1)
    on conflict(bucket) do update set hits=l.hits+1 returning hits into used;
  if used>ceiling then return 'limited'; end if;
  if action='login' then return 'ok'; end if;
  if not exists(select from public.blog_posts where id=target and published_at<=now())
    then return 'missing'; end if;
  if action='comment' then
    insert into public.blog_comments(post_id,name,message) values(target,author,content);
  elsif action='add' then
    insert into public.blog_reactions(post_id,visitor,kind) values(target,reader,reaction)
    on conflict do nothing;
  else
    delete from public.blog_reactions where post_id=target and visitor=reader and kind=reaction;
  end if;
  return 'ok';
end
$$;
revoke all on function public.blog_submit from public,authenticated;
grant execute on function public.blog_submit to anon;
