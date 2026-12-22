---
status: complete
---

# Fase 6: Peças da marca

## O que faz

Leva o símbolo, as cores e a letra nova para tudo que sai da tela: ícone, prévia de link, câmeras 3D com lettering, convite, QR e e-mail. Imagem servida pelo navegador que muda ganha nome novo; o arquivo antigo fica em `public/`, porque há link e mensagem apontando para ele.

## Passos

1. **Logos.** `design-system/revela/logos` passa a ter símbolo (marca, tinta, uma cor), palavra em Dela convertida em curvas e marca completa. `gen-revela-assets.mjs` gera tudo a partir dali.
2. **Ícone e PWA.** `public/pwa/revela-{192,512}.png`, `revela-maskable-512.png`, `revela-apple-180.png` e `favicon.ico` de 16, 32 e 48 px. No tamanho pequeno, o desenho perde o brilho e engrossa o flash. No mascarável, as duas metades vão até a borda e a lente cabe no círculo de 80%. `manifest.ts`, `layout.tsx`, `notifications.ts` e testes apontam para os nomes novos; `id`, `start_url` e `name` ficam.
3. **Prévia de link.** `scripts/gen-previas.mjs` monta em HTML e fotografa: `public/og/revela-turma.jpg` (1200 x 630) e `revela-turma-quadrada.jpg` (600 x 600). Sem preço. Sai a convenção de arquivo `opengraph-image.jpg`, cujo endereço não se controla, e entra imagem explícita nos metadados.
4. **Câmeras 3D.** `design-system/revela/codigo/blender` renderiza com o módulo `bpy`: textura nova em Dela e M PLUS 2, mesmas cores e mesma posição de câmera, para a homografia dos nomes continuar valendo. Saem com e sem textos do evento, mais a inclinada e a cena da mesa.
5. **QR.** Matriz sempre H. `QrSvg` e o arquivo novo "com o símbolo" levam margem de 4 módulos e o símbolo no centro; os arquivos puros continuam puros. Tinta `#0B0C0F`.
6. **Convite A5 e cartão de mesa.** Tinta nova, símbolo novo, título em Dela.
7. **E-mail.** Cores literais novas e letra do sistema; função não publicada.
8. **Abertura.** Símbolo sobre azul, até 600 ms.
9. **Master.** Conferir símbolo e tom do laranja; aparência igual.
10. **Documentação.** `DESIGN.md`, `design-system/revela/README.md` e `codigo/tokens.css`.

## Testes

- `qr-marca.test.ts`: QR com símbolo decodifica em tamanho de tela e de impressão, em cinza, desfocado e com ruído; matriz é H; margem de 4 módulos; módulos em tinta.
- `pecas.test.ts`: todo arquivo citado no manifesto e nos metadados existe e tem o tamanho declarado; ícones fora da borda segura; prévias abaixo de 300 KB; nada em `src` aponta para arquivo com a marca antiga; símbolo dos arquivos é o mesmo do componente.
- `reveal-email.test.ts`: cores novas e contraste do botão.
- `qr-download.spec.ts`: baixa o PNG com símbolo e lê o endereço.
