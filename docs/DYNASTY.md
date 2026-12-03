# Dynasty: Draft, Evolução e História — Prime Basketball Manager (Fase 5)

## 1. Prospectos & Scouting (`js/draft/prospects.js`)
- 90 prospectos gerados por classe (60 draftáveis + 30 não draftados que entram na Free Agency).
- Força da classe: `weak`, `average`, `strong` e `generational` (~5%).
- Névoa de scouting: atributos e potencial exibidos como faixas `[min, max]` cuja amplitude depende de `team.scouting` (1–10), idade e origem internacional.

## 2. Loteria, Ordem & Proteções (`js/draft/lottery.js`, `order.js`, `protections.js`)
- 14 times fora dos playoffs disputam o Top 4 sem reposição com odds NBA (`14.0%`, `14.0%`, `14.0%`, `12.5%`, ..., `0.5%`).
- 1ª rodada: 1–14 loteria, 15–30 playoffs em ordem inversa (campeão em 30º). 2ª rodada: ordem inversa geral.
- Proteções (`top N`, `lottery`): se ativadas, o time original mantém a pick e a obrigação rola desprotegida para o ano seguinte (ou converte em 2ª rodada).

## 3. Contratos Rookie & Stash (`js/draft/rookieContract.js`, `draft.js`)
- 1ª rodada: 4 anos (2 garantidos + opções de time nos anos 3 e 4); escala de `$10.5M` (#1) a `$2.4M` (#30).
- 2ª rodada: 2 anos (1 garantido + opção de time no ano 2), salário mínimo.
- Elenco com 15 jogadores: calouro é armazenado em `team.stashed` sem ocupar folha até liberação de vaga.

## 4. Evolução, Regressão & Aposentadoria (`js/development/`)
- Evolução combinada por curva etária (`≤21`: +3.2; `22–24`: +2.0; `25–27`: +0.5; `28–30`: -0.3; `31–33`: -1.8; `34+`: -3.6), gap de potencial, minutos jogados e `team.development` (1–10).
- Aposentadoria a partir dos 32 anos (forçada aos 42), removendo contrato sem dead money.

## 5. Carreiras, Recordes & Hall da Fama (`js/history/`)
- Livro de recordes Top 10 (jogo, temporada, carreira, time).
- Hall da Fama: elegível após 3 anos de aposentadoria, 0–3 induzidos/ano acima do corte (`score ≥ 28`).
