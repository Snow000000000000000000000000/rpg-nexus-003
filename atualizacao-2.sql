-- RPG Nexus — atualização 2: perfil, permissões, chat e notas de jogo.
-- Supabase → SQL Editor → cole tudo → Run. Não apaga dados. Pode rodar mais de uma vez.

-- Perfil
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add column if not exists avatar text not null default '';
alter table public.profiles drop constraint if exists nexus_profile_size;
alter table public.profiles add constraint nexus_profile_size check (char_length(username) <= 60 and char_length(bio) <= 500 and char_length(avatar) <= 80000) not valid;
drop policy if exists p_ins on public.profiles;
create policy p_ins on public.profiles for insert to authenticated with check (id = auth.uid());

drop function if exists public.campaign_profiles(uuid);
create function public.campaign_profiles(cid uuid)
returns table(user_id uuid, username text, bio text, avatar text)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.username, p.bio, p.avatar from campaign_members m join profiles p on p.id = m.user_id
  where m.campaign_id = cid and public.is_member(cid)
$$;

-- Permissões das abas: o mestre sempre pode tudo
alter table public.campaigns add column if not exists perms jsonb not null default '{}'::jsonb;
create or replace function public.can_see(cid uuid, tab text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_master(cid) or (public.is_member(cid) and coalesce(
    (select coalesce((perms->'users'->(auth.uid()::text)->>tab)::boolean, (perms->'default'->>tab)::boolean)
       from campaigns where id = cid), true))
$$;

drop policy if exists a_sel on public.campaign_assets;
create policy a_sel on public.campaign_assets for select to authenticated using (
  public.can_see(campaign_id, kind) and (created_by = auth.uid()
    or (visible and kind not in ('note','pnote'))
    or (public.is_master(campaign_id) and kind <> 'note')));
drop policy if exists a_ins on public.campaign_assets;
create policy a_ins on public.campaign_assets for insert to authenticated with check (
  created_by = auth.uid() and public.can_see(campaign_id, kind) and (kind in ('note','pnote') or public.is_master(campaign_id)));
drop policy if exists a_upd on public.campaign_assets;
create policy a_upd on public.campaign_assets for update to authenticated
  using (public.can_see(campaign_id, kind) and ((kind in ('note','pnote') and created_by = auth.uid()) or (kind not in ('note','pnote') and public.is_master(campaign_id))))
  with check (public.can_see(campaign_id, kind) and ((kind in ('note','pnote') and created_by = auth.uid()) or (kind not in ('note','pnote') and public.is_master(campaign_id))));
drop policy if exists a_del on public.campaign_assets;
create policy a_del on public.campaign_assets for delete to authenticated
  using (public.can_see(campaign_id, kind) and ((kind in ('note','pnote') and created_by = auth.uid()) or (kind not in ('note','pnote') and public.is_master(campaign_id))));

drop policy if exists s_sel on public.campaign_state;
create policy s_sel on public.campaign_state for select to authenticated
  using (public.can_see(campaign_id, 'table') or public.can_see(campaign_id, 'scene'));
drop policy if exists r_sel on public.campaign_rolls;
create policy r_sel on public.campaign_rolls for select to authenticated using (
  public.is_member(campaign_id) and (user_id = auth.uid() or public.is_master(campaign_id)
    or (not secret and (public.can_see(campaign_id, 'rolls') or public.can_see(campaign_id, 'table')))));

-- Chat da campanha
create table if not exists public.campaign_messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  character_id uuid references public.characters(id) on delete set null,
  character_name text not null default '',
  nick text not null default '',
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists nexus_messages_ix on public.campaign_messages(campaign_id, created_at);
-- o banco preenche o nick e confere o personagem, para ninguém falar como outra pessoa
create or replace function public.nexus_message_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
    new.created_at := now();
    new.nick := coalesce((select username from profiles where id = auth.uid()), 'Jogador');
    if public.is_master(new.campaign_id) then
      new.character_name := coalesce(nullif(left(trim(new.character_name), 60), ''), 'Mestre');
    else
      if not exists(select 1 from characters c where c.id = new.character_id and c.owner_id = auth.uid() and c.campaign_id = new.campaign_id) then
        new.character_id := null;
      end if;
      new.character_name := coalesce((select name from characters where id = new.character_id), '');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists nexus_on_message on public.campaign_messages;
create trigger nexus_on_message before insert on public.campaign_messages for each row execute function public.nexus_message_name();
alter table public.campaign_messages enable row level security;
drop policy if exists msg_sel on public.campaign_messages;
create policy msg_sel on public.campaign_messages for select to authenticated using (public.can_see(campaign_id, 'chat'));
drop policy if exists msg_ins on public.campaign_messages;
create policy msg_ins on public.campaign_messages for insert to authenticated with check (user_id = auth.uid() and public.can_see(campaign_id, 'chat'));
drop policy if exists msg_del on public.campaign_messages;
create policy msg_del on public.campaign_messages for delete to authenticated using (public.is_master(campaign_id));
grant select, insert, delete on public.campaign_messages to authenticated;
revoke execute on function public.campaign_profiles(uuid), public.can_see(uuid,text) from public, anon;
grant execute on function public.campaign_profiles(uuid), public.can_see(uuid,text) to authenticated;
do $$ begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime') and not exists(
    select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='campaign_messages')
  then alter publication supabase_realtime add table public.campaign_messages; end if;
end $$;

-- Rolagens: o banco define o nome de quem rolou (o mestre pode rolar com o nome de NPCs)
create or replace function public.nexus_roll_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_master(new.campaign_id) then
    if not exists(select 1 from characters c where c.id = new.character_id and c.owner_id = auth.uid() and c.campaign_id = new.campaign_id) then
      new.character_id := null;
    end if;
    new.who := coalesce(
      (select name from characters where id = new.character_id),
      (select username from profiles where id = auth.uid()), 'Jogador');
    new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists nexus_on_roll on public.campaign_rolls;
create trigger nexus_on_roll before insert on public.campaign_rolls for each row execute function public.nexus_roll_name();

notify pgrst, 'reload schema';
select 'Atualização 2 pronta!' as resultado;
