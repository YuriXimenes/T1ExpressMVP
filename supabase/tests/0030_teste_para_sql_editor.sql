-- TESTE da 0030 para colar no SQL Editor do Supabase. NAO grava nada:
-- roda a migracao + o teste numa transacao e termina com um erro proposital
-- que desfaz tudo. A 0029 precisa estar aplicada.
-- Gerado de migrations/0030_order_ratings.sql + tests/0030_order_ratings_test.sql.

begin;

-- Avaliação do pedido pelo cliente (opcional do layout novo, 2026-11-29).
-- - Depois da retirada (status "completed"), o cliente dá uma nota de 1 a 5 e, se quiser,
--   um comentário (até 500 caracteres). Pode mudar a avaliação depois; fica uma por pedido.
-- - Grava só pela função rate_order (o banco confere dono, status e limites).
-- - O cliente vê só a própria avaliação; a equipe com "Pedidos › Ver" vê todas
--   (admin › Gestão de pedidos › Avaliações).
-- Só acrescenta (tabela e função novas). Precisa da 0029. Ver rollback/0030_down.sql.

create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0030'::text; $$;

create table public.order_ratings (
  order_id uuid primary key references orders(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index order_ratings_created_idx on public.order_ratings (created_at desc);

alter table public.order_ratings enable row level security;

create policy order_ratings_select on public.order_ratings
  for select to authenticated
  using (user_id = auth.uid() or has_perm('pedidos', 'ver'));

revoke all on public.order_ratings from anon, authenticated;
grant select on public.order_ratings to authenticated;

create or replace function public.rate_order(p_order uuid, p_rating int, p_comment text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_status order_status;
  v_comment text := nullif(btrim(coalesce(p_comment, '')), '');
begin
  if v_uid is null then
    raise exception 'Sua sessão expirou. Entre novamente.' using errcode = 'P0001';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Escolha uma nota de 1 a 5.' using errcode = 'P0001';
  end if;
  if v_comment is not null and char_length(v_comment) > 500 then
    raise exception 'O comentário é longo demais (até 500 caracteres).' using errcode = 'P0001';
  end if;

  select status into v_status from orders where id = p_order and user_id = v_uid;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0001';
  end if;
  if v_status <> 'completed' then
    raise exception 'Você poderá avaliar depois de retirar o pedido.' using errcode = 'P0001';
  end if;

  insert into order_ratings (order_id, user_id, rating, comment)
  values (p_order, v_uid, p_rating, v_comment)
  on conflict (order_id) do update
    set rating = excluded.rating, comment = excluded.comment, updated_at = now();
end;
$$;

revoke all on function rate_order(uuid, int, text) from public, anon;
grant execute on function rate_order(uuid, int, text) to authenticated;

-- Teste da 0030_order_ratings.sql. Roda DEPOIS da migração, na MESMA transação,
-- e termina com um erro proposital que desfaz tudo (nada fica gravado).

create table public._t_results (n serial primary key, ok boolean not null, name text not null, info text);
grant all on public._t_results to anon, authenticated;
grant usage on sequence public._t_results_n_seq to anon, authenticated;

create function public._t_check(p_name text, p_ok boolean, p_info text default null)
returns void language sql security definer set search_path = public as $$
  insert into _t_results (ok, name, info) values (coalesce(p_ok, false), p_name, p_info);
$$;

create function public._t_as(p_user uuid, p_anon boolean default false)
returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('t1.actor', '', true);
  perform set_config('t1.reason', '', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', case when p_anon then 'anon' else 'authenticated' end)::text, true);
  if p_anon then
    perform set_config('role', 'anon', true);
  elsif p_user is not null then
    perform set_config('role', 'authenticated', true);
  end if;
end;
$$;

create function public._t_err(p_name text, p_sql text, p_expect text)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    perform _t_check(p_name, false, 'não deu erro');
  exception when others then
    perform _t_check(p_name, position(lower(p_expect) in lower(sqlerrm)) > 0, sqlerrm);
  end;
end;
$$;

create function public._t_order(p_origins text[], p_dest text)
returns uuid language plpgsql as $$
begin
  return create_order(jsonb_build_object(
    'originStoreCodes', to_jsonb(p_origins), 'destinationStoreCode', p_dest,
    'quote', jsonb_build_object('estimatedDaysMin', 2, 'estimatedDaysMax', 4),
    'groups', jsonb_build_array(jsonb_build_object('storeCode', p_origins[1], 'kind', 'cartas-avulsas',
      'cardItems', jsonb_build_array(jsonb_build_object('cardName', 'Carta 30', 'game', 'magic', 'price', 30,
        'priceMode', 'unit', 'quantity', 2))))));
end;
$$;


do $test$
declare
  v_u uuid := gen_random_uuid();   -- cliente
  v_o uuid := gen_random_uuid();   -- outro cliente
  v_dest text; v_orig text;
  o1 uuid; o2 uuid;
  v_n int;
  v_ok int; v_total int; v_fails text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 't1.teste.' || left(u::text, 8) || '@example.com', json_build_object('name', 'Teste ' || left(u::text, 4))
  from unnest(array[v_u, v_o]) u;
  select code into v_dest from stores where is_pickup_point and published is not false order by code limit 1;
  select code into v_orig from stores where code <> v_dest and published is not false order by code limit 1;

  perform _t_check('versão do banco = 0030', _schema_version() = '0030');

  perform _t_as(v_u);
  o1 := _t_order(array[v_orig], v_dest);
  perform pay_order(o1, 'pix');
  perform _t_err('antes de retirar: recusado', format('select rate_order(%L, 5, null)', o1), 'depois de retirar');

  -- pedido retirado
  perform _t_as(null);
  update orders set status = 'completed', completed_at = now() where id = o1;

  perform _t_as(v_u);
  perform _t_err('nota 0 é recusada', format('select rate_order(%L, 0, null)', o1), 'nota de 1 a 5');
  perform _t_err('nota 6 é recusada', format('select rate_order(%L, 6, null)', o1), 'nota de 1 a 5');
  perform _t_err('comentário longo é recusado', format('select rate_order(%L, 4, %L)', o1, repeat('a', 501)), 'longo demais');
  perform _t_as(v_o);
  perform _t_err('outro cliente não avalia', format('select rate_order(%L, 1, null)', o1), 'não encontrado');

  perform _t_as(v_u);
  perform rate_order(o1, 4, '  Chegou certinho  ');
  perform _t_check('avaliação gravada (comentário sem espaços nas pontas)',
    (select rating = 4 and comment = 'Chegou certinho' and user_id = v_u from order_ratings where order_id = o1));
  perform rate_order(o1, 5, '');
  perform _t_check('mudar a avaliação atualiza a mesma linha (comentário vazio vira nulo)',
    (select count(*) = 1 and min(rating) = 5 and bool_and(comment is null) from order_ratings where order_id = o1));
  perform _t_check('cliente vê a própria avaliação', (select count(*) = 1 from order_ratings where order_id = o1));

  perform _t_as(v_o);
  select count(*) into v_n from order_ratings where order_id = o1;
  perform _t_check('outro cliente não vê a avaliação', v_n = 0);
  perform _t_err('cliente não grava direto na tabela',
    format('insert into order_ratings (order_id, user_id, rating) values (%L, %L, 5)', o1, v_o), 'permission denied');

  -- pedido cancelado não é avaliado
  perform _t_as(v_u);
  o2 := _t_order(array[v_orig], v_dest);
  perform _t_as(null);
  update orders set created_at = now() - interval '1 hour' where id = o2;
  perform _t_as(v_u);
  perform customer_cancel_order(o2, 'Teste 0030');
  perform _t_err('pedido cancelado: recusado', format('select rate_order(%L, 3, null)', o2), 'depois de retirar');

  perform _t_as(null);
  perform _t_check('visitante não chama rate_order',
    not has_function_privilege('anon', 'rate_order(uuid, int, text)', 'execute'));
  perform _t_check('apagar o pedido apaga a avaliação (cascade)',
    (select confdeltype = 'c' from pg_constraint where conrelid = 'order_ratings'::regclass and contype = 'f'
       and confrelid = 'orders'::regclass));

  select count(*) filter (where ok), count(*),
         string_agg(case when not ok then '  - ' || name || coalesce(' (' || info || ')', '') end, E'\n' order by n)
    into v_ok, v_total, v_fails from _t_results;
  raise exception E'RESULTADO DO TESTE: % de % checagens OK.%\n(Este erro é proposital: ele desfaz tudo, nada foi gravado no banco.)',
    v_ok, v_total, coalesce(E'\nFalharam:\n' || v_fails, '');
end;
$test$;
