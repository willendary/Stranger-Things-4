# Stranger Things — The Upside Down

RPG de ação, exploração e sobrevivência em Pixel Art HD para **Web (Desktop e Mobile)** e **Android**, com campanha offline de 7 capítulos, 8 mapas interconectados, 6 personagens jogáveis com árvores de evolução, 3 puzzles, chefes em múltiplas fases, áudio synth Web Audio, acessibilidade e controles táteis.

> **Aviso de projeto independente de fã (sem vínculo oficial):** este projeto é independente, sem fins comerciais e **não possui qualquer afiliação, patrocínio, aprovação ou endosso** da Netflix ou dos detentores de direitos de *Stranger Things*. Toda a programação, arte pixel art procedural, trilha synth Web Audio e textos do jogo foram criados de forma autoral.

## Screenshots Reais

| Tela Inicial | Exploração em Hawkins (1986) | Pausa, Acessibilidade & Save |
| :---: | :---: | :---: |
| ![Tela inicial com seleção de 6 personagens](public/screenshots/title-screen.png) | ![Exploração no Centro de Hawkins com HUD e minimapa](public/screenshots/hawkins-gameplay.png) | ![Menu de pausa com áudio, acessibilidade e backup JSON](public/screenshots/pause-accessibility.png) |

## Informações Públicas, Versão e Requisitos

- **Versão atual:** `v1.0.0`
- **Página pública (GitHub Pages):** publicada em `./` (jogo direto) e `./sobre.html` (descrição, screenshots reais, requisitos, notas da versão, privacidade, suporte e créditos).
- **Requisitos Web:** navegador moderno (Chrome, Edge, Firefox ou Safari) em desktop ou mobile com suporte a HTML5 Canvas 2D, Web Audio API e `localStorage`. Funciona 100% offline após carregado.
- **Requisitos Android:** Android 7.0+ (API 24+, target SDK 35+), ~25 MB livres de armazenamento interno.
- **Privacidade:** zero contas, zero telemetria, zero anúncios; todos os dados ficam apenas no dispositivo e podem ser apagados em 2 etapas no menu **Privacidade**. Veja a política completa em [PRIVACY.md](PRIVACY.md).
- **Suporte e reporte de bugs:** abra uma issue em [GitHub Issues](https://github.com/willendary/Stranger-Things-4/issues) informando a versão exibida no menu de pausa, navegador/aparelho e passos para reproduzir.

## Notas da Versão (`v1.0.0`)

- Campanha completa de 7 capítulos em 8 mapas (Hawkins + Mundo Invertido) com 6 personagens jogáveis.
- Combate balanceado com mira assistida, esquiva, habilidade especial, cura rápida e chefes em múltiplas fases.
- Trilha synth e efeitos sonoros em Web Audio API com volumes separados e suspensão automática em segundo plano.
- Acessibilidade completa: texto ampliado, movimento reduzido, sinais visuais e velocidade de diálogo.
- Salvamento local resiliente com backup rotativo, exportação/importação JSON e exclusão total em 2 etapas.
- Atualizador Android (canal direto) com HTTPS estrito, allowlist de hosts/redirects, verificação de integridade SHA-256, checagem de espaço livre, cancelamento seguro e bloqueio de downgrade.

## Executar e validar localmente

Requisitos de desenvolvimento: **Node.js 24+** (obrigatório para Capacitor 9 CLI; o app web roda em Node 22+).

```bash
npm install --legacy-peer-deps
npm run dev          # servidor local em http://localhost:3000
npm run check        # executa todos os testes unitários, TypeScript (lint) e build web
```

> **Variáveis `VITE_*` são públicas:** todas as variáveis `VITE_*` definidas em `.env.example` (`VITE_BASE_PATH`, `VITE_GITHUB_REPO`, `VITE_APP_VERSION`, `VITE_ENABLE_SELF_UPDATER`) são incorporadas ao bundle público do navegador. **Nunca** coloque chaves privadas, tokens ou senhas em variáveis `VITE_*`.

## Publicação Web no GitHub Pages

1. No repositório do GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. O workflow `.github/workflows/deploy-pages.yml` executa testes, typecheck, compila com `VITE_BASE_PATH='./'`, valida os artefatos estáticos (`index.html`, `sobre.html`, `404.html`, `favicon.svg`, `screenshots/`, `.nojekyll`) e publica automaticamente a cada push na `main`/`master` (ou disparo manual em **Actions**).

## Build Android (APK + AAB) e GitHub Releases

O workflow `.github/workflows/build-apk.yml` executa em **Node 24 + Java 21**, suporta canais `direct` (APK com atualizador in-app) e `play` (AAB sem `REQUEST_INSTALL_PACKAGES`) e segue o runbook detalhado em [docs/ANDROID_RELEASE_RUNBOOK.md](docs/ANDROID_RELEASE_RUNBOOK.md).

### Assinatura Release (Secrets)

Nenhum keystore, senha ou alias fica salvo no código. Sem Secrets configurados, o workflow gera pacotes **Debug** de teste; em tags `v*`, a assinatura Release é obrigatória.

1. Gere o keystore localmente (fora do Git) e converta para Base64 (`base64 -w 0 release.keystore`).
2. Cadastre os 4 Secrets em **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`

## Créditos e Licenças

- **Engine, Pixel Art & Áudio:** implementação autoral em HTML5 Canvas 2D e Web Audio API.
- **Bibliotecas Open-Source:** React 19, TypeScript, Vite 8, Tailwind CSS, Capacitor 9 e Lucide Icons.
- **Tipografia:** Cinzel, Plus Jakarta Sans e JetBrains Mono (Google Fonts).
