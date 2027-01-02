-- Ordem Paranormal: deixa o mestre ajustar também a Sanidade.
-- Rode uma vez no Supabase: SQL Editor > New query > colar > Run.
create or replace function public.master_set_vital(cid uuid, field text, value int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if field not in ('vidaAt','pnAt','pvAtual','peAtual','intgAtual','sanAtual') then raise exception 'Campo não permitido.'; end if;
  update characters set updated_at = now(), sheet_data = sheet_data || jsonb_build_object(field, value::text,
           '_mestre', jsonb_build_object('campo', field, 'valor', value::text, 'em', clock_timestamp()::text))
   where id = cid and campaign_id is not null and public.is_master(campaign_id);
  if not found then raise exception 'Sem permissão para alterar esta ficha.'; end if;
end $$;
