# Prime Basketball Manager

Simulador arcade de gestão de basquete 100% no navegador (HTML, CSS e JavaScript puro com ES Modules), projetado para hospedagem estática no GitHub Pages.

## Status do Roadmap
- **Fase 0 & Fase 1:** Universo procedural determinístico (30 franquias, 450 jogadores), persistência local (IndexedDB + fallback `localStorage`), múltiplos slots, exportação/importação `.json` e interface navegável.
- **Fase 2:** Motor de simulação arcade (`v2.0.0`) determinístico por posses, rotação/fadiga/faltas, camada arcade, simulação ao vivo em texto e Box Score completo.
- **Fase 3:** Temporada completa (82 jogos, calendário realista, classificação, líderes, prêmios, Play-In, Playoffs 2-2-1-1-1, histórico e rollover), com Web Worker.
- **Fase 4 (Atual):** Gestão de Elenco, Táticas (presets e 240 min), Finanças (cap, luxury tax progressivo, exceções, projeção plurianual), Trade Machine com picks e IA, Free Agency e Transações.
- **Fase 5 (Próxima):** Draft, Evolução e Histórico de Longo Prazo.

## Como executar localmente
Por usar ES Modules (`type="module"`), sirva a raiz do projeto via HTTP local:

```bash
python -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Testes automatizados
```bash
node --test tests/phase1.test.mjs tests/phase2.test.mjs tests/phase3.test.mjs tests/phase4.test.mjs
```
Para rodar os harnesses no navegador via servidor HTTP local, acesse `/tests/engine.html` (Fase 2), `/tests/season.html` (Fase 3) e `/tests/gm.html` (Fase 4).
