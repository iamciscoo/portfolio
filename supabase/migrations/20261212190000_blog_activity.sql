-- Count article visits without retaining IP addresses or cross-page identifiers.
create table portfolio_private.blog_activity (
  visit uuid primary key,
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  opened timestamptz not null default now(),
  kind text not null check (kind in ('view','read','share'))
);
alter table portfolio_private.blog_activity enable row level security;
create index blog_activity_time on portfolio_private.blog_activity(opened);
create index blog_activity_post on portfolio_private.blog_activity(post_id);

create function public.blog_track(secret text, network text, target uuid, event text, token uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare used integer;
begin
  if not exists (select from portfolio_private.settings
    where key_hash=encode(sha256(convert_to(secret,'UTF8')),'hex'))
    or length(network) is distinct from 64 or token is null
    or event not in ('view','read','share')
    or not exists(select from public.blog_posts where id=target and published_at<=now())
  then return false; end if;
  delete from portfolio_private.limits where expires<=now();
  insert into portfolio_private.limits as l values('traffic'||network,now()+interval '10 minutes',1)
    on conflict(bucket) do update set hits=l.hits+1 returning hits into used;
  if used>240 then return false; end if;
  if event='read' then
    update portfolio_private.blog_activity set kind='read'
      where visit=token and post_id=target and kind='view' and opened<=now()-interval '8 seconds';
    return found;
  end if;
  delete from portfolio_private.blog_activity where opened<now()-interval '31 days';
  insert into portfolio_private.blog_activity(visit,post_id,kind) values(token,target,event)
    on conflict(visit) do nothing;
  return found;
end $$;
revoke all on function public.blog_track from public, authenticated;
grant execute on function public.blog_track to anon;

create function public.blog_insights(ids uuid[], days integer default 30)
returns jsonb language sql stable security definer set search_path='' as $$
  with daily as (
    select post_id, (opened at time zone 'UTC')::date as day,
      count(*) filter(where kind<>'share') as views,
      count(*) filter(where kind='read') as reads,
      count(*) filter(where kind='share') as shares
    from portfolio_private.blog_activity
    where opened>=(((now() at time zone 'UTC')::date - (days-1))::timestamp at time zone 'UTC')
    group by 1,2
  ), totals as (
    select post_id, sum(views) as views,sum(reads) as reads,sum(shares) as shares
    from daily group by 1
  )
  select case when (select public.blog_owner()) and days in (7,30) then
    jsonb_build_object(
      'views',coalesce(sum(views),0),'reads',coalesce(sum(reads),0),'shares',coalesce(sum(shares),0),
      'posts',coalesce(jsonb_object_agg(post_id, to_jsonb(totals)) filter(where post_id=any(ids[1:20])),'{}'),
      'daily',(select coalesce(jsonb_object_agg(day,n),'{}') from (select day,sum(views) n from daily group by day) d),
      'top',(select title from totals join public.blog_posts p on p.id=post_id
        where views>0 order by views desc,reads desc,p.id limit 1)
    ) end from totals
$$;
revoke all on function public.blog_insights from public, anon;
grant execute on function public.blog_insights to authenticated;
