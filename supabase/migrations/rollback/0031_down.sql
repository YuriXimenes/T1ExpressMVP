-- Desfaz a 0031_newsletter.sql. ATENÇÃO: apaga os e-mails inscritos.
create or replace function public._schema_version()
returns text
language sql
immutable
as $$ select '0030'::text; $$;

drop function if exists subscribe_newsletter(text, text);
drop table if exists public.newsletter_signups;
