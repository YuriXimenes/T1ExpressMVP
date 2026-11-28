-- Desfaz a 0027_store_suggestion_fields.sql. As indicações já recebidas ficam;
-- só os campos novos (Instagram/site e quem indicou) são apagados.
create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0026'::text; $$;

-- Função volta à versão da 0006.
create or replace function public.submit_store_suggestion(p jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(p ->> 'website', '') <> '' then
    return;
  end if;

  if coalesce(p ->> 'storeName', '') = '' or coalesce(p ->> 'storeAddress', '') = '' then
    raise exception 'Confira os dados do formulário.' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p ->> 'storeName', '')) > 200
     or char_length(coalesce(p ->> 'storeAddress', '')) > 300
     or char_length(coalesce(p ->> 'comment', '')) > 2000 then
    raise exception 'Confira os dados do formulário — algum campo passou do limite de tamanho.' using errcode = 'P0001';
  end if;

  insert into store_suggestions (store_name, store_address, comment)
  values (
    left(btrim(p ->> 'storeName'), 200),
    left(btrim(p ->> 'storeAddress'), 300),
    nullif(left(btrim(coalesce(p ->> 'comment', '')), 2000), '')
  );
end;
$$;

revoke all on function submit_store_suggestion(jsonb) from public, anon, authenticated;
grant execute on function submit_store_suggestion(jsonb) to anon, authenticated;

drop index if exists store_suggestions_suggester_email_created_at_idx;
alter table store_suggestions drop constraint if exists store_suggestions_new_fields_check;
alter table store_suggestions drop column if exists suggester_email;
alter table store_suggestions drop column if exists suggester_name;
alter table store_suggestions drop column if exists store_link;
