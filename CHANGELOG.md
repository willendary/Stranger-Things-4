# Changelog

Todas as mudanças relevantes deste projeto são registradas neste arquivo.
O versionamento segue [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`).

## [3.1.0] — 2026-12-13

- Personagens autênticos: camada de identidade visual original (inspirada nos visuais icônicos, sem copiar fotos/assets) em retratos de diálogo, seleção, ranking e sprites no mundo — Eleven de cabelo raspado e flanela xadrez, Max de tranças/sardas/fones/skate, Dustin de cachos/boné/sorriso com falha/antena, Lucas de bandana camuflada/estilingue, Steve de topete volumoso/polo listrada/taco de pregos, Nancy de permanente/tiracolo de espingarda, Robin de bob/sardas/colete com pins, Eddie de juba cacheada/camiseta do clube/coleto jeans/palheta, Joyce de bob desfiado/luzes de Natal, Hopper de barba/distintivo, Erica de tranças com contas, Murray calvo de óculos/barba, Owens de jaleco/gravata e Vecna descarnado com garras longas e vinhas. Proporções por personagem (adultos maiores, crianças menores) sem mudar hitboxes, gameplay ou saves.
- Inimigos autênticos: Demogorgon/Alpha/Carmesim com fileiras de dentes nas pétalas, costelas e garras alongadas; Demodog quadrúpede com crista e boca de pétalas dentada; Demobat com orelhas, presas e cauda farpada; possuído (thrall) com olhos leitosos, veias e braços contorcidos; Vecna com costelas, fendas no nariz e mão esquerda de garras enormes; Eco de Henry loiro de uniforme branco de enfermeiro; além de detalhes em cão de névoa, aranha de esporos, sentinela e vinha mental.
- Trilha sonora original anos 80 (WebAudio procedural, sem copiar temas/melodias da série): "Sinal de Hawkins" (tela inicial), "Ruas de Hawkins" (cidade), "Âncoras" piano emocional (diálogos), "Algo na Floresta" (tensão), "O Outro Lado" (Mundo Invertido), "Fuga de Bicicleta" (combate) e "O Relógio de Creel" (chefes), com crossfade na virada do compasso, loops contínuos, stingers originais de vitória/derrota/chefe e respeito a mudo/volume/pausa; desbloqueio no primeiro toque (iOS).

## [3.0.5] — 2026-12-13

- Login Google no Safari: removido o `await setPersistence` antes do popup (quebrava o gesto do usuário e a janela do Google não conectava de volta); persistência/resolver agora são configurados na inicialização (`initializeAuth`) e o popup abre sincronamente no toque. Resultado do popup é aplicado imediatamente, sem depender só do `onAuthStateChanged`. Diagnóstico visível na tela de login (versão + estado do Firebase/erro).
- Fim do aviso "atualização do app" no Safari/web: o modal de atualização de APK só aparece dentro do app Android; na web ele comparava o número de build do Pages com releases de APK e ficava sobre a tela de login.
- Service worker registrado com atualização automática segura: navegação network-first (nunca serve index/bundle antigo), assets stale-while-revalidate, `skipWaiting`/`clients.claim`, caches antigos limpos e reload único ao trocar de worker — nunca durante um login Google em andamento.

## [3.0.4] — 2026-12-13

- Login Google corrigido no iPhone: popup como fluxo principal em todas as plataformas (o redirect perdia o estado inicial no Safari por particionamento de storage, erro "missing initial state"). Redirect só como fallback se o popup for bloqueado/não suportado, com erro específico em pt-BR e limpeza de estado antigo.

## [3.0.3] — 2026-12-13

### Corrigido (Firebase no projeto certo: wGames)
- Login Google e Ranking Global agora usam o projeto Firebase **wGames** (`wgames-4c922`), não mais o projeto antigo. Domínio `willendary.github.io` autorizado e provedor Google ativado no console.
- Firestore inicializado no banco nomeado `ai-studio-hawkinstheupside-8ec30f8b-d865-4026-89f5-2dbe9d759e58` via `getFirestore(app, firestoreDatabaseId)`; `firebase.json`/`.firebaserc` apontam para o mesmo projeto/banco e `firestore.rules` (limites 14 capítulos/34 mapas) está pronta para publicar no console.

## [3.0.2] — 2026-12-13

### Corrigido (botão Deitado sobre os botões de ação)
- O botão de jogar deitado saiu do canto inferior direito, onde ficava sobre os botões de ação (Atacar/Especial/Esquivar/Cura). Agora é um botão discreto só com ícone ⛶ no canto superior direito, com safe-area, e só aparece na tela inicial e na pausa — durante o jogo ele some e não cobre joystick, HUD nem botões de ação, em retrato ou paisagem.

## [3.0.1] — 2026-12-12

### Corrigido (login Google no iPhone + ranking)
- Login com Google no iPhone Safari/PWA agora usa **redirect** (`signInWithRedirect` + `getRedirectResult` ao abrir o jogo), pois popups são bloqueados/quebram no iOS; desktop continua com popup e cai para redirect se o popup for bloqueado.
- Erros de autenticação agora mostram a causa específica (ex.: `auth/unauthorized-domain` com a instrução de autorizar `willendary.github.io` no Firebase Console, `auth/operation-not-allowed` se o provedor Google estiver desativado), em vez da mensagem genérica.
- **Jogar de lado (paisagem):** manifest já permitia qualquer orientação; agora o layout compacta HUD e janelas em telas baixas deitadas, usa altura dinâmica (`dvh`) e safe-areas, e há botão **“⛶ Deitado”** que pede tela cheia e trava em paisagem onde o navegador suporta (no iPhone, basta girar o aparelho). Retrato continua funcionando.
- Totais de progresso dinâmicos: tela de identificação e ranking mostram **Cap. X/14** e **Y/34 mapas** (antes fixos em /7 e /20), incluindo limites de perfil e regras do Firestore (regras precisam ser publicadas no Firebase Console para valerem no servidor).

## [3.0.0] — 2026-12-12

### Adicionado (Ato II — O Coração da Colmeia)
- Campanha expandida de 7 para **14 capítulos**: Vecna não é mais o fim; o Ato II (cap. 8–14) leva ao Hospital em quarentena, casas das famílias, pedreira e profundezas, siderúrgica, represa e torre de água, escola e laboratório invertidos, Portão do Abismo e Coração da Colmeia.
- **14 mapas novos 40×28** (total 34 mapas, 168 inimigos, 9 chefes, 189 interagíveis), com 5 chefes do Ato II e **3 finais** escolhidos nas âncoras do Coração.
- História: 42 diálogos, 395 falas (~9,3 mil palavras), arcos pessoais dos 6 heróis, vozes da cidade por capítulo e 40 documentos de lore.
- 43 missões secundárias e 22 investigações; curva de XP recalibrada para o nível 30 ser alcançável com o conteúdo único (~32 mil XP), sem grind repetitivo.
- **Instalável no iPhone e Android:** PWA com manifest, ícones e service worker offline (Safari → Adicionar à Tela de Início); APK Android continua pelas GitHub Releases.
- Suporte a **controle (gamepad)**, opção de **reduzir flashes** e saves antigos compatíveis (migração de XP/capítulo).
- Estimativa honesta de tempo: 8–13h explorando, 14–20h completista com arcos, investigações, NG+ e Modo Sobrevivência. A alegação anterior de "~20 horas" de campanha foi corrigida.

## [2.0.0] — 2026-12-12

### Adicionado (Expansão 20h + Revolução Visual HD — Etapas 1 a 6)
- **Revolução Visual HD (Etapa 1):** 6 texturas HD ilustradas sem emendas, retratos pintados 128×128 para os 6 heróis, carros dos anos 80 detalhados, vegetação orgânica em camadas, vitrines iluminadas, iluminação atmosférica com reflexos úmidos e sprites anatômicos HD para todas as 12 criaturas.
- **Sistemas Profundos de RPG (Etapa 2):** progressão ampliada até Nível 30 com árvores de 6 habilidades (Grau 1 e Maestria Grau 2) por herói, Oficina de Hawkins com 12 receitas de crafting e Forja de Armas/Proteções (Níveis I → V), Mural de Pistas com 10 deduções investigativas de bônus permanentes e sistema de raridade (Comum → Lendário).
- **Mundo Expandido — 20 Mapas Interconectados (Etapas 3, 4 e 5):** adicionados *Palace Arcade*, *Shopping Starcourt*, *Delegacia de Hawkins*, *Casa dos Byers*, *Biblioteca Pública*, *Pedreira e Mata Profunda de Mirkwood*, *Bunker Soviético de Starcourt*, *Sótão da Mansão Creel*, *Fenda Submersa de Lover's Lake (Watergate)*, *Hawkins Invertida (Espelho)*, *Dimensão X* e *Santuário Mental do Vecna*.
- **Conteúdo de ~20 Horas:** 30 missões secundárias narrativas, 22 documentos de lore colecionáveis, 18 diálogos completos, 7 enigmas interativos (`school_lock`, `creel_clock`, `lab_terminal`, `byers_lights`, `arcade_cipher`, `bunker_reactor`, `creel_attic_chimes`), 12 tipos de inimigos (incluindo *Cão da Névoa*, *Sentinela do Bunker*, *Aranha de Esporos* e sub-chefes *Demogorgon Carmesim* e *Eco de Henry*) e 4 Relíquias Lendárias.
- **Endgame Rejogável (Etapa 5):** 8 Contratos de Caça com recompensas exclusivas, 5 Fendas Dinâmicas purificáveis, Modo Sobrevivência *Ondas da Fenda* na Dimensão X com placar de recordes persistente, 3 modos de dificuldade (*História*, *Normal*, *Pesadelo*) e **Nova Campanha+ (NG+ Pesadelo)** preservando níveis, habilidades, forjas e relíquias.
- **Compatibilidade & QA v2.0.0 (Etapa 6):** migração 100% retrocompatível de saves `v1.0.0 → v2.0.0`, 82 testes automatizados aprovados (conectividade BFS dos 20 mapas, colisões, puzzles, RPG, NG+, Android e Web) e screenshots HD atualizados.

## [2.0.0] — 2026-12-12

### Adicionado (Expansão 20h + Revolução Visual HD — Etapas 1 a 6)
- **Revolução Visual HD (Etapa 1):** 6 texturas HD ilustradas sem emendas, retratos pintados 128×128 para os 6 heróis, carros dos anos 80 detalhados, vegetação orgânica em camadas, vitrines iluminadas, iluminação atmosférica com reflexos úmidos e sprites anatômicos HD para todas as 12 criaturas.
- **Sistemas Profundos de RPG (Etapa 2):** progressão ampliada até Nível 30 com árvores de 6 habilidades (Grau 1 e Maestria Grau 2) por herói, Oficina de Hawkins com 12 receitas de crafting e Forja de Armas/Proteções (Níveis I → V), Mural de Pistas com 10 deduções investigativas de bônus permanentes e sistema de raridade (Comum → Lendário).
- **Mundo Expandido — 20 Mapas Interconectados (Etapas 3, 4 e 5):** adicionados *Palace Arcade*, *Shopping Starcourt*, *Delegacia de Hawkins*, *Casa dos Byers*, *Biblioteca Pública*, *Pedreira e Mata Profunda de Mirkwood*, *Bunker Soviético de Starcourt*, *Sótão da Mansão Creel*, *Fenda Submersa de Lover's Lake (Watergate)*, *Hawkins Invertida (Espelho)*, *Dimensão X* e *Santuário Mental do Vecna*.
- **Conteúdo de ~20 Horas:** 30 missões secundárias narrativas, 22 documentos de lore colecionáveis, 18 diálogos completos, 7 enigmas interativos (`school_lock`, `creel_clock`, `lab_terminal`, `byers_lights`, `arcade_cipher`, `bunker_reactor`, `creel_attic_chimes`), 12 tipos de inimigos (incluindo *Cão da Névoa*, *Sentinela do Bunker*, *Aranha de Esporos* e sub-chefes *Demogorgon Carmesim* e *Eco de Henry*) e 4 Relíquias Lendárias.
- **Endgame Rejogável (Etapa 5):** 8 Contratos de Caça com recompensas exclusivas, 5 Fendas Dinâmicas purificáveis, Modo Sobrevivência *Ondas da Fenda* na Dimensão X com placar de recordes persistente, 3 modos de dificuldade (*História*, *Normal*, *Pesadelo*) e **Nova Campanha+ (NG+ Pesadelo)** preservando níveis, habilidades, forjas e relíquias.
- **Compatibilidade & QA v2.0.0 (Etapa 6):** migração 100% retrocompatível de saves `v1.0.0 → v2.0.0`, 82 testes automatizados aprovados (conectividade BFS dos 20 mapas, colisões, puzzles, RPG, NG+, Android e Web) e screenshots HD atualizados.

## [1.0.0] — 2026-12-09

### Adicionado
- **Campanha Completa (7 Capítulos / 8 Mapas):** Centro de Hawkins, Escola, Floresta, Cemitério, Casa Creel, Laboratório de Hawkins, Subterrâneo e Mundo Invertido, com travessia conectada, checkpoints e bússola de objetivo.
- **Elenco e Progressão RPG:** 6 personagens jogáveis (Eleven, Steve, Max, Dustin, Lucas e Nancy) com habilidades especiais, árvores de evolução, ganho de XP ativo/passivo, troca preservando proporção de vida/energia e inventário com itens-chave, equipamentos, documentos e consumíveis.
- **Combate, Puzzles e Chefes:** 3 puzzles narrativos (`school_lock`, `creel_clock`, `lab_terminal`), mira assistida, esquiva, cura rápida e chefes em múltiplas fases (Demogorgon Alfa e Vecna).
- **Áudio Synth Web Audio & Acessibilidade:** trilha e efeitos procedurais sem amostras externas, volumes separados (música/efeitos), suspensão automática em segundo plano, texto ampliado, movimento reduzido, sinais visuais e velocidade de diálogo.
- **Segurança & Privacidade:** política transparente (`PRIVACY.md`), modal de Privacidade in-app com exclusão total de dados locais em 2 etapas, sanitização rígida de JSON de save contra payloads malformados e `referrerPolicy="no-referrer"`.
- **Pipeline Android Assinado (Capacitor 9):** canais `direct` e `play`, minificação R8 + `shrinkResources`, tema escuro de abertura (`#07070c`), verificação criptográfica (`apksigner`/`jarsigner`/`aapt2`), arquivamento privado de `mapping.txt` e geração automática de `SHA256SUMS.txt`.
- **Atualizador In-App Endurecido (Canal Direto):** allowlist estrita de domínios HTTPS GitHub/redirects, validação de integridade SHA-256 via `SHA256SUMS.txt`, checagem de espaço livre (`StatFs`), cancelamento seguro com limpeza temporária, validação de `packageName` e bloqueio de downgrade via `PackageManager`.
- **Web & Página Pública (GitHub Pages):** build em subcaminho relativo (`./`), página pública `sobre.html` com 3 screenshots reais capturados do jogo, `404.html`, favicon SVG, requisitos, suporte, privacidade, créditos e aviso explícito de projeto independente de fã.
- **QA & Operação:** 68 testes automatizados (unitários, integração da campanha, pipeline Android e auditoria Web), relatório formal de QA (`docs/QA_FINAL_REPORT.md`), runbook de release/hotfix/rollback e relatório GO/NO-GO.

### Escopo Legal e Distribuição
- Projeto independente de fã, gratuito e sem fins comerciais, **sem vínculo oficial** com a Netflix ou detentores de direitos de *Stranger Things*.
- Publicação em lojas comerciais (Google Play / App Store) formalmente marcada como **NO-GO** (`docs/FASE10_LOJAS_DECISAO.md`).
