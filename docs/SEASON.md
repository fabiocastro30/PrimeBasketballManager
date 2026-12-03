# Season, Calendar & Playoffs — Prime Basketball Manager (Fase 3)

## 1. Estrutura da Temporada
`regular (82 jogos)` → `playin (7º–10º)` → `playoffs (4 rodadas melhor de 7)` → `offseason (arquivo + rollover)`

- **Janela Regular:** 20/out a 12/abr (~175 dias), com All-Star Break de 7 dias em fevereiro (`12/fev` a `18/fev`) sem jogos.
- **Calendário:** 1.230 jogos no total (82/time, exatamente 41 casa e 41 fora):
  - 58 jogos ida e volta contra os 29 adversários;
  - 8 jogos extras (1H/1A) contra os 4 rivais de divisão;
  - 16 jogos extras contra os 10 adversários da conferência fora da divisão (6×2 jogos + 4×1 jogo balanceado 2H/2A).
- **Desgaste entre jogos (`startingFatigue`):** `0` dias de descanso (back-to-back) → `-8`; `1` dia → `-3`; `2+` dias → `0`.

## 2. Classificação e Desempates
Critérios em ordem:
1. Percentual de vitórias (`PCT`)
2. Confronto direto (`H2H`)
3. Campanha na divisão (se mesma divisão)
4. Campanha na conferência
5. Saldo de pontos (`Diff`)
6. Hash determinístico da `seed`

## 3. Estatísticas, Líderes e Prêmios
- Acumulação incremental separada em `regular` e `playoffs` (`js/season/stats.js`).
- Qualificadores de líderes: ≥ 70% dos jogos do time; mínimos proporcionais de tentativas para `FG%`, `3P%`, `FT%` e `TS%`.
- Prêmios (`js/season/awards.js`): `MVP`, `DPOY`, `ROY`, `6MOY`, `MIP`, `All-NBA` (1º/2º/3º), `All-Defensive` (1º/2º) e `Finals MVP`.

## 4. Play-In, Playoffs e Rollover
- **Play-In:** 7×8 (vencedor = seed 7), 9×10 (perdedor eliminado), perdedor(7×8) × vencedor(9×10) (vencedor = seed 8).
- **Playoffs:** chaveamento fixo `1×8`, `4×5`, `3×6`, `2×7` sem reseed; séries melhor de 7 no formato `2-2-1-1-1`.
- **Rollover (`js/season/rollover.js`):** arquiva a temporada em `league.history`, incrementa `seasonYear`, limpa estatísticas/playoffs e executa hooks plugáveis `offseasonSteps` (reservados para Fases 4 e 5).
