-- pgTAP · blog do Sorank: tabelas fechadas, leitura pública por função e escrita só com o segredo. O fluxo inteiro está em web/src/features/blog/webhook.test.tsx.
begin;
select no_plan();
insert into public.blog_estado (chave, valor) values ('segredo_sha256', encode(sha256('segredo-64'::bytea), 'hex'));

set local role anon;
select throws_ok($$select * from public.blog_artigos$$, '42501', null, 'anon não lê a tabela de artigos');
select throws_ok($$select * from public.blog_estado$$, '42501', null, 'anon não lê o estado (hash do segredo, IndexNow)');
select throws_ok($$select public.blog_escrever('errado', 'listar', '{}')$$, 'MM004', null, 'segredo errado não escreve');
select throws_ok($$select public.blog_escrever(null, 'listar', '{}')$$, 'MM004', null, 'sem segredo não escreve');
select throws_ok($$select public.blog_escrever('segredo-64', 'nada', '{}')$$, 'MM005', null, 'ação desconhecida');
select is(public.blog_escrever('segredo-64', 'criar_artigo', '{"artigo":{"sorank_article_id":"a","slug":"fotos","title":"T","meta_description":"","content_html":"<p>x</p>","language":"pt","business_name":"Revela","revision":1,"published_at":"2026-01-01T00:00:00Z"}}') ->> 'slug', 'fotos', 'com o segredo cria');
select is(public.blog_artigo('fotos') ->> 'title', 'T', 'anon lê o artigo pela função');
select is(jsonb_array_length(public.blog_lista()), 1, 'e a lista');
select is(public.blog_artigo('outro'), null, 'slug desconhecido é nulo');
reset role;
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname in ('blog_artigos', 'blog_paginas', 'blog_correcoes', 'blog_entregas', 'blog_estado') and c.relrowsecurity), 5, 'RLS ligada nas cinco tabelas');
select * from finish();
rollback;
