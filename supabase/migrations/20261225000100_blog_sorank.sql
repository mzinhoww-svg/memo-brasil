-- Blog do site (/blog) e correções de auditoria, recebidos do Sorank por webhook (contrato versão 2).
-- ADITIVA. O site não tem chave de servidor: grava por `blog_escrever`, que confere o SHA-256 do segredo do webhook
-- (blog_estado, chave 'segredo_sha256', posto à mão em produção). Sem ele, nada grava. A leitura pública é por funções próprias.
--  - blog_artigos: `sorank_article_id` é a única chave de busca; `published_at` e `slug` nunca mudam depois de criados;
--  - blog_paginas: correções das páginas fixas do site (/, /precos, /ajuda...);
--  - blog_correcoes: uma linha por correção, com o que valia antes, para desfazer;
--  - blog_entregas: Idempotency-Key aplicada, com a resposta 2xx, ou ainda em processamento.
-- `versao` é a trava otimista: quem grava diz qual versão leu. Erros: MM004 forbidden · MM005 invalid.

create table public.blog_artigos (
  sorank_article_id text primary key check (char_length(sorank_article_id) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  meta_description text not null default '',
  content_html text not null,
  featured_image_url text,
  featured_image_alt text,
  language text not null default 'pt-BR',
  business_name text not null default 'Revela',
  revision integer not null default 0,
  correcoes jsonb not null default '{}', -- vencem os valores acima, que ficam intactos
  versao integer not null default 1,
  published_at timestamptz not null,
  updated_at timestamptz not null,
  check (updated_at >= published_at)
);
create index blog_artigos_publicacao on public.blog_artigos (published_at desc);

create table public.blog_paginas (
  caminho text primary key check (caminho ~ '^/[a-z0-9/-]*$'),
  correcoes jsonb not null default '{}',
  versao integer not null default 1,
  updated_at timestamptz not null
);

create table public.blog_correcoes (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('artigo', 'pagina')),
  alvo text not null,
  mudancas jsonb not null,
  anterior jsonb not null,
  anterior_em timestamptz,
  criado_em timestamptz not null,
  desfeito_em timestamptz
);
create index blog_correcoes_alvo on public.blog_correcoes (tipo, alvo, id);

create table public.blog_entregas (
  chave text primary key,
  evento text not null,
  alvo text,
  iniciada_em timestamptz not null,
  status integer check (status between 200 and 299),
  resposta jsonb
);

create table public.blog_estado (
  chave text primary key,
  valor text not null,
  atualizado_em timestamptz not null default now()
);

alter table public.blog_artigos enable row level security;
alter table public.blog_paginas enable row level security;
alter table public.blog_correcoes enable row level security;
alter table public.blog_entregas enable row level security;
alter table public.blog_estado enable row level security; -- nenhuma policy: só as funções abaixo (definer) leem e gravam
revoke all on public.blog_artigos, public.blog_paginas, public.blog_correcoes, public.blog_entregas, public.blog_estado from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------- leitura pública
create function public.blog_artigo(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(a) from public.blog_artigos a where a.slug = p_slug
$$;

create function public.blog_lista() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(a) - 'content_html' - 'correcoes' || jsonb_build_object('correcoes', a.correcoes - 'content' - 'json_ld')
    order by a.published_at desc, a.slug), '[]') from public.blog_artigos a
$$;

create function public.blog_pagina(p_caminho text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.correcoes from public.blog_paginas p where p.caminho = p_caminho), '{}')
$$;

-- Diz só se a chave perguntada é a em uso; nunca qual é.
create function public.blog_indexnow(p_chave text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blog_estado e where e.chave = 'indexnow' and e.valor = p_chave)
$$;

-- ---------------------------------------------------------------- escrita (só com o segredo do webhook)
create function public.blog_escrever(p_segredo text, p_acao text, p jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  agora timestamptz := coalesce((p ->> 'agora')::timestamptz, now());
  a public.blog_artigos;
  g public.blog_paginas;
  c public.blog_correcoes;
  e public.blog_entregas;
  base text;
  livre text;
  n int := 1;
  novo_id bigint;
begin
  if not exists (select 1 from public.blog_estado s where s.chave = 'segredo_sha256'
      and s.valor = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex')) then
    raise exception 'forbidden' using errcode = 'MM004';
  end if;
  perform pg_advisory_xact_lock(7030063); -- uma gravação por vez em todo o blog

  if p_acao = 'reservar' then
    insert into public.blog_entregas (chave, evento, iniciada_em) values (p ->> 'chave', p ->> 'evento', agora) on conflict do nothing;
    if found then return jsonb_build_object('estado', 'nova'); end if;
    select * into e from public.blog_entregas x where x.chave = p ->> 'chave';
    if e.status is not null then return jsonb_build_object('estado', 'pronta', 'status', e.status, 'resposta', e.resposta); end if;
    -- o Sorank desiste em 30 s: entrega presa há mais de 60 s morreu no meio
    if e.iniciada_em < agora - interval '60 seconds' then
      update public.blog_entregas x set iniciada_em = agora where x.chave = e.chave;
      return jsonb_build_object('estado', 'nova');
    end if;
    return jsonb_build_object('estado', 'ocupada');

  elsif p_acao = 'concluir' then
    update public.blog_entregas x set status = (p ->> 'status')::int, resposta = p -> 'resposta', alvo = p ->> 'alvo' where x.chave = p ->> 'chave';
    return 'true';

  elsif p_acao = 'soltar' then
    delete from public.blog_entregas x where x.chave = p ->> 'chave' and x.status is null;
    return 'true';

  elsif p_acao = 'indexnow' then
    insert into public.blog_estado (chave, valor, atualizado_em) values ('indexnow', p ->> 'valor', agora)
      on conflict (chave) do update set valor = excluded.valor, atualizado_em = excluded.atualizado_em;
    return 'true';

  elsif p_acao = 'ler_artigo' then
    return (select to_jsonb(x) from public.blog_artigos x where x.sorank_article_id = p ->> 'id');

  elsif p_acao = 'ler_artigo_por_slug' then
    return (select to_jsonb(x) from public.blog_artigos x where x.slug = p ->> 'slug');

  elsif p_acao = 'ler_pagina' then
    return (select to_jsonb(x) from public.blog_paginas x where x.caminho = p ->> 'caminho');

  elsif p_acao = 'criar_artigo' then
    a := jsonb_populate_record(null::public.blog_artigos, p -> 'artigo');
    if exists (select 1 from public.blog_artigos x where x.sorank_article_id = a.sorank_article_id) then return null; end if;
    base := a.slug; livre := base;
    while exists (select 1 from public.blog_artigos x where x.slug = livre) loop n := n + 1; livre := base || '-' || n; end loop;
    insert into public.blog_artigos (sorank_article_id, slug, title, meta_description, content_html, featured_image_url, featured_image_alt,
        language, business_name, revision, published_at, updated_at)
      values (a.sorank_article_id, livre, a.title, a.meta_description, a.content_html, a.featured_image_url, a.featured_image_alt,
        a.language, a.business_name, a.revision, a.published_at, a.published_at) returning * into a;
    return to_jsonb(a);

  elsif p_acao = 'trocar_artigo' then -- null = outra gravação passou na frente
    a := jsonb_populate_record(null::public.blog_artigos, p -> 'artigo');
    update public.blog_artigos x set title = a.title, meta_description = a.meta_description, content_html = a.content_html,
        featured_image_url = a.featured_image_url, featured_image_alt = a.featured_image_alt, language = a.language,
        business_name = a.business_name, revision = a.revision, correcoes = a.correcoes, updated_at = a.updated_at, versao = x.versao + 1
      where x.sorank_article_id = a.sorank_article_id and x.versao = a.versao returning * into a;
    return case when found then to_jsonb(a) end;

  elsif p_acao = 'corrigir' then -- null = outra gravação passou na frente
    if p ->> 'tipo' = 'artigo' then
      select * into a from public.blog_artigos x where x.sorank_article_id = p ->> 'alvo' and x.versao = (p ->> 'versao')::int;
      if not found then return null; end if;
      insert into public.blog_correcoes (tipo, alvo, mudancas, anterior, anterior_em, criado_em)
        values ('artigo', a.sorank_article_id, p -> 'mudancas', a.correcoes, a.updated_at, agora) returning id into novo_id;
      update public.blog_artigos x set correcoes = p -> 'correcoes', updated_at = greatest(agora, x.published_at), versao = x.versao + 1
        where x.sorank_article_id = a.sorank_article_id returning * into a;
      return jsonb_build_object('registro', novo_id, 'linha', to_jsonb(a));
    elsif p ->> 'tipo' = 'pagina' then
      insert into public.blog_paginas (caminho, versao, updated_at) values (p ->> 'alvo', 0, agora) on conflict do nothing;
      select * into g from public.blog_paginas x where x.caminho = p ->> 'alvo' and x.versao = (p ->> 'versao')::int;
      if not found then return null; end if;
      insert into public.blog_correcoes (tipo, alvo, mudancas, anterior, anterior_em, criado_em)
        values ('pagina', g.caminho, p -> 'mudancas', g.correcoes, g.updated_at, agora) returning id into novo_id;
      update public.blog_paginas x set correcoes = p -> 'correcoes', updated_at = agora, versao = x.versao + 1 where x.caminho = g.caminho returning * into g;
      return jsonb_build_object('registro', novo_id, 'linha', to_jsonb(g));
    end if;

  elsif p_acao in ('descartar', 'desfazer') then
    -- descartar: a correção não apareceu no ar, volta tudo como se não tivesse vindo. desfazer: pedido do dono; as seguintes, feitas por cima, saem junto.
    select * into c from public.blog_correcoes x where x.id = (p ->> 'id')::bigint and x.desfeito_em is null;
    if not found then return null; end if;
    if c.tipo = 'artigo' then
      update public.blog_artigos x set correcoes = c.anterior, versao = x.versao + 1,
        updated_at = case when p_acao = 'descartar' then c.anterior_em else greatest(agora, x.published_at) end where x.sorank_article_id = c.alvo;
    else
      update public.blog_paginas x set correcoes = c.anterior, versao = x.versao + 1, updated_at = case when p_acao = 'descartar' then c.anterior_em else agora end where x.caminho = c.alvo;
    end if;
    if p_acao = 'descartar' then delete from public.blog_correcoes x where x.id = c.id;
    else
      update public.blog_correcoes x set desfeito_em = agora where x.tipo = c.tipo and x.alvo = c.alvo and x.id >= c.id and x.desfeito_em is null;
      delete from public.blog_entregas x where x.alvo = c.alvo and x.evento = 'article.audit_fix';
    end if;
    return jsonb_build_object('tipo', c.tipo, 'alvo', c.alvo);

  elsif p_acao = 'excluir_artigo' then
    delete from public.blog_artigos x where x.sorank_article_id = p ->> 'id' returning x.slug into livre;
    if livre is null then return null; end if;
    delete from public.blog_correcoes x where x.tipo = 'artigo' and x.alvo = p ->> 'id';
    delete from public.blog_entregas x where x.alvo = p ->> 'id';
    return to_jsonb(livre);

  elsif p_acao = 'listar' then
    return jsonb_build_object(
      'artigos', (select coalesce(jsonb_agg(to_jsonb(x) - 'content_html' order by x.published_at desc), '[]') from public.blog_artigos x),
      'paginas', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.blog_paginas x where x.correcoes <> '{}'),
      'correcoes', (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]') from (select * from public.blog_correcoes order by id desc limit 200) x));
  end if;
  raise exception 'invalid' using errcode = 'MM005';
end $$;

revoke all on function public.blog_artigo(text), public.blog_lista(), public.blog_pagina(text), public.blog_indexnow(text), public.blog_escrever(text, text, jsonb) from public, service_role;
grant execute on function public.blog_artigo(text), public.blog_lista(), public.blog_pagina(text), public.blog_indexnow(text), public.blog_escrever(text, text, jsonb) to anon, authenticated;
