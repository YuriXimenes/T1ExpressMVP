-- Desfaz a 0028_order_schedule.sql: pay_order volta a gravar "pagamento + dias da cotação".
-- Datas já gravadas ficam como estão.
create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0027'::text; $$;

create or replace function public.pay_order(p_order uuid, p_method payment_method)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order orders%rowtype;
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

  update orders set
    status = 'active',
    paid_at = now(),
    payment_method = p_method,
    delivery_stage = 'aguardando-coleta',
    estimated_pickup_date = now() + make_interval(days => v_order.quote_estimated_days_max)
  where id = p_order;
end;
$$;

revoke all on function pay_order(uuid, payment_method) from public, anon;
grant execute on function pay_order(uuid, payment_method) to authenticated;

drop function if exists _order_schedule(timestamptz);
drop function if exists _is_operating_day(date);
