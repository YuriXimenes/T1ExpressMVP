-- TESTE da 0029 para colar no SQL Editor do Supabase. NAO grava nada:
-- roda a migracao + o teste numa transacao e termina com um erro proposital
-- que desfaz tudo. A 0028 precisa estar aplicada.
-- Gerado de migrations/0029_customer_cancel.sql + tests/0029_customer_cancel_test.sql.

begin;

-- O cliente cancela o próprio pedido (Fase 5 do layout novo).
-- Regra (decidida em 2026-11-28): só enquanto a T1 não saiu para coletar, ou seja,
-- "Aguardando pagamento" ou "Aguardando coleta". Depois disso, só pelo suporte.
-- - Motivo obrigatório (vai para a linha do tempo pelo gatilho da 0014, como "cliente").
-- - Crédito usado volta pelo gatilho que já existe (_orders_credit_refund, 0023).
-- - Pedido já pago: cria um reembolso "a pagar" (customer_refunds) com o valor pago
--   (frete + cobranças de loja pagas), que aparece para a equipe em Financeiro › Despesas.
-- Só acrescenta (função nova). Precisa da 0028. Ver rollback/0029_down.sql.

create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0029'::text; $$;

create or replace function public.customer_cancel_order(p_order uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order orders%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_paid numeric(10,2);
begin
  if v_uid is null then
    raise exception 'Sua sessão expirou. Entre novamente.' using errcode = 'P0001';
  end if;
  if v_reason is null or char_length(v_reason) < 3 then
    raise exception 'Conte o motivo do cancelamento.' using errcode = 'P0001';
  end if;
  if char_length(v_reason) > 500 then
    raise exception 'O motivo é longo demais (até 500 caracteres).' using errcode = 'P0001';
  end if;

  select * into v_order from orders where id = p_order and user_id = v_uid for update;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0001';
  end if;
  if v_order.status = 'cancelled' then
    raise exception 'Este pedido já está cancelado.' using errcode = 'P0001';
  end if;
  if not (v_order.status = 'pending-payment'
          or (v_order.status = 'active' and v_order.delivery_stage = 'aguardando-coleta')) then
    raise exception 'A T1 já saiu para coletar este pedido: ele não pode mais ser cancelado por aqui. Fale com a gente em "Precisa de ajuda?".'
      using errcode = 'P0001';
  end if;

  perform set_config('t1.actor', '', true);
  perform set_config('t1.reason', v_reason, true);
  update orders set status = 'cancelled', cancel_reason = 'Cancelado pelo cliente: ' || v_reason
   where id = p_order;

  if v_order.paid_at is not null then
    select coalesce(v_order.amount_due_brl, 0)
         + coalesce((select sum(amount_brl) from store_charges where order_id = p_order and status = 'paid'), 0)
      into v_paid;
    if v_paid > 0 then
      insert into customer_refunds (order_id, user_id, amount_brl, note)
      values (p_order, v_uid, v_paid,
              left('Pedido #' || upper(left(p_order::text, 8)) || ' cancelado pelo cliente: devolver o pagamento.', 500));
    end if;
  end if;
end;
$$;

revoke all on function customer_cancel_order(uuid, text) from public, anon;
grant execute on function customer_cancel_order(uuid, text) to authenticated;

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
