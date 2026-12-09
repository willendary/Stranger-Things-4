# Runbook de Release Android Assinada — Stranger Things: The Upside Down

Este guia operacional cobre a geração, assinatura criptográfica, verificação de integridade e atualização segura dos pacotes Android (`.apk` e `.aab`) sem nunca versionar chaves ou senhas no Git.

---

## 1. Canais de Distribuição Suportados

O pipeline suporta dois canais via `ANDROID_DISTRIBUTION_CHANNEL` (ou seletor `distribution_channel` no GitHub Actions):

| Canal | Artefato Principal | Auto-Updater In-App (`REQUEST_INSTALL_PACKAGES`) | Destino |
|---|---|---|---|
| `direct` (padrão) | `.apk` + `.aab` + `SHA256SUMS.txt` | **Ativo** (consulta GitHub Releases em HTTPS) | Testes internos / distribuição direta via GitHub Releases |
| `play` | `.aab` + `.apk` + `SHA256SUMS.txt` | **Desativado** (`REQUEST_INSTALL_PACKAGES` removido) | Upload em Play Console (quando licenciamento IP/marca estiver resolvido) |

---

## 2. Criação e Guarda da Keystore de Upload/Release (Execução Única)

> **Regra crítica:** jamais faça commit de `.keystore` / `.jks`, senhas ou aliases no repositório. Guarde a keystore original e as senhas em cofre de senhas + backup criptografado offline.

```bash
keytool -genkeypair -v \
  -keystore hawkins-upload.keystore \
  -alias hawkins-release \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

Converta para Base64 em uma única linha (sem quebras):

```bash
# Linux
base64 -w 0 hawkins-upload.keystore > keystore.b64

# macOS
base64 -i hawkins-upload.keystore | tr -d '\n' > keystore.b64
```

Cadastre os **4 Secrets** em **GitHub → Settings → Secrets and variables → Actions**:
1. `ANDROID_KEYSTORE_BASE64` — conteúdo de `keystore.b64` (apague o arquivo `.b64` depois!)
2. `ANDROID_KEYSTORE_PASSWORD` — senha da keystore
3. `ANDROID_KEY_ALIAS` — alias da chave (ex.: `hawkins-release`)
4. `ANDROID_KEY_PASSWORD` — senha da chave

---

## 3. Como Disparar uma Release Assinada

- **Via Tag semântica (recomendado para releases oficiais):**
  ```bash
  git tag v1.1.0
  git push origin v1.1.0
  ```
  Em tags `v*.*.*`, o workflow exige obrigatoriamente os 4 Secrets de assinatura e **falha imediatamente** se estiverem ausentes (nunca publica um APK Debug sob tag de release).
- **Via disparo manual (`Actions → Build Android APK & AAB Release → Run workflow`):**
  - Escolha `distribution_channel` (`direct` ou `play`).
  - Marque `require_signed_release = true` para garantir que a build só conclua se estiver assinada em modo `release`.

---

## 4. Verificações Automáticas Executadas pelo Pipeline

Em toda build Android, o CI executa:
1. `npm test` (suíte completa) e `npm run lint` (`tsc --noEmit`).
2. `npm run build` com `VITE_APP_VERSION`, `VITE_GITHUB_REPO` e `VITE_ENABLE_SELF_UPDATER`.
3. `npx cap add android`, `npx cap sync android` e `node scripts/setup-android-updater.mjs` (aplica `versionCode` monotônico `1000 + GITHUB_RUN_NUMBER`, `minifyEnabled true`, `shrinkResources true`, regras R8/ProGuard com preservação de anotações `@CapacitorPlugin`/`@PluginMethod`, tema escuro `#07070c` sem flash branco e bloqueio de HTTP claro/backup não criptografado).
4. **Verificação pós-build:**
   - `aapt2 dump badging`: confirma `packageId` (`com.hawkins.strangerthings.upsidedown`), `versionCode`, `versionName` e ausência de `REQUEST_INSTALL_PACKAGES` no canal `play`.
   - `apksigner verify --verbose --print-certs`: valida assinatura v2/v3 do `.apk` Release.
   - `jarsigner -verify -strict`: valida assinatura do `.aab` Release.
   - `SHA256SUMS.txt`: gera hash SHA-256 de cada pacote.
5. **Segurança do runner:** o arquivo temporário `release.keystore` é removido no passo `if: always()`, e o arquivo R8 `mapping.txt` é salvo apenas em **Actions → Artifacts** (nunca anexado em Releases públicos).

---

## 5. Checklist de Validação em Aparelho Físico (Update-in-Place)

Antes de promover qualquer build Release:

- [ ] **Instalação limpa:** instalar `vX.Y.Z` assinada; conferir ícone, abertura sem tela branca e gameplay estável.
- [ ] **Verificação de integridade:** conferir hash SHA-256 do APK baixado com `SHA256SUMS.txt`.
- [ ] **Atualização preservando save:** jogar até gravar progresso (ex.: falar com Robin e mudar preferências), instalar a versão seguinte (`versionCode` maior, mesma assinatura Release) por cima **sem desinstalar** e confirmar que `Continuar Campanha` e preferências de áudio/acessibilidade permanecem intactos.
- [ ] **Regressão de minificação R8:** confirmar no build `release` que o botão **Pausar → Verificar Atualizações** funciona normalmente (garantindo que o R8 manteve `AppUpdaterPlugin` e suas anotações).
- [ ] **Bloqueio de downgrade:** confirmar que o Android impede instalar uma versão com `versionCode` menor por cima da atual.

---

## 6. Pré-Requisitos Externos (`BLOQUEADO` até ação do responsável)

- **Keystore & Secrets no GitHub:** devem ser gerados localmente pelo mantenedor e cadastrados nos Secrets do repositório.
- **Google Play Console & Propriedade Intelectual (Gate P0):** publicação em loja pública permanece bloqueada até licenciamento formal ou rebranding completo de marca/personagens/narrativa e configuração do Play App Signing.
