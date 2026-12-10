# STRANGER THINGS — THE UPSIDE DOWN · Roadmap v2.0 (Campanha de ~20 Horas + Visual HD)

> **Projeto de Fã 100% Gratuito e Não-Comercial** (Web GitHub Pages + APK Direto Android).
> Este roadmap organiza a evolução do jogo da **v1.0.0** (~45 min de campanha com gráficos procedurais geométricos) para a **v2.0** (**15–20 horas de jogo real** com visual ilustrado HD autêntico e sistemas profundos de RPG).

---

## Visão Geral das 6 Etapas

| Etapa | Foco Principal | Duração Alvo Acumulada | Status |
| :--- | :--- | :--- | :--- |
| **Etapa 1** | **Revolução Visual HD** (texturas ilustradas reais de cenário, carros/árvores/prédios detalhados, retratos 128×128 pintados, iluminação cinemática e reflexos úmidos) | ~45 min (base v1.0 com visual v2.0) | **Concluída** |
| **Etapa 2** | **Sistemas Profundos de RPG** (Missões Secundárias, Diário de Investigação/Quadro de Pistas, Oficina de Crafting & Upgrades de Armas/Equipamentos, Raridade de Loot e Economia de Sucata/Baterias) | ~3–4 horas | **Concluída** |
| **Etapa 3** | **Atos I e II Expandidos — Hawkins Vivo** (Novos interiores e regiões exploráveis: Starcourt Mall, Delegacia do Hopper, Casa dos Byers, Biblioteca de Hawkins, interior do Palace Arcade; +12 missões secundárias e novos NPCs) | ~8–9 horas | Próxima |
| **Etapa 4** | **Atos III e IV Expandidos — Mirkwood Profunda, Bunker & Casa Creel Completa** (Cavernas de Mirkwood, Bunker de Starcourt, Sótão/Porão da Casa Creel, novos puzzles investigativos, 4 novos inimigos e 2 sub-chefes) | ~13–14 horas | Planejada |
| **Etapa 5** | **Ato V Expandido & Endgame — Dimensão X e Fendas Dinâmicas** (Camadas Profundas do Mundo Invertido, Dimensão X, Contratos de Caça a Demogorgons, Arena de Sobrevivência por Ondas, Relíquias Lendárias e Nova Campanha+ com dificuldade Pesadelo) | **~18–22 horas** | Planejada |
| **Etapa 6** | **Balanceamento 20h, Polimento v2.0 & Release** (Curva de XP/níveis 1→30, auditoria completa de saves e migração v1→v2, captura de screenshots v2.0, QA automatizado + E2E e tag `v2.0.0`) | **~20 horas (validado)** | Planejada |

---

## Detalhamento por Etapa

### Etapa 1 — Revolução Visual HD (Atual)
- Substituição de pisos/paredes geométricos por **6 texturas HD ilustradas sem emendas** (asfalto molhado de 1986, calçamento da praça de Hawkins, solo úmido da floresta de Mirkwood, terreno orgânico do Mundo Invertido, telhados/tijolos envelhecidos e pisos internos de madeira envernizada).
- Reconstrução de **carros retrô dos anos 80** com carroceria metálica arredondada, para-brisas com reflexo, faróis acesos, lanternas vermelhas e sombra projetada no asfalto.
- Reconstrução de **árvores orgânicas em camadas**, fachadas de lojas com vitrines iluminadas e toldos 3D, bancos, postes de luz, lápides e cápsulas do Laboratório.
- Upgrade dos **retratos de personagens** para ilustrações suaves de **128×128** com iluminação dramática (luz fria da lua + contraluz temática) e suavização dos sprites in-game e monstros.
- Iluminação cinemática com `imageSmoothingEnabled = true`, brilho de neon refletido no asfalto molhado e vinheta atmosférica.

### Etapa 2 — Sistemas Profundos de RPG (+2,5 a 3 horas)
- **Sistema de Missões Secundárias (Side Quests)**: rastreador separado da campanha principal com múltiplos estágios, recompensas únicas e integração ao HUD e ao Mapa.
- **Oficina de Crafting & Upgrades (Bancada do Dustin / Garagem do Steve)**: desmontar sucatas, pilhas, fitas magnéticas e esporos para forjar e evoluir equipamentos (Nível I → V) e consumíveis táticos (Molotov, Rádio Isca, Ampola Psíquica).
- **Quadro de Investigação (Mural de Pistas)**: conectar documentos coletados para desbloquear áreas secretas, códigos de cofres e fraquezas de chefes.
- **Árvore de Melhorias dos 6 Personagens**: 3 ramos passivos desbloqueáveis por personagem com Pontos de Experiência (nível máximo ampliado de 10 → 30).

### Etapa 3 — Atos I e II Expandidos: Hawkins Vivo (+4 a 5 horas)
- **5 novos mapas conectados**:
  1. `starcourt_mall` — Shopping Starcourt (Scoops Ahoy, praça de alimentação e corredor de serviço).
  2. `police_station` — Delegacia de Polícia de Hawkins (arquivos confidenciais do Hopper e sala de evidências).
  3. `byers_house` — Casa dos Byers (parede com luzes de Natal interativa e galpão nos fundos).
  4. `hawkins_library` — Biblioteca Pública de Hawkins (arquivos históricos da família Creel e passagem subterrânea).
  5. `arcade_interior` — Interior do Palace Arcade (fliperamas jogáveis/puzzles e base de troca de equipamentos).
- **+12 missões secundárias narrativas** envolvendo Robin, Eddie, Joyce, Hopper, Murray e moradores de Hawkins.

### Etapa 4 — Atos III e IV Expandidos: Mirkwood Profunda, Bunker & Casa Creel (+4 a 5 horas)
- **4 novos mapas de médio/alto nível**:
  1. `mirkwood_depths` — Mata Fechada de Mirkwood e Pedreira de Sattler.
  2. `russian_bunker` — Base Subterrânea de Starcourt (puzzle de reatores e sensores de segurança).
  3. `creel_attic` — Sótão & Porão da Casa Creel (distorção temporal do Relógio).
  4. `lovers_lake_rift` — Margem e Caverna Submersa de Lover's Lake.
- **Novos inimigos e sub-chefes**: *Cão Alfa da Névoa*, *Sentinela do Bunker*, *Aranha de Esporos* e sub-chefes *Demogorgon Escarlate* e *Eco de Henry Creel*.

### Etapa 5 — Ato V Expandido & Endgame: Dimensão X (+5 a 7 horas)
- **3 zonas finais de alta intensidade**:
  1. `upside_down_town` — Hawkins Invertida (ruas destruídas cheias de fendas dinâmicas).
  2. `dimension_x` — Dimensão X (penhascos suspensos e tempestades rubras).
  3. `mind_lair` — Covil Mental do Vecna (batalha estendida em 3 fases).
- **Endgame Rejogável**:
  - **Contratos de Caça** (quadro de recompensas na Delegacia/Radio).
  - **Fendas Dinâmicas** que reaparecem em Hawkins após o Ato III com chefes raros e loot épico.
  - **Modo Sobrevivência (Ondas da Fenda)** e **Nova Campanha+ (Pesadelo)**.

### Etapa 6 — Polimento Final v2.0, Balanceamento & Release
- Calibração da curva de progresso de 20 horas (XP, economia, dificuldade de 3 níveis).
- Migração 100% compatível de saves v1.0.0 → v2.0.0 sem perda de progresso.
- Atualização de screenshots reais, documentação pública (`sobre.html`, `README.md`, `CHANGELOG.md`) e suíte completa de testes unitários, integração e E2E.
