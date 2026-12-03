# Prime Basketball Manager — Game Design (Fase 0 / Fase 1)

## 1. Visão Geral
Simulador de gestão de basquete com pegada arcade e foco em longevidade, rodando 100% no navegador (HTML/CSS/JS puro com ES Modules, sem etapa de build), preparado para hospedagem no GitHub Pages.

## 2. Estrutura da Liga
- **Franquias:** 30 times fictícios com cidades reais, divididos em 2 conferências (**East** e **West**) e 6 divisões de 5 times.
- **Elencos:** 15 jogadores por time (450 jogadores ativos na liga), exatamente **3 jogadores por posição** (`PG`, `SG`, `SF`, `PF`, `C`).
- **Profundidade (`depth`):** `0..4` titulares, `5..9` rotação principal, `10..14` fundo de banco, ordenados por `overall` decrescente na criação.

## 3. Atributos e Overall
Cada jogador possui **7 atributos** na escala **25–99**:
1. `finishing` (Finalização)
2. `shooting` (Arremesso)
3. `playmaking` (Armação)
4. `defense` (Defesa)
5. `rebounding` (Rebote)
6. `athleticism` (Atleticismo)
7. `iq` (QI de Jogo)

O **Overall (`overall`)** é a média ponderada dos 7 atributos conforme os pesos da posição (`POSITION_PROFILES[pos].weights` em `js/data/positions.js`), arredondada e limitada entre `25` e `99`.

## 4. Economia e Contratos
Todos os valores monetários são armazenados em **milhares de dólares ($ mil)**:
- **Salary Cap:** `$140.0M` (`140000`)
- **Luxury Tax:** `$170.0M` (`170000`)
- **Salário Mínimo:** `$1.2M` (`1200`)
- **Salário Máximo:** `$55.0M` (`55000`)

Fórmula salarial (`computeSalary`):
- `effectiveOvr = overall + max(0, potential - overall) * (age <= 23 ? 0.22 : 0.05)`
- `norm = clamp((effectiveOvr - 58) / 36, 0, 1)`
- `base = MIN_SALARY + (norm ^ 2.45) * (MAX_SALARY - MIN_SALARY)`
- Multiplicado por ruído controlado (`0.94..1.06`), arredondado para múltiplos de `$50K` e limitado ao intervalo `[MIN_SALARY, MAX_SALARY]`.

Times podem iniciar acima do Salary Cap (`capSpace < 0`), refletindo a dinâmica real da liga.

## 5. Determinismo
Toda geração usa `Mulberry32` inicializado com hash FNV-1a da `seed`. A mesma `seed` gera exatamente os mesmos 30 times e 450 jogadores.
