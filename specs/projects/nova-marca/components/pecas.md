---
status: complete
---

# Peças da marca

## Escopo

| Peça | Origem | Regra |
|---|---|---|
| Ícone e PWA | `scripts/gen-revela-assets.mjs` a partir de `design-system/revela/logos` | regenerar 192, 512, `maskable`, `apple-touch-icon`, `favicon.ico` |
| Prévia de link | `opengraph-image.jpg`, `og/revela-quadrado.jpg`, `features/share/previews.ts` | arquivos com **nome novo**; o WhatsApp guarda a imagem pelo endereço |
| Convite A5 | `features/invitations/invite-print.ts` | tinta `#0B0C0F`, símbolo novo, Dela embutida no PDF |
| QR | mesma pasta | módulos em tinta sobre branco, margem de 4 módulos, símbolo no centro só com correção H |
| E-mail | `supabase/functions/_shared/reveal-email.ts` | cores literais; letra do sistema; função continua não publicada |
| Abertura | `AberturaSplash` | símbolo sobre azul, até 600 ms |
| Manifesto | `app/manifest.ts` | `theme_color` e `background_color` `#0B0C0F`; `id`, `start_url` e `name` iguais |
| Master | `master-mongarde.css`, `master-icons.tsx` | símbolo e tom do laranja |

As imagens em `/revela/*` não entram no cache do service worker, mas entram no do navegador. Por isso, imagem trocada ganha nome novo.

Depois da troca: atualizar `DESIGN.md` e `design-system/revela/` (cores, letras, logos e regra de fase).

## Testes

- `qr-download`, `qr-layout`, `print-order`, `pwa`, testes de `invitations` e o leitor `jsqr` continuam lendo o QR com o símbolo novo.
- Conferência manual: imprimir um A5 em preto e branco e ler o QR com dois celulares.

Imagens que a versão anterior do app pede em uso (`3d/cam-*`, `embalagens/wrap-*`, `label-*`, `fx/*`, `exemplo/*`, `video/*`, `ref/cam-*`, `ref/label-*`) ficam em `public/` por 90 dias depois da publicação: quem estiver com o app aberto na hora da troca ainda roda o código antigo.
