export interface ProjectItem {
  id: string;
  title: string;
  placeholderTag: string;
  category: 'real' | 'exploration';
  categoryLabel: string;
  summary: string;
  fullDescription: string;
  deliverables: string[];
  tags: string[];
  image?: string;
  videoUrl?: string;
  visualType?: 'branding' | 'infra' | 'fintech' | 'interactive';
  projectUrlPlaceholder: string;
  clientPlaceholder: string;
  yearPlaceholder: string;
  hidden?: boolean;
}

export interface ShowreelItem {
  id: string;
  title: string;
  tag: string;
  duration: string;
  description: string;
  videoPlaceholder: string;
  posterImage?: string;
  accentHex: string;
  scenes: string[];
  hidden?: boolean;
}

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  description: string;
  deliverables: string[];
  hidden?: boolean;
}

export interface ExpertiseDomain {
  index: string;
  title: string;
  summary: string;
  hidden?: boolean;
}

export interface DebugBug {
  id: number;
  title: string;
  difficulty: 'Facile' | 'Moyen' | 'Difficile' | 'Expert';
  points: number;
  errorBanner: string;
  instruction: string;
  initialCode: string;
  hint: string;
  solutionPreview: string;
  validate: (code: string) => boolean;
}

export interface TimelineItem {
  id: string;
  period: string;
  title: string;
  organization: string;
  summary: string;
  hidden?: boolean;
}

export interface TestimonialItem {
  id: string;
  author: string;
  roleAndCompany: string;
  projectContext: string;
  quote: string;
  hidden?: boolean;
}

export const PROFILE_CONFIG = {
  firstName: '[PRENOM]',
  lastName: '[NOM]',
  fullName: '[NOM_COMPLET]',
  nickname: '[SURNOM]',
  roleTitle: 'Ingénieur & Entrepreneur Digital',
  academicSubtitle: 'Ingénieur en Génie Informatique',
  availabilityLabel: 'Disponible pour de nouveaux projets',
  availabilityShort: 'Disponible',
  bio: "Je transforme les idées en expériences digitales — du développement full-stack à l'IA créative, avec l'automatisation et les agents intelligents au cœur de mon travail.",
  portraitImage: '/src/assets/images/hero_engineer_portrait_1796154933252.jpg',
  avatarImage: '/src/assets/images/hero_engineer_portrait_1796154933252.jpg',
  logoImage: '/assets/aistudio/Circuit_sans_hexagone_2x_d4315afc.png',
  portraitPlaceholderLabel: '[PHOTO_PROFIL]',
  cvUrlPlaceholder: '[LIEN_CV_PDF]',
  email: '[EMAIL]',
  phone: '[TELEPHONE]',
  location: '[VILLE_PAYS]',
  targetScore: 1080,
  targetScoreLabel: '[SCORE_CIBLE]',
  socials: {
    github: {
      label: 'GitHub',
      urlPlaceholder: '[LIEN_GITHUB]',
      href: '#contact',
    },
    linkedin: {
      label: 'LinkedIn',
      urlPlaceholder: '[LIEN_LINKEDIN]',
      href: '#contact',
    },
    whatsapp: {
      label: 'WhatsApp',
      urlPlaceholder: '[LIEN_WHATSAPP]',
      href: '#contact',
    },
  },
  booking: {
    calLinkPlaceholder: '[LIEN_CALENDRIER]',
    duration: '30 min par appel',
    platform: 'Google Meet',
    confirmation: 'Confirmation par email',
    commitment: 'Sans engagement',
  },
} as const;

export const TIMELINE_ITEMS: TimelineItem[] = [
  {
    id: 'tl-1',
    period: '[ANNEE_DIPLOME]',
    title: 'Diplôme en Génie Informatique',
    organization: '[UNIVERSITE_OU_ECOLE]',
    summary:
      'Formation d’ingénieur couvrant le génie logiciel, l’architecture systèmes, les bases de données et l’intelligence artificielle.',
  },
  {
    id: 'tl-2',
    period: '[PERIODE_EXP_1]',
    title: 'Ingénieur Full-Stack & Systèmes SaaS / ERP',
    organization: '[ENTREPRISE_OU_PROJETS_1]',
    summary:
      'Conception de plateformes web complètes, tableaux de bord multi-rôles, paiements digitaux et infrastructures DNS/SMTP.',
  },
  {
    id: 'tl-3',
    period: '[PERIODE_EXP_2]',
    title: 'Entrepreneur Digital & Automatisation IA',
    organization: '[STRUCTURE_OU_STUDIO_2]',
    summary:
      'Création de produits numériques, agents intelligents, workflows automatisés et direction artistique en motion design.',
  },
];

export const TESTIMONIALS_LIST: TestimonialItem[] = [
  {
    id: 'test-1',
    author: '[NOM_TEMOIN_1]',
    roleAndCompany: '[POSTE_1] · [ENTREPRISE_1]',
    projectContext: 'Plateforme SaaS / Marketplace',
    quote:
      '[TEMOIGNAGE_1 : Décrivez ici le besoin initial, la qualité d’exécution technique et le résultat concret obtenu après mise en production.]',
  },
  {
    id: 'test-2',
    author: '[NOM_TEMOIN_2]',
    roleAndCompany: '[POSTE_2] · [ENTREPRISE_2]',
    projectContext: 'Automatisation & Agents IA',
    quote:
      '[TEMOIGNAGE_2 : Mentionnez le gain de temps, la fiabilité des workflows automatisés et la clarté de la communication tout au long du projet.]',
  },
  {
    id: 'test-3',
    author: '[NOM_TEMOIN_3]',
    roleAndCompany: '[POSTE_3] · [ENTREPRISE_3]',
    projectContext: 'Direction Artistique & Motion',
    quote:
      '[TEMOIGNAGE_3 : Soulignez l’impact visuel des créations animées, le respect des délais et l’autonomie sur l’ensemble de la chaîne.]',
  },
];

export const NAV_LINKS = [
  { href: '#work', label: 'Projets', count: '8' },
  { href: '#showreel', label: 'Démos vidéo' },
  { href: '#services', label: 'Services', count: '8' },
  { href: '#experience', label: 'Expertise', count: '10' },
  { href: '#challenge', label: 'Le défi', highlight: true },
] as const;

export const TECH_STACK_MARQUEE: string[] = [
  'Next.js',
  'React',
  'TypeScript',
  'Node.js',
  'PostgreSQL',
  'Python',
  'Automatisation & Workflows',
  'Agents Intelligents',
  'Apprentissage profond',
  'Vision par ordinateur',
  'SaaS & ERP',
  'Design animé',
  'DNS & SMTP',
];

export const PROJECTS_LIST: ProjectItem[] = [
  {
    id: 'marketplace',
    title: 'Marketplace digitale multi-marchés',
    placeholderTag: '01 · Marketplace',
    category: 'real',
    categoryLabel: 'Projet réel',
    summary:
      'Marketplace multi-marchés connectant acheteurs, vendeurs et prestataires de services : boutiques, abonnements, messagerie et notifications.',
    fullDescription:
      'Architecture complète de place de marché B2C/B2B multi-devises et multilingue avec gestion des boutiques vendeurs, paiements intégrés, abonnements récurrents et messagerie temps réel.',
    deliverables: [
      'Architecture Frontend React / Next.js & API Node.js',
      'Système multi-vendeurs, paniers et commissions',
      'Passerelle de paiement et notifications temps réel',
    ],
    tags: ['Marketplace', 'SaaS', 'Paiements', 'Multilingue'],
    image: '/src/assets/images/project_marketplace_1796154933673.jpg',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Plateforme E-commerce',
    yearPlaceholder: '2025',
  },
  {
    id: 'erp',
    title: 'Système de gestion institutionnelle (ERP)',
    placeholderTag: '02 · ERP Gestion',
    category: 'real',
    categoryLabel: 'Projet réel',
    summary:
      'Un système ERP orienté gestion pour moderniser l’administration et l’organisation des institutions : information centralisée et workflows structurés.',
    fullDescription:
      'Plateforme de pilotage opérationnel centralisant les membres, les ressources financières, la planification des activités et les rôles utilisateurs avec tableaux de bord décisionnels.',
    deliverables: [
      'Modélisation PostgreSQL multi-rôles (RBAC)',
      'Workflows administratifs automatisés et exports',
      'Tableaux de bord de suivi financier et opérationnel',
    ],
    tags: ['ERP', 'Gestion', 'Institutions'],
    image: '/src/assets/images/project_erp_system_1796154933504.jpg',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Système interne',
    yearPlaceholder: '2025',
  },
  {
    id: 'fullstack',
    title: 'Applications Web Full-Stack',
    placeholderTag: '03 · Applications Web',
    category: 'real',
    categoryLabel: 'Projet réel',
    summary:
      'Une collection de produits web : conception, architecture et développement de plateformes digitales — authentification, logique métier et tableaux de bord admin.',
    fullDescription:
      'Conception de bout en bout de plusieurs applications SaaS et outils internes sur mesure : authentification sécurisée, API REST/GraphQL, gestion des permissions et interfaces réactives.',
    deliverables: [
      'Authentification sécurisée & gestion de sessions',
      'Interfaces admin haute densité et responsive',
      'Déploiement continu et observabilité applicative',
    ],
    tags: ['Frontend', 'Backend', 'Base de données', 'Tableaux de bord'],
    image: '/src/assets/images/project_fullstack_apps_1796154934821.jpg',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Suite SaaS',
    yearPlaceholder: '2024',
  },
  {
    id: 'interactive',
    title: 'Plateformes interactives & mise en relation',
    placeholderTag: '04 · Plateformes UX',
    category: 'exploration',
    categoryLabel: 'Exploration',
    summary:
      'Conception d’expériences communautaires et de mise en relation interactives : profils vérifiés, engagement utilisateur, support multilingue et interface moderne.',
    fullDescription:
      'Prototype produit centré sur l’expérience utilisateur : intégration fluide, filtrage par affinités, messagerie instantanée et traduction dynamique des échanges.',
    deliverables: [
      'Design system interactif orienté mobile & desktop',
      'Système de profils, filtres et interactions temps réel',
      'Support multilingue et modération automatisée',
    ],
    tags: ['Interactif', 'UX', 'Multilingue'],
    visualType: 'interactive',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Concept produit',
    yearPlaceholder: '2024',
  },
  {
    id: 'motion-ai',
    title: 'Motion Design & Vidéo IA',
    placeholderTag: '05 · Motion & Vidéo IA',
    category: 'exploration',
    categoryLabel: 'Motion Design',
    summary:
      'À l’intersection de l’innovation, de l’animation et de la création : narration visuelle percutante, vidéos promotionnelles et direction artistique assistée par IA.',
    fullDescription:
      'Pipeline créatif combinant outils de génération vidéo/image par IA, montage rythmique, sound design et typographie animée pour des lancements produits.',
    deliverables: [
      'Direction artistique et storyboards animés',
      'Spots publicitaires et teasers produits',
      'Workflows génératifs hybrides IA + post-production',
    ],
    tags: ['IA générative', 'Animation', 'Motion Design'],
    image: '/src/assets/images/project_ai_motion_1796154934032.jpg',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Studio & Campagnes',
    yearPlaceholder: '2025',
  },
  {
    id: 'branding',
    title: 'Branding & Identité Visuelle',
    placeholderTag: '06 · Identité Visuelle',
    category: 'exploration',
    categoryLabel: 'Exploration',
    summary:
      'Création d’identités visuelles et de supports de communication : logos, chartes graphiques, affiches publicitaires et visuels marketing digitaux.',
    fullDescription:
      'Développement complet de systèmes d’identité de marque cohérents sur le web et l’imprimé : logotypes vectoriels, palettes contrastées, typographies éditoriales et kits réseaux sociaux.',
    deliverables: [
      'Logotype vectoriel et déclinaisons monochromes',
      'Charte graphique et guidelines typographiques',
      'Affiches publicitaires et kits marketing digitaux',
    ],
    tags: ['Logo', 'Identité', 'Communication'],
    visualType: 'branding',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Direction artistique',
    yearPlaceholder: '2024',
  },
  {
    id: 'infra',
    title: 'Infrastructure Web & Systèmes d’emails',
    placeholderTag: '07 · Infra & DNS',
    category: 'exploration',
    categoryLabel: 'Exploration',
    summary:
      'Configuration et gestion d’environnements digitaux professionnels : noms de domaine, hébergement cloud, DNS, SMTP et délivrabilité transactionnelle.',
    fullDescription:
      'Mise en place d’infrastructures web fiables avec durcissement DNS (SPF, DKIM, DMARC), routage SMTP transactionnel, certificats SSL et monitoring de disponibilité.',
    deliverables: [
      'Configuration DNS complète (SPF, DKIM, DMARC)',
      'Intégration SMTP transactionnel haute délivrabilité',
      'Hébergement, reverse proxy et automatisation SSL',
    ],
    tags: ['DNS', 'SMTP', 'Délivrabilité', 'Hébergement'],
    visualType: 'infra',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Architecture Cloud',
    yearPlaceholder: '2024',
  },
  {
    id: 'fintech',
    title: 'Fintech & Paiements Digitaux',
    placeholderTag: '08 · Fintech',
    category: 'exploration',
    categoryLabel: 'Exploration',
    summary:
      'Recherche et conception autour des services financiers digitaux internationaux : passerelles de paiement, Mobile Money et solutions bancaires digitales.',
    fullDescription:
      'Étude technique et intégration de flux de paiement multi-opérateurs : réconciliation de webhooks, gestion de portefeuilles, conformité et parcours de paiement sans friction.',
    deliverables: [
      'Intégration API cartes bancaires et Mobile Money',
      'Orchestration de webhooks et journaux d’audit',
      'Interfaces de checkout optimisées pour la conversion',
    ],
    tags: ['Paiements', 'Mobile Money', 'Fintech'],
    visualType: 'fintech',
    projectUrlPlaceholder: 'https://...',
    clientPlaceholder: 'Passerelles & API',
    yearPlaceholder: '2025',
  },
];

export const SHOWREEL_ITEMS: ShowreelItem[] = [
  {
    id: 'reel-1',
    title: 'Spot produit SaaS',
    tag: 'Motion Design · Promo',
    duration: '0:42',
    description:
      'Vidéo promotionnelle dynamique présentant une plateforme digitale : interface animée, rythme typographique et appel à l’action.',
    videoPlaceholder: '',
    accentHex: '#f0b90b',
    scenes: [
      '00:00 · Accroche typographique grand format',
      '00:12 · Démonstration UI et flux utilisateur',
      '00:28 · Preuve sociale et écran final CTA',
    ],
  },
  {
    id: 'reel-2',
    title: 'Publicité marque & identité',
    tag: 'Motion Design · Marque',
    duration: '0:35',
    description:
      'Spot de marque en motion design valorisant le savoir-faire, les textures et l’identité visuelle d’une entreprise.',
    videoPlaceholder: '',
    accentHex: '#FFA500',
    scenes: [
      '00:00 · Révélation matière et géométrie',
      '00:14 · Transitions fluides et narration visuelle',
      '00:26 · Signature de marque et slogan',
    ],
  },
  {
    id: 'reel-3',
    title: 'Narration visuelle & IA',
    tag: 'Animation créative',
    duration: '0:50',
    description:
      'Création audiovisuelle assistée par IA mêlant direction artistique contrastée, séquences générées et étalonnage cinéma.',
    videoPlaceholder: '',
    accentHex: '#0000FF',
    scenes: [
      '00:00 · Ouverture atmosphérique à fort contraste',
      '00:18 · Montage rythmé et séquences IA génératives',
      '00:38 · Final immersif et générique',
    ],
  },
];

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: 'srv-1',
    index: '01',
    title: 'Développement Full-Stack',
    description:
      'Conception et construction de plateformes digitales, d’applications web et de systèmes interactifs — en pensant l’expérience frontend autant que la robustesse backend.',
    deliverables: ['React / Next.js', 'Node.js & API REST', 'PostgreSQL & Architecture'],
  },
  {
    id: 'srv-2',
    index: '02',
    title: 'Direction Artistique & Motion Design',
    description:
      'Motion design immersif, visuels animés, vidéos promotionnelles et expériences de narration digitale pour valoriser marques et produits.',
    deliverables: ['Spots publicitaires', 'Narration produit', 'Direction visuelle'],
  },
  {
    id: 'srv-3',
    index: '03',
    title: 'SaaS & Solutions ERP',
    description:
      'Conception et développement de systèmes de gestion, plateformes organisationnelles et outils digitaux qui simplifient les opérations des entreprises et institutions.',
    deliverables: ['Gestion multi-rôles', 'Tableaux de bord', 'Workflows métier'],
  },
  {
    id: 'srv-4',
    index: '04',
    title: 'Marketplaces & E-commerce',
    description:
      'Construction d’expériences commerciales digitales qui connectent vendeurs, clients et prestataires de services sur des plateformes structurées.',
    deliverables: ['Multi-vendeurs', 'Paiements & Mobile Money', 'Messagerie intégrée'],
  },
  {
    id: 'srv-5',
    index: '05',
    title: 'Applications Web Interactives',
    description:
      'Design de plateformes interactives, d’expériences de mise en relation, de communautés en ligne et de produits digitaux centrés utilisateur.',
    deliverables: ['UX sur mesure', 'Temps réel', 'Support multilingue'],
  },
  {
    id: 'srv-6',
    index: '06',
    title: 'IA & Automatisation',
    description:
      'Développement de systèmes intelligents : agents IA, vision par ordinateur, apprentissage profond, expériences multilingues et workflows automatisés — en Python comme en TypeScript.',
    deliverables: ['Agents autonomes', 'Vision par ordinateur', 'Pipelines automatisés'],
  },
  {
    id: 'srv-7',
    index: '07',
    title: 'Branding Digital & Design',
    description:
      'Création d’identités de marque, de logos, de visuels marketing, d’affiches publicitaires et de supports de communication percutants.',
    deliverables: ['Identité visuelle', 'Design System', 'Supports marketing'],
  },
  {
    id: 'srv-8',
    index: '08',
    title: 'Infrastructure Web & Systèmes Digitaux',
    description:
      'Déploiement et sécurisation d’environnements web professionnels : noms de domaine, hébergement, DNS, SMTP et délivrabilité d’emails.',
    deliverables: ['DNS / SPF / DKIM', 'SMTP & Délivrabilité', 'Cloud & SSL'],
  },
];

export const EXPERTISE_DOMAINS: ExpertiseDomain[] = [
  {
    index: '01',
    title: 'Développement Web Full-Stack',
    summary: 'Applications web et plateformes interactives de bout en bout',
  },
  {
    index: '02',
    title: 'Intelligence Artificielle & Automatisation',
    summary: 'Agents IA, vision par ordinateur, deep learning et workflows automatisés',
  },
  {
    index: '03',
    title: 'Design de Produits Digitaux',
    summary: 'Du concept à l’interface : des produits structurés, fonctionnels et engageants',
  },
  {
    index: '04',
    title: 'Motion Design Assisté par IA',
    summary: 'Visuels animés et storytelling vidéo avec des outils d’IA générative',
  },
  {
    index: '05',
    title: 'SaaS & Systèmes de Gestion (ERP)',
    summary: 'Plateformes qui simplifient les opérations des entreprises et institutions',
  },
  {
    index: '06',
    title: 'E-commerce & Marketplaces',
    summary: 'Places de marché structurées connectant vendeurs, clients et services',
  },
  {
    index: '07',
    title: 'Plateformes Interactives & Communautés',
    summary: 'Communautés en ligne et expériences de mise en relation modernes',
  },
  {
    index: '08',
    title: 'Fintech & Paiements Digitaux',
    summary: 'Passerelles de paiement, Mobile Money et solutions bancaires digitales',
  },
  {
    index: '09',
    title: 'Infrastructure Web & Hébergement',
    summary: 'Domaines, hébergement, DNS, emails professionnels et délivrabilité',
  },
  {
    index: '10',
    title: 'Branding & Communication Visuelle',
    summary: 'Identités de marque, logos, affiches et supports de communication',
  },
];

export const DEBUG_BUGS: DebugBug[] = [
  {
    id: 1,
    title: 'Le menu cassé',
    difficulty: 'Facile',
    points: 120,
    errorBanner: 'ErreurÉtat : menuState reste bloqué sur false',
    instruction:
      "Le bouton du menu mobile ne bascule jamais l'état d'ouverture. Corrige le retour de la fonction pour inverser isOpen.",
    initialCode: `function toggleMenu(isOpen) {\n  // Le menu reste toujours fermé !\n  return false;\n}`,
    hint: "Utilise l'opérateur logique d'inversion sur isOpen.",
    solutionPreview: `function toggleMenu(isOpen) {\n  return !isOpen;\n}`,
    validate: (code: string) => /return\s+!isOpen/.test(code),
  },
  {
    id: 2,
    title: 'Le bouton invisible',
    difficulty: 'Facile',
    points: 140,
    errorBanner: 'Avertissement : button.cta est invisible (opacité : 0.04)',
    instruction:
      "Le bouton d'action principal a une opacité quasi nulle et bloque les clics. Rétablis une opacité pleine et réactive les événements souris.",
    initialCode: `const buttonStyle = {\n  display: "flex",\n  opacity: 0.04,\n  pointerEvents: "none"\n};`,
    hint: 'Passe opacity à 1 et pointerEvents à "auto".',
    solutionPreview: `const buttonStyle = {\n  display: "flex",\n  opacity: 1,\n  pointerEvents: "auto"\n};`,
    validate: (code: string) =>
      /opacity:\s*1(\b|[,;\s])/.test(code) && /pointerEvents:\s*["']auto["']/.test(code),
  },
  {
    id: 3,
    title: 'Le texte corrompu',
    difficulty: 'Moyen',
    points: 160,
    errorBanner: 'ErreurEncodage : jeton UTF-8 corrompu détecté',
    instruction:
      "L'encodage UTF-8 du titre a sauté : 'IngÃ©nieur'. Répare la chaîne en français correct sans accent cassé.",
    initialCode: `const title = "IngÃ©nieur Digital";`,
    hint: 'Remplace "IngÃ©nieur" par "Ingénieur".',
    solutionPreview: `const title = "Ingénieur Digital";`,
    validate: (code: string) => /Ingénieur Digital/.test(code),
  },
  {
    id: 4,
    title: 'La console en feu',
    difficulty: 'Moyen',
    points: 180,
    errorBanner: "TypeError : impossible de lire les propriétés de undefined (lecture de 'map')",
    instruction:
      "L'appel à items.map plante quand items est undefined. Sécurise le parcours du tableau avec le chaînage optionnel ou une valeur par défaut.",
    initialCode: `function renderItems(items) {\n  return items.map(function(item) {\n    return item.name;\n  });\n}`,
    hint: 'Utilise items?.map(...) ou (items || []).map(...).',
    solutionPreview: `function renderItems(items) {\n  return (items || []).map(function(item) {\n    return item.name;\n  });\n}`,
    validate: (code: string) =>
      /items\?\.\s*map/.test(code) || /\(\s*items\s*\|\|\s*\[\s*\]\s*\)\.map/.test(code) || /items\s*\?\?\s*\[\s*\]/.test(code),
  },
  {
    id: 5,
    title: 'Le planning en conflit',
    difficulty: 'Difficile',
    points: 220,
    errorBanner: 'ErreurPlanning : des créneaux qui se chevauchent ont été acceptés',
    instruction:
      'Calcule la durée de chevauchement entre slotA et slotB en utilisant Math.min(slotA.end, slotB.end) - Math.max(slotA.start, slotB.start), puis vérifie que Math.sign(...) vaut 1.',
    initialCode: `function hasConflict(slotA, slotB) {\n  const overlap = 0;\n  return Math.sign(overlap) === 1;\n}`,
    hint: 'Remplace 0 par Math.min(slotA.end, slotB.end) - Math.max(slotA.start, slotB.start).',
    solutionPreview: `function hasConflict(slotA, slotB) {\n  const overlap = Math.min(slotA.end, slotB.end) - Math.max(slotA.start, slotB.start);\n  return Math.sign(overlap) === 1;\n}`,
    validate: (code: string) =>
      /Math\.min\(\s*slotA\.end\s*,\s*slotB\.end\s*\)/.test(code) &&
      /Math\.max\(\s*slotA\.start\s*,\s*slotB\.start\s*\)/.test(code),
  },
  {
    id: 6,
    title: "La file d'attente",
    difficulty: 'Expert',
    points: 260,
    errorBanner: 'ErreurConcurrence : les tâches asynchrones se résolvent dans le désordre',
    instruction:
      'Les tâches asynchrones s’exécutent en parallèle au lieu d’être traitées séquentiellement. Utilise async et await avec une boucle for...of.',
    initialCode: `function processQueue(tasks) {\n  tasks.forEach(function(task) {\n    runTask(task);\n  });\n}`,
    hint: 'Déclare async function processQueue(tasks) et utilise for (const task of tasks) { await runTask(task); }.',
    solutionPreview: `async function processQueue(tasks) {\n  for (const task of tasks) {\n    await runTask(task);\n  }\n}`,
    validate: (code: string) =>
      /async\s+function\s+processQueue/.test(code) &&
      /for\s*\([^)]*\bof\b\s+tasks\)/.test(code) &&
      /await\s+runTask\(/.test(code),
  },
];

export const HALL_OF_FAME_ENTRIES = [
  { rank: '01', name: '[NOM_COMPLET]', role: 'Propriétaire · score de référence', score: 1080 },
];
