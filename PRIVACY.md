# Política de Privacidade, Segurança e Licenças — Stranger Things: The Upside Down

**Última atualização:** Dezembro de 2026  
**Tipo de projeto:** Protótipo independente e não comercial (sem anúncios, sem compras no aplicativo e sem contas de usuário).

---

## 1. Inventário Real de Dados (Auditado no Código-Fonte)

Este jogo funciona localmente no navegador e no aplicativo Android (Capacitor), **sem servidor próprio, sem banco de dados remoto, sem contas de usuário, sem cookies próprios, sem SDKs de analytics, sem rastreadores de publicidade e sem telemetria de crash**.

### 1.1 Dados armazenados exclusivamente no seu dispositivo (`localStorage`)

| Chave Local | Conteúdo | Finalidade |
|---|---|---|
| `stranger_things_upside_down_save_v1` | Progresso da campanha, personagem ativo, mapa, inventário, enigmas e pontuação | Salvar e retomar o progresso do jogo |
| `stranger_things_upside_down_save_prev_v1` | Cópia de segurança da última gravação válida | Recuperação automática caso o save principal seja corrompido |
| `stranger_things_upside_down_save_corrupted_backup_v1` | Quarentena de payload inválido (criada apenas se houver erro de leitura) | Evitar perda silenciosa ao diagnosticar saves corrompidos |
| `stranger_things_upside_down_prefs_v1` | Volumes de música/efeitos, mudo, movimento reduzido, tamanho do texto, sinais visuais e velocidade de diálogo | Manter preferências de áudio e acessibilidade |
| `st_hawkins_graphics_quality_v1` | Qualidade gráfica (`high` ou `low`) | Manter preferência de desempenho visual |

Esses dados **nunca são enviados automaticamente para nenhum servidor**. Você também pode exportar ou importar seu progresso manualmente em arquivo JSON dentro do menu de Pausa.

### 1.2 Conexões externas realizadas pelo jogo

Embora o jogo não colete nem envie seus dados de progresso, duas conexões externas padrão podem ocorrer conforme o ambiente:

1. **Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`):** Carregamento das fontes tipográficas (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`) usadas na interface. Como em qualquer página web, o provedor CDN recebe metadados técnicos da requisição HTTP (como endereço IP e User-Agent do navegador). A tag `<meta name="referrer" content="no-referrer" />` reduz o envio de informações de origem.
2. **GitHub Releases API (`api.github.com` / `github.com` / `*.githubusercontent.com`):** Ativada **somente** quando o aplicativo é compilado com a variável `VITE_GITHUB_REPO` (builds do GitHub Actions) para consultar se existe uma versão mais recente do APK. A consulta é somente leitura, não envia dados do jogador, saves ou identificadores pessoais e aceita apenas URLs HTTPS de domínios oficiais do GitHub.
3. **Hospedagem estática (GitHub Pages):** Quando acessado pela web em `github.io`, o provedor de hospedagem (GitHub) pode registrar logs padrão de acesso HTTP segundo sua própria política de privacidade.

---

## 2. Permissões no Android

O aplicativo Android gerado pelo projeto solicita apenas:

- **`INTERNET` e `ACCESS_NETWORK_STATE`:** Carregamento de fontes web (quando online) e verificação opcional de atualizações no GitHub Releases.
- **`REQUEST_INSTALL_PACKAGES`:** Utilizada exclusivamente para permitir a instalação direta de atualizações de APK distribuídas fora de loja (GitHub Releases), sempre mediante permissão explícita do usuário nas configurações do Android. *Nota: esta permissão deve ser removida antes de qualquer eventual publicação em lojas como a Google Play.*

O manifesto Android também desativa tráfego HTTP sem criptografia (`android:usesCleartextTraffic="false"`) e backup automático não criptografado (`android:allowBackup="false"`).

---

## 3. Retenção, Controle e Exclusão de Dados (LGPD)

Como todos os dados de jogo e preferências residem exclusivamente no dispositivo do usuário:

- **Exclusão direta no jogo:** Abra **Privacidade** na Tela Inicial ou no menu de **Pausa** e utilize o botão **Apagar Todos os Dados Locais** (com confirmação em duas etapas). Isso remove imediatamente todas as chaves locais de progresso, backups e preferências.
- **Exclusão pelo navegador ou Android:** Você também pode limpar os dados do site no navegador ou desinstalar / limpar o armazenamento do aplicativo nas configurações do Android.

---

## 4. Classificação Indicativa e Conteúdo

- **Conteúdo:** Aventura RPG em pixel art 2D com temática sobrenatural, atmosfera de suspense/terror estilizado e combate de fantasia sem violência realista.
- **Recomendação indicativa:** **12+ / Teen** (orientação informativa; classificação oficial de loja / IARC permanece bloqueada enquanto o projeto for um protótipo não comercial).

---

## 5. Origem de Assets, Bibliotecas e Propriedade Intelectual

| Recurso | Origem | Licença / Status |
|---|---|---|
| Sprites, mapas, retratos e efeitos visuais | Pixel art procedural em Canvas 2D escrita neste repositório | Código do projeto |
| Trilha sonora e efeitos sonoros | Síntese procedural via Web Audio API escrita neste repositório | Código do projeto (sem samples protegidos) |
| Arte de fundo da tela inicial (`title_bg_*.jpg`) | Imagem gerada para o protótipo no workspace | Uso restrito ao protótipo não comercial |
| Tipografia (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`) | Google Fonts | SIL Open Font License (OFL) |
| Bibliotecas runtime (`react`, `react-dom`, `@capacitor/core`) | Ecossistema open source npm | MIT |

**Aviso de Propriedade Intelectual (Gate P0):** Este é um protótipo não oficial, educacional e sem fins comerciais, sem qualquer afiliação, patrocínio ou licença da Netflix ou dos detentores oficiais da marca *Stranger Things*. Distribuição comercial, monetização ou publicação em lojas públicas permanecem bloqueadas sem licenciamento formal ou substituição completa de marca/personagens/narrativa.

---

## 6. Contato e Solicitações

Dúvidas sobre privacidade, segurança ou direitos de dados podem ser registradas pelo canal do repositório do projeto:  
`https://github.com/willendary/Stranger-Things-4/issues`
