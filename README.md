# Stranger Things — The Upside Down

RPG de ação, exploração e sobrevivência em Pixel Art HD (campanha de 7 capítulos, 8 mapas interconectados, 6 personagens jogáveis com árvores de evolução, 3 puzzles, chefes em múltiplas fases, acessibilidade e controles táteis mobile).

> **Aviso de projeto de fã:** este é um projeto não oficial com arte pixel art, textos, efeitos sonoros e trilha synth originais inspirados na atmosfera de mistério sobrenatural dos anos 1980. Nenhum material proprietário ou segredo de assinatura é mantido no repositório.

## Executar e validar localmente

Requisitos: **Node.js 24+** (obrigatório para Capacitor 9 CLI; o app web roda em Node 22+).

```bash
npm install --legacy-peer-deps
npm run dev          # servidor local em http://localhost:3000
npm run check        # executa todos os testes unitários, TypeScript (lint) e build web
```

## Publicação Web no GitHub Pages

1. No repositório do GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. O workflow `.github/workflows/deploy-pages.yml` roda testes, typecheck e publica automaticamente a cada push na `main`/`master` (ou disparo manual em **Actions**).

## Build Android (APK + AAB) e GitHub Releases

O workflow `.github/workflows/build-apk.yml` executa em **Node 24 + Java 21**:
- Roda `npm test` e `npm run lint`.
- Compila o bundle web com metadados de versão (`VITE_APP_VERSION`, `VITE_GITHUB_REPO`).
- Gera o projeto Android via Capacitor 9 (`npx cap add android`, `npx cap sync android`) e injeta o plugin nativo `AppUpdater` (`scripts/setup-android-updater.mjs`) com `versionCode` monotônico.
- Empacota `.apk` (instalação direta e atualização in-app), `.aab` (Google Play) e `SHA256SUMS.txt` em **Actions → Artifacts** e **Releases** (com opção `publish_release` e `build_aab` no disparo manual).

### Como gerar e configurar a assinatura Release (Secrets)

Nenhum keystore, senha ou alias fica salvo no código. Sem Secrets configurados, o workflow gera automaticamente pacotes **Debug** de teste.

Para assinar em modo **Release** (obrigatório para atualizar o APK por cima mantendo o save e publicar na Play Store):

1. Gere um keystore localmente (guarde o arquivo e as senhas em local seguro, fora do Git):
   ```bash
   keytool -genkeypair -v -keystore release.keystore -alias hawkins-release \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Converta o keystore para Base64:
   ```bash
   base64 -w 0 release.keystore
   ```
3. Cadastre os 4 Secrets em **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64` — conteúdo Base64 do arquivo `.keystore`
   - `ANDROID_KEYSTORE_PASSWORD` — senha do keystore
   - `ANDROID_KEY_ALIAS` — alias da chave (ex.: `hawkins-release`)
   - `ANDROID_KEY_PASSWORD` — senha da chave

### Build Android local (opcional)

Requer **Node.js 24**, **JDK 21** e **Android SDK** configurados na máquina:

```bash
npm run build
npx cap add android
npx cap sync android
npm run android:prepare
cd android && ./gradlew assembleDebug bundleDebug
```

### Checklist de validação em aparelho Android

Após baixar o `.apk` da aba **Releases** (ou **Actions → Artifacts**) em um celular Android ou emulador:
- [ ] Instalação conclui sem erro e o ícone abre o jogo em tela cheia respeitando áreas seguras (notch/gestos).
- [ ] Tela inicial exibe seleção de personagens e inicia nova campanha ou continua save salvo.
- [ ] Controles táteis (joystick + botões de combate/cura/interação) funcionam em retrato e paisagem.
- [ ] Áudio, volumes e opções de acessibilidade em **Pausar** funcionam e persistem após fechar/reabrir o app.
- [ ] Trocar de aplicativo pausa o jogo e suspende o áudio automaticamente; ao voltar, o jogo retoma sem travar.
- [ ] Em builds Release assinados, **Pausar → Verificar Atualizações** detecta novas Releases e aciona o instalador mantendo o progresso.
