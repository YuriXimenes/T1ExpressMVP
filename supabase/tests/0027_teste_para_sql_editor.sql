-- TESTE da 0027 para colar no SQL Editor do Supabase. NAO grava nada:
-- roda a migracao + o teste numa transacao e termina com um erro proposital
-- que desfaz tudo. A 0026 precisa estar aplicada.
-- Gerado de migrations/0027_store_suggestion_fields.sql + tests/0027_store_suggestion_fields_test.sql.

begin;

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

-- Checagens da 0027 (indicação de loja com campos novos). Roda depois da migração,
-- dentro da mesma transação (ver 0027_teste_para_sql_editor.sql).
do $test$
declare
  v_ok int := 0;
  v_total int := 0;
  v_fails text := '';
  v_before int;
  r record;
begin
  create temp table _t27 (n serial, name text, ok boolean, info text) on commit drop;

  -- 1. versão
  insert into _t27 (name, ok) values ('versão do banco = 0027', _schema_version() = '0027');

  -- 2. chamada antiga (site atual, sem campos novos) continua funcionando
  select count(*) into v_before from store_suggestions;
  set local role anon;
  perform submit_store_suggestion(jsonb_build_object('storeName', 'Loja Teste 27', 'storeAddress', 'Rua X, 1'));
  reset role;
  insert into _t27 (name, ok) values ('chamada antiga grava sem os campos novos',
    (select count(*) from store_suggestions) = v_before + 1
    and exists (select 1 from store_suggestions where store_name = 'Loja Teste 27' and suggester_email is null and store_link is null));

  -- 3. campos novos gravam (e-mail em minúsculas)
  set local role anon;
  perform submit_store_suggestion(jsonb_build_object('storeName', 'Loja Teste 27b', 'storeAddress', 'Rua Y, 2',
    'storeLink', '@lojateste', 'suggesterName', ' Maria ', 'suggesterEmail', 'Maria@Exemplo.com', 'comment', 'oi'));
  reset role;
  select * into r from store_suggestions where store_name = 'Loja Teste 27b';
  insert into _t27 (name, ok, info) values ('campos novos gravados',
    r.store_link = '@lojateste' and r.suggester_name = 'Maria' and r.suggester_email = 'maria@exemplo.com' and r.comment = 'oi',
    row_to_json(r)::text);

  -- 4. honeypot "website" finge sucesso sem gravar
  select count(*) into v_before from store_suggestions;
  set local role anon;
  perform submit_store_suggestion(jsonb_build_object('storeName', 'Robô', 'storeAddress', 'Rua Z', 'website', 'http://spam'));
  reset role;
  insert into _t27 (name, ok) values ('robô (website preenchido) não grava', (select count(*) from store_suggestions) = v_before);

  -- 5. e-mail inválido é recusado
  begin
    set local role anon;
    perform submit_store_suggestion(jsonb_build_object('storeName', 'A', 'storeAddress', 'B', 'suggesterEmail', 'maria@'));
    reset role;
    insert into _t27 (name, ok) values ('e-mail inválido é recusado', false);
  exception when others then
    reset role;
    insert into _t27 (name, ok, info) values ('e-mail inválido é recusado', sqlerrm like '%e-mail válido%', sqlerrm);
  end;

  -- 6. link longo demais é recusado
  begin
    set local role anon;
    perform submit_store_suggestion(jsonb_build_object('storeName', 'A', 'storeAddress', 'B', 'storeLink', repeat('x', 301)));
    reset role;
    insert into _t27 (name, ok) values ('link acima de 300 caracteres é recusado', false);
  exception when others then
    reset role;
    insert into _t27 (name, ok, info) values ('link acima de 300 caracteres é recusado', sqlerrm like '%limite de tamanho%', sqlerrm);
  end;

  -- 7. sem nome da loja é recusado
  begin
    set local role anon;
    perform submit_store_suggestion(jsonb_build_object('storeName', '  ', 'storeAddress', 'B'));
    reset role;
    insert into _t27 (name, ok) values ('nome da loja vazio é recusado', false);
  exception when others then
    reset role;
    insert into _t27 (name, ok, info) values ('nome da loja vazio é recusado', sqlerrm like '%Confira os dados%', sqlerrm);
  end;

  -- 8. limite de 10 por e-mail em 24 h (já há 1 da Maria acima)
  set local role anon;
  for i in 1..9 loop
    perform submit_store_suggestion(jsonb_build_object('storeName', 'L' || i, 'storeAddress', 'R', 'suggesterEmail', 'maria@exemplo.com'));
  end loop;
  reset role;
  begin
    set local role anon;
    perform submit_store_suggestion(jsonb_build_object('storeName', 'L11', 'storeAddress', 'R', 'suggesterEmail', 'maria@exemplo.com'));
    reset role;
    insert into _t27 (name, ok) values ('11ª indicação do mesmo e-mail no dia é recusada', false);
  exception when others then
    reset role;
    insert into _t27 (name, ok, info) values ('11ª indicação do mesmo e-mail no dia é recusada', sqlerrm like '%muitas indicações%', sqlerrm);
  end;

  -- 9. visitante continua sem ler a tabela
  begin
    set local role anon;
    perform 1 from store_suggestions limit 1;
    reset role;
    insert into _t27 (name, ok) values ('visitante não lê as indicações', false);
  exception when others then
    reset role;
    insert into _t27 (name, ok, info) values ('visitante não lê as indicações', true, sqlerrm);
  end;

  select count(*) filter (where ok), count(*),
         string_agg(case when not ok then '  - ' || name || coalesce(' (' || info || ')', '') end, E'\n' order by n)
    into v_ok, v_total, v_fails from _t27;
  raise exception E'RESULTADO DO TESTE: % de % checagens OK.%\n(Este erro é proposital: ele desfaz tudo, nada foi gravado no banco.)',
    v_ok, v_total, coalesce(E'\nFalharam:\n' || v_fails, '');
end;
$test$;
