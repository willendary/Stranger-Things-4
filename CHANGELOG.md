# Changelog

Todas as mudanças relevantes deste projeto são registradas neste arquivo.
O versionamento segue [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`).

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
