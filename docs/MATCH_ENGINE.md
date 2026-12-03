# Match Engine — Prime Basketball Manager (`v2.0.0`)

## 1. Arquitetura Pura e Determinística
O motor em `js/engine/` não acessa DOM, `localStorage` nem `Date.now()`, estando pronto para execução em Web Worker na Fase 3.

- **Fonte da verdade:** `EventLog` (`state.events`). O Box Score (`boxscore.js`) é reconstruído integralmente a partir dos eventos, garantindo resultado idêntico entre modo instantâneo (`simulateGame`) e modo ao vivo (`createGameSession().advance()`).
- **Duas streams de RNG:** `outcomeRng` (`seed::outcome`) controla todas as probabilidades da partida; `flavorRng` (`seed::flavor`) controla apenas variações de texto da narração pt-BR (`narration.js`).

## 2. Regras e Relógio
- **Períodos:** 4 quartos de 12 minutos (`720s`) + prorrogações de 5 minutos (`300s`) até desempatar.
- **Shot clock:** `24s` (média ~`14s` por posse conforme `tactics.pace`).
- **Faltas:** bônus a partir da 5ª falta coletiva por período; 6 faltas individuais eliminam o jogador (com regra arcade de emergência caso o elenco fique sem 5 elegíveis).
- **Timeouts:** 7 por time; a IA solicita em runs `≥ 8–0`, fadiga baixa ou fim de jogo, recuperando fadiga e reduzindo o momentum adversário.

## 3. Probabilidades-Base e Modificadores
| Ação | Base | Atributo Principal |
|---|---|---|
| Transição (garrafão) | `0.635` | `finishing` |
| Garrafão (meia-quadra) | `0.575` | `finishing` |
| Post-up | `0.500` | `finishing` + `athleticism` |
| Média distância | `0.405` | `shooting` + `finishing` |
| 3 pts (canto) | `0.385` | `shooting` |
| 3 pts (arco) | `0.350` | `shooting` |
| Lance livre | `0.770` | `shooting` |

Modificadores somados e limitados entre `0.02` e `0.95`: habilidade (`±0.07`), defesa adversária, fadiga, momentum (`-10..+10`), hot hand (`+0.02` por 3 posses após 3 cestos seguidos), fator casa (`+0.016` / `-0.006` visitante) e clutch (`iq` nos últimos 5 min com diferença `≤ 5`).

## 4. Calibração Observada (1.000 jogos)
- **Performance:** `4.05 ms/jogo` (< 5 ms).
- **Médias por time/jogo:** `115.5` pts · `47.3%` FG · `33.5` 3PA (`36.2%`) · `21.1` FTA (`78.8%`) · `25.1` AST · `13.7` TO · `7.8` STL · `4.1` BLK · `102.1` pace · `112.9` ORtg · `59.1%` vitória em casa.
