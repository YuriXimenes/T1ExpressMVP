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
