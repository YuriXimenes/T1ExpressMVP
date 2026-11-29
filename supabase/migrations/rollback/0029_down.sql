-- Desfaz a 0029_customer_cancel.sql. Pedidos já cancelados e reembolsos criados ficam.
create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0028'::text; $$;

drop function if exists customer_cancel_order(uuid, text);
