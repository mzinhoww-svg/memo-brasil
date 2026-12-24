---
status: complete
---

# Plano de implementação

15 fases, da 0 à 14. Um PR por fase, na ordem abaixo. O detalhe das regras está em functional_spec e architecture.

## Ordem de publicação

| Etapa | Fases | O que o cliente ganha | Migração |
|---|---|---|---|
| A. Consertar a data | 1, 2, 3, 4 | Marca festa em qualquer dia do próximo ano e recebe lembrete na hora certa | não |
| B. Trazer convidados | 5, 6, 7, 8 | Manda o convite em um toque | sim (5) |
| C. Vender com clareza | 9, 10, 11 | Vê preço e pagamento sem promessa falsa | não |
| D. Decidir com número | 12, 13, 14 | Nada na tela; é para o Mazinho | sim (12) |

A fase 1 pode ir sozinha. As fases 2 e 4 vão no ar juntas. A 5 vem antes da 6 e da 7. A 9, a 10 e a 11 não dependem das etapas A e B e podem andar em paralelo.

## Fases

- [x] Fase 0: Tela de plano
- [x] Fase 1: Guardar a data da festa
- [x] Fase 2: Perguntar o dia de verdade
- [x] Fase 3: Telas de antes da festa
- [x] Fase 4: Mudar a data depois de criar
- [x] Fase 5: Medir os passos
- [x] Fase 6: Convite em um toque
- [x] Fase 7: Painel até o primeiro convidado
- [ ] Fase 8: Lembrete no WhatsApp
- [x] Fase 9: Tirar a promessa de cartão do resto do site
- [x] Fase 10: Preço claro no pagamento
- [ ] Fase 11: Compra real de ponta a ponta
- [ ] Fase 12: Funil no Master
- [x] Fase 13: Regra de decisão e skill do Revela
- [ ] Fase 14: Ler os números

### Fase 0: Tela de plano

Botão claro, planos inteiros no celular, só Pix.

- [x] 0.1 `PlanCards`: opção `stacked`, em lista
- [x] 0.2 `PlanPicker`: "Quero 150 convidados", sem repetir a quantidade
- [x] 0.3 `PlanoConteudo`: "Pix, sem sair do app"
- [x] 0.4 Testes de unidade e de navegador em 390 e 360 px

**Pronta quando:** PR 93 na main e tela conferida no ar.  
**Voltar atrás:** Reverter o PR 93.

### Fase 1: Guardar a data da festa

Corrige a criação acima de 30 dias e o começo perdido. É a fase mais urgente.

- [x] 1.1 Teste que falha: evento para daqui a 45 dias guarda o começo escolhido e dura menos de 24 h (`features/events/service.test.ts`)
- [x] 1.2 Teste que falha: começo no passado com fim no futuro vira "agora"
- [x] 1.3 `service.ts`: `startAt` em `EventInput`; começo, fim e revelação calculados a partir dele
- [x] 1.4 `wizard-input.ts`: repassar `startAt`
- [x] 1.5 `wizard.tsx`, `create()`: `startAt = max(começo, agora)`; duração do começo ao fim
- [x] 1.6 `wizard-time.ts`: erro `longe` acima de 365 dias, com texto e teste
- [x] 1.7 `setEndIn`: antes do começo, o novo fim conta a partir do começo da festa, com teste
- [x] 1.8 pgTAP: evento em 45 dias entra; `ativ_3d` e `ativ_vespera` são agendados; festa de hoje não agenda nenhum
- [x] 1.9 Teste de navegador: criar festa para daqui a 45 dias e chegar em "Câmera pronta"
- [x] 1.10 Conferir com relógio de teste: entrar e fotografar antes do começo, encerrar antes do começo, revelação nas quatro opções

**Pronta quando:** Festa para daqui a 45 dias é criada e o painel mostra a data certa.  
**Voltar atrás:** Reverter o PR. Eventos já criados continuam válidos.

### Fase 2: Perguntar o dia de verdade

O padrão "hoje, 6 horas" é aceito sem ler.

- [x] 2.1 `wizard-time.ts`: `windowFor("hoje" | "outro")` (19:00 à 01:00, sem dia), com teste de fuso e virada de meia-noite
- [x] 2.2 `CameraData`: botões "É hoje" e "Outro dia" como grupo de rádio
- [x] 2.3 Campos de dia e hora só depois da escolha
- [x] 2.4 "Continuar" sem escolha: "Escolha o dia da festa.", com foco no grupo
- [x] 2.5 Legenda nova: "A câmera fecha no fim da festa. Antes disso, dá para entrar e testar."
- [x] 2.6 Voltar e avançar no assistente mantém a escolha
- [x] 2.7 Atualizar os testes de navegador que criam evento, em todas as configurações do Playwright
- [x] 2.8 Capturas em 360, 390 e 1440; axe

**Pronta quando:** Ninguém cria evento sem ter escolhido o dia.  
**Voltar atrás:** Reverter o PR; a fase 1 continua valendo.

### Fase 3: Telas de antes da festa

Com a data certa, telas que nunca apareceram passam a aparecer.

- [x] 3.1 Listar todo uso de `startAt` e ver cada tela com festa em 45 dias, 3 dias, véspera e durante
- [x] 3.2 Painel: conferir a fase "preparar" e o bloco principal
- [x] 3.3 `PainelLembrete` não está em nenhuma tela: o passo do painel sai de `proximo`, em `painel/[id]/page.tsx`. Fica para a fase 7
- [x] 3.4 `/eventos`: data no lugar de "ao vivo"
- [x] 3.5 Convidado (`/e/[code]`): "A festa é sábado, 16:30. Você já pode entrar."
- [x] 3.6 Retrospectiva, feed e momentos com foto tirada antes do começo
- [x] 3.7 Convite antes, durante e depois (`message.ts`)
- [x] 3.8 Master: evento futuro não conta como "ao vivo"

**Pronta quando:** As quatro situações conferidas em captura, sem texto contraditório.  
**Voltar atrás:** Reverter o PR.

### Fase 4: Mudar a data depois de criar

Quem errou, ou adiou a festa, precisa corrigir. Publicar junto com a fase 2.

- [x] 4.1 `updateSchedule` em `service.ts`, com os casos: futuro, em andamento, encerrado com fotos, revelação fixa antes do fim novo
- [x] 4.2 `AnfitriaoAjustes`: linha "Data da festa"
- [x] 4.3 Folha com os campos do assistente, reaproveitados
- [x] 4.4 Aviso quando já há convidados
- [x] 4.5 pgTAP: mudar a data reagenda lembretes pendentes e cancela os que não cabem
- [x] 4.6 pgTAP: o prazo do presente não aumenta
- [x] 4.7 Teste de navegador: mudar o dia e ver painel e convite com a data nova

**Pronta quando:** A data muda em Ajustes e chega ao painel, ao convite e aos lembretes.  
**Voltar atrás:** Reverter o PR.

### Fase 5: Medir os passos

Precisa entrar antes das fases 6 e 7, para haver "antes".

- [x] 5.1 Migração `event_steps` e `event_step_mark`
- [x] 5.2 pgTAP: só o anfitrião grava, segunda gravação não altera, passo inválido recusado, tabela fechada
- [x] 5.3 `features/billing/steps.ts`: `markStep()`, que falha em silêncio
- [x] 5.4 Marcar `plano_visto` em `/painel/[id]/plano`
- [x] 5.5 Marcar `pagamento_aberto` em `checkout-validapay`
- [x] 5.6 Marcar `convite_enviado` nos botões atuais de Câmera pronta e Compartilhar
- [x] 5.7 Política de privacidade: já cobre (item 2, "Dados do evento, convites, configurações e horários"); os passos não guardam dado pessoal novo
- [x] 5.8 Migração aplicada em 24/12 antes da web, numa só com a da fase 12 (`20261224000100_funil_evento.sql`)
- [ ] 5.9 Conferir em evento de teste que as três linhas aparecem

**Pronta quando:** Os três passos são gravados uma vez por evento.  
**Voltar atrás:** Reverter a web. A tabela pode ficar.

### Fase 6: Convite em um toque

De 52 eventos, 40 não tiveram nenhum convidado.

- [x] 6.1 `CameraPronta`: "Mandar no WhatsApp" como botão principal
- [x] 6.2 "Copiar link" visível, com aviso honesto quando não copia
- [x] 6.3 "QR para as mesas" como terceiro; painel fica no topo
- [x] 6.4 Presente abaixo dos botões
- [x] 6.5 Prévia curta do convite acima do botão
- [x] 6.6 Mesmo botão principal em `QRCompartilhar`
- [x] 6.7 Teste de navegador: o link do WhatsApp leva nome, data e endereço do evento
- [x] 6.8 Capturas em 360 e 390: botão principal visível sem rolar

**Pronta quando:** O convite sai com um toque da tela final.  
**Voltar atrás:** Reverter o PR.

### Fase 7: Painel até o primeiro convidado

Um passo por vez, sem oferta antes da hora.

- [x] 7.1 `passoSemConvidado` (`features/admin/sem-convidado.ts`, no lugar de `PainelLembrete`): título e botão por situação, com teste para cada linha da spec
- [x] 7.2 Situação nova: mais de 3 dias antes
- [x] 7.3 Cartão no topo do painel vazio e escondido no primeiro convidado
- [x] 7.4 Presente e cartão de plano só depois do primeiro convidado
- [x] 7.5 Presente que vence antes do primeiro convidado não renova: `claim_welcome_offer` cria uma vez só, e o painel só deixa de mostrar
- [x] 7.6 Marcar `convite_enviado` também aqui
- [x] 7.7 Teste de navegador: entra o primeiro convidado, o cartão some e o plano aparece

**Pronta quando:** Painel vazio tem uma ação principal só.  
**Voltar atrás:** Reverter o PR.

### Fase 8: Lembrete no WhatsApp

Quase ninguém autoriza, então os lembretes não chegam.

- [x] 8.1 `HostWhatsappOptIn`: pergunta com o dia da véspera
- [x] 8.2 Esconder a pergunta em festa de hoje
- [x] 8.3 pgTAP 47: evento a 45 dias agenda os lembretes; sem autorização nada sai
- [x] 8.4 pgTAP 59: véspera com presente continua uma mensagem só (`with_offer`)
- [ ] 8.5 Conferir pelo banco a primeira véspera real: uma mensagem, no horário certo
- [x] 8.6 Nada de envio por script: só a fila, uma pessoa a cada 60 a 90 s

**Pronta quando:** A primeira véspera real sai uma vez, às 10 h, para quem autorizou.  
**Voltar atrás:** Desligar `regua.ativ_vespera` ou `regua.ativ_3d` no Master.

### Fase 9: Tirar a promessa de cartão do resto do site

Mais de dez lugares ainda dizem "Pix ou cartão".

- [x] 9.1 `features/billing/payment-methods.ts`: `paymentMethods(cardEnabled)` como fonte única; fora do pagamento, só Pix
- [x] 9.2 Páginas públicas: `PrecosView`, `Calculadora`, `AjudaView`, `ApoioPrecos`
- [x] 9.3 Criação: `PlanStep`, `CameraPublicar`
- [x] 9.4 Compra: `TrustBlock`, `flow.ts`, `CheckoutPending`
- [x] 9.5 `PagamentoResumo`: frase dos dados do cartão só com cartão disponível
- [x] 9.6 Prévia do Master: `PricesEditor`, `MasterPlanos`
- [x] 9.7 Atualizar `PlanStep.test`, `flow.test`, `public-recovery.test`, `produto-planos.spec`, `flows.spec`
- [x] 9.8 Teste que procura "cartão" nas telas públicas com o cartão desligado
- [x] 9.9 Teste com o cartão ligado: a opção e o texto voltam no pagamento

**Pronta quando:** Com o cartão desligado, nenhuma tela o oferece.  
**Voltar atrás:** Reverter o PR.

### Fase 10: Preço claro no pagamento

Quem tem presente vê só R$ 19,90, sem saber que é desconto.

- [x] 10.1 `ValidaPayCheckout`: passar `listCents` e `offerExpiresAt` da cotação
- [x] 10.2 `PagamentoResumo`: preço cheio riscado, preço final e prazo
- [x] 10.3 Sem desconto, nada muda; sem prazo, não inventar um
- [x] 10.4 Cotação que muda com a tela aberta: pedir confirmação, como já faz
- [x] 10.5 Trocar o aviso de "câmera lotada" por "No grátis cabem 10 convidados."
- [x] 10.6 Testes: com presente, sem presente, oferta de 20%, diferença de quem já pagou
- [x] 10.7 Rodar `playwright.validapay` e `playwright.popup`

**Pronta quando:** O valor da tela é igual ao do Pix gerado em todos os casos.  
**Voltar atrás:** Reverter o PR.

### Fase 11: Compra real de ponta a ponta

Nunca houve compra de cliente. O único pago foi um teste de R$ 1 da equipe.

Quem faz: Mazinho paga; Claude confere o banco.

- [ ] 11.1 Criar um evento de teste e abrir o plano de 50 no celular (R$ 9,90)
- [ ] 11.2 Pagar o Pix com o próprio banco
- [ ] 11.3 Conferir: plano liberado sem recarregar, 50 convidados e 36 poses
- [ ] 11.4 Conferir no Master: pedido pago uma vez, valor certo, sem divergência
- [ ] 11.5 Fechar a página antes de pagar outro pedido e ver se ele é encontrado ao voltar
- [ ] 11.6 Deixar um Pix vencer e gerar outro
- [ ] 11.7 Estornar pelo Master e ver o plano voltar ao grátis
- [ ] 11.8 Repetir em iPhone e Android
- [ ] 11.9 Anotar a taxa real cobrada pela ValidaPay em R$ 9,90, R$ 29,90 e R$ 53,90

**Pronta quando:** Pagamento, liberação e estorno conferidos com dinheiro real.  
**Voltar atrás:** Estornar os pedidos de teste.

### Fase 12: Funil no Master

Mostra onde os eventos param.

- [x] 12.1 `admin_event_funnel(p_weeks)`, na mesma migração da fase 5
- [x] 12.2 pgTAP com um evento em cada passo, teste e equipe de fora, sem permissão recusado
- [x] 12.3 `access-stats.ts`: tipos e contas, com teste de divisão por zero
- [x] 12.4 `MasterAcessos`: tabela do funil; blocos no celular
- [x] 12.5 "Sem dado" antes do início da medição
- [ ] 12.6 Vendas por plano e receita líquida no ar; falta gravar a taxa medida na fase 11 em `platform_settings.validapay_fee`
- [x] 12.7 Aviso "Poucas vendas para comparar (N de 25)"
- [x] 12.8 Conferir os totais com uma consulta direta ao banco
- [x] 12.9 Migração aplicada em 24/12, antes da web

**Pronta quando:** Os números do Master batem com o banco.  
**Voltar atrás:** Reverter a web. A função pode ficar.

### Fase 13: Regra de decisão e skill do Revela

Para nenhuma conversa futura mudar preço por palpite.

- [x] 13.1 `docs/decisoes-de-preco.md` com a regra e as decisões já tomadas: preços de 16/12, plano de 50 normal e popup em 23/12
- [x] 13.2 Skill `paywall-revela`: pagamento único por evento, planos atuais, 25 vendas por lado, receita líquida por evento criado
- [x] 13.3 Calculadora própria e curta em `scripts/preco.mjs`, com testes; ficam de fora as referências de assinatura e App Store
- [x] 13.4 Provar a skill em três perguntas: subir o preço, ligar oferta nova, comparar dois planos (as três respostas estão na skill, com os números de 24/12: esperar)
- [x] 13.5 Skill proposta em 24/12; salvar é com o Mazinho

**Pronta quando:** Com os números de hoje, a skill responde "esperar".  
**Voltar atrás:** Apagar a skill.

### Fase 14: Ler os números

30 dias depois de a fase 7 entrar no ar. Leitura agendada para 24/01/2027.

- [ ] 14.1 Comparar eventos com convidado: antes, 12 de 52 (23%)
- [ ] 14.2 Comparar `/criar` com `/criar/pronto`: antes, 34 de 83 visitantes
- [ ] 14.3 Contar eventos com 10 convidados e pedidos pagos
- [ ] 14.4 Achar o passo que mais perde e propor uma única mudança nele
- [ ] 14.5 Popup: com 30 aparições, decidir se fica
- [ ] 14.6 Registrar em `docs/decisoes-de-preco.md`

**Pronta quando:** Uma decisão escrita, mesmo que seja "esperar".  
**Voltar atrás:** Não se aplica.

## Cada fase termina com

Teste escrito antes da correção; tipos, lint e vitest verdes; pgTAP quando há banco; navegador da área em 360, 390 e 1440; axe; revisão do código contra esta spec; capturas; conferência no ar depois de publicar.

## O que só o Mazinho faz

- ~~Confirmar a migração das fases 5 e 12 no Supabase~~ (feita em 24/12).
- Pagar o Pix da fase 11 e testar em iPhone e Android.
- Salvar a skill da fase 13.
