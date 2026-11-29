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
