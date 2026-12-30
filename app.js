/* ==========================================================================
   A.A.A. ARCÁDIA — CALENDÁRIO DINÂMICO (UPE Campus Arcoverde)
   Pure client-side app • LocalStorage persistence • Canvas IG Card Exporter
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'arcadia_calendario_v1';

  const MONTHS_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const MONTHS_SHORT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const WEEKDAYS_FULL = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  const WEEKDAYS_SHORT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

  const CATEGORIES = {
    campeonato: { id: 'campeonato', label: 'Campeonatos e Jogos', shortLabel: 'Jogos', color: '#FF5722', icon: '🏆' },
    treino:     { id: 'treino',     label: 'Treinos e Seletivas', shortLabel: 'Treino', color: '#F5C451', icon: '⚽' },
    festa:      { id: 'festa',      label: 'Festas e Calouradas', shortLabel: 'Festa', color: '#E91E63', icon: '🎉' },
    cultural:   { id: 'cultural',   label: 'Cultural e Extensão', shortLabel: 'Cultural', color: '#AB47BC', icon: '🎬' },
    diretoria:  { id: 'diretoria',  label: 'Diretoria e Reuniões', shortLabel: 'Diretoria', color: '#FF9800', icon: '⚖️' },
    marketing:  { id: 'marketing',  label: 'Mídia', shortLabel: 'Mídia', color: '#26C6DA', icon: '🛍️' },
    geral:      { id: 'geral',      label: 'Geral', shortLabel: 'Geral', color: '#4CAF50', icon: '🌎' }
  };

  const STATUSES = {
    planejado:   { id: 'planejado',   label: 'Planejado',   color: '#A89382' },
    em_producao: { id: 'em_producao', label: 'Em Produção', color: '#F59E0B' },
    confirmado:  { id: 'confirmado',  label: 'Confirmado',  color: '#22C55E' },
    concluido:   { id: 'concluido',   label: 'Concluído',   color: '#3B82F6' },
    cancelado:   { id: 'cancelado',   label: 'Cancelado',   color: '#EF4444' }
  };

  const PRIORITIES = {
    alta:  { id: 'alta',  label: 'Alta (Crítica)', short: 'Alta',  color: '#EF4444', icon: '🔴' },
    media: { id: 'media', label: 'Média',          short: 'Média', color: '#F59E0B', icon: '🟠' },
    baixa: { id: 'baixa', label: 'Baixa',          short: 'Baixa', color: '#9CA3AF', icon: '⚪' }
  };

  const DIRECTORATES = [
    'Presidente',
    'Vice-presidente',
    'Tesoureiro',
    'Secretário',
    'Diretor de Esportes',
    'Mídia',
    'Diretor de Eventos'
  ];

  const DEFAULT_OWNERS = DIRECTORATES.slice();

  const ADMIN_CARGOS = new Set(['Presidente', 'Vice-presidente']);

  const KANBAN_ORDER = ['planejado', 'em_producao', 'confirmado', 'concluido'];

  const LEGACY_DIRECTORATE_MAP = {
    'Presidência': 'Presidente',
    'Esportes': 'Diretor de Esportes',
    'Eventos': 'Diretor de Eventos',
    'Marketing & Mídia': 'Mídia',
    'Financeiro': 'Tesoureiro',
    'Comercial / Patrocínios': 'Diretor de Eventos',
    'Geral / CAOA & CAAB': 'Secretário'
  };

  const LEGACY_OWNER_MAP = {
    'Vice-Diretoria': 'Vice-presidente',
    'Presidência': 'Presidente',
    'Dir. de Esportes': 'Diretor de Esportes',
    'Dir. de Eventos': 'Diretor de Eventos',
    'Dir. de Marketing': 'Mídia',
    'Dir. Financeiro': 'Tesoureiro',
    'Dir. Comercial': 'Diretor de Eventos'
  };

  const MODALITY_TAGS = [
    'Futsal',
    'Vôlei de Quadra',
    'Vôlei de Areia',
    'Beach Tênis',
    'Tênis de Mesa',
    'Natação',
    'Handebol',
    'Xadrez/Dama/Dominó',
    'E-Sports',
    'Direito',
    'Odontologia',
    'Horas-Aula',
    'Patrocínio'
  ];

  const TEMPLATES = [
    {
      id: 'tpl-interupe',
      label: 'Jogos',
      title: 'INTERUPE — Etapa / Jogos',
      category: 'campeonato',
      status: 'planejado',
      startTime: '08:00',
      endTime: '18:00',
      location: 'Quadra do Barão',
      directorate: 'Diretor de Esportes',
      tags: ['Futsal', 'Vôlei de Quadra', 'Horas-Aula'],
      description: 'Inscrições abertas para Direito e Odontologia. Premiação em medalhas e horas-aula garantidas.',
      checklist: [
        'Reservar quadras e locais (Barão / Carlos Rios / Arcoplay)',
        'Definir modalidades, chaves e regulamento',
        'Solicitar certificado de horas-aula na coordenação',
        'Encomendar medalhas e troféus',
        'Publicar arte de inscrições e cronograma no @aaa.arcadia'
      ]
    },
    {
      id: 'tpl-treino',
      label: 'Treino',
      title: 'Treino Arcádia — Futsal / Vôlei',
      category: 'treino',
      status: 'confirmado',
      startTime: '19:00',
      endTime: '21:00',
      location: 'Quadra do Carlos Rios',
      directorate: 'Diretor de Esportes',
      tags: ['Futsal', 'Direito', 'Odontologia'],
      description: 'Treino aberto aos atletas e calouros de Direito e Odontologia. Levar garrafa de água e colete.',
      checklist: [
        'Confirmar disponibilidade da quadra',
        'Separar bolas e coletes',
        'Mandar aviso nos grupos e stories'
      ]
    },
    {
      id: 'tpl-festa',
      label: 'Calourada / Festa',
      title: 'Calourada UPE — A.A.A. Arcádia',
      category: 'festa',
      status: 'planejado',
      startTime: '22:00',
      endTime: '04:00',
      location: 'A definir',
      directorate: 'Diretor de Eventos',
      tags: ['Direito', 'Odontologia', 'Patrocínio'],
      description: 'Lotes: Promocional / Lote 1 / Lote 2 / Casadinha. Confirmar atrações, paredão e patrocinadores locais.',
      checklist: [
        'Fechar local, som/paredão e atrações',
        'Definir virada de lotes e valores (individual / casadinha)',
        'Confirmar patrocinadores e brindes',
        'Montar escala de portaria e segurança',
        'Publicar arte de divulgação e contagem regressiva'
      ]
    },
    {
      id: 'tpl-cultural',
      label: 'Evento Cultural',
      title: 'Sessão Cultural / Cine Arcádia',
      category: 'cultural',
      status: 'planejado',
      startTime: '18:30',
      endTime: '21:30',
      location: 'Auditório da UPE',
      directorate: 'Diretor de Eventos',
      tags: ['Direito', 'Odontologia', 'Horas-Aula'],
      description: 'Evento de integração e cultura no campus. Bilheteria na hora (individual e casadinha) e entrada liberada para lanches.',
      checklist: [
        'Reservar Auditório da UPE e projetor',
        'Testar áudio e arquivo/mídia antes do evento',
        'Organizar bilheteria, troco e lista de presença',
        'Divulgar nos stories e feed @aaa.arcadia'
      ]
    },
    {
      id: 'tpl-reuniao',
      label: 'Diretoria',
      title: 'Reunião Geral da Diretoria',
      category: 'diretoria',
      status: 'confirmado',
      startTime: '18:00',
      endTime: '19:30',
      location: 'UPE Campus Arcoverde',
      directorate: 'Presidente',
      tags: ['Direito', 'Odontologia'],
      description: 'Alinhamento de metas, prestação de contas, calendário do semestre e parcerias com @caoaupe e @caabupe.',
      checklist: [
        'Enviar pauta prévia no grupo da diretoria',
        'Atualizar planilha financeira e caixa',
        'Registrar ata e próximos responsáveis'
      ]
    },
    {
      id: 'tpl-lojinha',
      label: 'Mídia',
      title: 'Drop Lojinha e Campanha @aaa.arcadia',
      category: 'marketing',
      status: 'planejado',
      startTime: '12:00',
      endTime: '',
      location: 'UPE Campus Arcoverde',
      directorate: 'Mídia',
      tags: ['Direito', 'Odontologia', 'Patrocínio'],
      description: 'Abertura de encomendas (camisas, canecas, tirantes e bonés da Arcádia).',
      checklist: [
        'Aprovar mockup final com a diretoria',
        'Fechar orçamento e prazo com a fornecedora',
        'Abrir formulário de encomendas e chave PIX',
        'Gravar Reels/Stories de divulgação'
      ]
    },
    {
      id: 'tpl-sec-tes',
      label: 'Secretaria e Tesouraria',
      icon: '🪙',
      title: 'Secretaria e Tesouraria — Fechamento / Ata',
      category: 'diretoria',
      status: 'planejado',
      startTime: '18:00',
      endTime: '19:30',
      location: 'UPE Campus Arcoverde',
      directorate: 'Tesoureiro',
      tags: ['Direito', 'Odontologia'],
      description: 'Prestação de contas, controle de caixa, ofícios, atas e documentação oficial da A.A.A. Arcádia.',
      checklist: [
        'Consolidar comprovantes e notas fiscais',
        'Atualizar planilha de caixa e saldos',
        'Redigir ata / ofício da reunião',
        'Arquivar documentos no Drive da Atlética'
      ]
    },
    {
      id: 'tpl-geral',
      label: 'Geral',
      icon: '🌎',
      title: 'Atividade Geral — A.A.A. Arcádia',
      category: 'geral',
      status: 'planejado',
      startTime: '',
      endTime: '',
      location: 'UPE Campus Arcoverde',
      directorate: 'Presidente',
      tags: ['Direito', 'Odontologia'],
      description: 'Atividade ou compromisso geral da A.A.A. Arcádia.',
      checklist: [
        'Definir responsável e prazo interno',
        'Confirmar local e participantes',
        'Alinhar divulgação se necessário'
      ]
    }
  ];

  // ========================================================================
  // SAFE LOCAL DATE HELPERS (avoids UTC-3 off-by-one bugs)
  // ========================================================================
  function parseLocalDate(ymd) {
    if (!ymd || typeof ymd !== 'string') return new Date();
    const parts = ymd.split('-').map(Number);
    return new Date(parts[0] || 2027, (parts[1] || 1) - 1, parts[2] || 1);
  }

  function formatYMD(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDays(ymd, delta) {
    const dt = parseLocalDate(ymd);
    dt.setDate(dt.getDate() + delta);
    return formatYMD(dt);
  }

  function addMonthsYMD(ymd, deltaMonths) {
    const dt = parseLocalDate(ymd);
    const origDay = dt.getDate();
    dt.setDate(1);
    dt.setMonth(dt.getMonth() + deltaMonths);
    const lastDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    dt.setDate(Math.min(origDay, lastDay));
    return formatYMD(dt);
  }

  function diffDays(startYmd, endYmd) {
    const a = parseLocalDate(startYmd);
    const b = parseLocalDate(endYmd);
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function formatDateBR(ymd) {
    if (!ymd) return '';
    const [y, m, d] = ymd.split('-');
    return `${d}/${m}/${y}`;
  }

  function formatDateShortBR(ymd) {
    if (!ymd) return '';
    const [, m, d] = ymd.split('-');
    return `${d}/${m}`;
  }

  function formatBRL(value) {
    const n = Number(value) || 0;
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
  }

  function normalizeEvent(ev) {
    const mappedDir = LEGACY_DIRECTORATE_MAP[ev.directorate] || ev.directorate || DIRECTORATES[0];
    const mappedOwner = LEGACY_OWNER_MAP[ev.owner] || (typeof ev.owner === 'string' ? ev.owner : '');
    return {
      ...ev,
      directorate: mappedDir,
      priority: PRIORITIES[ev.priority] ? ev.priority : 'media',
      owner: mappedOwner,
      deadline: typeof ev.deadline === 'string' ? ev.deadline : '',
      budgetCost: Math.max(0, Number(ev.budgetCost) || 0),
      budgetRevenue: Math.max(0, Number(ev.budgetRevenue) || 0),
      internalNotes: typeof ev.internalNotes === 'string' ? ev.internalNotes : '',
      tags: Array.isArray(ev.tags) ? ev.tags : [],
      checklist: Array.isArray(ev.checklist) ? ev.checklist : []
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeId() {
    return 'ev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function todayYMD() {
    return formatYMD(new Date());
  }

  function makeChecklist(items) {
    return (items || []).map(text => ({
      id: 'chk-' + Math.random().toString(36).slice(2, 8),
      text,
      done: false
    }));
  }

  // ========================================================================
  // SEED EVENTS FOR 2027 (editable starter roadmap matching @aaa.arcadia)
  // ========================================================================
  function buildSeedEvents2027() {
    return [
      {
        id: 'seed-2027-01',
        title: 'Reunião de Planejamento 2027',
        category: 'diretoria',
        status: 'confirmado',
        priority: 'alta',
        owner: 'Vice-presidente',
        deadline: '2027-01-10',
        budgetCost: 0,
        budgetRevenue: 0,
        internalNotes: 'Alinhar metas de cada diretoria e validar cronograma com CAOA e CAAB.',
        startDate: '2027-01-12',
        endDate: '',
        startTime: '18:00',
        endTime: '20:00',
        location: 'UPE Campus Arcoverde',
        directorate: 'Presidente',
        tags: ['Direito', 'Odontologia'],
        description: 'Abertura oficial do fluxo 2027: definição de metas, calendário de treinos, parcerias comerciais e alinhamento com @caoaupe e @caabupe.',
        checklist: makeChecklist([
          'Confirmar presença de todas as diretorias',
          'Fechar calendário macro de 2027.1',
          'Atualizar caixa e metas de patrocínio'
        ])
      },
      {
        id: 'seed-2027-02',
        title: 'Seletivas e Treino Aberto 2027.1',
        category: 'treino',
        status: 'planejado',
        priority: 'media',
        owner: 'Diretor de Esportes',
        deadline: '2027-02-12',
        budgetCost: 150,
        budgetRevenue: 0,
        internalNotes: 'Previsão de água e coletes extras para os calouros.',
        startDate: '2027-02-20',
        endDate: '',
        startTime: '08:30',
        endTime: '12:00',
        location: 'Quadra do Carlos Rios',
        directorate: 'Diretor de Esportes',
        tags: ['Futsal', 'Vôlei de Quadra', 'Direito', 'Odontologia'],
        description: 'Recepção esportiva dos calouros e seletivas para formar as equipes da Arcádia no semestre 2027.1.',
        checklist: makeChecklist([
          'Reservar Quadra do Carlos Rios',
          'Preparar lista de inscrição dos atletas',
          'Postar arte de convocação no @aaa.arcadia'
        ])
      },
      {
        id: 'seed-2027-03',
        title: 'Calourada UPE 2027.1',
        category: 'festa',
        status: 'planejado',
        priority: 'alta',
        owner: 'Diretor de Eventos',
        deadline: '2027-02-26',
        budgetCost: 4500,
        budgetRevenue: 7800,
        internalNotes: 'Principal fonte de caixa do 1º semestre. Buscar pelo menos 3 patrocinadores locais.',
        startDate: '2027-03-13',
        endDate: '',
        startTime: '22:00',
        endTime: '04:00',
        location: 'A definir',
        directorate: 'Diretor de Eventos',
        tags: ['Direito', 'Odontologia', 'Patrocínio'],
        description: 'A grande festa de boas-vindas do semestre! Planejar virada de lotes, casadinhas, paredão e brindes de patrocinadores locais.',
        checklist: makeChecklist([
          'Fechar local e atrações musicais',
          'Procurar patrocinadores locais',
          'Definir lotes e divulgação de "Lote Virou"',
          'Organizar portaria e pulseiras'
        ])
      },
      {
        id: 'seed-2027-04',
        title: 'Prévia / Mobilização ISF 2027',
        category: 'campeonato',
        status: 'planejado',
        priority: 'alta',
        owner: 'Diretor de Esportes',
        deadline: '2027-03-31',
        budgetCost: 2200,
        budgetRevenue: 2800,
        internalNotes: 'Acompanhar edital oficial e fechar cotas de transporte com antecedência.',
        startDate: '2027-04-16',
        endDate: '2027-04-18',
        startTime: '08:00',
        endTime: '19:00',
        location: 'A definir',
        directorate: 'Diretor de Esportes',
        tags: ['Futsal', 'Vôlei de Quadra', 'Beach Tênis', 'Horas-Aula'],
        description: 'Preparação, amistosos e logística de delegação para o Inter/São Francisco (ISF). Ajustar datas quando sair o edital oficial.',
        checklist: makeChecklist([
          'Confirmar datas oficiais do ISF',
          'Levantar número de atletas e transporte',
          'Fechar uniformes da delegação'
        ])
      },
      {
        id: 'seed-2027-05',
        title: 'Aniversário 3 Anos — A.A.A. Arcádia',
        category: 'cultural',
        status: 'confirmado',
        priority: 'media',
        owner: 'Presidente',
        deadline: '2027-04-24',
        budgetCost: 400,
        budgetRevenue: 0,
        internalNotes: 'Marco institucional — convidar ex-diretores e parceiros.',
        startDate: '2027-05-01',
        endDate: '',
        startTime: '17:00',
        endTime: '22:00',
        location: 'UPE Campus Arcoverde',
        directorate: 'Presidente',
        tags: ['Direito', 'Odontologia'],
        description: 'Comemoração oficial de fundação da A.A.A. Arcádia (fundada em 1º de maio de 2024). Campanha especial de fotos, vídeo e integração.',
        checklist: makeChecklist([
          'Produzir vídeo retrospectiva A.A.A. Arcádia',
          'Publicar arte comemorativa de 3 anos',
          'Organizar encontro de membros e ex-diretores'
        ])
      },
      {
        id: 'seed-2027-06',
        title: 'Campanha Lojinha Arcádia 2027',
        category: 'marketing',
        status: 'planejado',
        priority: 'media',
        owner: 'Mídia',
        deadline: '2027-05-15',
        budgetCost: 1800,
        budgetRevenue: 3200,
        internalNotes: 'Garantir margem mínima de 35% por peça e fechar pedido apenas com sinal pago.',
        startDate: '2027-05-24',
        endDate: '2027-06-05',
        startTime: '',
        endTime: '',
        location: 'UPE Campus Arcoverde',
        directorate: 'Mídia',
        tags: ['Direito', 'Odontologia', 'Patrocínio'],
        description: 'Lote especial de produtos oficiais: camisas, samba-canção, tirante e caneca da Arcádia.',
        checklist: makeChecklist([
          'Fechar artes com estética cangaço + grega',
          'Cotar fornecedores e prazo de entrega',
          'Abrir formulário de encomendas'
        ])
      },
      {
        id: 'seed-2027-07',
        title: 'Fechamento de Caixa e Balanço 2027.1',
        category: 'diretoria',
        status: 'planejado',
        priority: 'alta',
        owner: 'Tesoureiro',
        deadline: '2027-06-20',
        budgetCost: 0,
        budgetRevenue: 0,
        internalNotes: 'Conferir comprovantes PIX e repassar saldo líquido para reserva de 2027.2.',
        startDate: '2027-06-25',
        endDate: '',
        startTime: '18:00',
        endTime: '19:30',
        location: 'UPE Campus Arcoverde',
        directorate: 'Tesoureiro',
        tags: ['Direito', 'Odontologia'],
        description: 'Prestação de contas do primeiro semestre e reserva de verba para a Calourada 2027.2 e o INTERUPE.',
        checklist: makeChecklist([
          'Consolidar notas e comprovantes',
          'Apresentar relatório para a diretoria'
        ])
      },
      {
        id: 'seed-2027-08',
        title: 'Volta às Aulas e Reunião 2027.2',
        category: 'diretoria',
        status: 'planejado',
        priority: 'media',
        owner: 'Vice-presidente',
        deadline: '2027-07-30',
        budgetCost: 0,
        budgetRevenue: 0,
        internalNotes: 'Revisar engajamento das diretorias e redistribuir tarefas se necessário.',
        startDate: '2027-08-03',
        endDate: '',
        startTime: '18:00',
        endTime: '19:30',
        location: 'UPE Campus Arcoverde',
        directorate: 'Vice-presidente',
        tags: ['Direito', 'Odontologia'],
        description: 'Retomada dos treinos, planejamento da Calourada 2027.2, Cine Halloween e Interperíodos.',
        checklist: makeChecklist([
          'Reconfirmar horários de quadra do semestre',
          'Definir datas finais de eventos do 2º semestre'
        ])
      },
      {
        id: 'seed-2027-09',
        title: 'Calourada UPE 2027.2',
        category: 'festa',
        status: 'planejado',
        priority: 'alta',
        owner: 'Diretor de Eventos',
        deadline: '2027-09-01',
        budgetCost: 4800,
        budgetRevenue: 8200,
        internalNotes: 'Renovar parceiros do 1º semestre e fechar contrato do local com 30 dias de antecedência.',
        startDate: '2027-09-18',
        endDate: '',
        startTime: '22:00',
        endTime: '04:00',
        location: 'A definir',
        directorate: 'Diretor de Eventos',
        tags: ['Direito', 'Odontologia', 'Patrocínio'],
        description: 'Edição do segundo semestre da Calourada UPE com ação de parceiros e divulgação intensa nos stories.',
        checklist: makeChecklist([
          'Fechar parcerias e patrocinadores',
          'Definir local e paredão',
          'Lançar primeiro lote e casadinhas'
        ])
      },
      {
        id: 'seed-2027-10',
        title: 'Cine Halloween da UPE 2027',
        category: 'cultural',
        status: 'planejado',
        priority: 'baixa',
        owner: 'Diretor de Eventos',
        deadline: '2027-10-18',
        budgetCost: 220,
        budgetRevenue: 650,
        internalNotes: 'Evento de baixo custo e ótimo retorno de engajamento nos stories.',
        startDate: '2027-10-27',
        endDate: '',
        startTime: '18:30',
        endTime: '21:30',
        location: 'Auditório da UPE',
        directorate: 'Diretor de Eventos',
        tags: ['Direito', 'Odontologia'],
        description: 'Sessão temática de terror e integração no Auditório da UPE. Bilheteria na hora (individual / casadinha) e entrada liberada para lanches.',
        checklist: makeChecklist([
          'Abrir votação do filme nos stories',
          'Reservar Auditório e som',
          'Preparar decoração temática e artes',
          'Organizar bilheteria e troco'
        ])
      },
      {
        id: 'seed-2027-11',
        title: 'Inscrições INTERUPE 2027',
        category: 'marketing',
        status: 'planejado',
        priority: 'alta',
        owner: 'Mídia',
        deadline: '2027-10-28',
        budgetCost: 0,
        budgetRevenue: 1600,
        internalNotes: 'Conferir todos os comprovantes antes de fechar o sorteio das chaves.',
        startDate: '2027-11-02',
        endDate: '2027-11-07',
        startTime: '',
        endTime: '',
        location: 'UPE Campus Arcoverde',
        directorate: 'Mídia',
        tags: ['Futsal', 'Vôlei de Quadra', 'Vôlei de Areia', 'Beach Tênis', 'Xadrez/Dama/Dominó', 'E-Sports', 'Horas-Aula'],
        description: 'Janela oficial de inscrições para o Interperíodos UPE 2027 (coletivos, duplas, tabuleiro e E-Sports).',
        checklist: makeChecklist([
          'Publicar formulário e regras por modalidade',
          'Conferir comprovantes de inscrição',
          'Sortear chaves e divulgar tabela'
        ])
      },
      {
        id: 'seed-2027-12',
        title: 'INTERUPE — Interperíodos UPE 2027',
        category: 'campeonato',
        status: 'planejado',
        priority: 'alta',
        owner: 'Diretor de Esportes',
        deadline: '2027-11-06',
        budgetCost: 2600,
        budgetRevenue: 3400,
        internalNotes: 'Evento esportivo mais importante do ano. Validar horas-aula com coordenação.',
        startDate: '2027-11-13',
        endDate: '2027-11-15',
        startTime: '08:00',
        endTime: '20:00',
        location: 'Quadra do Barão',
        directorate: 'Diretor de Esportes',
        tags: ['Futsal', 'Vôlei de Quadra', 'Vôlei de Areia', 'Beach Tênis', 'Xadrez/Dama/Dominó', 'E-Sports', 'Horas-Aula'],
        description: 'Principal torneio interno da UPE Arcoverde! Locais sugeridos: Quadra do Barão, Quadra do Carlos Rios, Arcoplay e campus UPE.',
        checklist: makeChecklist([
          'Confirmar reserva das quadras e Arcoplay',
          'Garantir arbitragem, súmulas e primeiros socorros',
          'Encomendar medalhas de premiação',
          'Cobertura fotográfica para destaque INTER 2027'
        ])
      },
      {
        id: 'seed-2027-13',
        title: 'Confraternização e Balanço Anual 2027',
        category: 'diretoria',
        status: 'planejado',
        priority: 'media',
        owner: 'Secretário',
        deadline: '2027-12-04',
        budgetCost: 600,
        budgetRevenue: 0,
        internalNotes: 'Preparar relatório anual de gestão e pré-planejamento 2028.',
        startDate: '2027-12-11',
        endDate: '',
        startTime: '18:00',
        endTime: '22:00',
        location: 'A definir',
        directorate: 'Secretário',
        tags: ['Direito', 'Odontologia'],
        description: 'Encerramento do ano de 2027, prestação de contas final e passagem/planejamento para a gestão 2028.',
        checklist: makeChecklist([
          'Fechar balanço financeiro anual',
          'Agradecer patrocinadores e parceiros no feed',
          'Definir pré-agenda de 2028'
        ])
      }
    ];
  }

  // ========================================================================
  // APPLICATION STATE
  // ========================================================================
  const now = new Date();
  const initialYear = now.getFullYear() >= 2027 ? now.getFullYear() : 2027;
  const initialMonth = now.getFullYear() >= 2027 ? now.getMonth() : 0;

  const state = {
    events: [],
    theme: 'dark', // 'dark' | 'parchment'
    view: 'month', // 'month' | 'year' | 'agenda' | 'kanban' | 'gestao'
    year: initialYear,
    month: initialMonth,
    kanbanMonthOnly: false,
    tempDirectorateFilter: false,
    filters: {
      search: '',
      category: '',
      status: '',
      directorate: '',
      priority: ''
    },
    editingChecklist: [],
    editingTags: new Set(),
    lastDeleted: null,
    ig: {
      format: 'feed',   // 'feed' | 'stories'
      scope: 'month',   // 'week' | 'month' | 'upcoming'
      weekRefDate: '',
      onlyActive: false,
      customHeadline: ''
    }
  };

  let logoImageCache = null;

  // ========================================================================
  // PERSISTENCE
  // ========================================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.events)) {
          const seedMap = new Map(buildSeedEvents2027().map(s => [s.id, s]));
          state.events = parsed.events.map(ev => {
            // Gracefully enrich untouched seed events missing new management fields
            const seed = seedMap.get(ev.id);
            const enriched = { ...ev };
            if (seed) {
              if (!enriched.priority) enriched.priority = seed.priority;
              if (!enriched.owner) enriched.owner = seed.owner;
              if (!enriched.deadline) enriched.deadline = seed.deadline;
              if (enriched.budgetCost == null) enriched.budgetCost = seed.budgetCost;
              if (enriched.budgetRevenue == null) enriched.budgetRevenue = seed.budgetRevenue;
              if (!enriched.internalNotes) enriched.internalNotes = seed.internalNotes;
            }
            return normalizeEvent(enriched);
          });
          state.theme = parsed.theme === 'parchment' ? 'parchment' : 'dark';
          return;
        }
      }
    } catch (err) {
      console.warn('Não foi possível carregar dados salvos:', err);
    }
    // First visit: load 2027 starter events
    state.events = buildSeedEvents2027();
    state.theme = 'dark';
    saveState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        events: state.events,
        theme: state.theme,
        seeded: true,
        updatedAt: new Date().toISOString()
      }));
      updateSaveStatus();
    } catch (err) {
      console.warn('Erro ao salvar no localStorage:', err);
      showToast('⚠️ Não foi possível salvar automaticamente (verifique espaço do navegador).');
    }
  }

  function updateSaveStatus() {
    const el = document.getElementById('save-status-text');
    if (!el) return;
    if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected()) {
      const snap = window.ArcadiaCloud.getSnapshotState();
      const who = (snap.member && (snap.member.name || snap.member.email)) || 'Chapa Olimpo';
      el.textContent = `Tempo real ativo • ${who}`;
      return;
    }
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    el.textContent = `Salvo neste navegador às ${hh}:${mm}`;
  }

  function cloudSaveEvents(eventsList) {
    if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected()) {
      window.ArcadiaCloud.saveManyEvents(eventsList).catch(err => {
        console.error('Erro ao salvar no Firestore:', err);
        showToast('⚠️ Erro ao sincronizar com a nuvem: ' + (err.message || err.code));
      });
    }
  }

  function cloudSaveOne(ev) {
    if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected()) {
      window.ArcadiaCloud.saveEvent(ev).catch(err => {
        console.error('Erro ao salvar evento no Firestore:', err);
        showToast('⚠️ Erro ao sincronizar com a nuvem: ' + (err.message || err.code));
      });
    }
  }

  function cloudDeleteOne(id) {
    if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected()) {
      window.ArcadiaCloud.deleteEvent(id).catch(err => {
        console.error('Erro ao excluir no Firestore:', err);
        showToast('⚠️ Erro ao excluir na nuvem: ' + (err.message || err.code));
      });
    }
  }

  // ========================================================================
  // THEME
  // ========================================================================
  function applyTheme() {
    const btnIcon = document.getElementById('theme-icon');
    const btnLabel = document.getElementById('theme-label');
    if (state.theme === 'parchment') {
      document.documentElement.setAttribute('data-theme', 'parchment');
      if (btnIcon) btnIcon.textContent = '🔥';
      if (btnLabel) btnLabel.textContent = 'Modo Fogo';
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (btnIcon) btnIcon.textContent = '📜';
      if (btnLabel) btnLabel.textContent = 'Modo Pergaminho';
    }
  }

  function toggleTheme() {
    state.theme = state.theme === 'parchment' ? 'dark' : 'parchment';
    applyTheme();
    saveState();
  }

  // ========================================================================
  // FILTERING & EVENT QUERIES
  // ========================================================================
  function getFilteredEvents() {
    const q = state.filters.search.trim().toLowerCase();
    return state.events.filter(ev => {
      if (state.filters.category && ev.category !== state.filters.category) return false;
      if (state.filters.status && ev.status !== state.filters.status) return false;
      if (state.filters.directorate && ev.directorate !== state.filters.directorate) return false;
      if (state.filters.priority && (ev.priority || 'media') !== state.filters.priority) return false;
      if (q) {
        const hay = [
          ev.title,
          ev.location,
          ev.description,
          ev.directorate,
          ev.owner || '',
          ev.internalNotes || '',
          CATEGORIES[ev.category]?.label || '',
          ...(ev.tags || [])
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function eventCoversDate(ev, ymd) {
    const end = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
    return ymd >= ev.startDate && ymd <= end;
  }

  function eventOverlapsRange(ev, startYmd, endYmd) {
    const evEnd = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
    return ev.startDate <= endYmd && evEnd >= startYmd;
  }

  function sortEvents(list) {
    return list.slice().sort((a, b) => {
      if (a.startDate !== b.startDate) return a.startDate < b.startDate ? -1 : 1;
      const ta = a.startTime || '99:99';
      const tb = b.startTime || '99:99';
      if (ta !== tb) return ta < tb ? -1 : 1;
      return a.title.localeCompare(b.title, 'pt-BR');
    });
  }

  function getEventsForMonth(events, year, month) {
    const start = formatYMD(new Date(year, month, 1));
    const end = formatYMD(new Date(year, month + 1, 0));
    return sortEvents(events.filter(ev => eventOverlapsRange(ev, start, end)));
  }

  function getEventsForYear(events, year) {
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    return sortEvents(events.filter(ev => eventOverlapsRange(ev, start, end)));
  }

  function hasActiveFilters() {
    return Boolean(
      state.filters.search.trim() ||
      state.filters.category ||
      state.filters.status ||
      state.filters.directorate ||
      state.filters.priority
    );
  }

  // ========================================================================
  // RENDER ORCHESTRATION
  // ========================================================================
  function render() {
    renderHeaderControls();
    renderCategoryChips();
    renderViewport();
    renderSidebar();
  }

  function renderHeaderControls() {
    const periodTitle = document.getElementById('period-title');
    const yearSelect = document.getElementById('year-select');
    const printLabel = document.getElementById('print-period-label');
    const sem1Btn = document.getElementById('btn-jump-sem1');
    const sem2Btn = document.getElementById('btn-jump-sem2');
    const startBtn = document.getElementById('btn-jump-start');

    const titleText = state.view === 'month'
      ? `${MONTHS_PT[state.month].toUpperCase()} ${state.year}`
      : `${state.year}`;
    if (periodTitle) periodTitle.textContent = titleText;
    if (printLabel) printLabel.textContent = titleText;

    if (yearSelect) {
      if (!yearSelect.options.length) {
        for (let y = 2026; y <= 2032; y++) {
          const opt = document.createElement('option');
          opt.value = String(y);
          opt.textContent = String(y);
          yearSelect.appendChild(opt);
        }
      }
      if (!Array.from(yearSelect.options).some(o => Number(o.value) === state.year)) {
        const opt = document.createElement('option');
        opt.value = String(state.year);
        opt.textContent = String(state.year);
        yearSelect.appendChild(opt);
      }
      yearSelect.value = String(state.year);
    }

    if (sem1Btn) sem1Btn.textContent = `${state.year}.1`;
    if (sem2Btn) sem2Btn.textContent = `${state.year}.2`;
    if (startBtn) {
      startBtn.textContent = new Date().getFullYear() >= 2027 ? 'Hoje' : 'Início 2027';
    }

    document.querySelectorAll('.view-tab').forEach(tab => {
      const active = tab.dataset.view === state.view;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const resetBtn = document.getElementById('btn-reset-filters');
    if (resetBtn) resetBtn.hidden = !hasActiveFilters();

    const clearSearch = document.getElementById('btn-clear-search');
    if (clearSearch) clearSearch.hidden = !state.filters.search;
  }

  function renderCategoryChips() {
    const container = document.getElementById('category-chips');
    if (!container) return;

    const allActive = !state.filters.category;
    let html = `<button type="button" class="cat-chip ${allActive ? 'active' : ''}" data-cat="" style="--chip-color:#F57C00">
      <span class="cat-dot"></span>Todas (${state.events.length})
    </button>`;

    Object.values(CATEGORIES).forEach(cat => {
      const count = state.events.filter(e => e.category === cat.id).length;
      const active = state.filters.category === cat.id;
      html += `<button type="button" class="cat-chip ${active ? 'active' : ''}" data-cat="${cat.id}" style="--chip-color:${cat.color}">
        <span class="cat-dot"></span>${cat.icon} ${escapeHtml(cat.shortLabel)} (${count})
      </button>`;
    });

    container.innerHTML = html;
  }

  function getActiveFilterLabels() {
    const labels = [];
    if (state.filters.search.trim()) labels.push(`Busca: "${state.filters.search.trim()}"`);
    if (state.filters.category) labels.push(`Categoria: ${CATEGORIES[state.filters.category]?.shortLabel || state.filters.category}`);
    if (state.filters.status) labels.push(`Status: ${STATUSES[state.filters.status]?.label || state.filters.status}`);
    if (state.filters.directorate) labels.push(`Diretoria: ${state.filters.directorate}`);
    if (state.filters.priority) labels.push(`Prioridade: ${PRIORITIES[state.filters.priority]?.short || state.filters.priority}`);
    return labels;
  }

  function clearAllFilters(skipRender = false) {
    state.filters = { search: '', category: '', status: '', directorate: '', priority: '' };
    state.tempDirectorateFilter = false;
    const s = document.getElementById('search-input');
    const st = document.getElementById('filter-status');
    const dr = document.getElementById('filter-directorate');
    const pr = document.getElementById('filter-priority');
    if (s) s.value = '';
    if (st) st.value = '';
    if (dr) dr.value = '';
    if (pr) pr.value = '';
    if (!skipRender) render();
  }

  function renderViewport() {
    const viewport = document.getElementById('calendar-viewport');
    if (!viewport) return;
    const filtered = getFilteredEvents();

    if (state.view === 'month') {
      renderMonthView(viewport, filtered);
    } else if (state.view === 'year') {
      renderYearView(viewport, filtered);
    } else if (state.view === 'agenda') {
      renderAgendaView(viewport, filtered);
    } else if (state.view === 'kanban') {
      renderKanbanView(viewport, filtered);
    } else if (state.view === 'gestao') {
      renderGestaoView(viewport, filtered);
    }

    if (hasActiveFilters()) {
      const labels = getActiveFilterLabels().join(' • ');
      const bannerHtml = `<div class="active-filter-banner no-print">
        <span class="active-filter-text">🔎 Filtro ativo: <strong>${escapeHtml(labels)}</strong> &mdash; mostrando ${filtered.length} de ${state.events.length} evento(s)</span>
        <button type="button" class="active-filter-clear" id="btn-banner-clear-filters">Mostrar todos</button>
      </div>`;
      viewport.insertAdjacentHTML('afterbegin', bannerHtml);
      const clearBtn = document.getElementById('btn-banner-clear-filters');
      if (clearBtn) clearBtn.addEventListener('click', () => clearAllFilters());
    }
  }

  // ------------------------------------------------------------------------
  // MONTH VIEW
  // ------------------------------------------------------------------------
  function renderMonthView(viewport, filtered) {
    const year = state.year;
    const month = state.month;
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = (startWeekday + daysInMonth) > 35 ? 42 : 35;
    const today = todayYMD();

    let html = `<div class="month-weekdays">`;
    WEEKDAYS_FULL.forEach(w => {
      html += `<div class="weekday-cell">${w}</div>`;
    });
    html += `</div><div class="month-grid">`;

    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(year, month, 1 - startWeekday + i);
      const ymd = formatYMD(cellDate);
      const isCurrentMonth = cellDate.getMonth() === month;
      const isToday = ymd === today;
      const isWeekend = cellDate.getDay() === 0 || cellDate.getDay() === 6;

      const dayEvents = sortEvents(filtered.filter(ev => eventCoversDate(ev, ymd)));
      const maxVisible = 3;
      const visible = dayEvents.slice(0, maxVisible);
      const extraCount = dayEvents.length - visible.length;

      const classes = ['day-cell'];
      if (!isCurrentMonth) classes.push('other-month');
      if (isToday) classes.push('is-today');
      if (isWeekend) classes.push('is-weekend');

      html += `<div class="${classes.join(' ')}" data-date="${ymd}">
        <div class="day-header">
          <span class="day-number">${cellDate.getDate()}</span>
          <span class="day-add-hint" title="Adicionar evento em ${formatDateBR(ymd)}">+</span>
        </div>
        <div class="day-events">`;

      visible.forEach(ev => {
        const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
        const st = STATUSES[ev.status] || STATUSES.planejado;
        const isCont = ev.startDate < ymd;
        const pillClasses = ['event-pill'];
        if (ev.status === 'cancelado') pillClasses.push('is-cancelled');
        if (isCont) pillClasses.push('is-multi-cont');

        const timeLabel = !isCont && ev.startTime ? `<span class="pill-time">${escapeHtml(ev.startTime)}</span>` : '';
        const spanHint = ev.endDate && ev.endDate > ev.startDate ? ` (${formatDateShortBR(ev.startDate)}–${formatDateShortBR(ev.endDate)})` : '';

        const prioBadge = ev.priority === 'alta'
          ? `<span class="pill-prio" title="Prioridade Alta (Crítica)">🔴</span>`
          : '';

        html += `<div class="${pillClasses.join(' ')}" draggable="true" data-event-id="${escapeHtml(ev.id)}"
          style="--ev-color:${cat.color}"
          title="${escapeHtml(ev.title + spanHint + (ev.location ? ' • ' + ev.location : '') + (ev.owner ? ' • Resp: ' + ev.owner : '') + ' • ' + st.label)}">
          <span class="pill-icon">${cat.icon}</span>
          ${prioBadge}
          ${timeLabel}
          <span class="pill-title">${escapeHtml(ev.title)}</span>
          <span class="pill-status-dot" style="background:${st.color}" title="${escapeHtml(st.label)}"></span>
        </div>`;
      });

      if (extraCount > 0) {
        html += `<button type="button" class="day-more-btn" data-more-date="${ymd}">+${extraCount} mais</button>`;
      }

      html += `</div></div>`;
    }

    html += `</div>`;
    viewport.innerHTML = html;

    // Bind cell click, drag & drop
    viewport.querySelectorAll('.day-cell').forEach(cell => {
      cell.addEventListener('click', (e) => {
        if (e.target.closest('.event-pill') || e.target.closest('.day-more-btn')) return;
        openEventModal({ startDate: cell.dataset.date });
      });

      cell.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        cell.classList.add('drag-over');
      });

      cell.addEventListener('dragleave', () => {
        cell.classList.remove('drag-over');
      });

      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        const eventId = e.dataTransfer.getData('text/plain');
        if (!eventId) return;
        rescheduleEvent(eventId, cell.dataset.date);
      });
    });

    viewport.querySelectorAll('.event-pill').forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const ev = state.events.find(item => item.id === pill.dataset.eventId);
        if (ev) openEventModal(ev, true);
      });

      pill.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', pill.dataset.eventId);
        e.dataTransfer.effectAllowed = 'move';
        pill.classList.add('dragging');
      });

      pill.addEventListener('dragend', () => {
        pill.classList.remove('dragging');
        viewport.querySelectorAll('.drag-over').forEach(c => c.classList.remove('drag-over'));
      });
    });

    viewport.querySelectorAll('.day-more-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.view = 'agenda';
        state.filters.search = '';
        render();
        const target = document.querySelector(`[data-agenda-date="${btn.dataset.moreDate}"]`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  // ------------------------------------------------------------------------
  // YEAR VIEW
  // ------------------------------------------------------------------------
  function renderYearView(viewport, filtered) {
    const year = state.year;
    const today = todayYMD();
    let html = `<div class="year-grid">`;

    for (let m = 0; m < 12; m++) {
      const monthEvents = getEventsForMonth(filtered, year, m);
      const firstDay = new Date(year, m, 1);
      const startWeekday = firstDay.getDay();
      const daysInMonth = new Date(year, m + 1, 0).getDate();

      html += `<div class="mini-month">
        <div class="mini-month-header" data-goto-month="${m}">
          <span class="mini-month-name">${MONTHS_PT[m]}</span>
          <span class="mini-month-count ${monthEvents.length === 0 ? 'zero' : ''}">${monthEvents.length}</span>
        </div>
        <div class="mini-weekdays">
          ${WEEKDAYS_SHORT.map(w => `<span>${w}</span>`).join('')}
        </div>
        <div class="mini-days">`;

      for (let i = 0; i < startWeekday; i++) {
        html += `<span class="mini-day empty"></span>`;
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const ymd = formatYMD(new Date(year, m, d));
        const dayEvs = monthEvents.filter(ev => eventCoversDate(ev, ymd));
        const classes = ['mini-day'];
        if (dayEvs.length > 0) classes.push('has-events');
        if (ymd === today) classes.push('is-today');

        const tooltip = dayEvs.length > 0
          ? `${formatDateBR(ymd)}: ${dayEvs.map(e => e.title).join(' | ')}`
          : `Clique para criar evento em ${formatDateBR(ymd)}`;

        html += `<button type="button" class="${classes.join(' ')}" data-mini-date="${ymd}" data-mini-month="${m}" title="${escapeHtml(tooltip)}">
          <span>${d}</span>
          <span class="mini-dots">
            ${dayEvs.slice(0, 3).map(ev => {
              const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
              return `<span class="mini-dot" style="background:${cat.color}"></span>`;
            }).join('')}
          </span>
        </button>`;
      }

      html += `</div></div>`;
    }

    html += `</div>`;
    viewport.innerHTML = html;

    viewport.querySelectorAll('.mini-month-header').forEach(hdr => {
      hdr.addEventListener('click', () => {
        state.month = Number(hdr.dataset.gotoMonth);
        state.view = 'month';
        render();
      });
    });

    viewport.querySelectorAll('.mini-day[data-mini-date]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ymd = btn.dataset.miniDate;
        const m = Number(btn.dataset.miniMonth);
        const dayEvs = filtered.filter(ev => eventCoversDate(ev, ymd));
        if (dayEvs.length === 1) {
          openEventModal(dayEvs[0], true);
        } else if (dayEvs.length > 1) {
          state.month = m;
          state.view = 'month';
          render();
        } else {
          openEventModal({ startDate: ymd });
        }
      });
    });
  }

  // ------------------------------------------------------------------------
  // AGENDA VIEW
  // ------------------------------------------------------------------------
  function renderAgendaView(viewport, filtered) {
    const yearEvents = getEventsForYear(filtered, state.year);

    if (yearEvents.length === 0) {
      viewport.innerHTML = `<div class="empty-state">
        <div class="empty-state-icon">🔥</div>
        <h3>Nenhum evento encontrado em ${state.year}</h3>
        <p>Ajuste os filtros ou adicione um novo evento para montar o fluxo da Arcádia.</p>
        <button type="button" class="btn btn-primary" id="btn-empty-add">+ Criar Evento em ${state.year}</button>
      </div>`;
      const emptyBtn = document.getElementById('btn-empty-add');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => {
          openEventModal({ startDate: `${state.year}-${String(state.month + 1).padStart(2, '0')}-15` });
        });
      }
      return;
    }

    const sem1 = [];
    const sem2 = [];
    yearEvents.forEach(ev => {
      const m = parseLocalDate(ev.startDate).getMonth();
      if (ev.startDate < `${state.year}-01-01` || m <= 5) {
        sem1.push(ev);
      } else {
        sem2.push(ev);
      }
    });

    function renderGroup(events, label) {
      if (!events.length) return '';
      const byMonth = {};
      events.forEach(ev => {
        const dt = parseLocalDate(ev.startDate);
        const key = `${dt.getFullYear()}-${String(dt.getMonth()).padStart(2, '0')}`;
        if (!byMonth[key]) byMonth[key] = { year: dt.getFullYear(), month: dt.getMonth(), items: [] };
        byMonth[key].items.push(ev);
      });

      let block = `<div class="agenda-semester-banner">
        <span>${label}</span>
        <span>${events.length} ${events.length === 1 ? 'evento' : 'eventos'}</span>
      </div>`;

      Object.keys(byMonth).sort().forEach(key => {
        const grp = byMonth[key];
        block += `<div class="agenda-month-group">
          <h3 class="agenda-month-title">
            <span>${MONTHS_PT[grp.month]} ${grp.year}</span>
            <span style="font-size:0.85rem;color:var(--text-muted)">${grp.items.length}</span>
          </h3>`;

        grp.items.forEach(ev => {
          const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
          const st = STATUSES[ev.status] || STATUSES.planejado;
          const dt = parseLocalDate(ev.startDate);
          const dayNum = String(dt.getDate()).padStart(2, '0');
          const wd = WEEKDAYS_FULL[dt.getDay()];
          const rangeText = ev.endDate && ev.endDate > ev.startDate
            ? `até ${formatDateShortBR(ev.endDate)}`
            : wd;
          const timeText = ev.startTime
            ? `🕒 ${ev.startTime}${ev.endTime ? ' – ' + ev.endTime : ''}`
            : 'Dia inteiro';

          const chk = ev.checklist || [];
          const done = chk.filter(c => c.done).length;
          const pct = chk.length ? Math.round((done / chk.length) * 100) : 0;

          const nextStatus = getNextStatus(ev.status);

          const prio = PRIORITIES[ev.priority] || PRIORITIES.media;
          const prioHtml = ev.priority === 'alta'
            ? `<span class="priority-badge priority-alta">${prio.icon} Alta</span>`
            : '';

          block += `<div class="agenda-card" data-event-id="${escapeHtml(ev.id)}" data-agenda-date="${ev.startDate}" style="--ev-color:${cat.color}">
            <div class="agenda-date-box">
              <span class="agenda-date-day">${dayNum}</span>
              <span class="agenda-date-sub">${rangeText}</span>
            </div>
            <div class="agenda-info">
              <div class="agenda-title-line">
                <span>${cat.icon}</span>
                <span class="agenda-title">${escapeHtml(ev.title)}</span>
                ${prioHtml}
              </div>
              <div class="agenda-meta">
                <span>${timeText}</span>
                ${ev.location ? `<span>📍 ${escapeHtml(ev.location)}</span>` : ''}
                ${ev.directorate ? `<span>🏛️ ${escapeHtml(ev.directorate)}</span>` : ''}
                ${ev.owner ? `<span>👤 ${escapeHtml(ev.owner)}</span>` : ''}
                ${ev.deadline ? `<span>⏰ Prazo: ${formatDateShortBR(ev.deadline)}</span>` : ''}
                ${chk.length ? `<span class="agenda-checklist-mini">✅ ${done}/${chk.length}
                  <span class="progress-inline"><span class="progress-inline-fill" style="width:${pct}%"></span></span>
                </span>` : ''}
              </div>
              ${(ev.tags && ev.tags.length) ? `<div class="agenda-tags">
                ${ev.tags.map(t => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}
              </div>` : ''}
            </div>
            <div class="agenda-actions">
              <span class="status-badge" style="color:${st.color}">${escapeHtml(st.label)}</span>
              ${nextStatus ? `<button type="button" class="quick-advance-btn" data-advance-id="${escapeHtml(ev.id)}" title="Avançar status para ${STATUSES[nextStatus].label}">
                → ${STATUSES[nextStatus].label}
              </button>` : ''}
            </div>
          </div>`;
        });

        block += `</div>`;
      });

      return block;
    }

    viewport.innerHTML = `<div class="agenda-wrap">
      ${renderGroup(sem1, `SEMESTRE ${state.year}.1 (JAN – JUN)`)}
      ${renderGroup(sem2, `SEMESTRE ${state.year}.2 (JUL – DEZ)`)}
    </div>`;

    viewport.querySelectorAll('.agenda-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.quick-advance-btn')) return;
        const ev = state.events.find(item => item.id === card.dataset.eventId);
        if (ev) openEventModal(ev, true);
      });
    });

    viewport.querySelectorAll('.quick-advance-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ev = state.events.find(item => item.id === btn.dataset.advanceId);
        if (!ev) return;
        const next = getNextStatus(ev.status);
        if (next) {
          ev.status = next;
          saveState();
          cloudSaveOne(ev);
          render();
          showToast(`Status atualizado para "${STATUSES[next].label}".`);
        }
      });
    });
  }

  function getNextStatus(current) {
    const idx = KANBAN_ORDER.indexOf(current);
    if (idx === -1 || idx === KANBAN_ORDER.length - 1) return null;
    return KANBAN_ORDER[idx + 1];
  }

  // ------------------------------------------------------------------------
  // KANBAN / FLUXO VIEW
  // ------------------------------------------------------------------------
  function renderKanbanView(viewport, filtered) {
    const scopeEvents = state.kanbanMonthOnly
      ? getEventsForMonth(filtered, state.year, state.month)
      : getEventsForYear(filtered, state.year);

    let html = `<div class="kanban-toolbar">
      <span>Fluxo de produção da Atlética (${state.kanbanMonthOnly ? `${MONTHS_PT[state.month]} ${state.year}` : `Ano ${state.year}`}) &bull; Arraste os cards ou use as setas.</span>
      <label class="checkbox-label">
        <input type="checkbox" id="kanban-month-toggle" ${state.kanbanMonthOnly ? 'checked' : ''}>
        <span>Mostrar apenas <strong>${MONTHS_PT[state.month]}</strong></span>
      </label>
    </div>
    <div class="kanban-board">`;

    KANBAN_ORDER.forEach((stId, colIdx) => {
      const st = STATUSES[stId];
      const colEvents = scopeEvents.filter(ev => ev.status === stId);

      html += `<div class="kanban-column" data-status="${stId}" style="--col-color:${st.color}">
        <div class="kanban-col-header">
          <span class="kanban-col-title">
            <span style="width:9px;height:9px;border-radius:50%;background:${st.color};display:inline-block;"></span>
            ${escapeHtml(st.label)}
          </span>
          <span class="kanban-col-count">${colEvents.length}</span>
        </div>
        <div class="kanban-col-body">`;

      if (!colEvents.length) {
        html += `<p style="font-size:0.76rem;color:var(--text-soft);text-align:center;margin:18px 0;">Arraste um evento aqui</p>`;
      }

      colEvents.forEach(ev => {
        const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
        const chk = ev.checklist || [];
        const done = chk.filter(c => c.done).length;
        const dateStr = ev.endDate && ev.endDate > ev.startDate
          ? `${formatDateShortBR(ev.startDate)} – ${formatDateShortBR(ev.endDate)}`
          : formatDateShortBR(ev.startDate);

        const prioIcon = ev.priority === 'alta' ? '🔴 ' : '';
        html += `<div class="kanban-card" draggable="true" data-event-id="${escapeHtml(ev.id)}" style="--ev-color:${cat.color}">
          <div class="kanban-card-top">
            <span>${prioIcon}${cat.icon} ${escapeHtml(cat.shortLabel)}</span>
            <span>${dateStr}</span>
          </div>
          <div class="kanban-card-title">${escapeHtml(ev.title)}</div>
          <div class="kanban-card-meta">
            ${ev.owner ? `👤 ${escapeHtml(ev.owner)}` : (ev.directorate ? `🏛️ ${escapeHtml(ev.directorate)}` : '')}
            ${ev.deadline ? `<br>⏰ Prazo: ${formatDateShortBR(ev.deadline)}` : ''}
            ${ev.location ? `<br>📍 ${escapeHtml(ev.location)}` : ''}
          </div>
          <div class="kanban-card-actions">
            <span style="font-size:0.7rem;color:var(--text-soft)">${chk.length ? `✅ ${done}/${chk.length}` : ''}</span>
            <div class="kanban-move-btns">
              ${colIdx > 0 ? `<button type="button" class="kanban-move-btn" data-move-id="${escapeHtml(ev.id)}" data-move-to="${KANBAN_ORDER[colIdx - 1]}" title="Voltar para ${STATUSES[KANBAN_ORDER[colIdx - 1]].label}">◀</button>` : ''}
              ${colIdx < KANBAN_ORDER.length - 1 ? `<button type="button" class="kanban-move-btn" data-move-id="${escapeHtml(ev.id)}" data-move-to="${KANBAN_ORDER[colIdx + 1]}" title="Avançar para ${STATUSES[KANBAN_ORDER[colIdx + 1]].label}">▶</button>` : ''}
            </div>
          </div>
        </div>`;
      });

      html += `</div></div>`;
    });

    html += `</div>`;
    viewport.innerHTML = html;

    const toggle = document.getElementById('kanban-month-toggle');
    if (toggle) {
      toggle.addEventListener('change', () => {
        state.kanbanMonthOnly = toggle.checked;
        renderKanbanView(viewport, getFilteredEvents());
      });
    }

    viewport.querySelectorAll('.kanban-column').forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => {
        col.classList.remove('drag-over');
      });
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain');
        const targetStatus = col.dataset.status;
        if (id && targetStatus) {
          moveEventStatus(id, targetStatus);
        }
      });
    });

    viewport.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.kanban-move-btn')) return;
        const ev = state.events.find(item => item.id === card.dataset.eventId);
        if (ev) openEventModal(ev, true);
      });
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', card.dataset.eventId);
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
      });
    });

    viewport.querySelectorAll('.kanban-move-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveEventStatus(btn.dataset.moveId, btn.dataset.moveTo);
      });
    });
  }

  function moveEventStatus(eventId, newStatus) {
    const ev = state.events.find(item => item.id === eventId);
    if (!ev || ev.status === newStatus) return;
    ev.status = newStatus;
    saveState();
    cloudSaveOne(ev);
    render();
    showToast(`"${ev.title}" → ${STATUSES[newStatus].label}`);
  }

  function rescheduleEvent(eventId, newStartYmd) {
    const ev = state.events.find(item => item.id === eventId);
    if (!ev || ev.startDate === newStartYmd) return;
    const span = ev.endDate && ev.endDate >= ev.startDate ? diffDays(ev.startDate, ev.endDate) : 0;
    ev.startDate = newStartYmd;
    if (span > 0) {
      ev.endDate = addDays(newStartYmd, span);
    }
    saveState();
    cloudSaveOne(ev);
    render();
    showToast(`Remarcado para ${formatDateBR(newStartYmd)}${span > 0 ? ` (até ${formatDateBR(ev.endDate)})` : ''}.`);
  }

  // ------------------------------------------------------------------------
  // GESTÃO VIEW (PAINEL EXECUTIVO DA VICE-DIRETORIA)
  // ------------------------------------------------------------------------
  function getYearManagementStats(events) {
    const today = todayYMD();
    let totalTasks = 0;
    let doneTasks = 0;
    let totalCost = 0;
    let totalRevenue = 0;
    let highPriorityOpen = 0;

    const alerts = [];
    events.forEach(ev => {
      const chk = ev.checklist || [];
      const done = chk.filter(c => c.done).length;
      const pending = chk.length - done;

      if (ev.status !== 'cancelado') {
        totalTasks += chk.length;
        doneTasks += done;
        totalCost += Number(ev.budgetCost) || 0;
        totalRevenue += Number(ev.budgetRevenue) || 0;
      }

      const isOpen = ev.status !== 'cancelado' && ev.status !== 'concluido';
      if (!isOpen) return;

      if (ev.priority === 'alta') highPriorityOpen++;

      let urgency = '';
      let urgencyRank = 9;
      let urgencyLabel = '';

      if (ev.deadline) {
        const dDiff = diffDays(today, ev.deadline);
        if (dDiff < 0) {
          urgency = 'vencido';
          urgencyRank = 1;
          urgencyLabel = `Prazo vencido (${Math.abs(dDiff)}d)`;
        } else if (dDiff <= 21) {
          urgency = 'breve';
          urgencyRank = 2;
          urgencyLabel = dDiff === 0 ? 'Prazo HOJE' : `Prazo em ${dDiff}d`;
        }
      }

      if (!urgency && ev.priority === 'alta') {
        urgency = 'alta';
        urgencyRank = 3;
        urgencyLabel = 'Prioridade Alta';
      } else if (!urgency && pending > 0) {
        urgency = 'pendencia';
        urgencyRank = 4;
        urgencyLabel = `${pending} pendência(s)`;
      }

      if (urgency) {
        alerts.push({ ev, urgency, urgencyRank, urgencyLabel, done, total: chk.length, pending });
      }
    });

    alerts.sort((a, b) => {
      if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
      const da = a.ev.deadline || a.ev.startDate;
      const db = b.ev.deadline || b.ev.startDate;
      return da < db ? -1 : (da > db ? 1 : 0);
    });

    const pctTasks = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const balance = totalRevenue - totalCost;

    return {
      totalTasks,
      doneTasks,
      pendingTasks: totalTasks - doneTasks,
      pctTasks,
      totalCost,
      totalRevenue,
      balance,
      highPriorityOpen,
      alerts
    };
  }

  function renderGestaoView(viewport, filtered) {
    const yearEvents = getEventsForYear(filtered, state.year);
    const stats = getYearManagementStats(yearEvents);
    const isAdmin = isCurrentUserAdmin();
    const finEvents = yearEvents.filter(ev =>
      ev.status !== 'cancelado' && ((Number(ev.budgetCost) || 0) > 0 || (Number(ev.budgetRevenue) || 0) > 0)
    );

    const balClass = stats.balance > 0 ? 'kpi-pos' : (stats.balance < 0 ? 'kpi-neg' : 'kpi-info');

    // Directorate breakdown
    const dirRowsHtml = DIRECTORATES.map(dir => {
      const dirEvs = yearEvents.filter(ev => ev.directorate === dir && ev.status !== 'cancelado');
      const openCount = dirEvs.filter(ev => ev.status !== 'concluido').length;
      const confCount = dirEvs.filter(ev => ev.status === 'confirmado' || ev.status === 'concluido').length;
      let dt = 0;
      let dd = 0;
      dirEvs.forEach(ev => {
        const chk = ev.checklist || [];
        dt += chk.length;
        dd += chk.filter(c => c.done).length;
      });
      const pct = dt > 0 ? Math.round((dd / dt) * 100) : 0;

      return `<div class="dir-row" data-filter-dir="${escapeHtml(dir)}" title="Clique para filtrar ${escapeHtml(dir)} na Agenda">
        <div class="dir-row-top">
          <span class="dir-name">${escapeHtml(dir)}</span>
          <span class="dir-counts">${dirEvs.length} ${dirEvs.length === 1 ? 'evento' : 'eventos'} &bull; ${confCount} ok</span>
        </div>
        <div class="dir-progress-track">
          <div class="dir-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="dir-row-foot">
          <span>${openCount} em aberto</span>
          <span>Checklist: ${dd}/${dt} (${pct}%)</span>
        </div>
      </div>`;
    }).join('');

    // Alerts list (show top 10)
    const alertsHtml = stats.alerts.length === 0
      ? `<div class="empty-state" style="padding:26px 12px;">
          <div class="empty-state-icon">✅</div>
          <h3>Tudo sob controle!</h3>
          <p>Nenhuma pendência crítica ou prazo vencido encontrado para ${state.year}.</p>
        </div>`
      : `<div class="alert-list">
          ${stats.alerts.slice(0, 10).map(a => {
            const ev = a.ev;
            const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
            return `<div class="alert-item urg-${a.urgency}" data-event-id="${escapeHtml(ev.id)}">
              <div>
                <div class="alert-item-top">
                  <span class="urg-pill ${a.urgency}">${escapeHtml(a.urgencyLabel)}</span>
                  <span class="alert-title">${cat.icon} ${escapeHtml(ev.title)}</span>
                </div>
                <div class="alert-meta">
                  <span>📅 Evento: ${formatDateShortBR(ev.startDate)}</span>
                  ${ev.deadline ? `<span>⏰ Prazo: ${formatDateShortBR(ev.deadline)}</span>` : ''}
                  <span>👤 ${escapeHtml(ev.owner || ev.directorate || 'Sem responsável')}</span>
                  ${a.total > 0 ? `<span>✅ ${a.done}/${a.total} tarefas</span>` : ''}
                </div>
              </div>
              <button type="button" class="btn-cobrar" data-cobrar-id="${escapeHtml(ev.id)}" title="Copiar mensagem de cobrança para WhatsApp">
                📲 Cobrar
              </button>
            </div>`;
          }).join('')}
        </div>`;

    // Financial table
    const finHtml = finEvents.length === 0
      ? `<p style="font-size:0.82rem;color:var(--text-muted);margin:6px 0;">Nenhum evento com custo ou receita prevista em ${state.year}. Abra um evento para preencher a previsão financeira.</p>`
      : `<div class="finance-table-wrap">
          <table class="finance-table">
            <thead>
              <tr>
                <th>Evento</th>
                <th>Data</th>
                <th>Diretoria</th>
                <th class="num">Custo Prev.</th>
                <th class="num">Receita Prev.</th>
                <th class="num">Saldo</th>
              </tr>
            </thead>
            <tbody>
              ${finEvents.map(ev => {
                const c = Number(ev.budgetCost) || 0;
                const r = Number(ev.budgetRevenue) || 0;
                const b = r - c;
                const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
                return `<tr data-event-id="${escapeHtml(ev.id)}">
                  <td><strong>${cat.icon} ${escapeHtml(ev.title)}</strong></td>
                  <td>${formatDateShortBR(ev.startDate)}</td>
                  <td>${escapeHtml(ev.directorate || '-')}</td>
                  <td class="num">${formatBRL(c)}</td>
                  <td class="num">${formatBRL(r)}</td>
                  <td class="num ${b >= 0 ? 'val-pos' : 'val-neg'}">${formatBRL(b)}</td>
                </tr>`;
              }).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3">TOTAL PROJETADO (${state.year})</td>
                <td class="num">${formatBRL(stats.totalCost)}</td>
                <td class="num">${formatBRL(stats.totalRevenue)}</td>
                <td class="num ${stats.balance >= 0 ? 'val-pos' : 'val-neg'}">${formatBRL(stats.balance)}</td>
              </tr>
            </tfoot>
          </table>
        </div>`;

    viewport.innerHTML = `<div class="gestao-wrap">
      <div class="gestao-topbar">
        <div class="gestao-topbar-brand">
          <img src="assets/logo-arcadia.jpg" alt="Mascote Minotauro Arcádia" class="gestao-crest-mini">
          <div>
            <h3 class="gestao-topbar-title">⚖️ Painel de Gestão &bull; Chapa Olimpo (${state.year})</h3>
            <p class="gestao-topbar-sub">Visão consolidada de entregas, cobranças por diretoria, prioridades e previsão de caixa.</p>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-gestao-whatsapp">
          📋 Copiar Pauta p/ WhatsApp
        </button>
      </div>

      <div class="gestao-kpi-grid">
        <div class="gestao-kpi kpi-info">
          <span class="gestao-kpi-label">Checklists Concluídos</span>
          <span class="gestao-kpi-value">${stats.pctTasks}%</span>
          <span class="gestao-kpi-sub">${stats.doneTasks} de ${stats.totalTasks} tarefas feitas</span>
        </div>
        <div class="gestao-kpi kpi-danger">
          <span class="gestao-kpi-label">Prioridade Alta (Em Aberto)</span>
          <span class="gestao-kpi-value">${stats.highPriorityOpen}</span>
          <span class="gestao-kpi-sub">${stats.alerts.length} evento(s) exigindo atenção</span>
        </div>
        <div class="gestao-kpi">
          <span class="gestao-kpi-label">Receita × Custo Previsto</span>
          <span class="gestao-kpi-value" style="font-size:1.55rem;">${formatBRL(stats.totalRevenue)}</span>
          <span class="gestao-kpi-sub">Custos previstos: ${formatBRL(stats.totalCost)}</span>
        </div>
        <div class="gestao-kpi ${balClass}">
          <span class="gestao-kpi-label">Saldo Projetado</span>
          <span class="gestao-kpi-value" style="font-size:1.7rem;">${formatBRL(stats.balance)}</span>
          <span class="gestao-kpi-sub">${stats.balance >= 0 ? 'Projeção superavitária' : 'Atenção: déficit projetado'}</span>
        </div>
      </div>

      <div class="gestao-sections ${isAdmin ? '' : 'single-col'}">
        ${isAdmin ? `<div class="gestao-card">
          <div class="gestao-card-header">
            <h4 class="gestao-card-title">🚨 Alertas e Cobranças</h4>
            <span class="panel-badge">${stats.alerts.length}</span>
          </div>
          <div class="gestao-card-body">
            ${alertsHtml}
          </div>
        </div>` : ''}

        <div class="gestao-card">
          <div class="gestao-card-header">
            <h4 class="gestao-card-title">🏛️ Carga por Diretoria</h4>
            <span class="panel-badge">${state.year}</span>
          </div>
          <div class="gestao-card-body">
            <div class="dir-grid">${dirRowsHtml}</div>
          </div>
        </div>
      </div>

      <div class="gestao-card">
        <div class="gestao-card-header">
          <h4 class="gestao-card-title">💰 Resumo Financeiro da Gestão (Previsão de Caixa)</h4>
          <span class="panel-badge">${finEvents.length} evento(s)</span>
        </div>
        <div class="gestao-card-body">
          ${finHtml}
        </div>
      </div>
    </div>`;

    const waBtn = document.getElementById('btn-gestao-whatsapp');
    if (waBtn) waBtn.addEventListener('click', copyWhatsAppSummary);

    viewport.querySelectorAll('.alert-item').forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('.btn-cobrar')) return;
        const ev = state.events.find(item => item.id === row.dataset.eventId);
        if (ev) openEventModal(ev, true);
      });
    });

    viewport.querySelectorAll('.btn-cobrar').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ev = state.events.find(item => item.id === btn.dataset.cobrarId);
        if (ev) copyFollowUpMessage(ev);
      });
    });

    viewport.querySelectorAll('.dir-row[data-filter-dir]').forEach(row => {
      row.addEventListener('click', () => {
        state.filters.directorate = row.dataset.filterDir;
        state.tempDirectorateFilter = true;
        document.getElementById('filter-directorate').value = state.filters.directorate;
        state.view = 'agenda';
        render();
      });
    });

    viewport.querySelectorAll('.finance-table tbody tr[data-event-id]').forEach(tr => {
      tr.addEventListener('click', () => {
        const ev = state.events.find(item => item.id === tr.dataset.eventId);
        if (ev) openEventModal(ev, true);
      });
    });
  }

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (err) {
      showToast('Não foi possível copiar automaticamente.');
    }
    ta.remove();
  }

  function copyFollowUpMessage(ev) {
    const resp = ev.owner || ev.directorate || 'equipe';
    const pendingItems = (ev.checklist || []).filter(c => !c.done);
    const lines = [
      `Fala, *${resp}*! Passando para alinhar a entrega de *${ev.title}* (Gestão Chapa Olimpo — A.A.A. Arcádia):`,
      `📅 Data do evento: ${formatDateBR(ev.startDate)}${ev.startTime ? ' às ' + ev.startTime : ''}`
    ];
    if (ev.deadline) lines.push(`⏰ Prazo interno: ${formatDateBR(ev.deadline)}`);
    lines.push(`📌 Status atual: ${STATUSES[ev.status]?.label || ev.status}`);
    if (pendingItems.length) {
      lines.push('', '*Pendências no checklist:*');
      pendingItems.slice(0, 6).forEach(item => lines.push(`☐ ${item.text}`));
    }
    lines.push('', 'Consegue me atualizar até hoje? Qualquer trava, avisa a Vice-Diretoria! ⚖️🔥');
    copyTextToClipboard(lines.join('\n'), `Mensagem de cobrança de "${ev.title}" copiada!`);
  }

  function copyWhatsAppSummary() {
    const yearEvents = getEventsForYear(getFilteredEvents(), state.year);
    const stats = getYearManagementStats(yearEvents);
    const today = todayYMD();
    const upcoming = sortEvents(
      yearEvents.filter(ev => ev.status !== 'cancelado' && ev.status !== 'concluido' && (ev.endDate || ev.startDate) >= today)
    ).slice(0, 6);

    const lines = [
      `*A.A.A. ARCÁDIA — PAUTA DA GESTÃO (${state.year})*`,
      `⚖️ _Gestão Chapa Olimpo • Vice-Diretoria • UPE Arcoverde_`,
      ''
    ];

    if (upcoming.length === 0) {
      lines.push('Nenhum evento pendente cadastrado para este período.');
    } else {
      lines.push('*PRÓXIMOS EVENTOS:*');
      upcoming.forEach(ev => {
        const prio = ev.priority === 'alta' ? '🔴 ' : '';
        const st = STATUSES[ev.status]?.label || ev.status;
        const resp = ev.owner ? `${ev.owner} (${ev.directorate})` : (ev.directorate || 'Geral');
        const pending = (ev.checklist || []).filter(c => !c.done).length;
        lines.push(`• ${prio}*${formatDateShortBR(ev.startDate)} — ${ev.title}*`);
        lines.push(`  Status: ${st} | Resp.: ${resp}${pending ? ` | ${pending} pendência(s)` : ''}`);
        if (ev.deadline) lines.push(`  Prazo interno: ${formatDateShortBR(ev.deadline)}`);
      });
    }

    lines.push('', `*STATUS GERAL:* ${stats.doneTasks}/${stats.totalTasks} tarefas concluídas (${stats.pctTasks}%) | ${stats.highPriorityOpen} alta prioridade`);

    if (stats.totalCost > 0 || stats.totalRevenue > 0) {
      lines.push(`*PREVISÃO DE CAIXA:* Receita ${formatBRL(stats.totalRevenue)} | Custo ${formatBRL(stats.totalCost)} | Saldo ${formatBRL(stats.balance)}`);
    }

    lines.push('', '_A.A.A. Arcádia • Chapa Olimpo_ 🔥');
    copyTextToClipboard(lines.join('\n'), 'Pauta executiva copiada! Cole no grupo da Diretoria no WhatsApp.');
  }

  // ========================================================================
  // SIDEBAR SUMMARY
  // ========================================================================
  function renderSidebar() {
    const scopeEvents = state.view === 'month'
      ? getEventsForMonth(getFilteredEvents(), state.year, state.month)
      : getEventsForYear(getFilteredEvents(), state.year);

    const scopeLabel = document.getElementById('kpi-scope-label');
    if (scopeLabel) {
      scopeLabel.textContent = state.view === 'month'
        ? `${MONTHS_SHORT[state.month]} ${state.year}`
        : `${state.year}`;
    }

    document.getElementById('kpi-total').textContent = scopeEvents.length;
    document.getElementById('kpi-confirmados').textContent = scopeEvents.filter(e => e.status === 'confirmado').length;
    document.getElementById('kpi-producao').textContent = scopeEvents.filter(e => e.status === 'em_producao').length;
    document.getElementById('kpi-planejados').textContent = scopeEvents.filter(e => e.status === 'planejado').length;

    // Next upcoming event (from today)
    const nextBox = document.getElementById('next-event-card');
    if (nextBox) {
      const today = todayYMD();
      const upcoming = sortEvents(
        state.events.filter(ev => ev.status !== 'cancelado' && (ev.endDate || ev.startDate) >= today)
      );
      if (upcoming.length === 0) {
        nextBox.innerHTML = `<p class="next-ev-empty">Nenhum evento futuro cadastrado ainda. Clique em <strong>+ Novo Evento</strong> para planejar!</p>`;
      } else {
        const ev = upcoming[0];
        const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
        const daysAway = diffDays(today, ev.startDate);
        let badge = 'ACONTECENDO AGORA';
        if (daysAway === 0) badge = 'É HOJE!';
        else if (daysAway === 1) badge = 'AMANHÃ';
        else if (daysAway > 1) badge = `EM ${daysAway} DIAS`;

        nextBox.innerHTML = `<div class="next-ev-box" data-open-id="${escapeHtml(ev.id)}">
          <span class="next-ev-countdown">${badge}</span>
          <div class="next-ev-title">${cat.icon} ${escapeHtml(ev.title)}</div>
          <div class="next-ev-meta">
            📅 ${formatDateBR(ev.startDate)}${ev.startTime ? ` • ${ev.startTime}` : ''}
            ${ev.location ? `<br>📍 ${escapeHtml(ev.location)}` : ''}
          </div>
        </div>`;
        nextBox.querySelector('.next-ev-box').addEventListener('click', () => {
          openEventModal(ev, true);
        });
      }
    }

    // Sidebar Management Alert Card (Vice-Diretoria)
    const mgmtCard = document.getElementById('mgmt-alert-card');
    if (mgmtCard) {
      const yearEvents = getEventsForYear(state.events, state.year);
      const st = getYearManagementStats(yearEvents);
      mgmtCard.innerHTML = `
        <div class="mgmt-stat-row ${st.highPriorityOpen > 0 ? 'is-urgent' : ''}">
          <span>🔴 Alta prioridade abertos</span>
          <strong>${st.highPriorityOpen}</strong>
        </div>
        <div class="mgmt-stat-row">
          <span>✅ Tarefas pendentes</span>
          <strong>${st.pendingTasks}</strong>
        </div>
        <div class="mgmt-stat-row">
          <span>💰 Saldo projetado (${state.year})</span>
          <strong style="color:${st.balance >= 0 ? '#4ade80' : '#f87171'};font-size:0.9rem;">${formatBRL(st.balance)}</strong>
        </div>
        <button type="button" class="btn btn-secondary btn-sm btn-block" id="btn-sidebar-open-gestao">
          Abrir Painel de Gestão &rarr;
        </button>
      `;
      const btnOpen = document.getElementById('btn-sidebar-open-gestao');
      if (btnOpen) {
        btnOpen.addEventListener('click', () => {
          state.view = 'gestao';
          render();
        });
      }
    }
  }

  function renderQuickTemplates() {
    const sidebarList = document.getElementById('quick-templates');
    if (sidebarList) {
      sidebarList.innerHTML = TEMPLATES.map(tpl => {
        const cat = CATEGORIES[tpl.category];
        const icon = tpl.icon || cat.icon;
        return `<button type="button" class="template-btn" data-tpl-id="${tpl.id}" style="--tpl-color:${cat.color}">
          <span>${icon} ${escapeHtml(tpl.label)}</span>
          <span class="template-btn-plus">+</span>
        </button>`;
      }).join('');

      sidebarList.querySelectorAll('.template-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tpl = TEMPLATES.find(t => t.id === btn.dataset.tplId);
          if (!tpl) return;
          const defaultDate = `${state.year}-${String(state.month + 1).padStart(2, '0')}-15`;
          openEventModal({
            title: tpl.title,
            category: tpl.category,
            status: tpl.status,
            startDate: defaultDate,
            startTime: tpl.startTime,
            endTime: tpl.endTime,
            location: tpl.location,
            directorate: tpl.directorate,
            tags: tpl.tags.slice(),
            description: tpl.description,
            checklist: makeChecklist(tpl.checklist)
          }, false);
        });
      });
    }

    const modalChips = document.getElementById('modal-template-chips');
    if (modalChips) {
      modalChips.innerHTML = TEMPLATES.map(tpl => {
        const cat = CATEGORIES[tpl.category];
        const icon = tpl.icon || cat.icon;
        return `<button type="button" class="tpl-chip" data-tpl-id="${tpl.id}">${icon} ${escapeHtml(tpl.label)}</button>`;
      }).join('');

      modalChips.querySelectorAll('.tpl-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const tpl = TEMPLATES.find(t => t.id === chip.dataset.tplId);
          if (tpl) applyTemplateToForm(tpl);
        });
      });
    }
  }

  function applyTemplateToForm(tpl) {
    document.getElementById('ev-title').value = tpl.title;
    document.getElementById('ev-category').value = tpl.category;
    document.getElementById('ev-status').value = tpl.status;
    document.getElementById('ev-start-time').value = tpl.startTime || '';
    document.getElementById('ev-end-time').value = tpl.endTime || '';
    document.getElementById('ev-location').value = tpl.location || '';
    document.getElementById('ev-directorate').value = tpl.directorate || DIRECTORATES[0];
    document.getElementById('ev-description').value = tpl.description || '';
    state.editingTags = new Set(tpl.tags || []);
    state.editingChecklist = makeChecklist(tpl.checklist || []);
    renderTagChipsInModal();
    renderChecklistInModal();
  }

  // ========================================================================
  // EVENT MODAL (CREATE / EDIT / CHECKLIST / RECURRENCE)
  // ========================================================================
  function populateStaticSelects() {
    const evCat = document.getElementById('ev-category');
    const evStatus = document.getElementById('ev-status');
    const evDir = document.getElementById('ev-directorate');
    const filterStatus = document.getElementById('filter-status');
    const filterDir = document.getElementById('filter-directorate');

    evCat.innerHTML = Object.values(CATEGORIES)
      .map(c => `<option value="${c.id}">${c.icon} ${escapeHtml(c.label)}</option>`)
      .join('');

    evStatus.innerHTML = Object.values(STATUSES)
      .map(s => `<option value="${s.id}">${escapeHtml(s.label)}</option>`)
      .join('');

    evDir.innerHTML = DIRECTORATES
      .map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`)
      .join('');

    filterStatus.innerHTML = `<option value="">Todos os status</option>` +
      Object.values(STATUSES).map(s => `<option value="${s.id}">${escapeHtml(s.label)}</option>`).join('');

    filterDir.innerHTML = `<option value="">Todas as diretorias</option>` +
      DIRECTORATES.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
  }

  function openEventModal(initialData = {}, isEdit = false) {
    const modal = document.getElementById('event-modal');
    const titleEl = document.getElementById('event-modal-title');
    const subEl = document.getElementById('event-modal-subtitle');
    const tplBar = document.getElementById('modal-template-bar');
    const recGroup = document.getElementById('recurrence-group');
    const editActions = document.getElementById('edit-only-actions');

    titleEl.textContent = isEdit ? 'Editar Evento' : 'Novo Evento';
    if (isEdit && initialData.updatedBy) {
      const when = initialData.updatedAt ? new Date(initialData.updatedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
      subEl.textContent = `Última edição por ${initialData.updatedBy}${when ? ' em ' + when : ''}`;
    } else {
      subEl.textContent = isEdit
        ? `Atualize detalhes, status e checklist de produção`
        : `Adicione um evento ao fluxo da A.A.A. Arcádia`;
    }

    tplBar.hidden = isEdit;
    recGroup.hidden = isEdit;
    editActions.hidden = !isEdit;

    document.getElementById('ev-id').value = isEdit ? (initialData.id || '') : '';
    document.getElementById('ev-title').value = initialData.title || '';
    document.getElementById('ev-category').value = initialData.category || 'campeonato';
    document.getElementById('ev-status').value = initialData.status || 'planejado';

    const fallbackDate = `${state.year}-${String(state.month + 1).padStart(2, '0')}-15`;
    document.getElementById('ev-start-date').value = initialData.startDate || fallbackDate;
    document.getElementById('ev-end-date').value = initialData.endDate || '';
    document.getElementById('ev-start-time').value = initialData.startTime || '';
    document.getElementById('ev-end-time').value = initialData.endTime || '';
    document.getElementById('ev-location').value = initialData.location || '';
    const evDirEl = document.getElementById('ev-directorate');
    if (evDirEl) {
      evDirEl.value = DIRECTORATES.includes(initialData.directorate)
        ? initialData.directorate
        : DIRECTORATES[0];
    }
    document.getElementById('ev-owner').value = initialData.owner || '';
    document.getElementById('ev-priority').value = PRIORITIES[initialData.priority] ? initialData.priority : 'media';
    document.getElementById('ev-deadline').value = initialData.deadline || '';
    document.getElementById('ev-budget-cost').value = initialData.budgetCost ? String(initialData.budgetCost) : '';
    document.getElementById('ev-budget-revenue').value = initialData.budgetRevenue ? String(initialData.budgetRevenue) : '';
    document.getElementById('ev-recurrence').value = 'none';
    document.getElementById('ev-description').value = initialData.description || '';
    document.getElementById('ev-internal-notes').value = initialData.internalNotes || '';

    // Refresh owner suggestions datalist
    const ownerDl = document.getElementById('owner-suggestions');
    if (ownerDl) {
      const owners = new Set(DEFAULT_OWNERS);
      state.events.forEach(ev => { if (ev.owner) owners.add(ev.owner); });
      ownerDl.innerHTML = Array.from(owners).map(o => `<option value="${escapeHtml(o)}">`).join('');
    }

    state.editingTags = new Set(initialData.tags || []);
    state.editingChecklist = (initialData.checklist || []).map(item => ({
      id: item.id || ('chk-' + Math.random().toString(36).slice(2, 8)),
      text: item.text,
      done: Boolean(item.done)
    }));

    document.getElementById('checklist-new-input').value = '';
    renderTagChipsInModal();
    renderChecklistInModal();

    modal.hidden = false;
    setTimeout(() => document.getElementById('ev-title').focus(), 40);
  }

  function closeModal(id) {
    if (id === 'cloud-modal' && document.body.classList.contains('auth-locked')) return;
    const modal = document.getElementById(id);
    if (modal) modal.hidden = true;
  }

  function renderTagChipsInModal() {
    const container = document.getElementById('ev-tags-container');
    container.innerHTML = MODALITY_TAGS.map(tag => {
      const selected = state.editingTags.has(tag);
      return `<button type="button" class="tag-chip-btn ${selected ? 'selected' : ''}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
    }).join('');

    container.querySelectorAll('.tag-chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tag;
        if (state.editingTags.has(t)) state.editingTags.delete(t);
        else state.editingTags.add(t);
        btn.classList.toggle('selected');
      });
    });
  }

  function autoSaveEditingChecklist() {
    const id = document.getElementById('ev-id').value;
    if (!id) return;
    const idx = state.events.findIndex(item => item.id === id);
    if (idx === -1) return;
    state.events[idx].checklist = state.editingChecklist.map(i => ({ ...i }));
    saveState();
    cloudSaveOne(state.events[idx]);
    render();
  }

  function renderChecklistInModal() {
    const ul = document.getElementById('checklist-items');
    const badge = document.getElementById('checklist-progress-badge');
    const fill = document.getElementById('checklist-progress-fill');

    const total = state.editingChecklist.length;
    const done = state.editingChecklist.filter(i => i.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    badge.textContent = `${done}/${total}`;
    fill.style.width = `${pct}%`;

    ul.innerHTML = state.editingChecklist.map((item, idx) => `
      <li class="checklist-item ${item.done ? 'done' : ''}">
        <input type="checkbox" ${item.done ? 'checked' : ''} data-chk-idx="${idx}" aria-label="Marcar tarefa como concluída">
        <span class="checklist-item-text">${escapeHtml(item.text)}</span>
        <button type="button" class="checklist-remove" data-chk-remove="${idx}" title="Remover tarefa">&times;</button>
      </li>
    `).join('');

    ul.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        const idx = Number(cb.dataset.chkIdx);
        if (state.editingChecklist[idx]) {
          state.editingChecklist[idx].done = cb.checked;
          renderChecklistInModal();
          autoSaveEditingChecklist();
        }
      });
    });

    ul.querySelectorAll('.checklist-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.chkRemove);
        state.editingChecklist.splice(idx, 1);
        renderChecklistInModal();
        autoSaveEditingChecklist();
      });
    });
  }

  function addChecklistItemFromInput() {
    const input = document.getElementById('checklist-new-input');
    const text = input.value.trim();
    if (!text) return;
    state.editingChecklist.push({
      id: 'chk-' + Math.random().toString(36).slice(2, 8),
      text,
      done: false
    });
    input.value = '';
    renderChecklistInModal();
    autoSaveEditingChecklist();
    input.focus();
  }

  function handleEventFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('ev-id').value;
    const title = document.getElementById('ev-title').value.trim();
    const startDate = document.getElementById('ev-start-date').value;
    let endDate = document.getElementById('ev-end-date').value;

    if (!title || !startDate) {
      showToast('Preencha pelo menos o título e a data de início.');
      return;
    }

    if (endDate && endDate < startDate) {
      showToast('A data de término não pode ser anterior à data de início.');
      return;
    }
    if (endDate === startDate) endDate = '';

    const payload = {
      title,
      category: document.getElementById('ev-category').value,
      status: document.getElementById('ev-status').value,
      startDate,
      endDate,
      startTime: document.getElementById('ev-start-time').value,
      endTime: document.getElementById('ev-end-time').value,
      location: document.getElementById('ev-location').value.trim(),
      directorate: document.getElementById('ev-directorate').value,
      owner: document.getElementById('ev-owner').value.trim(),
      priority: document.getElementById('ev-priority').value || 'media',
      deadline: document.getElementById('ev-deadline').value || '',
      budgetCost: Math.max(0, parseFloat(document.getElementById('ev-budget-cost').value) || 0),
      budgetRevenue: Math.max(0, parseFloat(document.getElementById('ev-budget-revenue').value) || 0),
      tags: Array.from(state.editingTags),
      description: document.getElementById('ev-description').value.trim(),
      internalNotes: document.getElementById('ev-internal-notes').value.trim(),
      checklist: state.editingChecklist.map(i => ({ ...i }))
    };

    if (id) {
      const idx = state.events.findIndex(item => item.id === id);
      if (idx !== -1) {
        state.events[idx] = normalizeEvent({ ...state.events[idx], ...payload });
        cloudSaveOne(state.events[idx]);
      }
      saveState();
      closeModal('event-modal');
      render();
      showToast(`Evento "${title}" atualizado!`);
    } else {
      const rec = document.getElementById('ev-recurrence').value;
      const countMap = { 'weekly-4': 4, 'weekly-8': 8, 'weekly-12': 12, 'monthly-6': 6, 'monthly-12': 12 };
      const count = countMap[rec] || 1;
      const isMonthly = rec.startsWith('monthly');
      const span = endDate ? diffDays(startDate, endDate) : 0;
      const seriesId = count > 1 ? 'ser-' + Date.now().toString(36) : '';
      const createdList = [];

      for (let i = 0; i < count; i++) {
        const occStart = i === 0
          ? startDate
          : (isMonthly ? addMonthsYMD(startDate, i) : addDays(startDate, i * 7));
        const occEnd = span > 0 ? addDays(occStart, span) : '';
        const newEv = {
          ...payload,
          id: makeId(),
          seriesId,
          startDate: occStart,
          endDate: occEnd,
          checklist: payload.checklist.map(c => ({ ...c, id: 'chk-' + Math.random().toString(36).slice(2, 8) }))
        };
        state.events.push(newEv);
        createdList.push(newEv);
      }

      // Jump calendar to the created event's month
      const createdDt = parseLocalDate(startDate);
      state.year = createdDt.getFullYear();
      state.month = createdDt.getMonth();

      saveState();
      cloudSaveEvents(createdList);
      closeModal('event-modal');
      render();
      showToast(count > 1 ? `${count} ocorrências criadas para "${title}"!` : `Evento "${title}" criado!`);
    }
  }

  function deleteCurrentEvent() {
    const id = document.getElementById('ev-id').value;
    if (!id) return;
    const idx = state.events.findIndex(item => item.id === id);
    if (idx === -1) return;
    const [removed] = state.events.splice(idx, 1);
    state.lastDeleted = { event: removed, index: idx };
    saveState();
    cloudDeleteOne(removed.id);
    closeModal('event-modal');
    render();
    showToast(`Evento "${removed.title}" excluído.`, {
      actionLabel: 'Desfazer',
      onAction: () => {
        if (state.lastDeleted && state.lastDeleted.event.id === removed.id) {
          state.events.splice(state.lastDeleted.index, 0, state.lastDeleted.event);
          cloudSaveOne(state.lastDeleted.event);
          state.lastDeleted = null;
          saveState();
          render();
          showToast('Evento restaurado!');
        }
      }
    });
  }

  function duplicateCurrentEvent() {
    const id = document.getElementById('ev-id').value;
    const src = state.events.find(item => item.id === id);
    if (!src) return;
    const copy = {
      ...src,
      id: makeId(),
      title: `${src.title} (Cópia)`,
      checklist: (src.checklist || []).map(c => ({
        id: 'chk-' + Math.random().toString(36).slice(2, 8),
        text: c.text,
        done: false
      }))
    };
    state.events.push(copy);
    saveState();
    cloudSaveOne(copy);
    closeModal('event-modal');
    render();
    showToast('Evento duplicado! Edite a data se precisar.');
    openEventModal(copy, true);
  }

  // ========================================================================
  // TOAST
  // ========================================================================
  function showToast(message, options = {}) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span>${escapeHtml(message)}</span>`;
    if (options.actionLabel && typeof options.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = options.actionLabel;
      btn.addEventListener('click', () => {
        options.onAction();
        el.remove();
      });
      el.appendChild(btn);
    }
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, options.actionLabel ? 6000 : 3400);
  }

  // ========================================================================
  // EXPORTS: JSON & RFC 5545 ICS
  // ========================================================================
  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJSON() {
    const payload = {
      app: 'A.A.A. Arcádia — Calendário Dinâmico',
      exportedAt: new Date().toISOString(),
      events: state.events
    };
    downloadBlob(JSON.stringify(payload, null, 2), `calendario-arcadia-${state.year}.json`, 'application/json;charset=utf-8');
    showToast('Backup JSON exportado!');
  }

  function importJSONFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.events) ? parsed.events : null);
        if (!list) throw new Error('Formato inválido');

        const valid = list.filter(item => item && typeof item.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate));
        if (!valid.length) throw new Error('Nenhum evento válido encontrado no arquivo.');

        const replace = confirm(
          `Encontrados ${valid.length} evento(s) no backup.\n\n` +
          `OK = Substituir os eventos atuais\n` +
          `Cancelar = Mesclar com os eventos existentes`
        );

        if (replace) {
          const prevIds = state.events.map(e => e.id);
          state.events = valid.map(ev => normalizeEvent({ ...ev, id: ev.id || makeId() }));
          if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected()) {
            const newIds = new Set(state.events.map(e => e.id));
            const toDelete = prevIds.filter(id => !newIds.has(id));
            if (toDelete.length) window.ArcadiaCloud.clearAllEvents(toDelete).catch(console.error);
            cloudSaveEvents(state.events);
          }
        } else {
          const existingIds = new Set(state.events.map(e => e.id));
          const added = [];
          valid.forEach(ev => {
            const nid = ev.id && !existingIds.has(ev.id) ? ev.id : makeId();
            const norm = normalizeEvent({ ...ev, id: nid });
            state.events.push(norm);
            added.push(norm);
          });
          cloudSaveEvents(added);
        }
        saveState();
        render();
        showToast(`${valid.length} evento(s) importado(s) com sucesso!`);
      } catch (err) {
        showToast(`Erro ao importar JSON: ${err.message}`);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function icsEscape(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function toIcsDate(ymd) {
    return ymd.replace(/-/g, '');
  }

  function exportICS(eventsList, filename) {
    if (!eventsList.length) {
      showToast('Não há eventos para exportar em .ics.');
      return;
    }

    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//AAA Arcadia//Calendario Dinamico UPE Arcoverde//PT-BR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:A.A.A. Arcádia — UPE Arcoverde'
    ];

    eventsList.forEach(ev => {
      const cat = CATEGORIES[ev.category]?.label || 'Arcádia';
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ev.id}@aaa.arcadia.upe`);
      lines.push(`DTSTAMP:${stamp}`);

      if (ev.startTime) {
        const stCompact = ev.startTime.replace(':', '') + '00';
        lines.push(`DTSTART:${toIcsDate(ev.startDate)}T${stCompact}`);
        const endDate = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
        if (ev.endTime) {
          const enCompact = ev.endTime.replace(':', '') + '00';
          lines.push(`DTEND:${toIcsDate(endDate)}T${enCompact}`);
        } else {
          // Default 2-hour block
          const [hh, mm] = ev.startTime.split(':').map(Number);
          const endDt = parseLocalDate(endDate);
          endDt.setHours((hh || 0) + 2, mm || 0, 0);
          const endHH = String(endDt.getHours()).padStart(2, '0');
          const endMM = String(endDt.getMinutes()).padStart(2, '0');
          lines.push(`DTEND:${toIcsDate(formatYMD(endDt))}T${endHH}${endMM}00`);
        }
      } else {
        // All-day event: RFC 5545 DTEND is exclusive (+1 day)
        const lastDay = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
        const exclEnd = addDays(lastDay, 1);
        lines.push(`DTSTART;VALUE=DATE:${toIcsDate(ev.startDate)}`);
        lines.push(`DTEND;VALUE=DATE:${toIcsDate(exclEnd)}`);
      }

      lines.push(`SUMMARY:${icsEscape(ev.title)}`);
      if (ev.location) lines.push(`LOCATION:${icsEscape(ev.location)}`);
      const descParts = [];
      if (ev.description) descParts.push(ev.description);
      if (ev.directorate) descParts.push(`Diretoria: ${ev.directorate}`);
      if (ev.tags && ev.tags.length) descParts.push(`Modalidades/Tags: ${ev.tags.join(', ')}`);
      if (descParts.length) lines.push(`DESCRIPTION:${icsEscape(descParts.join('\n'))}`);
      lines.push(`CATEGORIES:${icsEscape(cat)}`);
      lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    downloadBlob(lines.join('\r\n'), filename, 'text/calendar;charset=utf-8');
    showToast(`Arquivo ${filename} exportado!`);
  }

  // ========================================================================
  // INSTAGRAM SCHEDULE CARD PNG GENERATOR (CANVAS)
  // ========================================================================
  const APPLE_EMOJI_CDN = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64/';
  const appleEmojiCache = new Map();

  function emojiToHex(emoji) {
    return Array.from(String(emoji || ''))
      .map(ch => ch.codePointAt(0).toString(16).toLowerCase())
      .join('-');
  }

  function fetchCrossOriginImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async function loadAppleEmojiImage(emoji) {
    if (!emoji) return null;
    if (appleEmojiCache.has(emoji)) return appleEmojiCache.get(emoji);
    const hex = emojiToHex(emoji);
    let img = await fetchCrossOriginImage(`${APPLE_EMOJI_CDN}${hex}.png`);
    if (!img && hex.includes('-fe0f')) {
      img = await fetchCrossOriginImage(`${APPLE_EMOJI_CDN}${hex.replace(/-fe0f/g, '')}.png`);
    }
    appleEmojiCache.set(emoji, img);
    return img;
  }

  function measureInlineSegments(ctx, segments, iconSize) {
    let total = 0;
    segments.forEach(seg => {
      if (seg.type === 'emoji') {
        total += seg.img ? iconSize : ctx.measureText(seg.emoji).width;
      } else {
        total += ctx.measureText(seg.text).width;
      }
    });
    return total;
  }

  function drawInlineSegments(ctx, segments, x, y, iconSize, align, maxWidth) {
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const totalW = measureInlineSegments(ctx, segments, iconSize);
    let curX = align === 'center' ? x - totalW / 2 : x;
    const rightLimit = maxWidth ? (align === 'center' ? x + maxWidth / 2 : x + maxWidth) : Infinity;

    for (const seg of segments) {
      if (seg.type === 'emoji') {
        const w = seg.img ? iconSize : ctx.measureText(seg.emoji).width;
        if (curX + w > rightLimit) break;
        if (seg.img) {
          ctx.drawImage(seg.img, curX, y - iconSize / 2, iconSize, iconSize);
        } else {
          ctx.fillText(seg.emoji, curX, y);
        }
        curX += w;
      } else {
        const remaining = rightLimit - curX;
        if (remaining <= 4) break;
        const txt = maxWidth ? fitText(ctx, seg.text, remaining) : seg.text;
        ctx.fillText(txt, curX, y);
        curX += ctx.measureText(txt).width;
        if (txt !== seg.text) break;
      }
    }
    ctx.restore();
  }

  function loadLogoImage() {
    return new Promise((resolve) => {
      if (logoImageCache) {
        resolve(logoImageCache);
        return;
      }
      const img = new Image();
      img.onload = () => {
        logoImageCache = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      if (window.ARCADIA_LOGO_DATA_URL) {
        img.src = window.ARCADIA_LOGO_DATA_URL;
      } else {
        img.src = 'assets/logo-arcadia.jpg';
      }
    });
  }

  function drawGreekBorderCanvas(ctx, width, y, height) {
    ctx.save();
    ctx.fillStyle = '#230805';
    ctx.fillRect(0, y, width, height);

    const tile = height * 3;
    ctx.strokeStyle = '#F57C00';
    ctx.lineWidth = Math.max(2, height * 0.17);
    ctx.lineJoin = 'miter';

    for (let x = 0; x < width + tile; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, y + height * 0.84);
      ctx.lineTo(x + tile * 0.34, y + height * 0.84);
      ctx.lineTo(x + tile * 0.34, y + height * 0.18);
      ctx.lineTo(x + tile * 0.72, y + height * 0.18);
      ctx.lineTo(x + tile * 0.72, y + height * 0.56);
      ctx.lineTo(x + tile * 0.48, y + height * 0.56);
      ctx.lineTo(x + tile * 0.48, y + height * 0.38);
      ctx.moveTo(x + tile * 0.72, y + height * 0.84);
      ctx.lineTo(x + tile, y + height * 0.84);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(245, 196, 81, 0.55)';
    ctx.fillRect(0, y, width, 2);
    ctx.fillRect(0, y + height - 2, width, 2);
    ctx.restore();
  }

  function drawLaurelWreathCanvas(ctx, cx, cy, radius) {
    ctx.save();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(side, 1);

      const leafCount = 9;
      const startAngle = Math.PI * 0.62;
      const endAngle = Math.PI * 1.24;
      const arcR = radius + 34;

      // Stem
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(245, 196, 81, 0.9)';
      ctx.lineWidth = 4;
      ctx.arc(0, 0, arcR, startAngle, endAngle);
      ctx.stroke();

      for (let i = 0; i < leafCount; i++) {
        const t = i / (leafCount - 1);
        const angle = startAngle + (endAngle - startAngle) * t;
        const lx = Math.cos(angle) * arcR;
        const ly = Math.sin(angle) * arcR;
        const sizeScale = 1 - t * 0.25;

        // Outer golden leaf
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(angle - Math.PI * 0.28);
        ctx.fillStyle = i % 2 === 0 ? '#F5C451' : '#F59E0B';
        ctx.beginPath();
        ctx.ellipse(-10 * sizeScale, -10 * sizeScale, 16 * sizeScale, 6.5 * sizeScale, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Inner amber leaf
        if (i < leafCount - 1) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(angle + Math.PI * 0.28);
          ctx.fillStyle = i % 2 === 0 ? '#F59E0B' : '#F5C451';
          ctx.beginPath();
          ctx.ellipse(8 * sizeScale, -8 * sizeScale, 14 * sizeScale, 5.8 * sizeScale, 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();
    }
    ctx.restore();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 3 && ctx.measureText(t + '…').width > maxWidth) {
      t = t.slice(0, -1);
    }
    return t + '…';
  }

  function getWeekBounds(refYmd) {
    const safeRef = refYmd || todayYMD();
    const dt = parseLocalDate(safeRef);
    const start = addDays(safeRef, -dt.getDay()); // Domingo
    const end = addDays(start, 6);                // Sábado
    return { start, end };
  }

  function getDefaultIgWeekRef() {
    const today = todayYMD();
    const tDt = parseLocalDate(today);
    if (tDt.getFullYear() === state.year && tDt.getMonth() === state.month) {
      return today;
    }
    const monthEvs = getEventsForMonth(state.events, state.year, state.month);
    if (monthEvs.length > 0) return monthEvs[0].startDate;
    return formatYMD(new Date(state.year, state.month, 1));
  }

  function getIgDefaultHeadline() {
    if (state.ig.scope === 'week') {
      const { start, end } = getWeekBounds(state.ig.weekRefDate || getDefaultIgWeekRef());
      return `CRONOGRAMA SEMANAL • ${formatDateShortBR(start)} A ${formatDateShortBR(end)}`;
    }
    if (state.ig.scope === 'month') {
      return `CRONOGRAMA • ${MONTHS_PT[state.month].toUpperCase()} ${state.year}`;
    }
    return 'PRÓXIMOS EVENTOS • ARCÁDIA';
  }

  function updateIgControlsUI() {
    const weekPicker = document.getElementById('ig-week-picker');
    const weekLabel = document.getElementById('ig-week-label');
    const headlineInput = document.getElementById('ig-headline-input');
    const isWeek = state.ig.scope === 'week';

    if (isWeek && !state.ig.weekRefDate) {
      state.ig.weekRefDate = getDefaultIgWeekRef();
    }
    if (weekPicker) weekPicker.hidden = !isWeek;
    if (weekLabel && isWeek) {
      const { start, end } = getWeekBounds(state.ig.weekRefDate);
      weekLabel.textContent = `${formatDateShortBR(start)} a ${formatDateShortBR(end)}/${end.slice(0, 4)}`;
    }
    if (headlineInput) {
      headlineInput.placeholder = getIgDefaultHeadline();
    }
  }

  function getIgEvents() {
    let list;
    if (state.ig.scope === 'week') {
      const { start, end } = getWeekBounds(state.ig.weekRefDate || getDefaultIgWeekRef());
      list = sortEvents(state.events.filter(ev => eventOverlapsRange(ev, start, end)));
    } else if (state.ig.scope === 'month') {
      list = getEventsForMonth(state.events, state.year, state.month);
    } else {
      const today = todayYMD();
      list = sortEvents(state.events.filter(ev => (ev.endDate || ev.startDate) >= today));
    }
    list = list.filter(ev => ev.status !== 'cancelado');
    if (state.ig.onlyActive) {
      list = list.filter(ev => ev.status === 'confirmado' || ev.status === 'em_producao');
    }
    return list.slice(0, 8);
  }

  async function renderInstagramCard() {
    const canvas = document.getElementById('ig-canvas');
    if (!canvas) return;

    const isStories = state.ig.format === 'stories';
    const W = 1080;
    const H = isStories ? 1920 : 1350;
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    const events = getIgEvents();

    const countEl = document.getElementById('ig-event-count');
    if (countEl) {
      countEl.textContent = events.length
        ? `${events.length} evento(s) incluído(s) neste card.`
        : 'Nenhum evento encontrado para este filtro.';
    }

    // Background crimson-obsidian radial gradient
    const bgGrad = ctx.createRadialGradient(W / 2, H * 0.22, 80, W / 2, H * 0.45, H * 0.78);
    bgGrad.addColorStop(0, '#781408');
    bgGrad.addColorStop(0.45, '#3b0905');
    bgGrad.addColorStop(1, '#120403');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle ember particles (deterministic positions)
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const px = ((i * 197) % W);
      const py = ((i * 313) % H);
      const rad = 2 + (i % 5);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 124, 0, 0.16)' : 'rgba(245, 196, 81, 0.12)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Preload logo + Apple iOS 18 emoji PNGs in parallel
    const neededEmojis = new Set(['⚖️', '🦷', '🕒', '📍', '🔥']);
    events.forEach(ev => {
      const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;
      if (cat.icon) neededEmojis.add(cat.icon);
    });
    const emojiList = Array.from(neededEmojis);
    const [logo, ...emojiImgs] = await Promise.all([
      loadLogoImage(),
      ...emojiList.map(e => loadAppleEmojiImage(e))
    ]);
    const emojiMap = {};
    emojiList.forEach((e, i) => { emojiMap[e] = emojiImgs[i]; });

    // Large centered Minotaur mascot watermark at 40% opacity (keeps top crest too)
    if (logo) {
      const centerRadius = isStories ? 420 : 370;
      const centerY = isStories ? H * 0.56 : H * 0.58;
      ctx.save();
      ctx.globalAlpha = 0.40;
      ctx.beginPath();
      ctx.arc(W / 2, centerY, centerRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logo, W / 2 - centerRadius, centerY - centerRadius, centerRadius * 2, centerRadius * 2);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.30;
      ctx.beginPath();
      ctx.arc(W / 2, centerY, centerRadius, 0, Math.PI * 2);
      ctx.strokeStyle = '#F5C451';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // Top & bottom Greek borders
    const borderH = 26;
    drawGreekBorderCanvas(ctx, W, 0, borderH);
    drawGreekBorderCanvas(ctx, W, H - borderH, borderH);

    // Logo crest flanked by golden Greek laurel wreath
    const logoRadius = isStories ? 120 : 94;
    const logoY = isStories ? 205 : 152;
    drawLaurelWreathCanvas(ctx, W / 2, logoY, logoRadius);
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, logoY, logoRadius + 9, 0, Math.PI * 2);
    const ringGrad = ctx.createLinearGradient(W / 2 - logoRadius, logoY - logoRadius, W / 2 + logoRadius, logoY + logoRadius);
    ringGrad.addColorStop(0, '#F5C451');
    ringGrad.addColorStop(0.5, '#F57C00');
    ringGrad.addColorStop(1, '#A6170C');
    ctx.fillStyle = ringGrad;
    ctx.shadowColor = 'rgba(245, 124, 0, 0.55)';
    ctx.shadowBlur = 28;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, logoY, logoRadius, 0, Math.PI * 2);
    ctx.clip();
    if (logo) {
      ctx.drawImage(logo, W / 2 - logoRadius, logoY - logoRadius, logoRadius * 2, logoRadius * 2);
    } else {
      ctx.fillStyle = '#A6170C';
      ctx.fillRect(W / 2 - logoRadius, logoY - logoRadius, logoRadius * 2, logoRadius * 2);
    }
    ctx.restore();

    // Brand name
    const brandY = logoY + logoRadius + (isStories ? 64 : 50);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FAF0E1';
    ctx.font = `800 ${isStories ? 66 : 56}px "Barlow Condensed", Impact, sans-serif`;
    ctx.fillText('A.A.A. ARCÁDIA', W / 2, brandY);

    ctx.fillStyle = '#F5C451';
    const subSize = isStories ? 26 : 22;
    ctx.font = `700 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    drawInlineSegments(ctx, [
      { type: 'text', text: 'DIREITO ' },
      { type: 'emoji', emoji: '⚖️', img: emojiMap['⚖️'] },
      { type: 'text', text: '  •  ODONTOLOGIA ' },
      { type: 'emoji', emoji: '🦷', img: emojiMap['🦷'] },
      { type: 'text', text: '  •  UPE CAMPUS ARCOVERDE' }
    ], W / 2, brandY + (isStories ? 38 : 30), subSize + 4, 'center');

    // Orange brush banner headline
    const bannerY = brandY + (isStories ? 76 : 58);
    const bannerW = 860;
    const bannerH = isStories ? 88 : 74;
    const defaultHeadline = getIgDefaultHeadline();
    const headline = (state.ig.customHeadline.trim() || defaultHeadline).toUpperCase();

    ctx.save();
    ctx.translate(W / 2, bannerY + bannerH / 2);
    ctx.rotate(-0.012);
    const bannerGrad = ctx.createLinearGradient(-bannerW / 2, 0, bannerW / 2, 0);
    bannerGrad.addColorStop(0, '#E65100');
    bannerGrad.addColorStop(0.5, '#FF981A');
    bannerGrad.addColorStop(1, '#E65100');
    ctx.fillStyle = bannerGrad;
    drawRoundedRect(ctx, -bannerW / 2, -bannerH / 2, bannerW, bannerH, 10);
    ctx.fill();
    ctx.strokeStyle = '#F5C451';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#1A0603';
    ctx.font = `800 ${isStories ? 48 : 42}px "Barlow Condensed", Impact, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(fitText(ctx, headline, bannerW - 50), 0, 2);
    ctx.restore();

    // Events List
    const listTop = bannerY + bannerH + (isStories ? 64 : 42);
    const footerReserve = isStories ? 185 : 145;
    const availH = H - listTop - footerReserve;

    if (events.length === 0) {
      ctx.fillStyle = 'rgba(250, 240, 225, 0.72)';
      ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Em breve, novidades da Arcádia por aqui!', W / 2, listTop + availH * 0.45);
    } else {
      const gap = isStories ? 22 : 16;
      const maxRowH = isStories ? 132 : 108;
      const rowH = Math.min(maxRowH, Math.floor((availH - gap * (events.length - 1)) / events.length));
      const rowW = 920;
      const rowX = (W - rowW) / 2;

      events.forEach((ev, idx) => {
        const y = listTop + idx * (rowH + gap);
        const cat = CATEGORIES[ev.category] || CATEGORIES.diretoria;

        // Card container (slightly translucent so centered 40% mascot shows through)
        ctx.save();
        ctx.fillStyle = 'rgba(22, 7, 5, 0.78)';
        drawRoundedRect(ctx, rowX, y, rowW, rowH, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 196, 81, 0.34)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Category strip left
        ctx.fillStyle = cat.color;
        drawRoundedRect(ctx, rowX, y, 12, rowH, 6);
        ctx.fill();

        // Date badge
        const badgeW = 136;
        const badgeX = rowX + 26;
        const badgeY = y + 12;
        const badgeH = rowH - 24;
        ctx.fillStyle = 'rgba(245, 124, 0, 0.18)';
        drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 124, 0, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const dt = parseLocalDate(ev.startDate);
        const dayStr = String(dt.getDate()).padStart(2, '0');
        const monStr = MONTHS_SHORT[dt.getMonth()];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FAF0E1';
        ctx.font = `800 ${Math.min(46, Math.floor(badgeH * 0.54))}px "Barlow Condensed", Impact, sans-serif`;
        ctx.fillText(dayStr, badgeX + badgeW / 2, badgeY + badgeH * 0.40);
        ctx.fillStyle = '#F5C451';
        ctx.font = `700 ${Math.min(22, Math.floor(badgeH * 0.26))}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(monStr, badgeX + badgeW / 2, badgeY + badgeH * 0.76);

        // Text column with Apple iOS 18 emojis
        const textX = badgeX + badgeW + 24;
        const textMaxW = rowW - (textX - rowX) - 24;
        const titleFontSize = Math.min(36, Math.floor(rowH * 0.34));
        ctx.fillStyle = '#FAF0E1';
        ctx.font = `800 ${titleFontSize}px "Barlow Condensed", Impact, sans-serif`;
        drawInlineSegments(ctx, [
          { type: 'emoji', emoji: cat.icon, img: emojiMap[cat.icon] },
          { type: 'text', text: `  ${ev.title.toUpperCase()}` }
        ], textX, y + rowH * 0.37, titleFontSize + 2, 'left', textMaxW);

        const metaSegs = [];
        const pushSep = () => {
          if (metaSegs.length) metaSegs.push({ type: 'text', text: '  •  ' });
        };
        if (ev.endDate && ev.endDate > ev.startDate) {
          metaSegs.push({ type: 'text', text: `Até ${formatDateShortBR(ev.endDate)}` });
        }
        if (ev.startTime) {
          pushSep();
          metaSegs.push({ type: 'emoji', emoji: '🕒', img: emojiMap['🕒'] });
          metaSegs.push({ type: 'text', text: ` ${ev.startTime}${ev.endTime ? '–' + ev.endTime : ''}` });
        }
        if (ev.location) {
          pushSep();
          metaSegs.push({ type: 'emoji', emoji: '📍', img: emojiMap['📍'] });
          metaSegs.push({ type: 'text', text: ` ${ev.location}` });
        }
        if (!metaSegs.length) {
          metaSegs.push({ type: 'text', text: cat.label });
        }

        const metaFontSize = Math.min(23, Math.floor(rowH * 0.22));
        ctx.fillStyle = '#E6D2BC';
        ctx.font = `600 ${metaFontSize}px "Plus Jakarta Sans", sans-serif`;
        drawInlineSegments(ctx, metaSegs, textX, y + rowH * 0.71, metaFontSize + 3, 'left', textMaxW);

        ctx.restore();
      });
    }

    // Footer
    const footY = H - borderH - (isStories ? 76 : 56);
    const footSize = isStories ? 38 : 32;
    ctx.fillStyle = '#F57C00';
    ctx.font = `800 ${footSize}px "Barlow Condensed", Impact, sans-serif`;
    drawInlineSegments(ctx, [
      { type: 'emoji', emoji: '🔥', img: emojiMap['🔥'] },
      { type: 'text', text: '  A.A.A. ARCÁDIA  •  @AAA.ARCADIA  ' },
      { type: 'emoji', emoji: '🔥', img: emojiMap['🔥'] }
    ], W / 2, footY - 12, footSize, 'center');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(250, 240, 225, 0.8)';
    ctx.font = `600 ${isStories ? 22 : 19}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('@caoaupe  •  @caabupe  •  Gestão Chapa Olimpo', W / 2, footY + 24);
  }

  function downloadInstagramPNG() {
    const canvas = document.getElementById('ig-canvas');
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      const slugMonth = MONTHS_PT[state.month].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const suffix = state.ig.format === 'stories' ? 'stories' : 'feed';
      if (state.ig.scope === 'week') {
        const { start } = getWeekBounds(state.ig.weekRefDate || getDefaultIgWeekRef());
        a.download = `cronograma-arcadia-semanal-${start}-${suffix}.png`;
      } else {
        a.download = `cronograma-arcadia-${slugMonth}-${state.year}-${suffix}.png`;
      }
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      showToast(isIOS
        ? 'Arte gerada! No iPhone, se abrir em nova aba, segure na imagem para salvar em Fotos.'
        : 'Arte PNG baixada com sucesso!');
    } catch (err) {
      console.error(err);
      showToast('Erro ao exportar PNG. Tente abrir pelo atalho local.');
    }
  }

  // ========================================================================
  // EVENT WIRING
  // ========================================================================
  function bindEvents() {
    // New Event
    document.getElementById('btn-new-event').addEventListener('click', () => {
      const d = `${state.year}-${String(state.month + 1).padStart(2, '0')}-15`;
      openEventModal({ startDate: d }, false);
    });

    // Instagram Card modal
    document.getElementById('btn-open-ig').addEventListener('click', () => {
      const headlineInput = document.getElementById('ig-headline-input');
      state.ig.customHeadline = '';
      state.ig.weekRefDate = getDefaultIgWeekRef();
      headlineInput.value = '';
      updateIgControlsUI();
      document.getElementById('ig-modal').hidden = false;
      renderInstagramCard();
    });

    document.querySelectorAll('#ig-format-control .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ig-format-control .seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.ig.format = btn.dataset.format;
        renderInstagramCard();
      });
    });

    document.querySelectorAll('#ig-scope-control .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ig-scope-control .seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.ig.scope = btn.dataset.scope;
        if (state.ig.scope === 'week' && !state.ig.weekRefDate) {
          state.ig.weekRefDate = getDefaultIgWeekRef();
        }
        updateIgControlsUI();
        renderInstagramCard();
      });
    });

    const igWeekPrev = document.getElementById('btn-ig-week-prev');
    if (igWeekPrev) {
      igWeekPrev.addEventListener('click', () => {
        state.ig.weekRefDate = addDays(state.ig.weekRefDate || getDefaultIgWeekRef(), -7);
        updateIgControlsUI();
        renderInstagramCard();
      });
    }

    const igWeekNext = document.getElementById('btn-ig-week-next');
    if (igWeekNext) {
      igWeekNext.addEventListener('click', () => {
        state.ig.weekRefDate = addDays(state.ig.weekRefDate || getDefaultIgWeekRef(), 7);
        updateIgControlsUI();
        renderInstagramCard();
      });
    }

    document.getElementById('ig-headline-input').addEventListener('input', (e) => {
      state.ig.customHeadline = e.target.value;
      renderInstagramCard();
    });

    document.getElementById('ig-only-active').addEventListener('change', (e) => {
      state.ig.onlyActive = e.target.checked;
      renderInstagramCard();
    });

    document.getElementById('btn-download-ig').addEventListener('click', downloadInstagramPNG);

    document.getElementById('btn-copy-whatsapp').addEventListener('click', copyWhatsAppSummary);

    // Export dropdown
    const dropdown = document.getElementById('export-dropdown');
    const menuBtn = document.getElementById('btn-export-menu');
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdown.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#export-dropdown')) {
        dropdown.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    dropdown.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', () => {
        dropdown.classList.remove('open');
        if (!isCurrentUserAdmin()) {
          showToast('Acesso permitido apenas para administradores (Presidente / Vice-presidente).');
          return;
        }
        const action = item.dataset.action;
        if (action === 'export-ics') {
          exportICS(state.events, `calendario-arcadia-${state.year}.ics`);
        } else if (action === 'export-json') {
          exportJSON();
        } else if (action === 'import-json') {
          document.getElementById('json-import-input').click();
        } else if (action === 'print-cal') {
          window.print();
        } else if (action === 'load-seed') {
          if (confirm('Adicionar os eventos sugeridos da A.A.A. Arcádia para 2027? (Eventos existentes com o mesmo ID não serão duplicados.)')) {
            const existing = new Set(state.events.map(e => e.id));
            const toAdd = [];
            buildSeedEvents2027().forEach(ev => {
              if (!existing.has(ev.id)) {
                state.events.push(ev);
                toAdd.push(ev);
              }
            });
            state.year = 2027;
            state.month = 0;
            saveState();
            cloudSaveEvents(toAdd);
            render();
            showToast(toAdd.length ? `${toAdd.length} sugestão(ões) de 2027 carregada(s)!` : 'Todas as sugestões de 2027 já estão no calendário.');
          }
        } else if (action === 'clear-all') {
          if (confirm('Tem certeza que deseja apagar TODOS os eventos do calendário? Recomendamos exportar um backup JSON antes.')) {
            const ids = state.events.map(e => e.id);
            state.events = [];
            saveState();
            if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected() && ids.length) {
              window.ArcadiaCloud.clearAllEvents(ids).catch(console.error);
            }
            render();
            showToast('Calendário limpo.');
          }
        }
      });
    });

    document.getElementById('json-import-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) importJSONFile(file);
      e.target.value = '';
    });

    // Theme toggle
    document.getElementById('btn-toggle-theme').addEventListener('click', toggleTheme);

    // Navigation
    document.getElementById('btn-prev').addEventListener('click', () => {
      if (state.view === 'month') {
        state.month--;
        if (state.month < 0) {
          state.month = 11;
          state.year--;
        }
      } else {
        state.year--;
      }
      render();
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      if (state.view === 'month') {
        state.month++;
        if (state.month > 11) {
          state.month = 0;
          state.year++;
        }
      } else {
        state.year++;
      }
      render();
    });

    document.getElementById('year-select').addEventListener('change', (e) => {
      state.year = Number(e.target.value);
      render();
    });

    document.getElementById('btn-jump-sem1').addEventListener('click', () => {
      state.month = 0;
      render();
    });

    document.getElementById('btn-jump-sem2').addEventListener('click', () => {
      state.month = 6;
      render();
    });

    document.getElementById('btn-jump-start').addEventListener('click', () => {
      const t = new Date();
      if (t.getFullYear() >= 2027) {
        state.year = t.getFullYear();
        state.month = t.getMonth();
      } else {
        state.year = 2027;
        state.month = 0;
      }
      render();
    });

    // View tabs
    document.querySelectorAll('.view-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const nextView = tab.dataset.view;
        if (nextView !== 'agenda' && state.tempDirectorateFilter) {
          state.filters.directorate = '';
          state.tempDirectorateFilter = false;
          const dr = document.getElementById('filter-directorate');
          if (dr) dr.value = '';
        }
        state.view = nextView;
        render();
      });
    });

    // Filters
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', () => {
      state.filters.search = searchInput.value;
      render();
    });

    document.getElementById('btn-clear-search').addEventListener('click', () => {
      searchInput.value = '';
      state.filters.search = '';
      render();
    });

    document.getElementById('filter-status').addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      render();
    });

    document.getElementById('filter-directorate').addEventListener('change', (e) => {
      state.filters.directorate = e.target.value;
      state.tempDirectorateFilter = false;
      render();
    });

    document.getElementById('filter-priority').addEventListener('change', (e) => {
      state.filters.priority = e.target.value;
      render();
    });

    document.getElementById('btn-reset-filters').addEventListener('click', () => clearAllFilters());

    // Category chips delegation
    document.getElementById('category-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.cat-chip');
      if (!chip) return;
      const cat = chip.dataset.cat;
      state.filters.category = (state.filters.category === cat) ? '' : cat;
      render();
    });

    // Modal controls
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          if (backdrop.id === 'cloud-modal' && document.body.classList.contains('auth-locked')) return;
          backdrop.hidden = true;
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not([hidden])').forEach(m => {
          if (m.id === 'cloud-modal' && document.body.classList.contains('auth-locked')) return;
          m.hidden = true;
        });
      }
    });

    document.getElementById('event-form').addEventListener('submit', handleEventFormSubmit);
    document.getElementById('btn-delete-event').addEventListener('click', deleteCurrentEvent);
    document.getElementById('btn-duplicate-event').addEventListener('click', duplicateCurrentEvent);
    document.getElementById('btn-export-single-ics').addEventListener('click', () => {
      const id = document.getElementById('ev-id').value;
      const ev = state.events.find(item => item.id === id);
      if (ev) exportICS([ev], `arcadia-${ev.startDate}.ics`);
    });

    document.getElementById('btn-add-checklist').addEventListener('click', addChecklistItemFromInput);
    document.getElementById('checklist-new-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addChecklistItemFromInput();
      }
    });
  }

  // ========================================================================
  // CLOUD SYNC UI (FIREBASE AUTH & EQUIPE CHAPA OLIMPO)
  // ========================================================================
  let cloudAutoPrompted = false;
  let prevCloudStatus = null;

  function isCloudGateRequired() {
    return Boolean(
      window.ARCADIA_FIREBASE_CONFIG &&
      window.ARCADIA_FIREBASE_CONFIG.projectId &&
      location.protocol !== 'file:'
    );
  }

  function isCurrentUserAdmin() {
    if (window.ArcadiaCloud && window.ArcadiaCloud.isConnected()) {
      const snap = window.ArcadiaCloud.getSnapshotState();
      return Boolean(snap.member && snap.member.role === 'admin');
    }
    return !isCloudGateRequired();
  }

  function syncAdminControlsVisibility() {
    const isAdmin = isCurrentUserAdmin();
    const exportDd = document.getElementById('export-dropdown');
    if (exportDd) exportDd.hidden = !isAdmin;
    const uploadBtn = document.getElementById('btn-cloud-upload-local');
    if (uploadBtn) uploadBtn.hidden = !isAdmin;
    const adminActions = document.getElementById('cloud-admin-actions');
    if (adminActions) adminActions.hidden = !isAdmin;
    const addMemberForm = document.getElementById('cloud-add-member-form');
    if (addMemberForm) addMemberForm.hidden = !isAdmin;
  }

  function applyAuthLock(locked) {
    document.body.classList.toggle('auth-locked', locked);
    const closeBtn = document.getElementById('cloud-modal-close');
    if (closeBtn) closeBtn.hidden = locked;
    if (locked) {
      const modal = document.getElementById('cloud-modal');
      if (modal) modal.hidden = false;
    }
  }

  function updateCloudUI(snap) {
    if (!snap) return;
    const gateRequired = isCloudGateRequired();
    const btn = document.getElementById('btn-cloud-sync');
    const dot = document.getElementById('cloud-dot');
    const label = document.getElementById('cloud-btn-label');

    if (btn && dot && label) {
      btn.classList.remove('is-online', 'is-auth');
      dot.classList.remove('offline', 'auth', 'online');
      if (snap.status === 'connected') {
        btn.classList.add('is-online');
        dot.classList.add('online');
        const shortName = (snap.member && snap.member.name) ? snap.member.name.split(' ')[0] : 'Nuvem';
        label.textContent = `Tempo Real • ${shortName}`;
      } else if (snap.status === 'signed_out' || snap.status === 'unverified' || snap.status === 'unauthorized') {
        btn.classList.add('is-auth');
        dot.classList.add('auth');
        label.textContent = snap.status === 'signed_out' ? 'Entrar (Nuvem)' : 'Acesso Pendente';
      } else if (snap.status === 'loading') {
        dot.classList.add('auth');
        label.textContent = 'Conectando...';
      } else {
        dot.classList.add('offline');
        label.textContent = 'Conectar Nuvem';
      }
    }

    const brandPill = document.querySelector('.brand-pill');
    if (brandPill) {
      if (snap.status === 'connected' && snap.member && snap.member.directorate) {
        brandPill.textContent = `CHAPA OLIMPO • ${snap.member.directorate.toUpperCase()}`;
      } else {
        brandPill.textContent = 'CHAPA OLIMPO • GESTÃO';
      }
    }

    // Show matching section inside #cloud-modal
    const secs = {
      setup: document.getElementById('cloud-sec-setup'),
      loading: document.getElementById('cloud-sec-loading'),
      auth: document.getElementById('cloud-sec-auth'),
      unverified: document.getElementById('cloud-sec-unverified'),
      unauthorized: document.getElementById('cloud-sec-unauthorized'),
      connected: document.getElementById('cloud-sec-connected')
    };
    Object.values(secs).forEach(el => { if (el) el.hidden = true; });

    if (snap.status === 'offline' || snap.status === 'error') {
      if (secs.setup) secs.setup.hidden = false;
      const fw = document.getElementById('cloud-file-warning');
      if (fw) fw.hidden = !snap.isFileProtocol;
      const errEl = document.getElementById('cloud-setup-error');
      if (errEl) {
        if (snap.errorMessage) {
          errEl.textContent = snap.errorMessage;
          errEl.hidden = false;
        } else {
          errEl.hidden = true;
        }
      }
    } else if (snap.status === 'loading') {
      if (secs.loading) secs.loading.hidden = false;
    } else if (snap.status === 'signed_out') {
      if (secs.auth) secs.auth.hidden = false;
      const note = document.getElementById('cloud-auth-config-note');
      if (note) {
        note.textContent = `Projeto Firebase: ${snap.projectId} (${snap.configSource === 'file' ? 'firebase-config.js' : 'configuração local'})`;
      }
      if (!cloudAutoPrompted && snap.configSource === 'file') {
        cloudAutoPrompted = true;
        document.getElementById('cloud-modal').hidden = false;
      }
    } else if (snap.status === 'unverified') {
      if (secs.unverified) secs.unverified.hidden = false;
      const em = document.getElementById('cloud-unverified-email');
      if (em) em.textContent = snap.user ? snap.user.email : '';
    } else if (snap.status === 'unauthorized') {
      if (secs.unauthorized) secs.unauthorized.hidden = false;
      const em = document.getElementById('cloud-unauth-email');
      if (em) em.textContent = snap.user ? snap.user.email : '';
    } else if (snap.status === 'connected') {
      if (secs.connected) secs.connected.hidden = false;
      const userLine = document.getElementById('cloud-connected-user');
      if (userLine && snap.member) {
        const roleTxt = snap.member.role === 'admin' ? 'Admin' : 'Diretor(a)';
        userLine.textContent = `${snap.member.name || snap.member.email} • ${snap.member.email} • ${roleTxt} • Projeto: ${snap.projectId}`;
      }
      const clearCfgBtn = document.getElementById('btn-cloud-clear-cfg');
      if (clearCfgBtn) clearCfgBtn.hidden = snap.configSource !== 'local';
      renderTeamList(snap);
    }

    // Full-screen Auth Lock Gate enforcement
    if (gateRequired) {
      if (snap.status === 'connected') {
        applyAuthLock(false);
        if (prevCloudStatus !== 'connected') {
          const modal = document.getElementById('cloud-modal');
          if (modal) modal.hidden = true;
        }
      } else {
        applyAuthLock(true);
        if (state.events.length > 0) {
          state.events = [];
          render();
        }
      }
    }

    const headerLogoutBtn = document.getElementById('btn-header-logout');
    if (headerLogoutBtn) headerLogoutBtn.hidden = snap.status !== 'connected';

    prevCloudStatus = snap.status;
    syncAdminControlsVisibility();
    updateSaveStatus();
  }

  function getInitials(name, email) {
    const base = String(name || email || '?').trim();
    const parts = base.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return base.slice(0, 2).toUpperCase();
  }

  function renderMemberAvatar(photoURL, name, email) {
    const initials = escapeHtml(getInitials(name, email));
    const safePhoto = (typeof photoURL === 'string' && /^https:\/\//i.test(photoURL)) ? photoURL : '';
    if (safePhoto) {
      return `<span class="team-avatar">
        <img class="team-avatar-img" src="${escapeHtml(safePhoto)}" alt="${escapeHtml(name || email)}" referrerpolicy="no-referrer">
        <span class="team-avatar-initials" hidden>${initials}</span>
      </span>`;
    }
    return `<span class="team-avatar"><span class="team-avatar-initials">${initials}</span></span>`;
  }

  function renderTeamList(snap) {
    const listEl = document.getElementById('cloud-team-list');
    const countEl = document.getElementById('cloud-team-count');
    const addForm = document.getElementById('cloud-add-member-form');
    if (!listEl) return;

    const members = snap.members || [];
    const isAdmin = snap.member && snap.member.role === 'admin';
    const myEmail = snap.member ? snap.member.email : '';
    const myAuthEmail = (snap.user && snap.user.email) ? snap.user.email.toLowerCase() : '';
    const myAuthPhoto = (snap.user && snap.user.photoURL) ? snap.user.photoURL : '';

    if (countEl) countEl.textContent = String(members.length);
    if (addForm) addForm.hidden = !isAdmin;

    listEl.innerHTML = members.map(m => {
      const canRemove = isAdmin && m.email !== myEmail;
      const photo = m.photoURL || (m.email === myAuthEmail ? myAuthPhoto : '');
      return `<li class="team-row">
        <div class="team-row-left">
          ${renderMemberAvatar(photo, m.name, m.email)}
          <div class="team-row-info">
            <span class="team-name">${escapeHtml(m.name || m.email)}</span>
            <span class="team-meta">${escapeHtml(m.email)} &bull; ${escapeHtml(m.directorate || 'Geral')}</span>
          </div>
        </div>
        <div class="team-row-actions">
          <span class="role-pill ${m.role === 'admin' ? 'admin' : 'diretor'}">${m.role === 'admin' ? 'Admin' : 'Diretor'}</span>
          ${canRemove ? `<button type="button" class="btn btn-danger btn-sm" data-remove-member="${escapeHtml(m.email)}" title="Remover acesso">Remover</button>` : ''}
        </div>
      </li>`;
    }).join('');

    listEl.querySelectorAll('.team-avatar-img').forEach(img => {
      img.addEventListener('error', () => {
        img.hidden = true;
        const fallback = img.parentElement && img.parentElement.querySelector('.team-avatar-initials');
        if (fallback) fallback.hidden = false;
      });
    });

    listEl.querySelectorAll('[data-remove-member]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const target = btn.dataset.removeMember;
        if (!confirm(`Remover o acesso de ${target} à gestão da Chapa Olimpo?`)) return;
        try {
          await window.ArcadiaCloud.removeBoardMember(target);
          showToast(`Acesso removido para ${target}.`);
        } catch (err) {
          showToast('Erro ao remover: ' + (err.message || err));
        }
      });
    });
  }

  function updateMemberRolePreview() {
    const dirSel = document.getElementById('member-directorate');
    const preview = document.getElementById('member-role-preview');
    if (!dirSel || !preview) return;
    const isAdminCargo = ADMIN_CARGOS.has(dirSel.value);
    preview.innerHTML = isAdminCargo
      ? 'Permissão automática: <strong>Admin</strong> (pode gerenciar equipe)'
      : 'Permissão automática: <strong>Diretor(a)</strong> (edita eventos em tempo real)';
  }

  function bindCloudEvents() {
    const memberDir = document.getElementById('member-directorate');
    if (memberDir) {
      memberDir.innerHTML = DIRECTORATES.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
      memberDir.addEventListener('change', updateMemberRolePreview);
      updateMemberRolePreview();
    }

    const openBtn = document.getElementById('btn-cloud-sync');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        if (window.ArcadiaCloud) updateCloudUI(window.ArcadiaCloud.getSnapshotState());
        document.getElementById('cloud-modal').hidden = false;
      });
    }

    // Save pasted firebaseConfig
    const saveCfgBtn = document.getElementById('btn-cloud-save-config');
    if (saveCfgBtn) {
      saveCfgBtn.addEventListener('click', async () => {
        const raw = document.getElementById('cloud-config-input').value;
        const errEl = document.getElementById('cloud-setup-error');
        errEl.hidden = true;
        try {
          await window.ArcadiaCloud.reconnectWithLocalConfig(raw);
          showToast('Configuração salva! Faça login para sincronizar.');
        } catch (err) {
          errEl.textContent = err.message || 'Configuração inválida.';
          errEl.hidden = false;
        }
      });
    }

    // Google Login
    const googleBtn = document.getElementById('btn-cloud-google');
    if (googleBtn) {
      googleBtn.addEventListener('click', async () => {
        const errEl = document.getElementById('cloud-auth-error');
        const infoEl = document.getElementById('cloud-auth-info');
        errEl.hidden = true;
        infoEl.hidden = true;
        try {
          await window.ArcadiaCloud.signInWithGoogle();
        } catch (err) {
          errEl.textContent = err.message;
          errEl.hidden = false;
        }
      });
    }

    // Email/Password Login
    const loginForm = document.getElementById('cloud-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('cloud-auth-error');
        const infoEl = document.getElementById('cloud-auth-info');
        errEl.hidden = true;
        infoEl.hidden = true;
        try {
          await window.ArcadiaCloud.signInWithEmail(
            document.getElementById('cloud-email').value,
            document.getElementById('cloud-password').value
          );
        } catch (err) {
          errEl.textContent = err.message;
          errEl.hidden = false;
        }
      });
    }

    // Password reset
    const resetPwBtn = document.getElementById('btn-cloud-reset-pw');
    if (resetPwBtn) {
      resetPwBtn.addEventListener('click', async () => {
        const errEl = document.getElementById('cloud-auth-error');
        const infoEl = document.getElementById('cloud-auth-info');
        errEl.hidden = true;
        infoEl.hidden = true;
        try {
          await window.ArcadiaCloud.sendPasswordReset(document.getElementById('cloud-email').value);
          infoEl.textContent = 'Link de redefinição enviado para seu e-mail!';
          infoEl.hidden = false;
        } catch (err) {
          errEl.textContent = err.message;
          errEl.hidden = false;
        }
      });
    }

    // Verification buttons
    const resendBtn = document.getElementById('btn-cloud-resend-verify');
    if (resendBtn) {
      resendBtn.addEventListener('click', async () => {
        const msg = document.getElementById('cloud-unverified-msg');
        try {
          await window.ArcadiaCloud.resendVerificationEmail();
          msg.textContent = 'Novo e-mail de verificação enviado! Confira sua caixa de entrada e spam.';
        } catch (err) {
          msg.textContent = err.message;
        }
      });
    }

    const checkVerifyBtn = document.getElementById('btn-cloud-check-verify');
    if (checkVerifyBtn) {
      checkVerifyBtn.addEventListener('click', () => {
        window.ArcadiaCloud.reloadCurrentUser();
      });
    }

    const retryAuthBtn = document.getElementById('btn-cloud-retry-auth');
    if (retryAuthBtn) {
      retryAuthBtn.addEventListener('click', () => {
        window.ArcadiaCloud.reloadCurrentUser();
      });
    }

    // Sign out buttons
    document.querySelectorAll('[data-cloud-signout]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await window.ArcadiaCloud.signOut();
        showToast('Logoff realizado com sucesso.');
      });
    });

    const headerLogoutBtn = document.getElementById('btn-header-logout');
    if (headerLogoutBtn) {
      headerLogoutBtn.addEventListener('click', async () => {
        if (!confirm('Deseja fazer logoff da sua conta?')) return;
        await window.ArcadiaCloud.signOut();
        showToast('Logoff realizado com sucesso.');
      });
    }

    // Upload local events to Firestore
    const uploadBtn = document.getElementById('btn-cloud-upload-local');
    if (uploadBtn) {
      uploadBtn.addEventListener('click', async () => {
        let toUpload = state.events.slice();
        if (!toUpload.length) {
          try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && Array.isArray(parsed.events) && parsed.events.length) {
                toUpload = parsed.events.map(normalizeEvent);
              }
            }
          } catch (_) {}
        }
        if (!toUpload.length) {
          showToast('Não há eventos locais para enviar.');
          return;
        }
        if (!confirm(`Enviar os ${toUpload.length} evento(s) locais para o banco na nuvem?`)) return;
        try {
          await window.ArcadiaCloud.saveManyEvents(toUpload);
          showToast(`${toUpload.length} evento(s) sincronizado(s) na nuvem!`);
        } catch (err) {
          showToast('Erro ao enviar eventos: ' + (err.message || err));
        }
      });
    }

    // Copy firebase-config.js text
    const copyCfgBtn = document.getElementById('btn-cloud-copy-cfg');
    if (copyCfgBtn) {
      copyCfgBtn.addEventListener('click', () => {
        const text = window.ArcadiaCloud.getFirebaseConfigFileText();
        if (text) copyTextToClipboard(text, 'Conteúdo de firebase-config.js copiado!');
      });
    }

    // Disconnect local config
    const clearCfgBtn = document.getElementById('btn-cloud-clear-cfg');
    if (clearCfgBtn) {
      clearCfgBtn.addEventListener('click', () => {
        if (confirm('Desconectar a configuração do Firebase salva neste navegador?')) {
          window.ArcadiaCloud.clearLocalConfig();
          showToast('Voltou ao modo local neste navegador.');
        }
      });
    }

    // Add board member (admin only)
    const addMemberForm = document.getElementById('cloud-add-member-form');
    if (addMemberForm) {
      addMemberForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const selectedDir = document.getElementById('member-directorate').value;
          await window.ArcadiaCloud.addBoardMember({
            email: document.getElementById('member-email').value,
            name: document.getElementById('member-name').value,
            directorate: selectedDir,
            role: ADMIN_CARGOS.has(selectedDir) ? 'admin' : 'diretor'
          });
          document.getElementById('member-email').value = '';
          document.getElementById('member-name').value = '';
          updateMemberRolePreview();
          showToast('Diretor(a) autorizado(a) na Chapa Olimpo!');
        } catch (err) {
          showToast('Erro ao adicionar membro: ' + (err.message || err));
        }
      });
    }
  }

  // ========================================================================
  // INIT
  // ========================================================================
  function init() {
    if (isCloudGateRequired()) {
      // Locked until authenticated: load only saved theme, keep events empty in DOM
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.theme === 'parchment') state.theme = 'parchment';
        }
      } catch (_) {}
      state.events = [];
      applyAuthLock(true);
    } else {
      loadState();
    }
    applyTheme();
    populateStaticSelects();
    renderQuickTemplates();
    bindEvents();
    bindCloudEvents();
    syncAdminControlsVisibility();
    render();
    updateSaveStatus();

    if (window.ArcadiaCloud) {
      window.ArcadiaCloud.init({
        onStateChange: updateCloudUI,
        onEventsSnapshot: (remoteEvents) => {
          state.events = remoteEvents.map(normalizeEvent);
          saveState();
          render();
          updateSaveStatus();
        },
        onMembersSnapshot: () => {
          updateCloudUI(window.ArcadiaCloud.getSnapshotState());
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
