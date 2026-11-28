-- TESTE da 0028 para colar no SQL Editor do Supabase. NAO grava nada:
-- roda a migracao + o teste numa transacao e termina com um erro proposital
-- que desfaz tudo. A 0027 precisa estar aplicada.
-- Gerado de migrations/0028_order_schedule.sql + tests/0028_order_schedule_test.sql.

begin;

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

-- Checagens da 0028 (data prevista seg/qua/sex). Roda depois da migração, na mesma transação.
do $test$
declare
  v_ok int; v_total int; v_fails text;
  r record;
begin
  create temp table _t28 (n serial, name text, ok boolean, info text) on commit drop;
  insert into _t28 (name, ok) values ('versão do banco = 0028', _schema_version() = '0028');

  -- (momento em Brasília, coleta esperada, retirada esperada)
  for r in select * from (values
    ('2026-11-28 10:00', '2026-11-30', '2026-12-02', 'sábado → seg / qua'),
    ('2026-11-30 17:59', '2026-11-30', '2026-12-02', 'segunda antes das 18h → mesma segunda'),
    ('2026-11-30 18:00', '2026-12-02', '2026-12-04', 'segunda às 18h → quarta / sexta'),
    ('2026-11-19 10:00', '2026-11-23', '2026-11-25', 'quinta antes do feriado de 20/11 (sexta) → seg / qua'),
    ('2026-12-23 19:00', '2026-12-28', '2026-12-30', 'quarta 19h com Natal na sexta → seg / qua'),
    ('2027-02-05 12:00', '2027-02-05', '2027-02-10', 'sexta antes do Carnaval → sexta / quarta de cinzas'),
    ('2026-04-17 20:00', '2026-04-20', '2026-04-22', 'sexta 20h → seg / qua (21/04 é terça)')
  ) as v(at_local, c, p, label) loop
    insert into _t28 (name, ok, info)
    select r.label, s.collect_day = r.c::date and s.pickup_day = r.p::date, s.collect_day || ' / ' || s.pickup_day
      from _order_schedule((r.at_local::timestamp) at time zone 'America/Sao_Paulo') s;
  end loop;

  insert into _t28 (name, ok) values ('visitante não chama _order_schedule',
    not has_function_privilege('anon', '_order_schedule(timestamptz)', 'execute'));
  insert into _t28 (name, ok) values ('cliente logado continua podendo pagar (pay_order)',
    has_function_privilege('authenticated', 'pay_order(uuid, payment_method)', 'execute'));

  select count(*) filter (where ok), count(*),
         string_agg(case when not ok then '  - ' || name || coalesce(' (' || info || ')', '') end, E'
' order by n)
    into v_ok, v_total, v_fails from _t28;
  raise exception E'RESULTADO DO TESTE: % de % checagens OK.%
(Este erro é proposital: ele desfaz tudo, nada foi gravado no banco.)',
    v_ok, v_total, coalesce(E'
Falharam:
' || v_fails, '');
end;
$test$;
