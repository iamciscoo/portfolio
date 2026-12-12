-- Comment hearts. The app reads blog_comments.likes and hides the heart when
-- the column is missing, so this migration can be applied at any time.
alter table public.blog_comments
  add column if not exists likes integer not null default 0 check (likes >= 0);

create or replace function public.blog_comment_heart(
  secret text, network text, comment uuid
) returns text language plpgsql security definer set search_path = '' as $$
declare
  used integer;
begin
  if not exists(select from portfolio_private.settings
    where key_hash=encode(sha256(convert_to(secret,'UTF8')),'hex'))
    or length(network) is distinct from 64 then return 'denied'; end if;
  delete from portfolio_private.limits where expires<=now();
  insert into portfolio_private.limits as l values('heart'||network,now()+interval '10 minutes',1)
    on conflict(bucket) do update set hits=l.hits+1 returning hits into used;
  if used>90 then return 'limited'; end if;
  -- shortcut: one counter, no per-visitor identity; upgrade to a visitor table if hearts are gamed
  update public.blog_comments c set likes=c.likes+1
    where c.id=comment and c.approved
    and exists(select from public.blog_posts p
      where p.id=c.post_id and p.published_at<=now());
  if not found then return 'missing'; end if;
  return 'ok';
end $$;
revoke all on function public.blog_comment_heart from public, authenticated;
grant execute on function public.blog_comment_heart to anon;
