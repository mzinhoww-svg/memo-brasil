---
status: complete
---

# Plano de execução: nova marca

Branch única, PR em rascunho, um commit revisado por bloco. A `main` entra na branch no começo de cada fase. Nada é publicado antes da fase 8.

## Fases

- [x] Fase 0: Medição. Tipos, lint, build e e2e na base; matriz de capturas; medidor de contraste em pixel; medidas atuais da landing
- [x] Fase 1: Fundação. Tokens, letras, superfície e fase, símbolo ([tokens](components/tokens.md))
- [ ] Fase 2: Componentes compartilhados, sem grão e sem marrom ([componentes](components/componentes.md))
- [ ] Fase 3: Convidado e momento da revelação ([convidado](components/convidado.md))
- [ ] Fase 4: Anfitrião, claro e escuro ([anfitrião](components/anfitriao.md))
- [ ] Fase 5: Landing e páginas do site ([landing](components/landing.md))
- [ ] Fase 6: Peças da marca ([peças](components/pecas.md))
- [ ] Fase 7: Limpeza dos nomes antigos, documentação e QA completo
- [ ] Fase 8: Liberação do Mazinho, publicação e conferência

## Pronto quando

| Fase | Critério |
|---|---|
| 0 | resultado da base escrito em `phase_plans/phase_0.md`, com falhas já existentes separadas |
| 1 | app inteiro abre com os valores novos; nenhum laranja em ação; testes de token passam |
| 2 | as 13 telas com falha do ensaio passam no contraste |
| 3 | jornada do convidado passa; nenhuma imagem do álbum antes da hora |
| 4 | jornada de criação, painel e pagamento simulado passa nos dois temas |
| 5 | orçamento da landing cumprido; tudo da lista "não pode se perder" conferido |
| 6 | QR lido em papel; ícones e prévias conferidos |
| 7 | zero nome antigo; aceite da especificação funcional completo; aparelhos reais |
| 8 | "sim" por escrito, sem evento ao vivo, fumaça em produção passa |

## Cortes possíveis

Se for preciso publicar antes, a menor entrega coerente é 0 + 1 + 2 + 3 + 4 + 7. A landing pode vir depois, mas não antes: ela promete uma marca que o app ainda não teria.
