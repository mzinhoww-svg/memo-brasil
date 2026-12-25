# Artigos próprios do blog

Fonte dos artigos que a Revela escreve (os do Sorank chegam pelo webhook). Um arquivo por artigo em `artigos/`.

1. Escreva o texto com o cabeçalho `slug`, `titulo`, `desc` (até 160 caracteres), `img` (foto de `/revela/demo` e texto alternativo) e `data`.
2. `python3 docs/blog/gerar.py` gera `artigos.json` e confere tabelas, listas e se um artigo só aponta para outro que já saiu.
3. Insira em `public.blog_artigos`, com `published_at` e `updated_at` iguais à data marcada. Data no futuro fica na fila até a hora (08:00 de Brasília).

Fatos: preços e poses saem de `web/src/features/marketing/pricing.ts`; prazos, de `web/src/lib/legal-text.ts`. As fotos de `/revela/demo` foram geradas por IA: são cena de exemplo, nunca festa de cliente.
