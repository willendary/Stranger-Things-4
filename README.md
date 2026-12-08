# Stranger Things — The Upside Down

RPG de ação e sobrevivência em Pixel Art HD (campanha de 7 capítulos, 8 mapas interconectados, 6 personagens jogáveis com árvores de evolução, chefes em múltiplas fases e controles táteis mobile).

## Como gerar o APK automaticamente no GitHub

1. Crie um repositório no GitHub e envie este projeto para a branch `main` (ou `master`):
   ```bash
   git init
   git add .
   git commit -m "Versão inicial"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
   git push -u origin main
   ```
2. A workflow `.github/workflows/build-apk.yml` será executada automaticamente:
   - Executa testes unitários e verificação TypeScript.
   - Compila o jogo já configurado para consultar as **GitHub Releases** do próprio repositório.
   - Empacota e assina o aplicativo Android com o plugin nativo `AppUpdater`.
   - Publica o arquivo `.apk` em **Releases** (e também nos **Artifacts** da aba **Actions**).
3. Baixe o `.apk` diretamente da aba **Releases** no celular Android e instale.

## Como publicar a URL online no GitHub Pages

1. Depois de enviar o projeto para o GitHub, abra o repositório e acesse **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. O workflow `.github/workflows/deploy-pages.yml` publicará o jogo automaticamente na URL `https://SEU_USUARIO.github.io/SEU_REPOSITORIO/` a cada `git push` na branch `main`/`master` (ou manualmente na aba **Actions**).

## Atualização Automática no APK

- A cada novo `git push` na branch `main` (ou ao criar uma tag como `v1.1.0`), o GitHub Actions gera automaticamente uma versão superior (ex.: `v1.0.1` → `v1.0.2`) e publica na aba **Releases**.
- Quando o jogador abre o APK instalado (ou toca em **Pausar → Verificar Atualizações**), o app consulta a última Release, mostra as notas da versão, baixa o novo `.apk` com barra de progresso e abre o instalador nativo do Android para atualizar por cima mantendo o progresso salvo.
- **Assinatura segura em produção (Secrets do GitHub)**: nenhum segredo, senha ou keystore fica salvo no código do repositório.
  - Sem Secrets configurados, o workflow gera automaticamente um **APK de teste (Debug)** seguro e pronto para download em **Actions** e **Releases**.
  - Para gerar **APK Release assinado** com assinatura permanente (necessária para atualizações por cima mantendo o save), configure os 4 Secrets em **Settings → Secrets and variables → Actions**:
    - `ANDROID_KEYSTORE_BASE64` (arquivo `.keystore` codificado em base64)
    - `ANDROID_KEYSTORE_PASSWORD`
    - `ANDROID_KEY_ALIAS`
    - `ANDROID_KEY_PASSWORD`
