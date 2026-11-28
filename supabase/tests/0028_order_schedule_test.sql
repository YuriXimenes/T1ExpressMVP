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
