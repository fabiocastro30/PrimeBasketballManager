# Gestão GM, Táticas, Cap, Trocas & Free Agency — Prime Basketball Manager (Fase 4)

## 1. Economia e Cap (`js/gm/salary.js`)
- **Salary Cap:** `$140.0M` | **Piso Salarial:** `$126.0M` (90%) | **Luxury Tax:** `$170.0M`
- **Luxury Tax Progressivo:** `$1.50` ($0–5M), `$1.75` ($5–10M), `$2.50` ($10–15M), `$3.25` ($15–20M), `$4.25` ($20M+).
- **Exceções:** MLE (`$12.9M`), Bi-Annual (`$4.7M`), Mínimo (`$1.2M–$3.4M` por experiência) e Bird Rights (até `120%` do salário anterior ou máximo).
- **Contratos com Opções:** `option: "team" | "player" | null` no último ano; avaliadas na offseason antes da Free Agency.

## 2. Táticas e Rotação (`js/gm/tactics.js`, `js/gm/rotation.js`)
- **5 Presets:** Equilibrado, Pace & Space, Grit & Grind, Run & Gun, Foco na Estrela.
- **Rotação:** 5 titulares por posição, minutos normalizados para exatamente **240** (`≥ 8` jogadores ativos) e sincronização automática após trocas ou dispensas.
- **Efeitos no Motor:** `offenseFocus`, `defenseScheme` (`man`/`zone`/`switch`), `defenseAggression`, `crashBoards`, `clutchOption` e penalidade fora de posição (`-5%` por passo).

## 3. Trade Machine e Picks (`js/gm/trade.js`, `js/gm/value.js`)
- **Picks:** 1ª e 2ª rodadas para os 4 drafts futuros, com suporte a proteções (`top N`, `lottery`).
- **Validação:** matching salarial (`125% + $100K` acima do cap), elenco final entre `12` e `15` jogadores, regra **Stepien** (não ficar 2 anos seguidos sem 1ª rodada), prazo de trocas (`5 de fevereiro`) e bloqueio de 60 dias pós-troca.
- **IA:** avalia talento, curva etária, potencial, contrato, opções, necessidades de posição e timeline (`winNow`, `balanced`, `rebuild`).

## 4. Free Agency, Waive & Offseason (`js/gm/freeagency.js`, `js/gm/offseason.js`)
- **Interesse:** `0.50·dinheiro + 0.20·papel + 0.15·time + 0.10·mercado + 0.05·lealdade` (`≥ 0.65` aceita, `0.45–0.65` contraproposta, `< 0.45` recusa).
- **Waive:** libera vaga e converte salário em `deadMoney` no cap da temporada.
- **Offseason:** decrementa contratos, processa opções, move expirantes para FA, reabastece pool e preenche elencos da IA (`12–15`).
