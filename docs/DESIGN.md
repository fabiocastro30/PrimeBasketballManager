# Design System — Prime Basketball Manager

## 1. Identidade Visual ("Broadcast Arcade")
- Tema único escuro de alto contraste (`css/tokens.css`, `css/base.css`), com cor primária e secundária da franquia selecionada injetadas dinamicamente em `--accent` e `--accent-secondary`.
- Tipografia tabular (`font-variant-numeric: tabular-nums`) em placares, relógios, salários e box scores.

## 2. Modo TV (`js/ui/screens/gameLive.js` + `js/visual/`)
- Placar ao vivo com barras de momentum, indicador de **CLUTCH**, banners de **8–0 RUN** e **ON FIRE**, flash em **Buzzer Beater** e controles `1x / 2x / 4x`, pausar, pular período e simular até o fim.
- Camada de tradução desacoplada (`js/visual/visualEvents.js`) pronta para futura quadra 2D sem alterar o motor.
- Áudio sintetizado via WebAudio (`js/visual/audio.js`) com mute por padrão e persistência em `localStorage`.

## 3. Acessibilidade e Navegação
- Skip link (`#main-content`), `:focus-visible`, `aria-live="polite"` no placar/feed, `prefers-reduced-motion` e `prefers-contrast: more`.
- Alvos táteis mínimos de `44×44 px` no mobile.
- Command Palette (`Ctrl+K` / `⌘K`) e atalhos (`S`, `L`, `?`, `Esc`).
