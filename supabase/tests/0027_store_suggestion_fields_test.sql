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
