# Prime Basketball Manager

Simulador arcade de gestão de basquete 100% no navegador (HTML, CSS e JavaScript puro com ES Modules), projetado para hospedagem estática no GitHub Pages.

## Status do Roadmap
- **Fase 0 & Fase 1 (Atual):** Universo procedural determinístico (30 franquias, 450 jogadores), persistência local (IndexedDB + fallback `localStorage`), múltiplos slots, exportação/importação `.json` e interface navegável.
- **Fase 2 (Próxima):** Motor de simulação arcade de partidas com Box Score completo.

## Como executar localmente
Por usar ES Modules (`type="module"`), sirva a raiz do projeto via HTTP local:

```bash
python -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Testes automatizados
```bash
node --test tests/phase1.test.mjs
```
