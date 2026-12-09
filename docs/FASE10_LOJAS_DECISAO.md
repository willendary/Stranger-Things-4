# Fase 10 — Decisão de Lojas e Publicação

- **Data:** 2026-12-09
- **Status da Publicação em Lojas (Google Play / App Store):** **NO-GO (Descartado por decisão do projeto)**
- **Motivo:** Projeto independente de fã, sem fins comerciais e sem autorização dos detentores de direitos de *Stranger Things*. Conforme o plano de lançamento (Fase 10 e Gate P0 de IP/Direitos), o app **não será publicado em lojas nem monetizado**.

## Escopo de Distribuição Mantido

- **Web (GitHub Pages):** acesso gratuito, sem anúncios, sem contas e sem monetização, com aviso explícito de projeto não oficial.
- **Android (Canal Direto — APK):** uso demonstrativo/pessoal gratuito via GitHub Releases (`distribution_channel=direct`, `VITE_ENABLE_SELF_UPDATER=true`), sem venda ou cobrança.

## Pré-requisito Caso Haja Publicação Comercial Futura

Qualquer submissão futura à Google Play ou outra loja exigirá obrigatoriamente:
1. Substituição integral de marcas, nomes, locais e referências protegidas por propriedade intelectual 100% original (incluindo novo `applicationId`).
2. Compilação no canal `play` (`distribution_channel=play`, AAB assinado, sem `REQUEST_INSTALL_PACKAGES`).
3. Conferência dos requisitos vigentes da Google Play no momento do envio (target API, testes fechados, classificação etária, Data Safety, política de privacidade e listagem verdadeira).
