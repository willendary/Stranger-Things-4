# Runbook de Release, Operação, Hotfix e Rollback — Fase 12

Este documento descreve o procedimento oficial para empacotar, validar, publicar, monitorar, corrigir (hotfix) e reverter (rollback) novas versões de **Stranger Things — The Upside Down** nos canais autorizados (**Web / GitHub Pages** e **Android APK Direto** — ambos gratuitos e não comerciais).

> **Lojas Comerciais (Google Play / App Store):** permanecem em **NO-GO** conforme `docs/FASE10_LOJAS_DECISAO.md`.

---

## 1. Checklist Pré-Release (Obrigatório Antes de Criar Tag)

1. Revisar todas as alterações pendentes e confirmar zero segredos no repositório (`git status`, `git diff`).
2. Atualizar a versão em `package.json` (`"version": "X.Y.Z"`), `CHANGELOG.md`, `README.md` e `public/sobre.html`.
3. Rodar validação local completa:
   ```bash
   npm run check
   ```
   Exigir **100% dos testes aprovados**, **0 erros TypeScript (`tsc --noEmit`)** e **0 erros de build (`vite build`)**.
4. Confirmar que não há defeitos **P0/P1** abertos no repositório e que o `docs/QA_FINAL_REPORT.md` está atualizado.

---

## 2. Branch, Tag e Publicação Controlada

### A) Criar branch de release e tag anotada
```bash
git checkout -b release/v1.0.0
# confirmar revisão e testes limpos (npm run check)
git checkout main
git merge --no-ff release/v1.0.0
git tag -a v1.0.0 -m "Release v1.0.0 — Stranger Things: The Upside Down"
git push origin main
git push origin v1.0.0
```

### B) Publicação Web (GitHub Pages)
1. Em **Settings → Pages → Build and deployment → Source**, manter **GitHub Actions**.
2. O push na `main` dispara `.github/workflows/deploy-pages.yml`, que executa `npm test`, `npm run lint`, `VITE_BASE_PATH='./' npm run build`, valida `index.html`, `sobre.html`, `404.html`, `favicon.svg`, `screenshots/` e `.nojekyll`, e publica automaticamente.
3. Após o deploy, abrir a URL pública em desktop e mobile e verificar carregamento sem 404.

### C) Publicação Android APK Direto (GitHub Releases)
1. Confirmar que os 4 Secrets de assinatura estão configurados em **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
2. O push da tag `v1.0.0` (ou disparo manual com `distribution_channel=direct`, `require_signed_release=true`, `publish_release=true`) dispara `.github/workflows/build-apk.yml`.
3. O workflow:
   - Gera `versionCode = 1000 + GITHUB_RUN_NUMBER` (sempre monotônico).
   - Assina em modo Release, verifica `apksigner` / `jarsigner` / `aapt2`.
   - Gera `SHA256SUMS.txt` e arquiva o `r8-mapping-v*.txt` como artefato privado do GitHub Actions.
   - Publica o APK e o `SHA256SUMS.txt` na GitHub Release.
4. **Arquivamento local obrigatório:** baixar e arquivar offline (fora do Git) o `.keystore`, as senhas, o `SHA256SUMS.txt` e o `r8-mapping-v*.txt` de cada tag publicada.

---

## 3. Suporte e Monitoramento

- **Canal de suporte:** GitHub Issues (`https://github.com/willendary/Stranger-Things-4/issues`) com o formulário estruturado `.github/ISSUE_TEMPLATE/bug_report.md`.
- **Monitoramento sem telemetria invasiva:** como o jogo respeita privacidade estrita (zero analytics/trackers), o monitoramento operacional baseia-se em:
  1. Status dos workflows no **GitHub Actions** (`deploy-pages.yml` e `build-apk.yml`).
  2. Triagem semanal de **GitHub Issues** classificadas por severidade (`P0` travamento/perda de save/segurança, `P1` quebra de progressão/áudio/controle, `P2` ajuste visual/balanceamento).
  3. Verificação manual da URL do GitHub Pages após cada publicação.

---

## 4. Procedimento de Hotfix

1. Criar branch a partir da tag estável em produção:
   ```bash
   git checkout -b hotfix/v1.0.1 v1.0.0
   ```
2. Aplicar correção mínima focada + teste automatizado cobrindo o bug.
3. Atualizar `package.json` para `1.0.1`, registrar em `CHANGELOG.md`, rodar `npm run check`.
4. Mergear em `main`, criar tag `v1.0.1` e deixar o CI gerar novo build com `versionCode` maior e novo `SHA256SUMS.txt`.

---

## 5. Procedimento de Rollback

### Rollback Web (GitHub Pages)
- **Opção 1 (mais rápida):** reverter o commit problemático na `main` (`git revert <commit> && git push origin main`), disparando um novo deploy limpo em ~2 minutos.
- **Opção 2:** em **Actions → Deploy Web Game to GitHub Pages**, reexecutar o workflow do último commit estável conhecido.

### Rollback Android (APK Direto & Atualizador In-App)
- **Regra crítica do Android:** nunca tentar "voltar" `versionCode` para um número menor — tanto o Android quanto o `AppUpdaterPlugin` bloqueiam downgrade por segurança.
- **Passo 1 (contenção imediata):** editar a GitHub Release defeituosa e marcá-la como **Draft** (ou remover a release defeituosa). Como o atualizador ignora rascunhos (`draft === true`), nenhum novo aparelho receberá a versão com falha.
- **Passo 2 (recuperação definitiva):** reverter o código problemático na `main`, incrementar o patch (`v1.0.2`, gerando novo `versionCode` estritamente maior) e publicar a nova release corrigida com `SHA256SUMS.txt` válido.
