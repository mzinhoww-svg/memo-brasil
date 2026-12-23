---
status: complete
---

# Plano de implementação

As quatro fases ficam no PR 91, um commit por fase. Nada é juntado sem o ok do Mazinho, e juntar **não liga** o popup.

- [x] Fase 1: O popup desenhado (functional 1, textos; ui_design). `upsell-copy`, `PopupOferta`, `Sheet` com `topo`, prévia em `/dev/revela`. Nenhum cliente vê
- [x] Fase 2: Banco (architecture, Banco). Migração com os dois tipos de popup, funções e pgTAP 62. Escrita, **não aplicada**
- [x] Fase 3: No pagamento e no Master (functional 1 e 2). `useUpsell`, troca de plano, chave e números
- [x] Fase 4: Popup do painel quando o grátis enche (functional 3)

## Cada fase termina com

Tipos, lint e vitest verdes; testes de navegador da área; axe; revisão de código contra esta spec; capturas em 390 e 1440 ao lado do desenho.

## Publicação (cada passo é do Mazinho)

1. Aplicar a migração. A confirmação no Supabase dura 60 segundos, melhor no computador. Sem a web nova, nada muda.
2. Juntar o PR. O popup continua desligado.
3. Abrir no celular um evento de teste, escolher o plano de 50 e conferir as duas saídas.
4. Ligar "Popup de oferta" em Master, Configurações.
5. Olhar os números depois de umas 30 aparições e decidir se fica.

Se a web for publicada antes da migração, a consulta falha em silêncio e o pagamento segue normal.

## Voltar atrás

Desligar a chave. Detalhes em architecture.
