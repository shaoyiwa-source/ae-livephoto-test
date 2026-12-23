create table if not exists public.shoot_briefs(
  id text primary key, key_hash text not null, kind text, name text, email text,
  data jsonb not null default '{}'::jsonb, tpl text, status text not null default 'draft',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), sent_at timestamptz);
alter table public.shoot_briefs enable row level security;
revoke all on public.shoot_briefs from anon, authenticated;

create or replace function public.shoot_brief_new(p_key text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare h text; tries int := 0;
begin
  if length(coalesce(p_key,''))<16 then return jsonb_build_object('ok',false,'err','key'); end if;
  if (select count(*) from shoot_briefs where created_at>now()-interval '1 hour')>=300 then return jsonb_build_object('ok',false,'err','busy'); end if;
  loop
    h := lower(substr(regexp_replace(encode(gen_random_bytes(12),'base64'),'[^A-Za-z0-9]','','g'),1,10));
    exit when length(h)=10 and not exists(select 1 from shoot_briefs where id=h);
    tries := tries+1; if tries>20 then return jsonb_build_object('ok',false,'err','retry'); end if;
  end loop;
  insert into shoot_briefs(id,key_hash) values(h,encode(digest(p_key,'sha256'),'hex'));
  return jsonb_build_object('ok',true,'id',h);
end $$;

create or replace function public.shoot_brief_save(p_id text, p_key text, p_data jsonb, p_tpl text, p_send boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare b shoot_briefs;
begin
  select * into b from shoot_briefs where id=lower(coalesce(p_id,''));
  if b.id is null or b.key_hash<>encode(digest(coalesce(p_key,''),'sha256'),'hex') then return jsonb_build_object('ok',false,'err','auth'); end if;
  if length(coalesce(p_data::text,''))>400000 or length(coalesce(p_tpl,''))>200000 then return jsonb_build_object('ok',false,'err','big'); end if;
  update shoot_briefs set data=coalesce(p_data,'{}'::jsonb), tpl=p_tpl, kind=left(p_data->>'type',20),
    name=left(p_data#>>'{brand,name}',80), email=left(lower(p_data#>>'{contact,email}'),120),
    status=case when p_send then 'sent' else status end,
    sent_at=case when p_send and sent_at is null then now() else sent_at end, updated_at=now()
  where id=b.id;
  return jsonb_build_object('ok',true,'id',b.id);
end $$;

create or replace function public.shoot_brief_get(p_id text, p_key text)
returns jsonb language plpgsql stable security definer set search_path to 'public','extensions' as $$
declare b shoot_briefs;
begin
  select * into b from shoot_briefs where id=lower(coalesce(p_id,''));
  if b.id is null or b.key_hash<>encode(digest(coalesce(p_key,''),'sha256'),'hex') then return jsonb_build_object('ok',false,'err','auth'); end if;
  return jsonb_build_object('ok',true,'id',b.id,'data',b.data,'tpl',b.tpl,'status',b.status,'sent_at',b.sent_at);
end $$;

create or replace function public.shoot_brief_can_upload(folder text)
returns boolean language sql stable security definer set search_path to 'public','storage' as $$
  select coalesce(folder,'') ~ '^b-[a-z0-9]{10}$'
    and exists(select 1 from public.shoot_briefs where id=substr(folder,3) and created_at>now()-interval '60 days')
    and (select count(*) from storage.objects o where o.bucket_id='shoot' and o.name like folder||'/%')<200;
$$;

revoke all on function public.shoot_brief_new(text) from public;
revoke all on function public.shoot_brief_save(text,text,jsonb,text,boolean) from public;
revoke all on function public.shoot_brief_get(text,text) from public;
revoke all on function public.shoot_brief_can_upload(text) from public;
grant execute on function public.shoot_brief_new(text) to anon, authenticated;
grant execute on function public.shoot_brief_save(text,text,jsonb,text,boolean) to anon, authenticated;
grant execute on function public.shoot_brief_get(text,text) to anon, authenticated;
grant execute on function public.shoot_brief_can_upload(text) to anon, authenticated;

drop policy if exists shoot_brief_upload on storage.objects;
create policy shoot_brief_upload on storage.objects for insert to anon
  with check (bucket_id='shoot' and public.shoot_brief_can_upload((storage.foldername(name))[1]));
