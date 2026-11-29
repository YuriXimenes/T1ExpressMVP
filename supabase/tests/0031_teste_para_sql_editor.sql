-- TESTE da 0031 para colar no SQL Editor do Supabase. NAO grava nada:
-- roda a migracao + o teste numa transacao e termina com um erro proposital
-- que desfaz tudo. A 0030 precisa estar aplicada.
-- Gerado de migrations/0031_newsletter.sql + tests/0031_newsletter_test.sql.

begin;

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

-- Teste da 0031_newsletter.sql. Roda DEPOIS da migração, na MESMA transação,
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

do $test$
declare
  v_u uuid := gen_random_uuid();
  v_n int;
  v_ok int; v_total int; v_fails text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_u, 't1.teste.' || left(v_u::text, 8) || '@example.com', json_build_object('name', 'Teste news'));

  perform _t_check('versão do banco = 0031', _schema_version() = '0031');

  perform _t_as(null, true);  -- visitante
  perform subscribe_newsletter('  Fulano.Teste31@Example.com ');
  perform _t_as(null);
  perform _t_check('visitante se inscreve (e-mail em minúsculas, sem espaços)',
    exists (select 1 from newsletter_signups where email = 'fulano.teste31@example.com' and user_id is null));

  perform _t_as(null, true);
  perform subscribe_newsletter('fulano.teste31@example.com');
  perform _t_as(null);
  perform _t_check('mesmo e-mail não duplica', (select count(*) = 1 from newsletter_signups where email = 'fulano.teste31@example.com'));

  perform _t_as(null, true);
  perform _t_err('e-mail inválido é recusado', $q$select subscribe_newsletter('sem-arroba')$q$, 'e-mail válido');
  perform _t_err('vazio é recusado', $q$select subscribe_newsletter('')$q$, 'e-mail válido');
  perform subscribe_newsletter('robo31@example.com', 'http://spam');
  perform _t_as(null);
  perform _t_check('armadilha preenchida: não grava', not exists (select 1 from newsletter_signups where email = 'robo31@example.com'));

  perform _t_as(v_u);
  perform subscribe_newsletter('logado31@example.com');
  perform _t_as(null);
  perform _t_check('logado: guarda quem se inscreveu', (select user_id = v_u from newsletter_signups where email = 'logado31@example.com'));

  perform _t_as(v_u);
  select count(*) into v_n from newsletter_signups;
  perform _t_check('cliente comum não lê a lista', v_n = 0);
  perform _t_as(null, true);
  perform _t_err('visitante não lê a tabela', 'select count(*) from newsletter_signups', 'permission denied');

  perform _t_as(null);
  select count(*) filter (where ok), count(*),
         string_agg(case when not ok then '  - ' || name || coalesce(' (' || info || ')', '') end, E'\n' order by n)
    into v_ok, v_total, v_fails from _t_results;
  raise exception E'RESULTADO DO TESTE: % de % checagens OK.%\n(Este erro é proposital: ele desfaz tudo, nada foi gravado no banco.)',
    v_ok, v_total, coalesce(E'\nFalharam:\n' || v_fails, '');
end;
$test$;
