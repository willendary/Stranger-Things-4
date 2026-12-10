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

export const LORE_DOCUMENTS: Record<string, LoreDocument> = {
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
};

export const DIALOGUES: Record<string, DialogueSequence> = {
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
};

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
  if (defeatedBosses.includes('vecna') || flags.vecna_defeated) {
    return { chapter: 7, text: 'Fenda selada — Hawkins está salva!' };
  }
  const quests = buildQuests(flags, solvedPuzzles, defeatedBosses, collectedDocs).filter(
    (q) => q.type === 'main'
  );
  for (const q of quests) {
    const nextObj = q.objectives.find((o) => !o.completed);
    if (nextObj) {
      return { chapter: q.chapter, text: nextObj.text };
    }
  }
  return { chapter: 7, text: 'Fenda selada — Hawkins está salva!' };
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
  if (defeatedBosses.includes('vecna') || flags.vecna_defeated || anchorsCount >= 3 || flags.vecna_intro_seen) {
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
    ? Math.max(1, Math.min(7, Math.round(currentChapter)))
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

  if (vecnaDefeated) {
    return {
      chapter: 7,
      text: active.text,
      targetMap: currentMap,
      routeHint: null,
      targetWorldPos: null,
      targetLabel: null,
    };
  }

  if (!flags.met_robin) {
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
