# Login do anfitrião pelo WhatsApp (Revela)

Telefone é a primeira opção; o Google continua embaixo. Tudo desligado até a flag `login_whatsapp` ser ligada.

## Por que a pessoa manda o código (e não o contrário)
O `wa-gateway` só envia para quem já escreveu para o chip (`409 NO_OPT_IN`), e disparar código para número desconhecido é o
padrão que a Meta pune. Então o login é "código de volta":
1. `/entrar/anfitriao` pede o número (e, à parte, a caixa nunca pré-marcada de ofertas).
2. `whatsapp-login` (`action: start`) grava o pedido (só o SHA-256 do segredo) e pede ao gateway um código de opt-in com subject
   `login.<pedido>`. A tela abre o WhatsApp com "Quero entrar no Revela e receber os avisos do meu evento. Código: REV-XXXX".
3. A pessoa envia. O gateway chama `whatsapp-webhook` (`optin.confirmed`); `login_wa_confirm` só aceita se o número que mandou for o
   digitado (com ou sem o 9 extra).
4. A tela pergunta a cada 2,5 s (só com a aba visível, e na hora em que a pessoa volta do WhatsApp). `action: poll` consome o pedido
   (uso único, 15 min), acha a conta (avisos confirmados por WhatsApp → telefone da conta → conta nova), emite um link mágico no
   servidor e liga os avisos do anfitrião (`host_whatsapp`). Ofertas só com a caixa marcada (`user_contact_phone.marketing_optin`).
5. `SAIR` depois do login chega com o subject `login.<pedido>` e revoga os avisos da conta que entrou.

**O login não espera nenhuma mensagem nossa sair**, então a fila lenta (regra 1) nunca segura ninguém na porta. A resposta do bot
("Pronto, você entrou") é só confirmação.

Conta Google antiga: o número abre a mesma conta se a pessoa já confirmou os avisos do anfitrião por WhatsApp. Sem isso, o número cria
uma conta nova (a tela explica: "entre com o Google uma vez e ative os avisos").

Risco que fica: alguém que convença outra pessoa a enviar a mensagem pronta (com o número dela digitado do lado de lá) entra na conta
dela. A mensagem diz claramente "Quero entrar no Revela" e o bot avisa do acesso com a saída por SAIR.

## Ritmo de envio (regras do operador, 16/12/2026)
- `wa_pacing`: uma vaga para todas as filas; cada envio reserva a próxima 60 a 90 s depois (sorteado). O worker manda 1 pessoa por
  rodada e só se a vaga couber em 12 s (o pg_cron corta a conexão em 20 s).
- 3 a 5,5 s de espera aleatória antes de cada mensagem (`jitterMs`).
- Só texto, sempre pela fila do gateway.
- **Pendente no gateway (fora deste repositório):** as respostas automáticas a opt-in e login saem ~1 s depois (`REPLY_GAP_MS`), fora
  da vaga de 60 a 90 s.

## Presente de boas-vindas (régua de ofertas, item 1)

Quem termina o assistente sem escolher faixa cai em `/criar/pronto/<id>`, que chama `claim_welcome_offer`: 20% em qualquer plano pago
por 72 h (nunca depois do fim da festa), só para evento grátis criado nas últimas 24 h. Aparece na tela (cartão "Presente de boas-vindas")
e no painel enquanto vale; não manda WhatsApp. Quem veio da home com `?plano=` vai direto ao plano e não ganha o presente.
Usa a mesma linha de `upgrade_offers` da oferta de limite: se o limite chega com o presente valendo, a oferta vira "limite"
(20%, sem somar, prazo = o mais longo) e o aviso de limite sai como antes. Migração `20261217000200_presente_boas_vindas.sql`,
teste `55_presente_boas_vindas.test.sql`.

## Link que entra já logado (mensagens ao anfitrião)

Cada mensagem da fila do anfitrião leva `/entrar/link/<chave>` no lugar do link comum da mesma tela. A chave nasce na hora do envio
(`host_link_mint`), é de uso único e vale 24 h. Só sai com a flag `login_whatsapp` ligada e para quem está com os avisos confirmados.
Na página, `whatsapp-login` (`action: "link"`) gasta a chave e devolve o token do link mágico; o navegador abre a sessão e segue
para a tela. Vencida, já usada ou de quem saiu (SAIR): vai para `/entrar/anfitriao?next=<tela>`. A chave só é gasta pelo JavaScript
da página, então a prévia de link do WhatsApp não a consome. Se a chave não sair, a mensagem vai igual com o link comum.
Migração `20261217000300_link_logado.sql`, teste `56_link_logado.test.sql`.

## Publicar (depois do ok)
```
supabase db push                                      # 20261217000100_login_whatsapp.sql
supabase functions deploy whatsapp-login --no-verify-jwt
supabase functions deploy whatsapp-webhook --no-verify-jwt
supabase functions deploy whatsapp-dispatch --no-verify-jwt
select public.admin_set_feature_flag('login_whatsapp', true, '{}', 'login do anfitrião pelo WhatsApp');
```
Desligar: a mesma RPC com `false` (as telas voltam a mostrar só o Google).
