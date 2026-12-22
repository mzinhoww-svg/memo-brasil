---
status: complete
---

# O que muda

## 1. Regras para todas as telas

1. **Câmera do evento = pelúcia da embalagem.** Festa laranja, Casamento branca e dourada, Aniversário azul, Noite verde. A câmera metálica sai de todas as telas do cliente.
2. **Todo carregamento diz o que está fazendo.** Texto visível ("Abrindo seus eventos"), mascote, e movimento que avança. Passou de 6 s: "Está demorando mais que o normal". Passou de 15 s: botão "Tentar de novo". Bloco cinza sem texto deixa de existir em tela inteira.
3. **Todo botão que espera mostra o giro e o verbo** ("Criando câmera…"), sem mudar de largura.
4. **Toda tela tem saída visível**: voltar, fechar ou ir ao painel.
5. **Tela vazia ensina o próximo passo**, com mascote, uma frase e um botão.
6. **Uma cor cheia por tela, com significado.** Azul: guardada. Laranja: revelada. Fora disso, tinta e papel.
7. Movimento reduzido mostra a tela parada e completa.

## 2. Fim do cadastro (`/criar/pronto/[id]`)

- Topo: "Ir para o painel" sempre visível, sem rolar.
- Campo azul com a pelúcia da embalagem, "A câmera de X está pronta", confete uma vez.
- **Oferta logo abaixo do título, antes dos botões**, inteira na primeira dobra em 390 × 844: preço cheio riscado, preço com desconto em número grande, até quando vale, botão "Quero 150 convidados por R$ 19,90".
- A oferta abre **direto o pagamento** daquele plano. Voltar do pagamento, vindo da oferta, cai no painel e não na lista de planos.
- Depois: "Compartilhar convite", "QR para as mesas", "Administrar o evento".
- Avisos por WhatsApp no fim.
- Sem oferta (evento pago ou oferta vencida), os botões sobem.

## 3. QR para as mesas (`/painel/[id]/qr`)

- Placa em pé, na cor escolhida (azul, laranja, papel, tinta), com frase grande, QR em bloco branco, instrução e nome do evento.
- **Tudo que é frase se edita ali**: frase grande (até 60 letras) e instrução (até 110). Sugestões prontas que se aplicam com um toque.
- O texto fica guardado neste aparelho, por evento. (Guardar na conta exige mudança no banco; fica para depois se fizer falta.)
- "Baixar a placa" gera imagem A5 em 300 dpi com o que está na tela. "Só o QR code" abre as opções de hoje.
- Contraste do QR sempre preto sobre branco, em qualquer cor.

## 4. Assistente de criação

- Sai a folha sobre fundo cinza com alça falsa. A tela é inteira, com barra de progresso no alto e a câmera do evento presente em todos os passos.
- Passo 1 escolhe entre as quatro pelúcias. Passo 2 mostra a placa com o nome digitado. Passo 4 usa azul e laranja na linha do tempo. Passo 6 usa fotos de festa com gente.
- Nenhum passo deixa mais de um terço da altura vazio em 390 × 844.

## 5. Painel do anfitrião

- Cada aba abre com um bloco de topo próprio, com o dado que importa naquela aba, e não com lista cinza.
- Plano: a oferta aparece no próprio cartão (de R$ 29,90 por R$ 19,90). O cartão nunca mostra preço diferente do botão.
- Conteúdo, Programação, Downloads e Convidados vazios: mascote, frase, botão.
- "O sim" só aparece na programação sugerida quando o evento é casamento.
- "Encerrar o filme agora" sai da pilha de ajustes e vai para o fim, separado.

## 6. Convidado, pagamento, revelados, conta

Mesmas regras da seção 1. Pagamento não leva mascote em erro. Tela da câmera do convidado não muda de função.

## 7. Master

Mesmas letras, símbolo e estados de espera com texto. Sem mascote e sem confete. Tabelas e números continuam densos.

## 8. Casos de borda

- Nome do evento com 60 letras: título em até 3 linhas, sem cortar; na placa, a frase é que manda.
- Oferta que chega depois da tela: o espaço não empurra o botão que a pessoa está tocando.
- Sem internet: a espera vira "Sem conexão" com "Tentar de novo".
- Pagamento indisponível: a tela atual de aviso continua, com saída para o painel.
