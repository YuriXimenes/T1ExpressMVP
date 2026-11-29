-- Desfaz a 0030_order_ratings.sql. ATENÇÃO: apaga as avaliações já feitas.
create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0029'::text; $$;

drop function if exists rate_order(uuid, int, text);
drop table if exists public.order_ratings;
