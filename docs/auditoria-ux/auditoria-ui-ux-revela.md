# Auditoria de UI e UX do Revela (repositório memo-brasil): prompt de ida e resposta de saída

Este arquivo junta, para revisão por outra pessoa ou outro assistente:

1. **Prompt de ida**: o pedido original, copiado na íntegra.
2. **Resposta de saída**: o relatório entregue, convertido do artifact HTML para Markdown, com as mesmas seções e imagens.

Contexto útil para quem for auditar:

- Repositório (público): https://github.com/mzinhoww-svg/memo-brasil
- Amostra de código: [PR 61, em rascunho](https://github.com/mzinhoww-svg/memo-brasil/pull/61), branch `claude/project-thread-7g8tkf`. Nada foi para a main nem para produção.
- As imagens estão no próprio repositório, em `docs/auditoria-ux/img/`, com links fixos no commit `fa36889`, então abrem sem login.
- Data da auditoria: 16/12/2026. Base: commit `7510e82` da main.
- O relatório original é um artifact HTML privado; este .md é a mesma versão em texto. Nos cartões de achados, as etiquetas visuais viraram linhas em itálico (por exemplo, *Alta · Comprovado · Corrigido*).

---

## Parte 1 · Prompt de ida (na íntegra)

> Observação: a primeira linha ("abra uma thread para o prompt anexo") foi dirigida ao coordenador do projeto. Além do prompt, o coordenador acrescentou três orientações: responder em português simples; ler antes o DESIGN.md (PR 53) e a ferramenta chicote (PR 55); fazer a amostra numa branch separada, sem merge na main e sem deploy em produção, e publicar o relatório final como artifact.

````text
abra uma thread para o prompt anexo

Use a skill `/apple-design` (a nova skill disponível no ambiente) como referência de qualidade. Analise o repositório real do Memo Brasil:
https://github.com/mzinhoww-svg/memo-brasil
O objetivo é entender o produto por completo, avaliar cada parte de UI e UX, propor melhorias de design e novos fluxos e interações, e criar exemplos visuais com o próprio projeto para eu decidir se seguimos com a direção proposta.
Princípios de trabalho

* Comece pelo código e pelo produto existentes. Não invente páginas, usuários ou funcionalidades sem evidência.
* Use `/apple-design` como referência de princípios e qualidade, adaptando as recomendações à plataforma e à arquitetura encontradas no repositório. Não force padrões exclusivos de apps Apple em uma aplicação web.
* Seja minucioso: quero uma análise de todas as partes relevantes do produto, não só da página inicial ou dos componentes mais visíveis.
* Separe claramente problemas comprovados, hipóteses e recomendações.
* Antes de sugerir novos recursos, entenda os objetivos do produto, os fluxos atuais e os dados que ele realmente usa.
* Preserve o que já funciona e a identidade própria do Memo Brasil. Propostas devem ter motivo claro para a pessoa usuária e para o produto.
* Não afirme ter analisado, executado ou validado algo que não conseguiu acessar ou verificar. Registre limitações e o que ficou pendente.

Etapa 1 — Reconhecimento do repositório
Inspecione o repositório e registre:

* estrutura de pastas e arquivos relevantes;
* tecnologias, arquitetura, rotas, páginas, layouts e componentes;
* funcionalidades existentes e como elas se conectam;
* dados, serviços, integrações, autenticação e armazenamento, quando existirem;
* estilos globais, design tokens, fontes, ícones, imagens e outros assets;
* documentação, instruções do projeto, scripts e comandos disponíveis;
* elementos legados, protótipos, arquivos gerados e dependências externas que não fazem parte da experiência do produto.

Se o repositório não estiver disponível localmente, tente acessá-lo pelo link. Se ainda assim não for possível, explique o bloqueio e não apresente uma auditoria do código como se tivesse ocorrido.
Etapa 2 — Inventário de cobertura
Monte um inventário de todas as áreas relevantes encontradas, incluindo:

* páginas e rotas;
* seções e componentes compartilhados;
* fluxos principais e secundários;
* formulários, menus, diálogos, notificações, filtros, busca e outras interações;
* estados de cada tela: inicial, carregando, vazio, erro, sucesso, validação, desabilitado e demais estados existentes;
* comportamentos em diferentes tamanhos de tela e dispositivos.

Para cada item, indique se foi analisado e como foi verificado. Não use “análise completa” sem demonstrar essa cobertura. Arquivos gerados, dependências externas e conteúdo binário podem ser excluídos, mas devem ser identificados como excluídos, e não confundidos com partes analisadas do produto.
Etapa 3 — Análise detalhada de UI e UX
Analise minimamente cada página, fluxo e interação do inventário. Para cada área, avalie:

* objetivo da tela e tarefa que ajuda a concluir;
* hierarquia visual, composição, tipografia, cores, espaçamento, densidade e consistência;
* clareza dos rótulos, textos, instruções, mensagens e chamadas para ação;
* navegação, orientação, transições e possibilidade de desfazer ou voltar;
* funcionamento e feedback de cada interação;
* estados vazios, falhas, carregamento, confirmação e validação;
* uso com teclado, foco visível, leitores de tela, contraste, legibilidade e áreas de toque;
* responsividade e adequação a dispositivos móveis e telas maiores;
* confiança, compreensão, esforço, pontos de confusão e possíveis barreiras para completar a tarefa;
* desempenho percebido e continuidade entre as etapas do fluxo.

Siga os fluxos de ponta a ponta quando for possível executar o produto. Verifique o que acontece ao clicar, enviar, cancelar, voltar, atualizar e encontrar entradas inválidas. Se uma interação depender de serviço, conta ou dado indisponível, descreva o que pôde ser observado e o que não foi possível validar.
Apresente os problemas por página e fluxo, com evidências e referências a rotas, componentes ou arquivos. Para cada achado, inclua impacto para a pessoa usuária, prioridade e recomendação concreta.
Etapa 4 — Oportunidades de fluxos e interações
Depois de entender o produto atual, proponha oportunidades de evolução:

* novos fluxos que resolvam necessidades reais identificadas no produto;
* simplificações de fluxos existentes;
* interações que tornem ações e resultados mais claros;
* melhorias para primeira utilização, retorno ao produto, descoberta de recursos, prevenção de erros e recuperação de falhas;
* oportunidades de personalização, orientação ou automação, se fizerem sentido para o Memo Brasil.

Para cada proposta, explique:

1. qual necessidade observada ela atende;
2. quem se beneficiaria;
3. como funcionaria, passo a passo;
4. quais páginas, componentes, dados ou integrações exigiria;
5. como tratar cancelamento, erros, estados vazios e acessibilidade;
6. prioridade, esforço aproximado, dependências e riscos;
7. como avaliar se a proposta melhorou a experiência.

Diferencie melhorias de UX necessárias de novos recursos opcionais. Evite acrescentar funcionalidades só para tornar a interface mais sofisticada.
Etapa 5 — Direção de branding e sistema visual
Apresente uma proposta coerente de identidade e experiência para o Memo Brasil, incluindo:

* atributos de marca e personalidade;
* princípios de design que orientem decisões;
* direção visual e verbal;
* paleta de cores com tokens e indicações de uso;
* tipografia, escala e hierarquia;
* ícones, ilustrações, fotografia e uso de assets;
* espaçamento, grid, superfícies, bordas, formas e elevação;
* comportamento de controles, feedback, transições e movimento;
* componentes e variantes recomendados;
* acessibilidade, responsividade e consistência entre páginas.

Explique como os princípios de `/apple-design` foram adaptados à plataforma real do projeto. Evite copiar a identidade ou as telas de produtos Apple. O resultado deve parecer próprio do Memo Brasil e favorecer clareza, consistência e confiança.
Etapa 6 — Plano de evolução até produção
Organize o caminho recomendado em etapas, por exemplo:

* correções críticas de usabilidade e acessibilidade;
* fundação visual e componentes compartilhados;
* melhorias nos fluxos prioritários;
* refinamento de telas e estados;
* preparação e validação para produção.

Para cada etapa, especifique escopo, dependências, critérios de conclusão e como verificar o resultado. Identifique riscos técnicos e pontos que precisam de dados ou decisões de produto. Não declare o produto pronto para produção sem evidências de validação adequadas à plataforma.
Etapa 7 — Exemplos visuais usando o projeto real
Com base na análise e na direção proposta, crie uma amostra visual executável ou navegável dentro do próprio projeto. Escolha páginas e fluxos representativos; use conteúdo, dados, assets e componentes reais sempre que possível.
A amostra deve:

* demonstrar a direção visual aplicada a telas reais do Memo Brasil;
* incluir interações e estados suficientes para avaliar os fluxos propostos;
* funcionar nos tamanhos de tela relevantes;
* preservar as áreas do produto que não forem parte da amostra;
* deixar claro como executar e visualizar o resultado.

Verifique a amostra no navegador ou ambiente adequado, percorra as interações implementadas e corrija defeitos visíveis antes de apresentá-la. Inclua capturas de tela ou outra forma direta de inspecionar as telas.
Entrega final
Apresente os resultados nesta ordem:

1. resumo do produto e da cobertura realizada;
2. inventário de páginas, fluxos e interações, indicando o que foi verificado;
3. achados detalhados e priorizados por área;
4. propostas de novos fluxos e interações;
5. direção de branding e sistema visual;
6. plano de evolução até produção;
7. o que foi implementado na amostra e como visualizar;
8. limitações, pendências e critérios que ainda precisariam ser verificados.

Baseie as conclusões no repositório real. Seja específico o suficiente para que eu possa revisar a análise, avaliar as telas de exemplo e decidir se aprovo a direção para o restante do produto.
````


---

## Parte 2 · Resposta de saída (relatório entregue)

### O Revela já tem cara própria. Falta dizer ao anfitrião em que ponto da festa ele está.

Auditoria de UI e UX do repositório **memo-brasil** (app em `web/`), com amostra da direção rodando no próprio app. A identidade da câmera descartável fica. O que muda é a organização do painel pelas fases do evento, mais um lote de correções de acessibilidade e layout.

- **~150** capturas de telas e rotas em 360, 390 e 1440px

- **17** achados comprovados, 4 hipóteses

- **4** correções já aplicadas na amostra

- **1685** testes unitários passando na branch

![Painel proposto em tela larga: linha da festa com a fase Festa marcada, cartão Próximo passo pedindo para revisar 2 denúncias, número 418 de fotos guardadas em bloco laranja e atalhos agrupados por fase à direita.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/proposta-festa-1440.webp)



#### O que você precisa decidir

**Aprovar ou não a direção "painel por fases".** Ela está rodando com dados reais em `/painel/<id>?direcao=nova` e com exemplos em `/dev/direcao`, no [PR 61 (rascunho)](https://github.com/mzinhoww-svg/memo-brasil/pull/61). Nada foi para a main nem para produção. As 4 correções do PR valem sozinhas e podem entrar mesmo se a direção for recusada.

![Fase Preparar: próximo passo Espalhe o convite, número Faltam 3 dias.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/proposta-preparar-390.webp)

Antes da festa: o número herói vira "faltam 3 dias".

![Fase Festa: próximo passo Revise 2 denúncias, 418 fotos guardadas.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/proposta-festa-390.webp)

Na festa: denúncia vira o próximo passo, em âmbar.

![Fase Laboratório: próximo passo Revise antes de revelar.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/proposta-laboratorio-390.webp)

Laboratório: revisar antes da revelação.

![Fase Revelado: próximo passo Baixe o álbum.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/proposta-revelado-390.webp)

Revelado: baixar o álbum.

#### 1. O produto e o que foi coberto

**O que é.** Revela é uma câmera descartável coletiva para eventos. O anfitrião monta a câmera em 7 passos (embalagem, nome, horário, revelação, filme, quem vê o quê, plano), espalha um QR, e cada convidado fotografa pelo navegador com um número limitado de poses. As fotos ficam "no laboratório" até a hora da revelação; depois viram feed, álbum, retrospectiva e downloads. Um painel Master administra planos, pagamentos (ValidaPay), moderação, LGPD e saúde da plataforma.

**Tecnologia.** Next.js 16.4 e React 19.3 em `web/`, Supabase em `supabase/`, gateway de WhatsApp na Vertra, deploy na Vercel. O app tem um modo local (IndexedDB) usado para desenvolver, e é nele que esta auditoria rodou. Tokens em `web/src/styles/tokens.css` (único arquivo com hex, garantido por teste), regras em `DESIGN.md` (método cara-propria), 177 telas de referência em `/dev/revela/<tela>` geradas do desenho.

**Fora da análise (identificados, não analisados):** `legacy/` (servidor Lume aposentado), `services/face-engine`, `prototipo-ux/`, `design-system/` (fontes dos assets), `docs/`, rotas de API, MCP e callback de login, imagens e vídeos binários.

##### Como cada parte foi verificada

Telas de referência (74 do app)390px

Telas de referência Master (103)1440px

Rotas reais com evento de exemplo40 × 2

Assistente de criação clicado3 de 7

Produção (só leitura de texto)2 rotas

Pagamento, WhatsApp, push, 2 aparelhosnão

Em cada captura também medi rolagem horizontal, textos abaixo de 12px, alvos de toque abaixo de 44px, botões sem nome acessível e erros de console. Resultado: nenhuma rolagem horizontal e nenhum botão sem nome em ~150 telas.

**Sobre a skill apple-design:** no ambiente desta sessão só veio o `SKILL.md`; as pastas `references/` e `assets/` não estavam lá. Usei os princípios e os limites numéricos do próprio SKILL.md (contraste 4,5:1, alvos de 44px, texto mínimo) e o resto do que conheço das diretrizes da Apple. Essas citações não foram conferidas no texto das páginas.

#### 2. Inventário de páginas, fluxos e estados

"Referência" quer dizer a tela do desenho com dados fixos em `/dev/revela`, que é o mesmo componente do app. "Real" quer dizer a rota do app com o evento de exemplo criado por `/dev/seed`.

| Área                 | Rotas                                                                                                                                                                                 | Estados encontrados                                                                                                 | Como foi verificado                                                                                                       |
|----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------|
| Site e apoio         | `/` `/precos` `/ajuda` `/termos` `/privacidade` `/exemplo` `/c/[code]` 404                                                                                                            | inicial, carregando preços, demo da câmera, presente de cortesia, página inexistente                                | Real 390 e 1440; produção lida no navegador (home e preços)                                                               |
| Entrada do convidado | `/entrar` `/e/[code]` `/e/[code]/voltar`                                                                                                                                              | código vazio, código inválido, convite vencido, câmera lotada, carregando, consentimento, permissão de câmera       | Real com código inválido; demais pela referência. Entrar como convidado novo em outro aparelho não funciona no modo local |
| App do convidado     | `agora` `minhas` `minhas-fotos` `postar` `editar` `programacao` `voce` `retrospectiva` `aviso-email` (`explorar` e `rolo` redirecionam)                                               | câmera, disparo, filme acabou, sem câmera, sem internet, laboratório, feed, comentários, reações, denúncia, revelou | Real 390 e 1440 + 30 telas de referência                                                                                  |
| Criar a câmera       | `/criar` `/criar/pronto/[id]`                                                                                                                                                         | 7 passos, validação de nome e de data, câmera pronta                                                                | Real: passos 1 a 3 clicados, com tentativa de avançar vazio. Passos 4 a 7 e "pronta" pela referência                      |
| Pagamento            | `/painel/[id]/checkout-validapay` `/painel/[id]/plano`                                                                                                                                | resumo, Pix, cartão, 3-D Secure, processando, aprovado, recusado, trocar plano                                      | Só referência. Pagamento real não exercitado                                                                              |
| Anfitrião            | `/eventos` `/painel/[id]` e 14 sub-rotas (convidados, convites, conteudo, moderacao, momentos, aviso, aparencia, compartilhar, qr, convite, downloads, plano, configuracoes, excluir) | resumo, listas, formulários, confirmação de exclusão, vazio de fotos, denúncias                                     | Real 390 e 1440 + referência; 3 telas refeitas em viewport fixo para separar defeito de artefato de captura               |
| Revelados e conta    | `/eventos/revelados/…` `/eventos/voce` `/conta/excluir` `/email/sair`                                                                                                                 | galeria, foto aberta, álbum impresso, excluir conta, sair dos e-mails                                               | Só referência                                                                                                             |
| Master               | 17 rotas em `/master`                                                                                                                                                                 | cada tela com vazio, erro, sem permissão e carregando; folhas de confirmação                                        | 103 telas de referência a 1440. Login real com código do app autenticador não feito                                       |
| PWA                  | `/offline`, manifest                                                                                                                                                                  | sem sinal, fotos esperando envio                                                                                    | Captura da tela; service worker e instalação não testados                                                                 |

![Folha de contato com 12 telas de referência do anfitrião.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/ref-sheet-anfitriao.webp)

Referência: pagamento e painel do anfitrião.

![Folha de contato com 12 telas de referência do convidado.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/ref-sheet-convidado.webp)

Referência: entrada e câmera do convidado.

![Folha de contato com as rotas reais do painel.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/real-sheet-painel.webp)

Real: rotas do painel com o evento de exemplo.

#### 3. Achados, por prioridade

Comprovado foi visto na tela ou no código, com a referência ao lado. Hipótese precisa de dado de uso para confirmar. Corrigido na amostra já está no PR 61.

##### O que funciona e deve ficar

A metáfora da câmera descartável é consistente do convite à revelação: visor de poses, laboratório, carimbo de data, fotos impressas caindo na mesa. Os estados de erro são bem escritos e sempre têm saída ("Este convite não vale mais", "A câmera lotou", "Esse código não abre nenhuma festa"). O assistente valida no lugar, sem modal. Os pares principais de cor passam com folga: tinta sobre fundo 17,1:1, tinta secundária 8,6:1, texto sobre laranja 5,9:1. Há link "Ir para o conteúdo" em toda página e nenhum botão sem nome acessível.

*Alta · Comprovado · Corrigido*

###### A1 · Rótulos da barra de abas não passam no contraste

Feed, Fotos, Você, Câmeras, Revelados e Painel usam `--ink-faint` a 11px: 3,87:1 sobre o fundo (o mínimo é 4,5:1). O próprio DESIGN.md diz que esse token "nunca" é texto. Onde: `styles/revela2.css:97`.

Impacto: é a navegação principal, lida no escuro do salão. Correção: `--ink-muted` a 12px (8,6:1).

![Barra de abas do convidado com rótulos em cinza claro após a correção.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/tabbar-guest.webp)

Depois da correção.

*Alta · Comprovado · Corrigido*

###### A2 · Câmera quebrada em Meus eventos e Ajustes

A imagem é montada com `cam-${cameraStyle}`, mas eventos antigos guardam `original`, `vintage` ou `preto-e-branco`, que não têm arquivo. O texto alternativo aparece por cima do nome do evento. Onde: `app/eventos/page.tsx:88,94` e `app/painel/[id]/configuracoes/page.tsx:88`; o próprio domínio já tem `wrapOf()` para isso.

Impacto: é a primeira tela do anfitrião. Correção: usar `wrapOf()`.

![Antes: imagem quebrada com o texto Câmera Emy e Igor sobre o título.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-eventos-antes.webp)

Antes

![Depois: câmera laranja aparece.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-eventos-depois.webp)

Depois

*Alta · Comprovado*

###### A3 · O painel tem duas navegações que não batem

No topo, 9 pílulas roláveis (Geral, Plano, Conteúdo, Convidados, Momentos, QR, Aparência, Ajustes, Downloads). No Resumo, 8 atalhos diferentes (Convidados, Convites e mesas, Programação, Avisos, Moderação, Downloads, Aparência, Plano). Moderação, Convites e Avisos só existem no Resumo; QR, Conteúdo e Ajustes só nas pílulas. A 390px cabem 3 pílulas e meia, e a aba atual pode ficar cortada. Onde: `PainelShell.tsx` (`SECTIONS`) e `PainelResumo.tsx`.

Impacto: o anfitrião não forma um mapa do painel. Recomendação: proposta P1 (painel por fases); no celular, as pílulas saem e a seta de voltar leva ao Resumo, que já existe.

![Pílulas do painel cortadas: ramação, QR, Aparência, Ajustes, Dow.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-aparencia-pills.webp)

A aba Programação aparece como "…ramação".

*Alta · Comprovado*

###### A4 · Convite A5 e QR: o botão principal cobre ou some

Em 390×844, no Convite A5 o botão "Baixar QR code" flutua sobre o meio do convite e esconde o QR. Na tela QR para as mesas, o mesmo botão fica cortado no rodapé (20px visíveis). Conferido em captura de viewport, não de página inteira. Onde: `PainelConviteA5.tsx:78` (botão fora do `PainelFoot`) e `.pf-foot` em `painel-frame.css:33`. A causa exata do corte é hipótese.

Impacto: são as telas que levam o QR às mesas, o passo que mais importa antes da festa.

![Botão laranja Baixar QR code sobre o QR do convite.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-convite-a5.webp)

Convite A5

![Botão Baixar QR code cortado na borda inferior.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-qr-botao.webp)

QR para as mesas

*Média · Comprovado · Corrigido*

###### A5 · Assistente diz "2/8" num passo e "3/7" no seguinte

O passo do nome tem contador e barra próprios, com 8 segmentos; todos os outros usam `WizardSheet` com 7. Onde: `revela/screens/CameraNome.tsx:37`.

![Nome do evento 2/8.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-assistente-2de8.webp)

![Quando é a festa 3/7.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/bug-assistente-3de7.webp)

*Média · Comprovado · Corrigido*

###### A6 · A aba "Momentos" abre a tela "Programação"

O mesmo destino tem dois nomes no painel e o convidado vê "Programação". Correção: a aba passa a se chamar Programação (`PainelShell.tsx`).

| ID  | Prioridade      | Achado e evidência                                                                                                                                                                                         | Impacto                                             | Recomendação                                                                |
|-----|-----------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|-----------------------------------------------------------------------------|
| A7  | Média · Comprovado | Sem `h1` em `/ajuda`, `/termos`, `/privacidade`, `/offline`, `/e/[code]/programacao` e `/e/[code]/postar` (lido no DOM).                                                                                   | Leitor de tela não anuncia onde a pessoa está.      | Título da tela como `h1` (pode ser visualmente igual).                      |
| A8  | Média · Comprovado | Textos de 10 a 11px no app do convidado: "poses restantes" (10px) no visor, carimbo e autor nas fotos (11px), horários em Minhas poses (10px). Medido nas 74 telas.                                        | Ilegível com pouca luz e para quem tem visão baixa. | Piso de 12px para qualquer texto; carimbo pode continuar mono.              |
| A9  | Média · Comprovado | Duas telas de "minhas fotos": `/minhas` ("Minhas poses") e `/minhas-fotos` ("Minhas Fotos", busca facial), esta em caixa de título e com a mensagem "Minhas Fotos ainda não está disponível neste evento". | Convidado não sabe qual abrir.                      | Proposta P3.                                                                |
| A10 | Média · Comprovado | Gaveta "Do rolo da câmera": o único alvo de fechar é a alça, 40×5px.                                                                                                                                       | Difícil fechar com uma mão.                         | Botão "Fechar" de 44px no cabeçalho da gaveta.                              |
| A11 | Média · Comprovado | `/precos` em produção abre só com o título; os planos chegam depois, sem esqueleto (duas leituras no navegador).                                                                                           | Parece página vazia em rede lenta.                  | Renderizar os planos no servidor, como a home já faz, ou mostrar esqueleto. |
| A12 | Média · Hipótese | O topo do Resumo empilha até três avisos (limite do plano, lembrete de data e opt-in do WhatsApp) antes do número principal.                                                                               | A ação do momento se perde.                         | Um só "Próximo passo" (P1).                                                 |
| A13 | Baixa · Comprovado | Home em produção: o bloco de preços diz "36 poses por convidado" e o Grátis tem 10; "Como funciona" também promete 36, mas o assistente oferece 10, 24 ou 36.                                              | Promessa que o produto não cumpre em todo plano.    | "Até 36 poses por convidado".                                               |
| A14 | Baixa · Comprovado | Lembretes do painel com emoji e exclamação ("Amanhã é o grande dia! 🎉"), contra o DESIGN.md. Não mexi: o código diz que o texto espelha o WhatsApp por decisão da Coordenação.                            | Tom diferente do resto da interface.                | Decidir se o painel segue o WhatsApp ou o DESIGN.md.                        |
| A15 | Baixa · Comprovado | Master: 334 textos abaixo de 12px em 103 telas (cabeçalhos de tabela e selos de 10 a 11px).                                                                                                                | Leitura cansativa no uso diário.                    | Mesmo piso de 12px.                                                         |
| A16 | Baixa · Comprovado | Telas de referência do Master em estado de erro respondem 500 em `/dev/revela` (função passada a componente cliente).                                                                                      | Só ferramenta interna; atrapalha a revisão visual.  | Marcar a tela de referência como cliente.                                   |
| A17 | Baixa · Hipótese | Tamanhos de fonte em px em todo o CSS. O zoom do navegador funciona; o ajuste de tamanho de texto do sistema provavelmente não.                                                                            | Quem aumenta o texto do celular não é atendido.     | Migrar a escala para rem, testando a 200%.                                  |

##### Hipóteses que pedem dado de uso

**H1 · O painel é muito usado no computador.** Configurar, imprimir o A5 e baixar o ZIP são tarefas de mesa, mas o painel é uma coluna de 480px em qualquer tela. Medir: proporção de sessões do painel acima de 960px.

**H2 · O anfitrião não sabe o que fazer em cada fase.** Medir: tempo entre criar e o primeiro convidado entrar; quantos eventos chegam à festa com zero convidados.

**H3 · O convidado perde a hora da revelação.** A contagem só aparece no laboratório. Medir: quantos voltam ao feed na primeira hora depois da revelação.

**H4 · "Minhas Fotos" (busca facial) confunde com "Minhas poses".** Medir: aberturas de `/minhas-fotos` em eventos sem busca facial.

#### 4. Propostas de fluxos e interações

P1 a P3 são melhorias de UX necessárias. P4 e P5 são recursos opcionais. Nada aqui inventa dado que o produto não tem: tudo usa campos que já existem em `MemoEvent`, fotos, participantes e denúncias.

*Necessária · Na amostra*

##### P1 · Painel por fases, com um próximo passo

Necessidade  
A3, A12 e H2: navegação dupla e avisos competindo.

Quem ganha  
Anfitrião (casal, cerimonial), principalmente no primeiro evento.

Como funciona  
1.  No topo, a linha da festa: Preparar, Festa, Laboratório, Revelado (ou Depois, sem revelação marcada), com data de cada marco.
2.  Logo abaixo, um único "Próximo passo", escolhido nesta ordem: denúncia pendente; ninguém entrou; programação vazia; aviso durante a festa; revisar no laboratório; baixar depois de revelar.
3.  O número herói muda com a fase: dias que faltam, fotos guardadas, fotos no laboratório, fotos reveladas.
4.  Atalhos agrupados em Antes, Durante e Depois, com o grupo atual primeiro e marcado "agora".
5.  Acima de 960px, duas colunas: estado à esquerda, atalhos à direita.

Exige  
`PainelFases.tsx` e `styles/direcao.css` (feitos), `eventStatus`, `computeRevealStatus`, `moderationQueue`; nenhuma tabela nova.

Erros e acessibilidade  
Carregamento e erro continuam os do `PainelShell`. A linha é uma lista ordenada com `aria-current="step"`; o próximo passo é uma seção com título; foco visível de 2px; sem animação.

Prioridade e esforço  
Alta, 3 a 5 dias para substituir o Resumo e tirar as pílulas no celular. Risco: os testes e2e que procuram as pílulas e os textos do Resumo.

Como medir  
Eventos que chegam à festa com 0 convidados; cliques no próximo passo; tempo até baixar o ZIP depois da revelação.

*Necessária*

##### P2 · Hora da revelação sempre à vista para o convidado

Necessidade  
H3: a contagem só existe no laboratório.

Quem ganha  
Convidado.

Como funciona  
1.  Uma linha fina sob o título do Feed e do Você: "Revela dom, 12:00" em carimbo, ou "Fotos aparecem na hora".
2.  Tocar abre a explicação curta e o botão "Avisar quando revelar", que já existe.
3.  Na hora, a linha vira "Revelou" e leva à galeria.

Exige  
`revealStamp` (já existe), telas `FeedEvento` e `ConvidadoVoce`.

Erros e acessibilidade  
Texto, não só ícone; atualização silenciosa (sem `aria-live` a cada segundo).

Prioridade e esforço  
Média, 1 dia. Sem dependência.

Como medir  
Ativação do aviso de revelação; retorno na primeira hora.

*Necessária*

##### P3 · Uma aba "Fotos" para o convidado

Necessidade  
A9 e H4.

Como funciona  
A aba Fotos abre com dois segmentos: "Que eu tirei" (hoje Minhas poses) e "Em que apareço" (hoje Minhas Fotos), este só quando a busca facial estiver ligada. Sem ela, o segmento some em vez de dizer que não está disponível.

Exige  
`/e/[code]/minhas` e `/minhas-fotos`; redirecionar a rota antiga.

Erros e acessibilidade  
Segmentos como `tablist`; estado vazio com a ação "Abrir câmera".

Prioridade e esforço  
Média, 1 a 2 dias. Risco: e2e da busca facial.

Como medir  
Aberturas de `/minhas-fotos` sem busca facial caem a zero.

*Opcional*

##### P4 · Ensaio da véspera

No dia anterior, o próximo passo vira uma checagem de três itens que o produto consegue confirmar: QR baixado ou convite compartilhado, alguém entrou pelo link (o próprio anfitrião vale), aviso de revelação ativado. Cada item leva à tela que resolve. Cancelar é só ignorar. Medir: eventos com 0 convidados na primeira hora de festa. Esforço: 2 dias; precisa registrar "QR baixado", que hoje não é guardado.

*Opcional*

##### P5 · Laboratório em lote para o anfitrião

Na fase Laboratório, a grade de Conteúdo ganha seleção múltipla para esconder várias fotos de uma vez, com desfazer por 10 segundos e contador "3 escondidas". Hoje é uma por vez. Medir: tempo de revisão em eventos com mais de 200 fotos. Esforço: 2 a 3 dias; risco na sincronização com a moderação.

#### 5. Direção de marca e sistema visual

A direção não troca a identidade: mantém a câmera descartável sobre a mesa da festa, o laranja Revela, Gloock, Schibsted Grotesk e o carimbo mono. Ela acrescenta uma ideia que faltava: **o tempo da festa é a interface**.

**Personalidade**

Festeira e cuidadosa. Analógica sem ser retrô de enfeite. Fala como quem organiza a festa: curto, direto, sem exclamação em série.

**Princípios**

1.  Uma ação por tela (e um bloco laranja).
2.  Diga em que fase estamos e o que vem depois.
3.  Papel e luz dura: material, não decoração.
4.  Legível no escuro do salão: piso de 12px, 4,5:1.
5.  Confiança antes da festa: preço, privacidade e pagamento sem surpresa.

**Como a apple-design foi adaptada**

Propósito virou o "próximo passo"; familiaridade, a lista com seta e a barra de abas que já existem; flexibilidade, o painel de 360 a 1440px e a escala em rem. Liquid Glass, barra de menus e Dynamic Type nativo não se aplicam a um app web e ficaram de fora de propósito.

##### Paleta: os tokens atuais, com papéis mais estritos

`--bg` fundo. Tinta 17,1:1

`--revela` um bloco por tela. Texto escuro 5,9:1

`--carimbo` datas, contadores, fase atual. 9,7:1

`--paper` próximo passo, convite, foto

`--ink-muted` todo texto secundário e rótulo. 8,6:1

`--ink-faint` só traço e ornamento. 3,9:1, nunca texto

`--line` divisória. 1,7:1, nunca a única borda de um campo

Dia `--revela`: texto escuro 4,6:1 (no limite; não usar texto branco, 4,3:1)

##### Tipografia, espaço e forma

**Escala:** mantém 1,25 a partir de 16px, convertida para rem. **Piso:** 12px para qualquer texto, inclusive carimbo e rótulo de aba. Rótulo 13px, leitura 15 a 16px, título de tela 25px, herói 72 a 104px. Números sempre `tabular-nums`.

**Espaço e forma:** base 8px, raios 3 (foto), 12 (controle) e 18 (bloco), sombra com deslocamento. Cartão tem borda ou sombra, nunca as duas.

**Componentes novos:** `PhaseRail` (linha da festa, também para P2) e `NextStep` (cartão de papel com uma ação). **Revisar:** `PainelFrame` (rodapé fixo que cobre conteúdo, A4) e a barra de pílulas, que sai no celular.

**Movimento:** continua um momento por tela (disparo, revelação). A linha da festa não anima; tudo respeita `prefers-reduced-motion`.

#### 6. Plano até produção

**Etapa 1 · Correções críticas**

A1 a A6 (4 já feitas), A7, A8, A10, A11. **Pronto quando:** nenhuma tela com texto abaixo de 12px, todas com `h1`, botão do QR e do A5 visíveis a 360×640. **Verificar:** o script de medição desta auditoria, axe e e2e de layout.

**Etapa 2 · Fundação**

Escala em rem, `PhaseRail` e `NextStep` no kit, correção do rodapé do `PainelFrame`. **Depende de:** etapa 1. **Pronto quando:** texto do sistema a 200% sem corte; teste `no-hex` verde.

**Etapa 3 · Fluxos prioritários**

P1 substitui o Resumo; pílulas saem no celular; P2 e P3. **Decisão de produto:** tom dos lembretes (A14). **Pronto quando:** e2e do painel reescritos e verdes.

**Etapa 4 · Refinamento**

Estados de carregamento dos preços, Master no piso de 12px, A13. P4 e P5 se os dados de H2 pedirem.

**Etapa 5 · Validação**

Preview na Vercel com Supabase de teste: dois aparelhos reais (iPhone e Android), pagamento ValidaPay em modo de teste, push e WhatsApp reais, VoiceOver e TalkBack, chicote e varredura da cara-propria, 5 anfitriões reais fazendo criar → QR → festa → baixar.

**Riscos**

Os e2e dependem de textos e da ordem do Resumo. O orçamento de JS da home (chicote) não é afetado: o CSS novo só carrega no painel. Tirar as pílulas muda um hábito de quem já usa.

Nenhuma etapa deve ser chamada de pronta para produção sem a etapa 5, que esta auditoria não fez.

#### 7. A amostra: o que foi feito e como ver

Branch `claude/project-thread-7g8tkf`, [PR 61 em rascunho](https://github.com/mzinhoww-svg/memo-brasil/pull/61). Tudo o que não faz parte da amostra continua igual: sem o parâmetro, o painel é o de hoje.

- **Painel por fases** com dados reais em `/painel/<id>?direcao=nova` e com exemplos das 4 fases em `/dev/direcao?fase=preparar` (também `festa`, `laboratorio`, `revelado`). O seletor embaixo troca a fase e leva à tela atual para comparar.
- **Correções** A1, A2, A5 e A6, valendo para o app todo.

&nbsp;

    cd web
    npm ci
    NEXT_PUBLIC_MM_DEV_TOOLS=1 npm run dev
    # exemplos:     http://localhost:3000/dev/direcao
    # dados reais:  http://localhost:3000/dev/seed
    #   depois Meus eventos → Painel do evento → adicione ?direcao=nova

**Verificado:** `tsc` limpo, eslint sem erros nos arquivos tocados, `vitest` com 209 arquivos e 1685 testes passando. No Chromium, as 4 fases a 360, 390 e 1440px sem rolagem horizontal e sem erro de console; o botão do próximo passo leva à tela certa (conferido com Moderação); a aba atual "Programação" foi confirmada.

**Não verificado:** e2e Playwright, chicote, varredura da cara-propria, preview da Vercel.

![Painel atual com pílulas no topo, número 12 em laranja e lista de atalhos.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/atual-painel-390.webp)

Hoje, mesmo evento.

![Painel proposto com o mesmo evento: linha da festa, próximo passo, número 12 e atalhos por fase.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/proposta-real-390.webp)

Proposta, dados reais.

![Meus eventos e Ajustes com a imagem da câmera corrigida e a barra de abas legível.](https://raw.githubusercontent.com/mzinhoww-svg/memo-brasil/fa36889f13d030fc26cc87059b0b69602db6b4ef/docs/auditoria-ux/img/fix-depois.webp)

Correções: câmera em Meus eventos e Ajustes, rótulos das abas.

#### 8. Limitações e o que falta verificar

- Tudo rodou no modo local (IndexedDB), sem Supabase. Entrar como convidado em outro aparelho, colaboração entre aparelhos, pagamento ValidaPay, WhatsApp, push, e-mail e busca facial não foram exercitados.
- No modo local, as fotos de exemplo aparecem como retângulos vazios no feed e na grade de Conteúdo. Não sei se o mesmo acontece com fotos reais; por isso não entrou como achado.
- A produção (`newmemocuiaba.vercel.app`) não é acessível deste ambiente; li só o texto da home e dos preços pelo navegador do seu computador, sem login.
- O Master foi avaliado só pelas 103 telas de referência, com dados fictícios. O login real exige o código do app autenticador.

&nbsp;

- As telas de referência são o desenho com dados fixos; quando o app real difere, valeu o app real.
- Câmera ao vivo, instalação do PWA e service worker não testados (navegador sem câmera).
- Leitor de tela e navegação só por teclado não foram percorridos tela a tela; a análise de acessibilidade se baseia em DOM, contraste calculado e medição automática.
- O tema Dia do app não foi avaliado fora do Master.
- As referências da skill apple-design não estavam no ambiente; as citações de diretriz são do meu conhecimento e não foram conferidas.

Auditoria de 16 de dezembro de 2026, no commit `7510e82` da main. Capturas feitas no Chromium a 360, 390 e 1440px.
