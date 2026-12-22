---
status: complete
---

# Especificação funcional: nova marca

## 1. Regra de cor

| Situação do evento | Cor de fase | Sempre acompanhada de |
|---|---|---|
| Antes da festa, durante e com fotos guardadas | azul `#00A4D1` | cadeado + palavra ("Guardada", "Revela às 23h") |
| Fotos reveladas | laranja `#FF5B2E` | ícone de foto + palavra ("Revelada") |

1. O obturador do convidado é **azul** enquanto há revelação por vir: a foto que ele tira vai para o filme.
2. Evento **sem revelação** mostra as fotos na hora. Ele usa a cor de revelada desde o começo, sem cadeado nem contagem, e o obturador acompanha.
3. "Revelar agora" é o único botão laranja, porque ele causa a revelação.
4. Ação comum (continuar, salvar, criar, pagar) usa tinta sobre papel ou papel sobre tinta. Nunca azul ou laranja.
5. Seleção (chip, aba, etapa, rádio, chave) usa tinta, com marca de forma além da cor.
6. Erro usa vermelho rosado, sempre com ícone e texto.
7. Azul e laranja têm quase a mesma luminosidade (1,07:1). Quem não distingue as cores precisa entender a fase pelo ícone e pela palavra.
8. Foto guardada aparece como quadro azul liso com cadeado. **Nunca** como negativo da foto real: negativo se desfaz em segundos e vazaria a surpresa.
9. Exceção: os quadros azuis e laranja que só decoram, vindos do protótipo aprovado, ficam como estão. Eles não dizem a fase de nenhum evento, então não levam ícone nem palavra.

## 2. Aparência por superfície

| Superfície | Rotas | Aparência |
|---|---|---|
| Site | `/`, `/precos`, `/oferta`, `/ajuda`, `/exemplo`, `/termos`, `/privacidade`, `/email/sair` | clara, fixa |
| Anfitrião | `/criar`, `/entrar`, `/eventos`, `/painel`, `/conta` | segue o aparelho (claro ou escuro) |
| Convidado | `/e`, `/q`, `/c` | escura, fixa |
| Sistema | `/offline`, erro, não encontrada | escura |
| Master | `/master` | continua no estilo atual; só trocam símbolo, letras e tom do laranja |

Não há chave de aparência dentro do app. `/entrar` serve também a convidado com código, e segue o aparelho.

## 3. O que muda por área

- **Landing:** nova composição, mascotes, demo jogável com quatro festas (casamento, aniversário, formatura e carnaval), 4 fotos cada, e revelação. Conteúdo comercial continua vindo das mesmas fontes.
- **Convidado:** festa, câmera, fotos, você, folhas, estados vazios, espera e momento da revelação.
- **Anfitrião:** entrada, assistente de criação, eventos, painel por fases, convites, QR, plano, pagamento e downloads.
- **Peças:** ícone, PWA, prévias de link, convite A5, QR, e-mail da revelação e tela de abertura.

"Laboratório" vira "Filme" em todo texto visível. Identificadores internos podem continuar.

## 4. O que não pode se perder

Na landing:

- Erro de login (`LoginErrorBanner`), menu de conta, "Minhas câmeras", eventos conhecidos, avisos de armazenamento e de servidor.
- "Tenho um convite" para `/entrar#codigo`, com `prefetch={false}`.
- CTA "Criar a câmera do meu evento", fixo no rodapé do celular, e a frase legal de Termos e Privacidade junto dele.
- Link da oferta com os UTMs atuais, preços de `loadPublicTiers()`, contato de vendas, FAQ de `faq.ts`.
- JSON-LD, título, descrição, canonical e atributos `data-cta`.
- Rodapé do site.

No app:

- Fila de envio, prévia da última pose, contagem de poses e filme 35 mm.
- Carimbo de data nas fotos (Share Tech Mono, âmbar `#FFA23A`). Ele fica impresso na foto e não muda.
- Cores das embalagens (`--wrap-*`), que espelham as texturas 3D e os impressos.
- Impressos já enviados: QR e links antigos continuam válidos.

## 5. Casos de borda

| Caso | Comportamento |
|---|---|
| Navegador sem `:has()` (Safari anterior a 15.4) | tudo escuro e legível |
| Sem WebGL, economia de dados ou movimento reduzido | mascotes em imagem estática; o 3D nem é baixado |
| Nome com letra fora do latim estendido ou emoji | cai para a letra do sistema, sem quadrado vazio |
| Preço longo ("R$ 189,90") em cartão estreito | não quebra: M PLUS 2 com `nowrap` |
| Texto a 200% | nada cortado, nenhum botão coberto |
| Revelação com movimento reduzido | troca por esmaecimento, sem flash |
| Flash da câmera | no máximo 2,5 por segundo |
| PWA instalado | ícone antigo fica até o sistema atualizar; nome e atalhos iguais |
| Prévia de link em conversa antiga | WhatsApp mantém a imagem antiga em cache; não há ação |

## 6. Fora do escopo

- Redesenhar o Master.
- Mudar preços, planos, retenção ou textos legais.
- Publicar as Edge Functions `reveal-emails` e `smart-album-worker`.
- Remover a tela antiga do convidado (só existe em desenvolvimento). Ela recebe os tokens e nada mais.

## 7. Aceite

1. Nenhum texto abaixo de 4,5:1 (3:1 a partir de 24 px, ou 18,66 px em negrito) nas telas da matriz, medido em pixel.
2. Todo uso de cor de fase tem ícone e palavra. Exceção: os quadros decorativos da seção 1, regra 9.
3. Toda ação tem alvo de pelo menos 44 × 44 px no celular. Exceção: link dentro de frase, que segue a altura da linha.
4. Sem rolagem horizontal a 320, 390, 768 e 1440 px.
5. Todos os testes existentes passam. Só mudam os que citam texto que mudou de nome.
6. Landing no celular: LCP até 2,5 s e CLS até 0,1 na mesma medição em que a atual foi medida.
7. Liberação explícita do Mazinho antes do merge.
