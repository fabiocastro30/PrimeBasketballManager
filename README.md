# Prime Basketball Manager

Simulador arcade de gestão de basquete 100% no navegador (HTML, CSS e JavaScript puro com ES Modules), projetado para hospedagem estática no GitHub Pages.

## Status do Roadmap
- **Fase 0 & Fase 1:** Universo procedural determinístico (30 franquias, 450 jogadores), persistência local (IndexedDB + fallback `localStorage`), múltiplos slots, exportação/importação `.json` e interface navegável.
- **Fase 2 (Atual):** Motor de simulação arcade (`v2.0.0`) determinístico por posses, rotação/fadiga/faltas, camada arcade (momentum, hot hand, clutch, timeouts), simulação ao vivo em texto e Box Score completo.
- **Fase 3 (Próxima):** Temporada regular, calendário, classificação e Playoffs.

## Como executar localmente
Por usar ES Modules (`type="module"`), sirva a raiz do projeto via HTTP local:

```bash
python -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Testes automatizados
```bash
node --test tests/phase1.test.mjs tests/phase2.test.mjs
```
Para rodar o harness de calibração (1.000 partidas) no navegador, acesse `/tests/engine.html` via servidor HTTP local.
