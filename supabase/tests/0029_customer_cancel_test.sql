-- Teste da 0029_customer_cancel.sql. Roda DEPOIS da migração, na MESMA transação,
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
      'cardItems', jsonb_build_array(jsonb_build_object('cardName', 'Carta 29', 'game', 'magic', 'price', 30,
        'priceMode', 'unit', 'quantity', 2))))));
end;
$$;


do $test$
declare
  v_u uuid := gen_random_uuid();   -- cliente
  v_o uuid := gen_random_uuid();   -- outro cliente
  v_dest text; v_orig text;
  o1 uuid; o2 uuid; o3 uuid; o4 uuid;
  v_ok int; v_total int; v_fails text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 't1.teste.' || left(u::text, 8) || '@example.com', json_build_object('name', 'Teste ' || left(u::text, 4))
  from unnest(array[v_u, v_o]) u;
  select code into v_dest from stores where is_pickup_point and published is not false order by code limit 1;
  select code into v_orig from stores where code <> v_dest and published is not false order by code limit 1;

  perform _t_check('versão do banco = 0029', _schema_version() = '0029');

  -- 1. pedido aguardando pagamento: cancela, sem reembolso
  perform _t_as(v_u);
  o1 := _t_order(array[v_orig], v_dest);
  perform _t_err('sem motivo é recusado', format('select customer_cancel_order(%L, %L)', o1, ' '), 'motivo');
  perform _t_as(v_o);
  perform _t_err('outro cliente não cancela', format('select customer_cancel_order(%L, %L)', o1, 'quero cancelar'), 'não encontrado');
  -- pedido criado nesta mesma transação: recua a criação para o gatilho da linha do tempo registrar
  perform _t_as(null);
  update orders set created_at = now() - interval '1 hour' where id = o1;
  perform _t_as(v_u);
  perform customer_cancel_order(o1, 'Comprei errado');
  perform _t_as(null);
  perform _t_check('aguardando pagamento: cancelado com o motivo',
    (select status = 'cancelled' and cancel_reason like 'Cancelado pelo cliente: Comprei errado' from orders where id = o1));
  perform _t_check('linha do tempo registra o cliente',
    exists (select 1 from order_events where order_id = o1 and kind = 'cancelled' and actor_kind = 'customer'));
  perform _t_check('não pago: sem reembolso', not exists (select 1 from customer_refunds where order_id = o1));
  perform _t_as(v_u);
  perform _t_err('cancelar de novo é recusado', format('select customer_cancel_order(%L, %L)', o1, 'de novo'), 'já está cancelado');

  -- 2. pago e aguardando coleta: cancela e gera reembolso a pagar
  o2 := _t_order(array[v_orig], v_dest);
  perform pay_order(o2, 'pix');
  perform customer_cancel_order(o2, 'Não preciso mais');
  perform _t_as(null);
  perform _t_check('pago e aguardando coleta: cancelado',
    (select status = 'cancelled' from orders where id = o2));
  perform _t_check('pago: reembolso a pagar com o valor do frete',
    (select count(*) = 1 and min(status) = 'a_pagar' and min(amount_brl) = (select amount_due_brl from orders where id = o2)
       from customer_refunds where order_id = o2),
    (select string_agg(amount_brl::text || ' ' || status, ', ') from customer_refunds where order_id = o2));

  -- 3. crédito usado volta (gatilho da 0023)
  insert into customer_credits (user_id, amount_brl, kind, note) values (v_u, 50, 'ajuste', 'teste 0029');
  perform _t_as(v_u);
  o3 := create_order(jsonb_build_object(
    'originStoreCodes', to_jsonb(array[v_orig]), 'destinationStoreCode', v_dest, 'useCredit', true,
    'quote', jsonb_build_object('estimatedDaysMin', 2, 'estimatedDaysMax', 4),
    'groups', jsonb_build_array(jsonb_build_object('storeCode', v_orig, 'kind', 'cartas-avulsas',
      'cardItems', jsonb_build_array(jsonb_build_object('cardName', 'Carta 29', 'game', 'magic', 'price', 30,
        'priceMode', 'unit', 'quantity', 1))))));
  perform customer_cancel_order(o3, 'Mudei de ideia');
  perform _t_as(null);
  perform _t_check('crédito usado volta como estorno',
    (select credit_used_brl from orders where id = o3) = 0
    or exists (select 1 from customer_credits where order_id = o3 and kind = 'estorno'),
    (select credit_used_brl::text from orders where id = o3));

  -- 4. depois que a T1 saiu para coletar: não cancela
  perform _t_as(v_u);
  o4 := _t_order(array[v_orig], v_dest);
  perform pay_order(o4, 'pix');
  perform _t_as(null);
  update orders set delivery_stage = 'em-transporte-coleta' where id = o4;
  perform _t_as(v_u);
  perform _t_err('em transporte para coleta: recusado', format('select customer_cancel_order(%L, %L)', o4, 'tarde demais'), 'já saiu para coletar');

  perform _t_as(null);
  perform _t_check('visitante não chama customer_cancel_order',
    not has_function_privilege('anon', 'customer_cancel_order(uuid, text)', 'execute'));

  select count(*) filter (where ok), count(*),
         string_agg(case when not ok then '  - ' || name || coalesce(' (' || info || ')', '') end, E'
' order by n)
    into v_ok, v_total, v_fails from _t_results;
  raise exception E'RESULTADO DO TESTE: % de % checagens OK.%
(Este erro é proposital: ele desfaz tudo, nada foi gravado no banco.)',
    v_ok, v_total, coalesce(E'
Falharam:
' || v_fails, '');
end;
$test$;
