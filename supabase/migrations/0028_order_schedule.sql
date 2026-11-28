-- Data prevista de retirada pela mesma regra da tela (src/lib/operating-calendar.ts):
-- coletas e entregas só às segundas, quartas e sextas (horário de Brasília), sem
-- feriados (_is_holiday, da 0018: nacionais + Rio). Pedido pago a partir das 18h conta
-- como do dia seguinte. Coleta = 1º dia de operação a partir do dia; retirada = o
-- próximo dia de operação depois da coleta.
-- Antes: data do pagamento + quote_estimated_days_max dias corridos.
-- Só muda a data gravada em pay_order (o resto da função é igual ao da 0005).
-- Precisa da 0027. Ver rollback/0028_down.sql.

create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0028'::text; $$;

create or replace function public._is_operating_day(p_day date)
returns boolean
language sql
immutable
as $$
  select extract(isodow from p_day) in (1, 3, 5) and not _is_holiday(p_day);
$$;

-- Coleta e retirada de um pedido feito/pago em p_at.
create or replace function public._order_schedule(p_at timestamptz, out collect_day date, out pickup_day date)
language plpgsql
stable
as $$
declare
  v_local timestamp := p_at at time zone 'America/Sao_Paulo';
  v_day date := v_local::date;
  i int := 0;
begin
  if extract(hour from v_local) >= 18 then
    v_day := v_day + 1;
  end if;
  while not _is_operating_day(v_day) loop
    v_day := v_day + 1;
    i := i + 1;
    if i > 60 then raise exception 'Sem dia de operação nos próximos 60 dias.'; end if;
  end loop;
  collect_day := v_day;
  v_day := v_day + 1;
  i := 0;
  while not _is_operating_day(v_day) loop
    v_day := v_day + 1;
    i := i + 1;
    if i > 60 then raise exception 'Sem dia de operação nos próximos 60 dias.'; end if;
  end loop;
  pickup_day := v_day;
end;
$$;

revoke all on function _is_operating_day(date), _order_schedule(timestamptz) from public, anon, authenticated;

create or replace function public.pay_order(p_order uuid, p_method payment_method)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order orders%rowtype;
  v_pickup date;
begin
  if v_uid is null then
    raise exception 'Sua sessão expirou. Entre novamente.' using errcode = 'P0001';
  end if;
  select * into v_order from orders where id = p_order and user_id = v_uid for update;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0001';
  end if;
  if v_order.status <> 'pending-payment' then
    raise exception 'Esse pedido já foi pago.' using errcode = 'P0001';
  end if;

  select pickup_day into v_pickup from _order_schedule(now());

  update orders set
    status = 'active',
    paid_at = now(),
    payment_method = p_method,
    delivery_stage = 'aguardando-coleta',
    -- meio-dia de Brasília do dia da retirada: a data não "vira" por fuso na tela
    estimated_pickup_date = (v_pickup + time '12:00') at time zone 'America/Sao_Paulo'
  where id = p_order;
end;
$$;

revoke all on function pay_order(uuid, payment_method) from public, anon;
grant execute on function pay_order(uuid, payment_method) to authenticated;
