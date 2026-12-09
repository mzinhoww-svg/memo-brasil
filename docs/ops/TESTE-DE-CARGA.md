# Teste de carga (100 convidados)

Script (defina `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`): `node scripts/carga-convidados.mjs <convidados> <fotos> <rampaSegundos> <codigo> <eventId>`.
Simula o fluxo real: login anônimo → `join_event` → `begin_photo` → upload (foto + miniatura) → `finalize_photo` → lista e assinatura do álbum.

Como rodar: criar um evento com `is_test = true` (código de 8 letras sem 0/1/O/I, `capacity` ≥ convidados), rodar, e depois apagar: enfileirar os objetos em `storage_purge_queue`, apagar o evento e os usuários anônimos dos participantes.

## Resultado em 2026-12-09 (100 convidados × 10 fotos, entrada em 30 s, rodando dos EUA)
| | antes | depois (`20261209000100_photos_select_por_evento`) |
|---|---|---|
| álbum (lista) | 64 de 100 com erro 57014; p95 21 s | 0 erros; p95 0,4 s |
| begin_photo / finalize_photo p95 | 4,6 s / 5,7 s (pico 22 s) | 0,16 s / 0,16 s |
| falhas totais | 64 | 0 |

Causa: a política `photos_select` chamava `can_see_photo(id)` por foto (~0,36 ms cada, mais as consultas aninhadas). Agora é decidida por evento.
Limite do teste: medido dos EUA; do Brasil soma-se ~0,2 s por ida e volta ao banco.
