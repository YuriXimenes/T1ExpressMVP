-- Newsletter do rodapé do layout novo ("Avise-me"), igual ao protótipo híbrido.
-- - Qualquer visitante deixa o e-mail (função subscribe_newsletter); o mesmo e-mail não duplica.
-- - Campo armadilha contra robôs (finge sucesso sem gravar).
-- - A equipe com "Formulários › Ver" vê a lista em admin › Formulários.
-- Só acrescenta (tabela e função novas). Precisa da 0030. Ver rollback/0031_down.sql.

create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0031'::text; $$;

create table public.newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254),
  user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.newsletter_signups enable row level security;
revoke all on public.newsletter_signups from anon, authenticated;
grant select on public.newsletter_signups to authenticated;
create policy "staff read newsletter signups" on public.newsletter_signups for select
  using (has_perm('formularios', 'ver'));

create or replace function public.subscribe_newsletter(p_email text, p_trap text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
begin
  if coalesce(p_trap, '') <> '' then
    return;
  end if;
  if v_email is null or char_length(v_email) > 254
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Digite um e-mail válido.' using errcode = 'P0001';
  end if;
  insert into newsletter_signups (email, user_id) values (v_email, auth.uid())
  on conflict (email) do nothing;
end;
$$;

revoke all on function subscribe_newsletter(text, text) from public;
grant execute on function subscribe_newsletter(text, text) to anon, authenticated;
