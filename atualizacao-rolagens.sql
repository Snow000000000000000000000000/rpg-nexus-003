-- Rode UMA vez no Supabase: SQL Editor → cole tudo → Run. Não apaga nada.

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

select 'Rolagens protegidas!' as resultado;

-- Para trocar a senha de um amigo que entrou por NOME DE USUÁRIO e esqueceu a senha:
-- tire os dois traços do começo da linha abaixo, troque nome e senha e rode só essa linha.
-- update auth.users set encrypted_password = extensions.crypt('NovaSenha123', extensions.gen_salt('bf')) where email = 'nomedousuario@users.rpgnexus.app';
