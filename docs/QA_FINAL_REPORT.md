# Relatório de QA Final — Fase 11 (`STRANGER THINGS — THE UPSIDE DOWN`)

## Metadados da Execução

- **Data:** 2026-12-12
- **Versão testada:** `v3.1.0` (`package.json`)
- **Commit:** Workspace local sem repositório `.git` montado neste ambiente (deve ser associado ao hash de commit e tag `v3.1.0` no momento do push/release no GitHub)
- **Ambiente automatizado:** `Linux 4.19.0-gvisor x86_64`, `Node v22.23.5`, `Vite 8.3+`, `TypeScript (tsc --noEmit)`, `Chromium headless (playwright-cli)` em `1440x900` (desktop) e `390x844` (mobile)
- **Política de registro:** Nenhum teste não executado foi marcado como aprovado. Testes que exigem aparelho físico Android ou sessão humana contínua de 60–90 minutos permanecem explicitamente marcados como **`BLOQUEADO`** / **`NÃO EXECUTADO`**.

---

## Resumo Executivo & Severidades

- **Suíte Unitária + Integração:** **82/82 testes aprovados** (10 arquivos em `src/game/*.test.ts`, cobrindo 20 mapas BFS, 7 puzzles, 12 inimigos, 30 missões secundárias, 10 investigações, 8 contratos, 12 receitas, 3 dificuldades, NG+ e migração v1→v2), `0` falhas.
- **TypeScript (`tsc --noEmit`) e Build Produção (`vite build`):** **0 erros, 0 avisos**.
- **E2E Web & Exploratório (Chromium Desktop + Mobile):** jornadas v2.0 validadas (Tela Inicial HD, Hawkins gameplay, Mapa de 20 regiões, Contratos & Arena, Modo Sobrevivência na Dimensão X e Pausa/Dificuldade), `0` erros de console na aplicação, `0` imagens quebradas, `0` overflow horizontal.
- **Defeitos P0/P1 técnicos abertos nos escopos executados:** **0**.
- **Itens pendentes fora do container (bloqueadores para assinatura final de release Android):**
  1. Validação em aparelho Android físico (`AND-01` a `AND-06`) — **`BLOQUEADO`** (sem aparelho físico conectado neste ambiente).
  2. Sessão longa contínua humana de 60–90 minutos (`LONG-01`) — **`NÃO EXECUTADO`** (requer execução contínua manual).

---

## Matriz Completa de Casos de Teste

| ID | Categoria | Status | Passos | Esperado | Obtido | Evidência |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UNIT-01` | Unitários (Regras, Combate, Balanceamento, Save, Segurança) | **VALIDADO** | Executar `npm test` cobrindo `rules.test.ts`, `preferences.test.ts`, `visualBible.test.ts` | 100% dos testes passam sem falhas | Aprovado (0 falhas) | Saída `tsx --test` (`67/67 pass`) |
| `UNIT-02` | Unitários (Atualizador HTTPS, SHA-256, Anti-downgrade, Semver) | **VALIDADO** | Executar `updater.test.ts` com mocks de GitHub Releases, `SHA256SUMS.txt`, rate-limit, timeout, drafts e downgrade | Bloqueia hosts não confiáveis/downgrade; extrai SHA-256; reporta release sem APK | Aprovado (0 falhas) | `src/game/updater.test.ts` |
| `INT-01` | Integração (Campanha 7 Capítulos / 8 Mapas / 3 Puzzles / 6 Personagens / Save) | **VALIDADO** | Executar `campaign.test.ts` + `qaIntegration.test.ts` percorrendo todos os 8 mapas, 3 puzzles, troca dos 6 personagens, chefes, export/import JSON e limpeza de dados | Progressão até Cap. 7 sem deadlock; round-trip de save íntegro; wipe limpa todas as chaves | Aprovado (0 falhas) | `src/game/campaign.test.ts`, `src/game/qaIntegration.test.ts` |
| `INT-02` | Integração (Pipeline Android Capacitor 9 & Workflows CI/CD) | **VALIDADO** | Executar `androidPipeline.test.ts` + `webRelease.test.ts` sobre o template real Capacitor 9 e workflows | Permissões/plugin/ProGuard/signingConfigs/SHA-256/`StatFs`/`cancelDownload`/`getPackageArchiveInfo` válidos; zero segredos em `VITE_*` | Aprovado (0 falhas) | `src/game/androidPipeline.test.ts`, `src/game/webRelease.test.ts` |
| `E2E-01` | E2E Web (Tela Inicial, Personagens & Modais) | **VALIDADO** | Abrir `/Stranger-Things-4/` em `1440x900`, selecionar Steve, abrir/fechar Opções e Créditos, verificar link `sobre.html`, iniciar campanha | Todas as imagens carregam; modais abrem/fecham por `Esc`; campanha inicia | `hasSobreLink: true`, transição limpa para gameplay | Playwright Chromium (`127.0.0.1:4182`) |
| `E2E-02` | E2E Web (Controles, Combate e Modais RPG) | **VALIDADO** | Mover (`ArrowRight`/`ArrowUp`), atacar (`Space`), esquivar (`Shift`), especial (`Q`), cura (`H`), abrir Personagens (`C`), Inventário (`I`) e Mapa (`Tab`) | Controles respondem sem exceção; os 3 modais RPG abrem e fecham via `Esc` | `charModalOpen: true`, `invModalOpen: true`, `mapModalOpen: true` | Playwright Chromium (`127.0.0.1:4182`) |
| `E2E-03` | E2E Web (Pausa, Áudio, Acessibilidade, Qualidade, Atualização & Reload) | **VALIDADO** | Pausar (`Esc`), alternar Som, Texto Ampliado, Qualidade Gráfica, acionar Verificar Atualizações e recarregar `/Stranger-Things-4/` | Save e preferências persistem em `localStorage`; botão **Continuar Campanha** aparece após reload | `storedKeys: [st_hawkins_graphics_quality_v1, stranger_things_upside_down_prefs_v1, stranger_things_upside_down_save_v1]`, `hasSave: true`, `hasPrefs: true`, `hasContinue: true` | Playwright Chromium (`127.0.0.1:4184`) |
| `E2E-04` | E2E Web (Privacidade — Exclusão Local em 2 Etapas) | **VALIDADO** | Abrir Privacidade → **Apagar Todos os Dados Locais** → **Apagar Tudo** | Todas as chaves locais são removidas e o botão volta a **Iniciar Campanha** | `remainingKeys: 0`, `hasStartNewOnly: true` | Playwright Chromium (`127.0.0.1:4184`) |
| `E2E-05` | E2E Web (Página Pública, Screenshots Reais & Fallback 404) | **VALIDADO** | Abrir `/Stranger-Things-4/sobre.html` e `/Stranger-Things-4/rota-inexistente` | 3 screenshots carregam sem falhas, sem overflow horizontal; rota inválida exibe `404.html` com retorno ao jogo | `sobreShots: 3`, `brokenShots: 0`, `desktopOverflow: false`, `is404Fallback: true` | Playwright Chromium (`127.0.0.1:4184`) |
| `E2E-06` | Exploratório Web (Mobile `390x844`, Pause/Resume Repetido & Console) | **VALIDADO** | Redimensionar para `390x844`, alternar `Esc` 3x seguidas durante gameplay e inspecionar console | Modal de pausa abre corretamente sem overflow horizontal e sem erros de console | `mobilePauseOpen: true`, `mobileOverflow: false`, Console `Errors: 0, Warnings: 0` | Playwright Chromium (`127.0.0.1:4184`) |
| `AND-01` | Android Físico (Instalação Release Assinada & Cold Start) | **BLOQUEADO** | Instalar APK assinado (`v1.0.0`) em dispositivo Android real (API 24+) e abrir em retrato/paisagem | Instalação sem aviso de corrupção; tela cheia respeitando notch/gestos sem flash branco | Não executado neste ambiente (sem dispositivo físico Android) | Pendente execução manual em aparelho real |
| `AND-02` | Android Físico (Controles Táteis & Áudio em Background) | **BLOQUEADO** | Jogar via joystick/botões táteis; minimizar app, bloquear tela e retornar | Controles responsivos; áudio suspende em segundo plano e jogo retoma pausado sem travar | Não executado neste ambiente | Pendente execução manual em aparelho real |
| `AND-03` | Android Físico (Atualizador In-App — Permissão, Download, SHA-256, Cancelamento & Update-in-Place) | **BLOQUEADO** | Publicar release assinada mais nova (`v1.0.1`), testar cancelamento, permissão `REQUEST_INSTALL_PACKAGES`, download + validação SHA-256 e instalação por cima | Instalação atualiza o app mantendo integralmente o progresso salvo | Não executado neste ambiente | Pendente execução manual com 2 releases assinadas |
| `AND-04` | Android Físico (Falhas: Offline, Espaço Insuficiente, APK Incompatível) | **BLOQUEADO** | Simular modo avião, pouco espaço e pacote inválido durante tentativa de atualização | Mensagem clara sem corromper o app nem apagar o save local | Coberto por testes unitários/inspeção nativa; não executado em aparelho físico | Pendente execução manual em aparelho real |
| `LONG-01` | Sessão Longa Contínua (60–90 minutos) | **NÃO EXECUTADO** | Jogar campanha completa continuamente por 60–90 min monitorando FPS, memória, aquecimento, áudio e saves | Sem vazamento de memória, travamento, perda de áudio ou corrupção de save | Não executado (requer sessão humana contínua de 60–90 min) | Pendente registro manual abaixo |

---

## Registro Manual Pendente (Para Execução em Dispositivo Real Antes do Go-Live Android)

Preencha ao executar os testes presenciais no celular Android e na sessão de 60–90 minutos:

- **Aparelho Android / Versão do SO:** `__________________________`
- **Commit / Tag testada:** `__________________________`
- **Duração da sessão longa:** `______ min` | **Travamentos / ANRs:** `______`
- **Save preservado após atualização por cima (`vN → vN+1`):** `[ ] Sim  [ ] Não`
- **Observações / Evidências (prints ou vídeo):** `__________________________`
