import { ACT2_DIALOGUES, ACT2_DOCUMENTS, CHARACTER_ARC_DIALOGUES, ENDING_DIALOGUES, NPC_CHAPTER_DIALOGUES } from './act2Story';
import { GAME_MAPS } from './maps';
import type {
  DialogueSequence,
  InventoryItem,
  LoreDocument,
  MapId,
  QuestDefinition,
  SaveGameData,
} from './types';

export const ITEM_CATALOG: Record<string, Omit<InventoryItem, 'quantity'>> = {
  eggo: {
    id: 'eggo',
    name: 'Waffles Eggo',
    category: 'consumable',
    rarity: 'common',
    description: 'Restaura 45 de Vida e 15 de Energia. O favorito de Eleven.',
    healHp: 45,
    healEnergy: 15,
    icon: 'waffle',
  },
  medkit: {
    id: 'medkit',
    name: 'Kit Médico de Hawkins',
    category: 'consumable',
    rarity: 'rare',
    description: 'Restaura 85 de Vida imediatamente.',
    healHp: 85,
    icon: 'medkit',
  },
  new_coke: {
    id: 'new_coke',
    name: 'Refrigerante Retro 86',
    category: 'consumable',
    rarity: 'common',
    description: 'Restaura 65 de Energia para habilidades e esquivas.',
    healEnergy: 65,
    icon: 'soda',
  },
  walkman_tape: {
    id: 'walkman_tape',
    name: 'Fita Cassete Favorita',
    category: 'consumable',
    rarity: 'rare',
    description: 'Restaura 55 de Vida e 55 de Energia e dissipa o transe de Vecna.',
    healHp: 55,
    healEnergy: 55,
    icon: 'cassette',
  },
  psychic_ampoule: {
    id: 'psychic_ampoule',
    name: 'Ampola Psíquica NINA',
    category: 'consumable',
    rarity: 'epic',
    description: 'Restaura 75 de Vida e 95 de Energia. Forjada na Oficina de Hawkins.',
    healHp: 75,
    healEnergy: 95,
    icon: 'crystal',
  },
  starcourt_ration: {
    id: 'starcourt_ration',
    name: 'Ração Tática de Hawkins',
    category: 'consumable',
    rarity: 'rare',
    description: 'Restaura 115 de Vida e 35 de Energia em combates prolongados.',
    healHp: 115,
    healEnergy: 35,
    icon: 'medkit',
  },
  spiked_bat_plus: {
    id: 'spiked_bat_plus',
    name: 'Taco Reforçado de Eddie',
    category: 'equipment',
    rarity: 'rare',
    slot: 'weapon',
    description: '+8 de Ataque para o personagem ativo.',
    attackBonus: 8,
    icon: 'bat',
  },
  nail_bat_mk2: {
    id: 'nail_bat_mk2',
    name: 'Bastão de Choque Mk.II',
    category: 'equipment',
    rarity: 'epic',
    slot: 'weapon',
    description: '+13 de Ataque e +5% de Crítico. Projetado na Bancada do Dustin.',
    attackBonus: 13,
    critBonus: 0.05,
    icon: 'bat',
  },
  creel_compass: {
    id: 'creel_compass',
    name: 'Bússola Magnética',
    category: 'equipment',
    rarity: 'rare',
    slot: 'accessory',
    description: '+5 de Defesa e +14 de Velocidade contra distorções do Mundo Invertido.',
    defenseBonus: 5,
    speedBonus: 14,
    icon: 'amulet',
  },
  eddie_pick: {
    id: 'eddie_pick',
    name: 'Palheta do Hellfire Club',
    category: 'equipment',
    rarity: 'rare',
    slot: 'accessory',
    description: '+6 de Ataque e +10 de Velocidade. Lembra o solo de guitarra no Mundo Invertido.',
    attackBonus: 6,
    speedBonus: 10,
    icon: 'amulet',
  },
  cerebro_amp: {
    id: 'cerebro_amp',
    name: 'Amplificador Cerebro',
    category: 'equipment',
    rarity: 'rare',
    slot: 'accessory',
    description: '+7 de Ataque, +22 de Energia e +10 de Velocidade.',
    attackBonus: 7,
    maxEnergyBonus: 22,
    speedBonus: 10,
    icon: 'radio',
  },
  hellfire_jacket: {
    id: 'hellfire_jacket',
    name: 'Jaqueta Blindada Hellfire',
    category: 'equipment',
    rarity: 'epic',
    slot: 'accessory',
    description: '+10 de Defesa, +35 de Vida e +6 de Ataque.',
    defenseBonus: 10,
    maxHpBonus: 35,
    attackBonus: 6,
    icon: 'amulet',
  },
  nina_visor: {
    id: 'nina_visor',
    name: 'Visor Psíquico NINA',
    category: 'equipment',
    rarity: 'epic',
    slot: 'weapon',
    description: '+15 de Ataque, +7% de Crítico e +25 de Energia Máxima.',
    attackBonus: 15,
    critBonus: 0.07,
    maxEnergyBonus: 25,
    icon: 'visor',
  },
  vecna_ward_charm: {
    id: 'vecna_ward_charm',
    name: 'Talismã Anti-Relógio',
    category: 'equipment',
    rarity: 'legendary',
    slot: 'accessory',
    description: '+12 de Ataque, +10 de Defesa, +30 de Vida e +16 de Velocidade.',
    attackBonus: 12,
    defenseBonus: 10,
    maxHpBonus: 30,
    speedBonus: 16,
    icon: 'crystal',
  },
  arcade_token_charm: {
    id: 'arcade_token_charm',
    name: 'Ficha Dourada do Palace Arcade',
    category: 'equipment',
    rarity: 'rare',
    slot: 'accessory',
    description: '+5 de Ataque, +18 de Velocidade e +4% de Crítico. Prêmio raro do Dig Dug.',
    attackBonus: 5,
    speedBonus: 18,
    critBonus: 0.04,
    icon: 'amulet',
  },
  scoops_cap: {
    id: 'scoops_cap',
    name: 'Boné Tático Scoops Ahoy',
    category: 'equipment',
    rarity: 'rare',
    slot: 'accessory',
    description: '+6 de Defesa, +25 de Energia e +12 de Velocidade. Testado nos dutos de Starcourt.',
    defenseBonus: 6,
    maxEnergyBonus: 25,
    speedBonus: 12,
    icon: 'amulet',
  },
  hopper_badge: {
    id: 'hopper_badge',
    name: 'Distintivo do Chefe Hopper',
    category: 'equipment',
    rarity: 'epic',
    slot: 'accessory',
    description: '+8 de Ataque, +8 de Defesa e +25 de Vida Máxima. Guardado no cofre da Delegacia.',
    attackBonus: 8,
    defenseBonus: 8,
    maxHpBonus: 25,
    icon: 'amulet',
  },
  byers_lantern: {
    id: 'byers_lantern',
    name: 'Lanterna das Luzes dos Byers',
    category: 'equipment',
    rarity: 'rare',
    slot: 'accessory',
    description: '+20 de Vida, +20 de Energia e +6 de Defesa contra as sombras de Mirkwood.',
    maxHpBonus: 20,
    maxEnergyBonus: 20,
    defenseBonus: 6,
    icon: 'flashlight',
  },
  lab_keycard: {
    id: 'lab_keycard',
    name: 'Cartão de Acesso NINA',
    category: 'key',
    rarity: 'epic',
    description: 'Cartão magnético do Laboratório de Hawkins. Abre o elevador subterrâneo.',
    icon: 'key',
  },
  scrap_metal: {
    id: 'scrap_metal',
    name: 'Sucata Metálica',
    category: 'material',
    rarity: 'common',
    description: 'Peças metálicas de 1986 usadas na Oficina para forjar e reforçar armas.',
    icon: 'scrap',
  },
  alkaline_battery: {
    id: 'alkaline_battery',
    name: 'Pilha Alcalina 86',
    category: 'material',
    rarity: 'common',
    description: 'Célula de energia usada em circuitos Cerebro, visores e upgrades.',
    icon: 'battery',
  },
  magnetic_tape: {
    id: 'magnetic_tape',
    name: 'Fita Magnética Virgem',
    category: 'material',
    rarity: 'rare',
    description: 'Fita de áudio de alta fidelidade para gravar cassetes protetoras e sintonizadores.',
    icon: 'cassette',
  },
  upside_spore: {
    id: 'upside_spore',
    name: 'Esporo do Mundo Invertido',
    category: 'material',
    rarity: 'rare',
    description: 'Amostra biológica coletada de criaturas da colmeia. Essencial para itens épicos.',
    icon: 'spore',
  },
  rift_crystal: {
    id: 'rift_crystal',
    name: 'Cristal de Fenda',
    category: 'material',
    rarity: 'epic',
    description: 'Fragmento dimensional raro obtido de Demogorgons e chefes. Forja relíquias lendárias.',
    icon: 'crystal',
  },
  dimension_shard: {
    id: 'dimension_shard',
    name: 'Fragmento da Dimensão X',
    category: 'material',
    rarity: 'epic',
    description: 'Estilhaço incandescente colhido em fendas dinâmicas e sub-chefes da Dimensão X.',
    icon: 'crystal',
  },
  dimension_x_blade: {
    id: 'dimension_x_blade',
    name: 'Lâmina da Dimensão X',
    category: 'equipment',
    rarity: 'legendary',
    slot: 'weapon',
    description: '+22 de Ataque, +10% de Crítico e +14 de Velocidade. Relíquia forjada no abismo.',
    attackBonus: 22,
    critBonus: 0.1,
    speedBonus: 14,
    icon: 'bat',
  },
  vecna_bane_focus: {
    id: 'vecna_bane_focus',
    name: 'Foco Psíquico Ruína de 001',
    category: 'equipment',
    rarity: 'legendary',
    slot: 'weapon',
    description: '+24 de Ataque, +12% de Crítico e +40 de Energia Máxima contra a colmeia.',
    attackBonus: 24,
    critBonus: 0.12,
    maxEnergyBonus: 40,
    icon: 'visor',
  },
  hellfire_aegis: {
    id: 'hellfire_aegis',
    name: 'Égide Blindada Hellfire',
    category: 'equipment',
    rarity: 'legendary',
    slot: 'accessory',
    description: '+15 de Defesa, +60 de Vida Máxima e +10 de Ataque. Blindagem de Starcourt.',
    defenseBonus: 15,
    maxHpBonus: 60,
    attackBonus: 10,
    icon: 'amulet',
  },
  hawkins_chronometer: {
    id: 'hawkins_chronometer',
    name: 'Cronômetro Quebrado dos Creel',
    category: 'equipment',
    rarity: 'legendary',
    slot: 'accessory',
    description: '+14 de Ataque, +12 de Defesa, +35 de Energia e +20 de Velocidade.',
    attackBonus: 14,
    defenseBonus: 12,
    maxEnergyBonus: 35,
    speedBonus: 20,
    icon: 'crystal',
  },
};

export function createInitialInventory(): InventoryItem[] {
  return [
    { ...ITEM_CATALOG.eggo, quantity: 3 },
    { ...ITEM_CATALOG.new_coke, quantity: 2 },
    { ...ITEM_CATALOG.medkit, quantity: 1 },
    { ...ITEM_CATALOG.scrap_metal, quantity: 3 },
    { ...ITEM_CATALOG.alkaline_battery, quantity: 2 },
  ];
}

const BASE_LORE_DOCUMENTS: Record<string, LoreDocument> = {
  doc_hawkins_post: {
    id: 'doc_hawkins_post',
    title: 'Hawkins Post — Apagões Misteriosos',
    location: 'Centro de Hawkins',
    date: '21 de Março de 1986',
    excerpt: 'Relatos de luzes piscando e relógios parando às 12h em toda a cidade.',
    body: 'Moradores relatam oscilações elétricas na Rua Principal e sons metálicos vindos da antiga propriedade Creel. A polícia insiste em falha na rede, mas o conselheiro escolar confirmou que dois alunos relataram pesadelos idênticos envolvendo um relógio de pêndulo.',
  },
  doc_counselor_notes: {
    id: 'doc_counselor_notes',
    title: 'Fichas da Conselheira Kelley',
    location: 'Hawkins High School',
    date: '22 de Março de 1986',
    excerpt: 'Sintomas idênticos: enxaquecas, sangramento nasal e alucinações com badaladas.',
    body: 'Todas as vítimas ouviram quatro badaladas graves antes de perderem o controle motor. A chave dos arquivos secretos da escola usa a frequência da rádio escolar: Vermelho — Azul — Vermelho.',
    hint: 'Pista do Cadeado Escolar: Vermelho, Azul, Vermelho.',
  },
  doc_cemetery_letter: {
    id: 'doc_cemetery_letter',
    title: 'Carta de Max para Billy',
    location: 'Cemitério de Roane Hill',
    date: '23 de Março de 1986',
    excerpt: 'A música cria uma ponte fora do transe mental.',
    body: 'Se você ouvir o relógio tocar e o ar ficar gelado, coloque os fones imediatamente. A melodia abre uma fenda de volta para a realidade antes que a sombra feche os seus olhos.',
  },
  doc_creel_diary: {
    id: 'doc_creel_diary',
    title: 'Diário de Victor Creel (1959)',
    location: 'Casa Creel',
    date: '14 de Março de 1959',
    excerpt: 'O relógio no corredor não marca o tempo — ele anuncia a colheita.',
    body: 'Quatro badaladas ecoam no sótão. O ponteiro das horas sempre para nas posições 3, 6, 9 e 12 — os quatro portais que rasgarão Hawkins ao meio.',
    hint: 'Pista do Relógio Creel: Ative as horas na ordem 3 → 6 → 9 → 12.',
  },
  doc_nina_dossier: {
    id: 'doc_nina_dossier',
    title: 'Dossiê Confidencial: Sujeito 001',
    location: 'Laboratório de Hawkins',
    date: '08 de Setembro de 1979',
    excerpt: 'Henry Creel sobreviveu à expulsão para a Dimensão X.',
    body: 'O Sujeito 001 não foi destruído. Sua mente se fundiu às partículas da dimensão sombria, moldando o Devorador de Mentes. O código de contenção do terminal NINA combina o primeiro e a décima primeira cobaia: 0 - 0 - 1 - 1.',
    hint: 'Senha do Terminal NINA: 0011.',
  },
  doc_tunnel_log: {
    id: 'doc_tunnel_log',
    title: 'Registro da Expedição Subterrânea',
    location: 'Túneis Subterrâneos',
    date: '24 de Março de 1986',
    excerpt: 'As raízes respiram como uma mente coletiva.',
    body: 'Os esporos reagem ao calor e a ondas sonoras. Um Demogorgon Alfa guarda a fenda principal sob o laboratório. Sem abatê-lo, ninguém atravessa vivo para o covil de Vecna.',
  },
  doc_eddie_note: {
    id: 'doc_eddie_note',
    title: 'Partitura Rasgada do Hellfire',
    location: 'Floresta Mirkwood',
    date: '24 de Março de 1986',
    excerpt: 'Os Demobats odeiam frequências agudas.',
    body: 'Deixei minha palheta perto do lago. Se precisar distrair o enxame de morcegos no Mundo Invertido, use a música no máximo. Este ano é nosso!',
  },
  doc_vecna_echo: {
    id: 'doc_vecna_echo',
    title: 'Eco Psíquico de Vecna',
    location: 'Mundo Invertido',
    date: 'Sem Data',
    excerpt: 'Cada memória quebrada fortalece as âncoras rubras.',
    body: 'Três âncoras de energia psíquica sustentam o escudo da Mansão Creel invertida. Destrua todas para expor Vecna ao combate direto.',
  },
  doc_arcade_scores: {
    id: 'doc_arcade_scores',
    title: 'Placar do Palace Arcade — MADMAX',
    location: 'Palace Arcade',
    date: '19 de Março de 1986',
    excerpt: 'O gabinete de Dig Dug exibe interferência de rádio quando o código de teste é inserido.',
    body: 'Anotação do técnico Keith atrás do placar de MADMAX (751.300 pts): "Os monitores começaram a captar estática do subsolo. Para abrir o menu de diagnóstico do Dig Dug e resetar o circuito, execute o giro completo no manche: CIMA → DIREITA → BAIXO → ESQUERDA."',
    hint: 'Código do Fliperama Dig Dug: Cima → Direita → Baixo → Esquerda.',
  },
  doc_starcourt_manifest: {
    id: 'doc_starcourt_manifest',
    title: 'Manifesto de Carga — Doca de Starcourt',
    location: 'Shopping Starcourt',
    date: '20 de Março de 1986',
    excerpt: 'Caixas blindadas com tubos de energia verde desceram pelo elevador de carga.',
    body: 'Registro clandestino apreendido por Robin nos fundos da Scoops Ahoy: "Sete contêineres da Lynx Corp entregues após a meia-noite. A linha elétrica do shopping desvia energia direto para uma galeria subterrânea conectada ao antigo Laboratório de Hawkins."',
  },
  doc_hopper_casefile: {
    id: 'doc_hopper_casefile',
    title: 'Pasta Confidencial 1959 — Caso Creel',
    location: 'Delegacia de Hawkins',
    date: '18 de Março de 1959',
    excerpt: 'Relatório policial arquivado sobre anomalias eletromagnéticas na mansão Creel.',
    body: 'Anotações à mão de Jim Hopper sobre os autos antigos: "Antes dos assassinatos na Casa Creel, vizinhos ouviram estática idêntica à que surgiu quando Will desapareceu. O filho mais velho de Victor nunca recebeu atestado oficial no cemitério — foi transferido direto para o Dr. Brenner."',
  },
  doc_will_sketchbook: {
    id: 'doc_will_sketchbook',
    title: 'Caderno de Desenhos de Will Byers',
    location: 'Casa dos Byers',
    date: '21 de Março de 1986',
    excerpt: 'Mapas em carvão dos túneis sob Hawkins e uma mensagem piscando na sala.',
    body: 'Folhas coladas com fita crepe mostram raízes conectando a Floresta Mirkwood ao subsolo da cidade. Na última página, Will sublinhou três letras que continuam piscando na parede de luzes de Natal da sala toda vez que a temperatura cai: R — U — N.',
    hint: 'Pista da Parede de Luzes: acenda as lâmpadas na ordem R → U → N.',
  },
  doc_creel_archive: {
    id: 'doc_creel_archive',
    title: 'Microfilme — Hawkins Herald (1959)',
    location: 'Biblioteca Pública de Hawkins',
    date: '29 de Março de 1959',
    excerpt: 'Edição original arquivada sobre a tragédia da família Creel e a prisão de Victor.',
    body: 'Recorte preservado na máquina de microfilmes: "Victor Creel afirma que um demônio sem rosto controlava o relógio da casa. O jornal também menciona uma linha de túneis de drenagem construída sob a Biblioteca Pública ligando o centro até a colina da Escola High."',
  },
  doc_library_blueprint: {
    id: 'doc_library_blueprint',
    title: 'Planta Subterrânea da Cidade de Hawkins',
    location: 'Biblioteca Pública de Hawkins',
    date: '12 de Novembro de 1978',
    excerpt: 'Mapa municipal que revela dutos ocultos sob o Shopping, a Delegacia e o Laboratório.',
    body: 'Planta assinada pelo Departamento de Energia com carimbo RESTRITO. As linhas de força convergem em quatro pontos de Hawkins: a Escola, a Casa Creel, o Cemitério e o antigo Laboratório — formando um vetor exato em torno do subsolo de Starcourt.',
  },
  doc_quarry_survey: {
    id: 'doc_quarry_survey',
    title: 'Laudo Geológico da Pedreira de Mirkwood',
    location: 'Profundezas de Mirkwood',
    date: '22 de Março de 1986',
    excerpt: 'Fissuras térmicas na rocha liberam névoa ácida e pegadas de predadores invisíveis.',
    body: 'Relatório do levantamento sísmico: "A pedreira ao leste de Mirkwood registra tremores rítmicos a cada quatro horas. Cães envoltos em bruma densa emergiram da fenda e arrastaram equipamentos em direção ao Lago dos Namorados."',
  },
  doc_bunker_codes: {
    id: 'doc_bunker_codes',
    title: 'Manual das Válvulas do Reator (Setor B)',
    location: 'Bunker Subterrâneo de Starcourt',
    date: '04 de Julho de 1985',
    excerpt: 'Procedimento de desligamento de emergência da Chave Dimensional sob Starcourt.',
    body: 'Tradução rascunhada à margem por Murray Bauman: "Se a pressão do plasma ultrapassar 900 rads, execute o ciclo de resfriamento do reator exatamente na ordem das válvulas: A → C → B → D. Erro na sequência aciona as sentinelas."',
    hint: 'Ordem das Válvulas do Reator: A → C → B → D.',
  },
  doc_henry_journal: {
    id: 'doc_henry_journal',
    title: 'Caderno Sombrio de Henry Creel',
    location: 'Sótão da Casa Creel',
    date: '12 de Março de 1959',
    excerpt: 'Desenhos de viúvas-negras e anotações sobre inverter o fluxo do tempo.',
    body: 'Páginas amareladas escondidas sob as tábuas do sótão: "Eles temem o relógio que avança, mas o verdadeiro poder desperta quando o pêndulo gira ao contrário. Doze, nove, seis, três — desfaça a ordem humana e o véu se rasga."',
    hint: 'Carrilhão Invertido do Sótão: 12 → 9 → 6 → 3.',
  },
  doc_lake_sonar: {
    id: 'doc_lake_sonar',
    title: 'Leitura de Sonar — Watergate',
    location: 'Fenda do Lago dos Namorados',
    date: '24 de Março de 1986',
    excerpt: 'Uma anomalia rubra de 14 metros pulsa no fundo do Lago dos Namorados.',
    body: 'Registro hidrográfico improvisado por Dustin e Robin: "A temperatura da água ao redor do recife subiu 11°C durante a madrugada. O portal Watergate cria passagem direta entre Mirkwood e o espelho sombrio da Rua Principal de Hawkins."',
  },
  doc_mirror_hawkins: {
    id: 'doc_mirror_hawkins',
    title: 'Crônica da Cidade Espelho (1983)',
    location: 'Hawkins Invertida',
    date: '06 de Novembro de 1983',
    excerpt: 'A Hawkins do Mundo Invertido ficou congelada no exato dia em que o primeiro portal abriu.',
    body: 'Páginas queimadas encontradas no asfalto petrificado: "Cada prédio, placa de neon e carro permanece exatamente onde estava em 6 de novembro de 1983. Além do limite leste da cidade, o solo se parte em tempestades laranja — a própria Dimensão X."',
  },
  doc_dimension_x_log: {
    id: 'doc_dimension_x_log',
    title: 'Relatório do Abismo Primordial',
    location: 'Dimensão X',
    date: '08 de Setembro de 1979',
    excerpt: 'Gravação decodificada sobre o ecossistema anterior à invasão da colmeia.',
    body: 'Transcrição de áudio recuperada do Projeto NINA: "Antes da chegada do Sujeito 001, as tempestades elétricas da Dimensão X abrigavam apenas partículas errantes e Demogorgons selvagens. Foi a mente humana de 001 que impôs a forma de aranha à nuvem."',
  },
  doc_mind_lair_core: {
    id: 'doc_mind_lair_core',
    title: 'Fragmento de Memória — Núcleo 001',
    location: 'Santuário da Mente',
    date: 'Sem Data',
    excerpt: 'No centro da mente de Vecna, lembranças despedaçadas formam pilares flutuantes.',
    body: 'Ecos gravados na pedra carmesim: "Enquanto o núcleo mental permanecer intacto, novas fendas continuarão brotando em Hawkins. Selar fendas dinâmicas e derrotar os guardiões do santuário enfraquece permanentemente o domínio da colmeia."',
  },
  doc_endgame_dossier: {
    id: 'doc_endgame_dossier',
    title: 'Dossiê Final — Protocolo Dimensão X',
    location: 'Santuário da Mente',
    date: '25 de Março de 1986',
    excerpt: 'Relatório completo do grupo de Hawkins para a campanha definitiva e o Modo Pesadelo.',
    body: 'Compilado final de Eleven, Hopper, Dustin, Robin e Dr. Owens: "Com o Santuário da Mente mapeado e as relíquias lendárias recuperadas, a equipe pode enfrentar as Ondas da Fenda na Dimensão X ou reiniciar a jornada na Nova Campanha+ Pesadelo."',
  },
};

export const LORE_DOCUMENTS: Record<string, LoreDocument> = { ...BASE_LORE_DOCUMENTS, ...ACT2_DOCUMENTS };

const BASE_DIALOGUES: Record<string, DialogueSequence> = {
  intro_robin: {
    id: 'intro_robin',
    title: 'Sinais em Hawkins',
    lines: [
      {
        speaker: 'Robin Buckley',
        portraitId: 'robin',
        text: 'Ainda bem que você chegou! As luzes da Rua Principal começaram a piscar em sincronia há dez minutos e o rádio da Family Video só capta badaladas de relógio.',
      },
      {
        speaker: 'Dustin Henderson',
        portraitId: 'dustin',
        text: 'Isso não é queda de energia. A bússola está girando em direção à Escola Hawkins e ao Cemitério. Algo no Mundo Invertido está caçando mentes.',
      },
      {
        speaker: 'Robin Buckley',
        portraitId: 'robin',
        text: 'Vá até a Hawkins High School ao norte para investigar as fichas das vítimas, ou explore a Floresta Mirkwood a leste. Leve esse jornal com os relatos!',
      },
    ],
    onCompleteFlag: 'met_robin',
    grantDocumentId: 'doc_hawkins_post',
    advanceChapter: 2,
  },
  eddie_forest: {
    id: 'eddie_forest',
    title: 'Refúgio em Mirkwood',
    lines: [
      {
        speaker: 'Eddie Munson',
        portraitId: 'eddie',
        text: 'Ei! Baixa a arma, sou eu! Vi uma daquelas coisas saindo da água perto do Lago dos Namorados. Demodogs estão patrulhando toda a trilha.',
      },
      {
        speaker: 'Eddie Munson',
        portraitId: 'eddie',
        text: 'Se for enfrentar o que está esperando na Casa Creel e no Laboratório, leve meu taco reforçado. Não me deixe morrer em vão, combinado?',
      },
    ],
    onCompleteFlag: 'met_eddie',
    grantItemId: 'spiked_bat_plus',
  },
  joyce_cemetery: {
    id: 'joyce_cemetery',
    title: 'O Som Que Salva',
    lines: [
      {
        speaker: 'Joyce Byers',
        portraitId: 'joyce',
        text: 'O ar aqui no Cemitério está gelado... Encontrei essa fita cassete perto do memorial. Quando a música toca, o transe de Vecna enfraquece!',
      },
      {
        speaker: 'Max Mayfield',
        portraitId: 'max',
        text: 'A fenda rubra nos fundos do cemitério leva direto ao Mundo Invertido, mas ela está selada pela energia da Casa Creel e do Laboratório.',
      },
    ],
    onCompleteFlag: 'met_joyce_cemetery',
    grantItemId: 'walkman_tape',
    grantDocumentId: 'doc_cemetery_letter',
  },
  hopper_lab: {
    id: 'hopper_lab',
    title: 'Segredos Sob o Laboratório',
    lines: [
      {
        speaker: 'Jim Hopper',
        portraitId: 'hopper',
        text: 'Voltei do inferno gelado só para encontrar Hawkins rasgando de novo. O Dr. Owens deixou o terminal NINA trancado antes da evacuação.',
      },
      {
        speaker: 'Jim Hopper',
        portraitId: 'hopper',
        text: 'Procure o Dossiê do Sujeito 001 nesta ala. O código vai liberar o elevador para os Túneis Subterrâneos onde o Demogorgon Alfa está escondido.',
      },
    ],
    onCompleteFlag: 'met_hopper',
    advanceChapter: 4,
  },
  creel_whisper: {
    id: 'creel_whisper',
    title: 'O Relógio de Pêndulo',
    lines: [
      {
        speaker: 'Eco de Vecna',
        portraitId: 'vecna',
        text: 'Quatro badaladas... Quatro portais... Seu tempo em Hawkins está quase acabando.',
      },
      {
        speaker: 'Nancy Wheeler',
        portraitId: 'nancy',
        text: 'Aquele relógio na sala principal está emitindo pulsos psíquicos! Se decifrarmos o diário de Victor Creel e alinharmos as horas, vamos enfraquecer a barreira de Vecna.',
      },
    ],
    onCompleteFlag: 'heard_creel_whisper',
    advanceChapter: 3,
  },
  vecna_confrontation: {
    id: 'vecna_confrontation',
    title: 'O Arquiteto do Mundo Invertido',
    lines: [
      {
        speaker: 'Vecna (001)',
        portraitId: 'vecna',
        text: 'Vocês atravessaram o véu apenas para testemunhar o renascimento deste mundo. Cada passo aqui alimenta minha colmeia.',
      },
      {
        speaker: 'Eleven',
        portraitId: 'eleven',
        text: 'Você criou monstros, Henry. Hoje a fenda fecha de uma vez por todas!',
      },
    ],
    onCompleteFlag: 'vecna_intro_seen',
    advanceChapter: 7,
  },
  murray_arcade: {
    id: 'murray_arcade',
    title: 'Sinais no Palace Arcade',
    lines: [
      {
        speaker: 'Murray Bauman',
        portraitId: 'murray',
        text: 'Abaixe a voz! Os gabinetes deste fliperama não estão com defeito — eles estão servindo de antena para as ondas eletromagnéticas debaixo de Hawkins!',
      },
      {
        speaker: 'Dustin Henderson',
        portraitId: 'dustin',
        text: 'Murray?! O que você está fazendo perto da máquina de Dig Dug da Max?',
      },
      {
        speaker: 'Murray Bauman',
        portraitId: 'murray',
        text: 'Investigando, garoto! Leia o placar de MADMAX na ala esquerda e ative o modo secreto do fliperama à direita. Vai liberar peças raras e limpar a interferência!',
      },
    ],
    onCompleteFlag: 'met_murray_arcade',
    grantItemId: 'magnetic_tape',
  },
  robin_starcourt: {
    id: 'robin_starcourt',
    title: 'Turno Extra na Scoops Ahoy',
    lines: [
      {
        speaker: 'Robin Buckley',
        portraitId: 'robin',
        text: 'Bem-vindo à Scoops Ahoy — sem sorvete grátis hoje, porque criaturas da colmeia acabaram de invadir a doca de carga lá atrás!',
      },
      {
        speaker: 'Steve Harrington',
        portraitId: 'steve',
        text: 'De novo no Starcourt?! Eu jurei que nunca mais ia pisar nesse shopping à noite.',
      },
      {
        speaker: 'Robin Buckley',
        portraitId: 'robin',
        text: 'Vi caixas com o mesmo selo do Laboratório no corredor norte. Se você conseguir pegar o Manifesto de Carga e olhar meu armário na Scoops Ahoy, vai ajudar muito!',
      },
    ],
    onCompleteFlag: 'met_robin_starcourt',
    grantItemId: 'starcourt_ration',
  },
  erica_starcourt: {
    id: 'erica_starcourt',
    title: 'Operação Duto de Ventilação',
    lines: [
      {
        speaker: 'Erica Sinclair',
        portraitId: 'erica',
        text: 'Só para deixar claro: eu não estou aqui de graça. Sem a América não se soletra Erica, e eu ouvi rugidos saindo dos dutos de ar do Starcourt!',
      },
      {
        speaker: 'Lucas Sinclair',
        portraitId: 'lucas',
        text: 'Erica! O que você está fazendo fora de casa a essa hora?!',
      },
      {
        speaker: 'Erica Sinclair',
        portraitId: 'erica',
        text: 'Salvando a pele de vocês, nerd! Peguei umas pilhas alcalinas nos dutos — tome, use na bancada do Dustin antes de encarar aquele bicho gigante na doca.',
      },
    ],
    onCompleteFlag: 'met_erica_starcourt',
    grantItemId: 'alkaline_battery',
  },
  hopper_station: {
    id: 'hopper_station',
    title: 'Arquivos do Chefe Hopper',
    lines: [
      {
        speaker: 'Jim Hopper',
        portraitId: 'hopper',
        text: 'Escute bem: a delegacia foi cercada assim que comecei a cruzar os arquivos de 1959 com os apagões de hoje. Café e contemplação não vão bastar dessa vez.',
      },
      {
        speaker: 'Jim Hopper',
        portraitId: 'hopper',
        text: 'A pasta confidencial do Caso Creel está na minha mesa ao lado, e deixei meu distintivo de reserva no cofre da sala de evidências à direita. Mantenha Hawkins de pé!',
      },
    ],
    onCompleteFlag: 'met_hopper_station',
    grantItemId: 'medkit',
  },
  joyce_byers_house: {
    id: 'joyce_byers_house',
    title: 'A Parede Voltou a Piscar',
    lines: [
      {
        speaker: 'Joyce Byers',
        portraitId: 'joyce',
        text: 'Eles voltaram... As luzes de Natal na parede da sala começaram a acender sozinhas exatamente como em 1983!',
      },
      {
        speaker: 'Joyce Byers',
        portraitId: 'joyce',
        text: 'O Will anotou no caderno de desenhos dele o sinal que está atravessando a parede. Verifique o caderno na mesa e sintonize as lâmpadas certas para estabilizar a casa!',
      },
    ],
    onCompleteFlag: 'met_joyce_byers',
    grantItemId: 'eggo',
  },
  owens_library: {
    id: 'owens_library',
    title: 'Microfilmes de 1959',
    lines: [
      {
        speaker: 'Dr. Sam Owens',
        portraitId: 'owens',
        text: 'Fico aliviado em encontrar vocês aqui. Vim à Biblioteca Pública antes que os federais confiscassem as plantas antigas da cidade.',
      },
      {
        speaker: 'Nancy Wheeler',
        portraitId: 'nancy',
        text: 'Dr. Owens! O senhor achou a ligação entre a tragédia dos Creel e os túneis de Hawkins?',
      },
      {
        speaker: 'Dr. Sam Owens',
        portraitId: 'owens',
        text: 'Sim. O microfilme de 1959 e a Planta Subterrânea estão nas mesas ao norte. Leve os dois para o seu Mural de Pistas — juntos eles revelam como a colmeia se espalha.',
      },
    ],
    onCompleteFlag: 'met_owens_library',
    grantItemId: 'scrap_metal',
  },
  murray_bunker: {
    id: 'murray_bunker',
    title: 'Reator Sob o Starcourt',
    lines: [
      {
        speaker: 'Murray Bauman',
        portraitId: 'murray',
        text: 'Vocês conseguiram descer pelo elevador de carga! Bem-vindos ao bunker secreto — e sim, o reator voltou a pulsar energia da Dimensão X.',
      },
      {
        speaker: 'Murray Bauman',
        portraitId: 'murray',
        text: 'Um Demogorgon Carmesim está rondando a câmara central e as sentinelas automáticas atiram sem avisar. Pegue meu manual das válvulas no canto noroeste e desligue o painel do reator!',
      },
    ],
    onCompleteFlag: 'met_murray_bunker',
    grantItemId: 'alkaline_battery',
  },
  henry_memory_echo: {
    id: 'henry_memory_echo',
    title: 'O Sótão de 1959',
    lines: [
      {
        speaker: 'Eco de Henry Creel',
        portraitId: 'vecna',
        text: 'Foi aqui em cima, entre teias e silêncio, que descobri que não precisava obedecer às regras deste mundo.',
      },
      {
        speaker: 'Eleven',
        portraitId: 'eleven',
        text: 'Essa lembrança ainda alimenta o poder dele! Encontre o caderno de Henry e inverta o carrilhão do sótão para romper o eco.',
      },
    ],
    onCompleteFlag: 'seen_henry_memory',
    grantItemId: 'upside_spore',
  },
  robin_lake: {
    id: 'robin_lake',
    title: 'O Portal Submerso Watergate',
    lines: [
      {
        speaker: 'Robin Buckley',
        portraitId: 'robin',
        text: 'O sonar do Dustin enlouqueceu! Existe uma fenda aberta bem na margem do Lago dos Namorados — e Cães da Névoa saem dela toda noite.',
      },
      {
        speaker: 'Robin Buckley',
        portraitId: 'robin',
        text: 'Se fecharmos a fenda instável da margem e derrotarmos o Alfa nos túneis, vamos poder atravessar Watergate direto para a Hawkins Invertida!',
      },
    ],
    onCompleteFlag: 'met_robin_lake',
    grantItemId: 'starcourt_ration',
  },
  owens_mirror: {
    id: 'owens_mirror',
    title: 'A Cidade Congelada em 1983',
    lines: [
      {
        speaker: 'Eco do Dr. Owens',
        portraitId: 'owens',
        text: 'Cada rua aqui é um reflexo congelado do dia em que a primeira fenda rasgou Hawkins. A barreira entre este plano e a Dimensão X está quase inexistente.',
      },
      {
        speaker: 'Dustin Henderson',
        portraitId: 'dustin',
        text: 'A passagem a leste leva direto à Dimensão X! Vamos coletar os fragmentos dimensionais e selar essas fendas antes que o abismo avance.',
      },
    ],
    onCompleteFlag: 'met_owens_mirror',
    grantItemId: 'psychic_ampoule',
  },
  dimension_x_monolith: {
    id: 'dimension_x_monolith',
    title: 'Tempestade da Dimensão X',
    lines: [
      {
        speaker: 'Nancy Wheeler',
        portraitId: 'nancy',
        text: 'O céu inteiro aqui é tomado por relâmpagos laranja... É o lugar descrito nos arquivos secretos do Projeto NINA!',
      },
      {
        speaker: 'Eleven',
        portraitId: 'eleven',
        text: 'A planície central amplifica as ondas da fenda. Podemos usar esta arena para treinar no Modo Sobrevivência ou seguir a leste rumo ao Santuário da Mente.',
      },
    ],
    onCompleteFlag: 'inspected_dx_monolith',
    grantItemId: 'dimension_shard',
  },
  mind_lair_confrontation: {
    id: 'mind_lair_confrontation',
    title: 'Núcleo do Santuário da Mente',
    lines: [
      {
        speaker: 'Eco de Vecna (001)',
        portraitId: 'vecna',
        text: 'Vocês chegaram ao coração da minha memória. Mesmo que fechem esta fenda hoje, o pesadelo sempre poderá renascer ainda mais forte.',
      },
      {
        speaker: 'Jim Hopper',
        portraitId: 'hopper',
        text: 'Então a gente fecha quantas vezes for preciso! Pegamos o Dossiê Final do Santuário — Hawkins pertence a nós, não à colmeia.',
      },
    ],
    onCompleteFlag: 'seen_mind_lair_core',
    grantDocumentId: 'doc_endgame_dossier',
  },
};

export const DIALOGUES: Record<string, DialogueSequence> = { ...BASE_DIALOGUES, ...ACT2_DIALOGUES, ...CHARACTER_ARC_DIALOGUES, ...NPC_CHAPTER_DIALOGUES, ...ENDING_DIALOGUES };

export function buildQuests(
  flags: Record<string, boolean>,
  solvedPuzzles: string[],
  defeatedBosses: string[],
  collectedDocs: string[]
): QuestDefinition[] {
  const anchorsCount =
    (flags.anchor_1 ? 1 : 0) + (flags.anchor_2 ? 1 : 0) + (flags.anchor_3 ? 1 : 0);

  return [
    {
      id: 'q_ch1',
      chapter: 1,
      title: 'Cap. 1 — Sinais em Hawkins',
      type: 'main',
      summary: 'Converse com Robin no Centro de Hawkins sobre os apagões e as badaladas misteriosas.',
      rewardXp: 80,
      targetMap: 'hawkins',
      objectives: [
        { id: 'o1', text: 'Falar com Robin Buckley na Praça de Hawkins', completed: !!flags.met_robin },
      ],
    },
    {
      id: 'q_ch2',
      chapter: 2,
      title: 'Cap. 2 — As Mortes Misteriosas',
      type: 'main',
      summary: 'Investigue a Hawkins High School e destranque o arquivo da conselheira.',
      rewardXp: 120,
      targetMap: 'school',
      objectives: [
        { id: 'o2a', text: 'Ler as Fichas da Conselheira na Escola', completed: collectedDocs.includes('doc_counselor_notes') },
        { id: 'o2b', text: 'Abrir o Cadeado de Frequência da Escola', completed: solvedPuzzles.includes('school_lock') },
      ],
    },
    {
      id: 'q_ch3',
      chapter: 3,
      title: 'Cap. 3 — O Relógio da Casa Creel',
      type: 'main',
      summary: 'Entre na Casa Creel, leia o diário de Victor Creel e decifre o Relógio de Pêndulo.',
      rewardXp: 160,
      targetMap: 'creel_house',
      objectives: [
        { id: 'o3a', text: 'Encontrar o Diário de Victor Creel', completed: collectedDocs.includes('doc_creel_diary') },
        { id: 'o3b', text: 'Resolver o Enigma do Relógio Creel', completed: solvedPuzzles.includes('creel_clock') },
      ],
    },
    {
      id: 'q_ch4',
      chapter: 4,
      title: 'Cap. 4 — Segredos do Laboratório',
      type: 'main',
      summary: 'Acesse o Laboratório de Hawkins e desbloqueie o Terminal NINA para abrir os túneis.',
      rewardXp: 190,
      targetMap: 'lab',
      objectives: [
        { id: 'o4a', text: 'Falar com Jim Hopper no Laboratório', completed: !!flags.met_hopper },
        { id: 'o4b', text: 'Desbloquear o Terminal NINA (Código do Dossiê)', completed: solvedPuzzles.includes('lab_terminal') },
      ],
    },
    {
      id: 'q_ch5',
      chapter: 5,
      title: 'Cap. 5 — Os Túneis Subterrâneos',
      type: 'main',
      summary: 'Atravesse os túneis infestados e derrote o Demogorgon Alfa que guarda o portal.',
      rewardXp: 240,
      targetMap: 'underground',
      objectives: [
        { id: 'o5a', text: 'Derrotar o Demogorgon Alfa nos Túneis', completed: defeatedBosses.includes('alpha_demogorgon') },
      ],
    },
    {
      id: 'q_ch6',
      chapter: 6,
      title: 'Cap. 6 — O Mundo Invertido',
      type: 'main',
      summary: 'Entre no Mundo Invertido e destrua as 3 Âncoras Psíquicas para expor Vecna.',
      rewardXp: 280,
      targetMap: 'upside_down',
      objectives: [
        { id: 'o6a', text: `Purificar Âncoras Psíquicas (${anchorsCount}/3)`, completed: anchorsCount >= 3 },
      ],
    },
    {
      id: 'q_ch7',
      chapter: 7,
      title: 'Cap. 7 — A Batalha Final contra Vecna',
      type: 'main',
      summary: 'Enfrente Vecna em suas 3 fases e sele a grande fenda de Hawkins.',
      rewardXp: 500,
      targetMap: 'upside_down',
      objectives: [
        { id: 'o7a', text: 'Derrotar Vecna (001) no Covil Invertido', completed: defeatedBosses.includes('vecna') },
      ],
    },
    {
      id: 'q_ch8', chapter: 8, title: 'Cap. 8 — O Hospital que Respira', type: 'main',
      summary: 'Vecna caiu, mas a fenda não fechou. Investigue o Hospital de Hawkins em quarentena.',
      rewardXp: 900, targetMap: 'hawkins_hospital',
      objectives: [
        { id: 'o8a', text: 'Derrotar Vecna e abrir o Ato II', completed: defeatedBosses.includes('vecna') || !!flags.vecna_defeated },
        { id: 'o8b', text: 'Investigar o Hospital de Hawkins', completed: !!flags.act2_hospital_done },
      ],
    },
    {
      id: 'q_ch9', chapter: 9, title: 'Cap. 9 — As Famílias de Hawkins', type: 'main',
      summary: 'Visite as casas Wheeler, Sinclair e Harrington e proteja quem ficou para trás.',
      rewardXp: 1000, targetMap: 'wheeler_house',
      objectives: [
        { id: 'o9a', text: 'Reunir as famílias e ouvir os sinais', completed: !!flags.act2_families_done },
        { id: 'o9b', text: 'Completar 3 arcos pessoais dos heróis', completed: ['arc_eleven_done','arc_steve_done','arc_max_done','arc_dustin_done','arc_lucas_done','arc_nancy_done'].filter((f) => flags[f]).length >= 3 },
      ],
    },
    {
      id: 'q_ch10', chapter: 10, title: 'Cap. 10 — A Pedreira Profunda', type: 'main',
      summary: 'Desça à pedreira e às suas profundezas, onde a colmeia escava por baixo de Hawkins.',
      rewardXp: 1200, targetMap: 'quarry_depths',
      objectives: [
        { id: 'o10a', text: 'Explorar a Pedreira de Hawkins', completed: !!flags.act2_quarry_done },
        { id: 'o10b', text: 'Derrotar o Guardião da Pedreira', completed: !!flags.boss_quarry_warden_defeated },
      ],
    },
    {
      id: 'q_ch11', chapter: 11, title: 'Cap. 11 — A Forja da Colmeia', type: 'main',
      summary: 'Atravesse a siderúrgica tomada e apague a forja que alimenta o Abismo.',
      rewardXp: 1400, targetMap: 'steelworks',
      objectives: [
        { id: 'o11a', text: 'Investigar a Siderúrgica', completed: !!flags.act2_steelworks_done },
        { id: 'o11b', text: 'Derrotar o Demogorgon da Forja', completed: !!flags.boss_steelworks_forge_defeated },
      ],
    },
    {
      id: 'q_ch12', chapter: 12, title: 'Cap. 12 — As Águas da Represa', type: 'main',
      summary: 'Abra as comportas da represa e suba à torre d\'água para mapear o coração do Abismo.',
      rewardXp: 1600, targetMap: 'hawkins_dam',
      objectives: [
        { id: 'o12a', text: 'Estabilizar a Represa de Hawkins', completed: !!flags.act2_dam_done },
        { id: 'o12b', text: 'Derrotar o Alfa da Represa', completed: !!flags.boss_dam_alpha_defeated },
      ],
    },
    {
      id: 'q_ch13', chapter: 13, title: 'Cap. 13 — A Escola e o Laboratório Espelhados', type: 'main',
      summary: 'Atravesse a escola e o laboratório do Mundo Invertido, onde o Abismo guarda suas memórias.',
      rewardXp: 1900, targetMap: 'upside_down_lab',
      objectives: [
        { id: 'o13a', text: 'Atravessar a Escola Invertida', completed: !!flags.act2_mirror_done },
        { id: 'o13b', text: 'Derrotar o Eco do Laboratório', completed: !!flags.boss_lab_echo_defeated },
      ],
    },
    {
      id: 'q_ch14', chapter: 14, title: 'Cap. 14 — O Coração da Colmeia', type: 'main',
      summary: 'Cruze o Portão do Abismo, escolha o destino de Hawkins nas três âncoras e enfrente o coração.',
      rewardXp: 3000, targetMap: 'heart_of_hive',
      objectives: [
        { id: 'o14a', text: 'Cruzar o Portão do Abismo', completed: !!flags.act2_abyss_seen },
        { id: 'o14b', text: 'Escolher um final nas âncoras do Coração', completed: !!(flags.ending_seal_seen || flags.ending_sacrifice_seen || flags.ending_guardian_seen) },
        { id: 'o14c', text: 'Derrotar o Coração da Colmeia', completed: !!flags.boss_heart_vecna_defeated },
      ],
    },
    {
      id: 'q_side_eddie',
      chapter: 1,
      title: 'Secundária — Refúgio do Hellfire',
      type: 'side',
      summary: 'Encontre Eddie Munson na Floresta Mirkwood e recupere a Palheta do Hellfire.',
      rewardXp: 110,
      targetMap: 'forest',
      objectives: [
        { id: 'os1', text: 'Falar com Eddie em Mirkwood', completed: !!flags.met_eddie },
        { id: 'os2', text: 'Coletar a Partitura do Hellfire', completed: collectedDocs.includes('doc_eddie_note') },
      ],
    },
    {
      id: 'q_side_cemetery',
      chapter: 2,
      title: 'Secundária — Melodia em Roane Hill',
      type: 'side',
      summary: 'Encontre Joyce no Cemitério e recupere a fita cassete protetora.',
      rewardXp: 110,
      targetMap: 'cemetery',
      objectives: [
        { id: 'os3', text: 'Falar com Joyce no Cemitério de Roane Hill', completed: !!flags.met_joyce_cemetery },
      ],
    },
  ];
}

export function getActiveObjectiveText(
  flags: Record<string, boolean>,
  solvedPuzzles: string[],
  defeatedBosses: string[],
  collectedDocs: string[]
): { chapter: number; text: string } {
  if (flags.boss_heart_vecna_defeated) {
    return { chapter: 14, text: 'O Coração parou — Hawkins está salva!' };
  }
  const act2Open = defeatedBosses.includes('vecna') || !!flags.vecna_defeated;
  const quests = buildQuests(flags, solvedPuzzles, defeatedBosses, collectedDocs).filter(
    (q) => q.type === 'main' && (!act2Open || q.chapter >= 8)
  );
  for (const q of quests) {
    const nextObj = q.objectives.find((o) => !o.completed);
    if (nextObj) {
      return { chapter: q.chapter, text: nextObj.text };
    }
  }
  return { chapter: 14, text: 'O Coração parou — Hawkins está salva!' };
}

/**
 * Derives the synchronized campaign chapter from milestones and active objective so
 * save.chapter never lags behind out-of-order boss defeats, anchors, or puzzle solves.
 */
export function computeCampaignChapter(
  flags: Record<string, boolean>,
  solvedPuzzles: string[],
  defeatedBosses: string[],
  collectedDocs: string[],
  currentChapter = 1
): number {
  const anchorsCount =
    (flags.anchor_1 ? 1 : 0) + (flags.anchor_2 ? 1 : 0) + (flags.anchor_3 ? 1 : 0);

  let milestoneChapter = 1;
  if (flags.boss_heart_vecna_defeated || flags.act2_abyss_seen || flags.boss_lab_echo_defeated) {
    milestoneChapter = 14;
  } else if (flags.act2_mirror_done || flags.act2_dam_done) {
    milestoneChapter = 13;
  } else if (flags.boss_dam_alpha_defeated || flags.act2_steelworks_done) {
    milestoneChapter = 12;
  } else if (flags.boss_steelworks_forge_defeated || flags.act2_quarry_done) {
    milestoneChapter = 11;
  } else if (flags.boss_quarry_warden_defeated || flags.act2_families_done) {
    milestoneChapter = 10;
  } else if (flags.act2_hospital_done) {
    milestoneChapter = 9;
  } else if (defeatedBosses.includes('vecna') || flags.vecna_defeated) {
    milestoneChapter = 8;
  } else if (anchorsCount >= 3 || flags.vecna_intro_seen) {
    milestoneChapter = 7;
  } else if (defeatedBosses.includes('alpha_demogorgon') || flags.alpha_demogorgon_defeated) {
    milestoneChapter = 6;
  } else if (solvedPuzzles.includes('lab_terminal') || flags.lab_terminal_solved) {
    milestoneChapter = 5;
  } else if (
    solvedPuzzles.includes('creel_clock') ||
    flags.creel_clock_solved ||
    flags.met_hopper
  ) {
    milestoneChapter = 4;
  } else if (
    solvedPuzzles.includes('school_lock') ||
    flags.school_lock_solved ||
    flags.heard_creel_whisper
  ) {
    milestoneChapter = 3;
  } else if (flags.met_robin) {
    milestoneChapter = 2;
  }

  const objectiveChapter = getActiveObjectiveText(
    flags,
    solvedPuzzles,
    defeatedBosses,
    collectedDocs
  ).chapter;

  const clampedCurrent = Number.isFinite(currentChapter)
    ? Math.max(1, Math.min(14, Math.round(currentChapter)))
    : 1;

  return Math.max(clampedCurrent, milestoneChapter, objectiveChapter);
}

export interface ObjectiveGuidance {
  chapter: number;
  text: string;
  targetMap: MapId;
  routeHint: string | null;
  targetWorldPos: { x: number; y: number } | null;
  targetLabel: string | null;
}

function findNextPortalToward(
  fromMap: MapId,
  toMap: MapId,
  flags: Record<string, boolean>
): { portalX: number; portalY: number; label: string; nextMap: MapId } | null {
  if (fromMap === toMap) return null;

  // First try respecting locked portals; fallback to full graph if needed
  for (const respectLocks of [true, false]) {
    const visited = new Set<MapId>([fromMap]);
    const queue: Array<{
      mapId: MapId;
      firstPortal: { portalX: number; portalY: number; label: string; nextMap: MapId } | null;
    }> = [{ mapId: fromMap, firstPortal: null }];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const mapDef = GAME_MAPS[current.mapId];
      for (const portal of mapDef.portals) {
        if (respectLocks && portal.requiredFlag && !flags[portal.requiredFlag]) {
          continue;
        }
        const firstStep = current.firstPortal ?? {
          portalX: portal.x,
          portalY: portal.y,
          label: portal.label,
          nextMap: portal.targetMap,
        };
        if (portal.targetMap === toMap) {
          return firstStep;
        }
        if (!visited.has(portal.targetMap)) {
          visited.add(portal.targetMap);
          queue.push({ mapId: portal.targetMap, firstPortal: firstStep });
        }
      }
    }
  }
  return null;
}

/**
 * Pure deterministic waypoint solver for all 7 campaign chapters across all 8 maps.
 * Returns the exact interactable/boss target when on the objective map, or the optimal
 * unlocked exit portal leading toward the objective map via BFS.
 */
export function computeObjectiveGuidance(
  save: Pick<
    SaveGameData,
    'currentMap' | 'flags' | 'solvedPuzzles' | 'defeatedBosses' | 'collectedDocuments'
  >
): ObjectiveGuidance {
  const { currentMap, flags, solvedPuzzles, defeatedBosses, collectedDocuments } = save;
  const active = getActiveObjectiveText(flags, solvedPuzzles, defeatedBosses, collectedDocuments);

  let targetMap: MapId = 'hawkins';
  let targetInteractableId: string | null = null;
  let targetEnemyKind: string | null = null;

  const schoolSolved = solvedPuzzles.includes('school_lock') || !!flags.school_lock_solved;
  const creelSolved = solvedPuzzles.includes('creel_clock') || !!flags.creel_clock_solved;
  const labSolved = solvedPuzzles.includes('lab_terminal') || !!flags.lab_terminal_solved;
  const alphaDefeated =
    defeatedBosses.includes('alpha_demogorgon') || !!flags.alpha_demogorgon_defeated;
  const vecnaDefeated = defeatedBosses.includes('vecna') || !!flags.vecna_defeated;

  if (flags.boss_heart_vecna_defeated) {
    return {
      chapter: 14,
      text: active.text,
      targetMap: currentMap,
      routeHint: null,
      targetWorldPos: null,
      targetLabel: null,
    };
  }

  if (vecnaDefeated && !flags.act2_hospital_done) {
    targetMap = 'hawkins_hospital';
    targetInteractableId = null;
  } else if (vecnaDefeated && !flags.act2_families_done) {
    targetMap = 'wheeler_house';
  } else if (vecnaDefeated && !flags.act2_quarry_done) {
    targetMap = 'quarry';
  } else if (vecnaDefeated && !flags.boss_quarry_warden_defeated) {
    targetMap = 'quarry_depths';
  } else if (vecnaDefeated && !flags.act2_steelworks_done) {
    targetMap = 'steelworks';
  } else if (vecnaDefeated && !flags.boss_steelworks_forge_defeated) {
    targetMap = 'steelworks';
  } else if (vecnaDefeated && !flags.act2_dam_done) {
    targetMap = 'hawkins_dam';
  } else if (vecnaDefeated && !flags.boss_dam_alpha_defeated) {
    targetMap = 'hawkins_dam';
  } else if (vecnaDefeated && !flags.act2_mirror_done) {
    targetMap = 'upside_down_school';
  } else if (vecnaDefeated && !flags.boss_lab_echo_defeated) {
    targetMap = 'upside_down_lab';
  } else if (vecnaDefeated && !flags.act2_abyss_seen) {
    targetMap = 'abyss_gate';
  } else if (vecnaDefeated) {
    targetMap = 'heart_of_hive';
  } else if (!flags.met_robin) {
    targetMap = 'hawkins';
    targetInteractableId = 'npc_robin';
  } else if (!collectedDocuments.includes('doc_counselor_notes')) {
    targetMap = 'school';
    targetInteractableId = 'doc_school_notes';
  } else if (!schoolSolved) {
    targetMap = 'school';
    targetInteractableId = 'puz_school_lock';
  } else if (!collectedDocuments.includes('doc_creel_diary')) {
    targetMap = 'creel_house';
    targetInteractableId = 'doc_creel';
  } else if (!creelSolved) {
    targetMap = 'creel_house';
    targetInteractableId = 'puz_creel_clock';
  } else if (!flags.met_hopper) {
    targetMap = 'lab';
    targetInteractableId = 'npc_hopper';
  } else if (!labSolved) {
    targetMap = 'lab';
    targetInteractableId = collectedDocuments.includes('doc_nina_dossier')
      ? 'puz_lab_nina'
      : 'doc_lab_001';
  } else if (!alphaDefeated) {
    targetMap = 'underground';
    targetEnemyKind = 'alpha_demogorgon';
  } else if (!flags.anchor_1 || !flags.anchor_2 || !flags.anchor_3) {
    targetMap = 'upside_down';
    targetInteractableId = !flags.anchor_1
      ? 'anchor_1'
      : !flags.anchor_2
      ? 'anchor_2'
      : 'anchor_3';
  } else {
    targetMap = 'upside_down';
    targetEnemyKind = 'vecna';
  }

  if (currentMap !== targetMap) {
    const nextPortal = findNextPortalToward(currentMap, targetMap, flags);
    if (nextPortal) {
      return {
        chapter: active.chapter,
        text: active.text,
        targetMap,
        routeHint: `Saída: ${nextPortal.label}`,
        targetWorldPos: { x: nextPortal.portalX, y: nextPortal.portalY },
        targetLabel: nextPortal.label,
      };
    }
    return {
      chapter: active.chapter,
      text: active.text,
      targetMap,
      routeHint: `Destino: ${GAME_MAPS[targetMap].name}`,
      targetWorldPos: null,
      targetLabel: GAME_MAPS[targetMap].name,
    };
  }

  const mapDef = GAME_MAPS[currentMap];
  if (targetInteractableId) {
    const found = mapDef.interactables.find((it) => it.id === targetInteractableId);
    if (found) {
      return {
        chapter: active.chapter,
        text: active.text,
        targetMap,
        routeHint: null,
        targetWorldPos: { x: found.x, y: found.y },
        targetLabel: found.label,
      };
    }
  }

  if (targetEnemyKind) {
    const boss = mapDef.enemySpawns.find((sp) => sp.kind === targetEnemyKind);
    if (boss) {
      return {
        chapter: active.chapter,
        text: active.text,
        targetMap,
        routeHint: null,
        targetWorldPos: { x: boss.x, y: boss.y },
        targetLabel: targetEnemyKind === 'vecna' ? 'Vecna (001)' : 'Demogorgon Alfa',
      };
    }
  }

  return {
    chapter: active.chapter,
    text: active.text,
    targetMap,
    routeHint: null,
    targetWorldPos: null,
    targetLabel: null,
  };
}

export const TOTAL_CHAPTERS = Math.max(...buildQuests({}, [], [], []).filter((q) => q.type === 'main').map((q) => q.chapter));
