# Release & Deploy — Prime Basketball Manager

## 1. Arquitetura Estática
- 100% HTML/CSS/JavaScript puro (ES Modules, sem build step), compatível com GitHub Pages via `.nojekyll` e roteamento por hash (`#/...`).

## 2. Deploy Automatizado (`.github/workflows/deploy.yml`)
- Acionado automaticamente em `push` na branch `main`.
- **Observação:** Repositórios privados exigem GitHub Pro/Team/Enterprise para hospedar GitHub Pages; em alternativa, o projeto pode ser tornado público ou publicado diretamente no Cloudflare Pages / Netlify sem etapa de build.

## 3. Checklist de Verificação Pré-Release
- `node --test tests/phase1.test.mjs tests/phase2.test.mjs tests/phase3.test.mjs tests/phase4.test.mjs tests/phase5.test.mjs tests/phase6.test.mjs`
- Harnesses no navegador: `/tests/engine.html`, `/tests/season.html`, `/tests/gm.html`, `/tests/dynasty.html`.
