---
status: complete
---

# Interface

Sem linguagem visual nova. Usa os componentes de `web/src/components/revela` e as telas atuais. Uma ação principal por tela.

| Tela | Mudança | Base |
|---|---|---|
| Plano | Feito no PR 93: três planos em lista | `PlanCards stacked` |
| Assistente, data | Dois botões grandes, "É hoje" e "Outro dia"; os campos aparecem depois da escolha | `CameraData`, `PickRow` |
| Câmera pronta | Botão de WhatsApp primeiro; presente abaixo | `CameraPronta` |
| Painel vazio | Um cartão, um botão | `PainelLembrete` |
| Ajustes | Linha "Data da festa" acima de "Fecha" | `AnfitriaoAjustes` |
| Pagamento | Linha do preço cheio riscado acima do total | `PagamentoResumo`, estilo `.oferta__preco` |
| Master, Acessos | Tabela do funil; no celular, um bloco por semana | `SemanaASemana` |

Vale para todas: 360, 390 e 1440 px sem corte nem rolagem lateral; toque de 44 px; rádio e foco pelo teclado; leitor de tela ouve "em vez de R$ 29,90"; estados de carregando, vazio e erro.
