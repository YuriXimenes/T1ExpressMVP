-- Indique uma loja (layout novo): Instagram ou site da loja e quem indicou (nome e e-mail).
-- Só acrescenta: colunas opcionais e a mesma função com campos a mais. O site atual
-- continua chamando submit_store_suggestion sem os campos novos e funciona igual.
-- ATENÇÃO: o campo "website" do formulário é a armadilha contra robôs (honeypot) desde
-- a 0006; o Instagram/site da loja usa a chave "storeLink".
-- Precisa da 0026. Ver rollback/0027_down.sql.

create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0027'::text; $$;

alter table store_suggestions add column store_link text;
alter table store_suggestions add column suggester_name text;
alter table store_suggestions add column suggester_email text;
alter table store_suggestions add constraint store_suggestions_new_fields_check check (
  coalesce(char_length(store_link), 0) <= 300
  and coalesce(char_length(suggester_name), 0) <= 120
  and coalesce(char_length(suggester_email), 0) <= 254
);

create index store_suggestions_suggester_email_created_at_idx
  on store_suggestions (suggester_email, created_at) where suggester_email is not null;

create or replace function public.submit_store_suggestion(p jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := nullif(lower(btrim(coalesce(p ->> 'suggesterEmail', ''))), '');
  v_name text := nullif(btrim(coalesce(p ->> 'suggesterName', '')), '');
  v_link text := nullif(btrim(coalesce(p ->> 'storeLink', '')), '');
begin
  -- Honeypot: este formulário não tem campo "website" de verdade, então
  -- preenchido só pode ser um robô. Finge sucesso, sem gravar.
  if coalesce(p ->> 'website', '') <> '' then
    return;
  end if;

  if coalesce(btrim(p ->> 'storeName'), '') = '' or coalesce(btrim(p ->> 'storeAddress'), '') = '' then
    raise exception 'Confira os dados do formulário.' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p ->> 'storeName', '')) > 200
     or char_length(coalesce(p ->> 'storeAddress', '')) > 300
     or char_length(coalesce(p ->> 'comment', '')) > 2000
     or char_length(coalesce(v_link, '')) > 300
     or char_length(coalesce(v_name, '')) > 120
     or char_length(coalesce(v_email, '')) > 254 then
    raise exception 'Confira os dados do formulário — algum campo passou do limite de tamanho.' using errcode = 'P0001';
  end if;
  if v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Informe um e-mail válido.' using errcode = 'P0001';
  end if;
  -- Mesmo e-mail: até 10 indicações a cada 24 horas.
  if v_email is not null and (
    select count(*) from store_suggestions
     where suggester_email = v_email and created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'Você já enviou muitas indicações hoje. Tente de novo amanhã.' using errcode = 'P0001';
  end if;

  insert into store_suggestions (store_name, store_address, comment, store_link, suggester_name, suggester_email)
  values (
    left(btrim(p ->> 'storeName'), 200),
    left(btrim(p ->> 'storeAddress'), 300),
    nullif(left(btrim(coalesce(p ->> 'comment', '')), 2000), ''),
    v_link,
    v_name,
    v_email
  );
end;
$$;

revoke all on function submit_store_suggestion(jsonb) from public, anon, authenticated;
grant execute on function submit_store_suggestion(jsonb) to anon, authenticated;
