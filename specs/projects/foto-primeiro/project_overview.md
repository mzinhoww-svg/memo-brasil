---
status: complete
---

# Foto primeiro, sem repetição

Pedidos do Mazinho, 23/12/2026:

> abra uma thread para avaliarmos alteracoes que usando essa skill plugin melhoraria ou mudaria no projeto, nao publique nada em prod, apenas para visualizarmos

> usando /spec desenhe a implementacao

## O problema

A marca nova já é própria. O que sobra é informação repetida e foto escondida: a Festa mostra a primeira foto a 772 px do topo no celular, o painel do anfitrião não mostra foto nenhuma, e a seção de preços repete em cartões o que a lista já diz. A comparação também achou dois textos errados sobre a revelação.

Antes e depois: https://claude.ai/artifact/WQMvko5P47q69oNQ1ZsMEQ

## Resultado esperado

Quem abre a festa vê foto. Quem abre o painel vê a festa acontecendo. Quem abre o site escolhe a câmera, escreve o nome e leva os dois para a criação. Cada informação aparece uma vez, e nenhum texto promete revelação onde não há.

## Limites

- **Nada vai para produção sem o ok do Mazinho.** Juntar na main publica sozinho nos dois projetos da Vercel.
- Fora do escopo: valores dos planos, textos legais, câmera do convidado além do aviso de permissão, Master.
- O prazo de 30 minutos da oferta de R$ 9,90 depende de decisão dele e mexe no banco. Fica em fase separada, que não trava as outras.
