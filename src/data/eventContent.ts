import type {
  AffiliationFee,
  Competition,
  CompetitionFee,
  CompetitionPrizes,
  EventContent,
  ExtraFieldConfig,
} from '@/domain/types';

/**
 * Canonical BULCATHON 2026 content.
 *
 * This is the single source of event facts for the frontend. Pages, the fee
 * engine and admin screens read from it; nothing else may hardcode prices,
 * prizes or competition details. Source: organizer brief dated 30 Nov 2026.
 *
 * Unconfirmed facts are `null` or flagged `confirmed: false` and are tracked in
 * DECISIONS.md. Do not replace them with guesses.
 */

// ---------------------------------------------------------------------------
// Shared fee and prize tiers (from the brief's fee and prize tables)
// ---------------------------------------------------------------------------

const individualFee = (basis: CompetitionFee['basis']): CompetitionFee => ({
  basis,
  bulc: { amount: 300, social: 'optional_addon', socialCoverage: 'registrant' },
  outsider: { amount: 1000, social: 'included', socialCoverage: 'registrant' },
});

const teamFee = (basis: CompetitionFee['basis']): CompetitionFee => ({
  basis,
  bulc: { amount: 1000, social: 'optional_addon', socialCoverage: 'unresolved_team' },
  outsider: { amount: 2500, social: 'included', socialCoverage: 'unresolved_team' },
});

const munFee: CompetitionFee = {
  basis: 'per_delegate',
  bulc: { amount: 1000, social: 'included', socialCoverage: 'registrant' } satisfies AffiliationFee,
  outsider: { amount: 1500, social: 'included', socialCoverage: 'registrant' },
};

const standardPrizes = (awardedPer: CompetitionPrizes['awardedPer']): CompetitionPrizes => ({
  winner: { label: 'Winner', amount: 5000 },
  runnerUp: { label: 'Runner-up', amount: 3000 },
  additional: [],
  awardedPer,
  opportunityPackage: null,
});

const optionalGamingHandle: ExtraFieldConfig = {
  key: 'gamingHandle',
  label: 'In-game name or handle',
  required: false,
  pendingConfirmation: true,
  helpText: 'Optional. Helps organizers prepare brackets.',
};

const noSections = {
  overview: null,
  format: null,
  judging: null,
  rules: null,
  whatToBring: null,
} as const satisfies Competition['sections'];

const laptopAndCharger = [{ bullets: ['Laptop and charger'] }];

// ---------------------------------------------------------------------------
// Competitions (11)
// ---------------------------------------------------------------------------

const competitions: Competition[] = [
  {
    id: 'cloud-quest',
    slug: 'cloud-quest',
    name: 'Cloud Quest',
    shortName: 'Cloud Quest',
    tagline: null,
    summary: 'A timed, hands-on Google Cloud competition on Google Skills labs.',
    category: 'tech',
    societyId: 'gdgoc-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'cloud',
    entry: { kind: 'individual', label: 'Individual' },
    duration: 'Round 1: 2 hr 15 min · Round 2: 30 min',
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'A timed, hands-on Google Cloud competition on Google Skills labs. Individual entry.',
          ],
        },
      ],
      format: [
        {
          heading: 'Round 1 — Practical',
          paragraphs: ['2 hr 15 min, 100 marks. Labs:'],
          bullets: [
            'Build a Secure Google Cloud Network',
            'Implementing Cloud Load Balancing for Compute Engine',
            'Build a Website on Google Cloud',
          ],
        },
        {
          heading: 'Round 2 — MCQs',
          paragraphs: ['30 min, 30 questions, 30 marks. No negative marking.'],
        },
        {
          heading: 'Submission',
          paragraphs: ['One PDF of timestamped evidence. Submissions close at minute 135.'],
        },
      ],
      judging: [
        {
          paragraphs: [
            'Final score out of 130 (practical 100 + MCQs 30).',
            'Ties are broken on practical marks first, then a short oral verification.',
          ],
        },
      ],
      rules: null,
      whatToBring: [{ bullets: ['Laptop and charger', 'A stable internet connection is needed'] }],
    },
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'data-hackathon',
    slug: 'data-hackathon',
    name: 'Data Hackathon',
    shortName: 'Data Hackathon',
    tagline: null,
    summary: 'An individual data hackathon by GDGoC BULC. Full details coming soon.',
    category: 'tech',
    societyId: 'gdgoc-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'database',
    entry: { kind: 'individual', label: 'Individual' },
    duration: null,
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: noSections,
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'vibe-coding',
    slug: 'vibe-coding',
    name: 'Vibe Coding Web Dev Competition',
    shortName: 'Vibe Coding',
    tagline: 'Think it. Prompt it. Build it.',
    summary: 'Turn an idea into a functional, visually appealing website using AI coding tools.',
    category: 'tech',
    societyId: 'gdgoc-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'sparkles',
    entry: { kind: 'individual', label: 'Individual' },
    duration: '2–3 hours',
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Participants turn an idea into a functional, visually appealing website using AI coding tools. The theme or problem statement is revealed at the start.',
          ],
        },
        {
          heading: 'Tools allowed',
          bullets: ['ChatGPT', 'Claude', 'Gemini', 'Cursor', 'Lovable', 'Bolt', 'Other AI tools'],
        },
      ],
      format: [
        {
          steps: [
            'Challenge reveal',
            'Ideation and planning',
            'AI-assisted development',
            'Final submission',
            'Evaluation and demo',
            'Winner announcement',
          ],
        },
        {
          heading: 'Submission',
          paragraphs: [
            'A functional website, its source code and a live deployment link, followed by a 3–5 minute live demo.',
          ],
        },
      ],
      judging: [
        {
          weights: [
            { label: 'UI/UX and visual design', percent: 25 },
            { label: 'Functionality', percent: 25 },
            { label: 'Creativity and innovation', percent: 20 },
            { label: 'Problem-solving', percent: 15 },
            { label: 'Effective use of AI', percent: 10 },
            { label: 'Presentation', percent: 5 },
          ],
        },
      ],
      rules: [
        {
          bullets: [
            'AI-generated code is encouraged.',
            'Pre-built projects are not allowed.',
            'All work must happen within the allotted time.',
            'Participants must be able to explain their solution.',
          ],
        },
      ],
      whatToBring: laptopAndCharger,
    },
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'ctf',
    slug: 'ctf',
    name: 'Capture the Flag (CTF)',
    shortName: 'CTF',
    tagline: null,
    summary:
      'An individual cybersecurity challenge covering web security, cryptography and forensics.',
    category: 'tech',
    societyId: 'owasp-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'shield',
    entry: { kind: 'individual', label: 'Individual' },
    duration: null,
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: 25, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'An individual cybersecurity challenge covering web security, cryptography and forensics, with a live scoreboard.',
          ],
        },
      ],
      format: null,
      judging: null,
      rules: [
        {
          heading: 'Seats',
          paragraphs: [
            'Limited to 25 seats. A seat is held once your payment is submitted and confirmed after an organizer verifies it.',
          ],
        },
      ],
      whatToBring: [
        {
          bullets: [
            'Laptop and charger',
            'BULC students: student ID card',
            'Students from other universities: CNIC',
          ],
        },
      ],
    },
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'graphic-design',
    slug: 'graphic-design',
    name: 'Graphic Designing Competition',
    shortName: 'Graphic Design',
    tagline: null,
    summary:
      'An individual graphic design competition powered by Canva Student Chapter BULC. Full details coming soon.',
    category: 'creative',
    societyId: 'canva-bulc',
    societyCredit: 'powered',
    groupId: null,
    icon: 'palette',
    entry: { kind: 'individual', label: 'Individual' },
    duration: null,
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: noSections,
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'launchpad-live',
    slug: 'launchpad-live',
    name: 'Launchpad Live: RIZQ Social Startup Challenge',
    shortName: 'Launchpad Live',
    tagline: null,
    summary:
      'Pitch a new startup idea or an existing venture that tackles a real-world problem with social impact.',
    category: 'business',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'rocket',
    entry: { kind: 'team', label: 'Team of 1–4', minMembers: 1, maxMembers: 4, unitNoun: 'team' },
    duration: '5-minute pitch + 3-minute Q&A per team',
    fee: teamFee('per_team'),
    prizes: {
      ...standardPrizes('team'),
      opportunityPackage: {
        title: 'RIZQ opportunity package',
        providedBy: 'rizq-bulc',
        items: [
          'Mentorship from Musa Aamir, Co-founder of RIZQ',
          'Refinement of the winning idea into a practical social business model',
          'Support in pursuing registration with the Yunus Centre global network, subject to eligibility and approval. RIZQ is the only organization in Pakistan affiliated with Yunus Centre, Bangladesh.',
          "A link to the 3 Zero Club, a youth-led initiative based on Professor Muhammad Yunus's vision of zero poverty, zero unemployment and zero net carbon emissions",
          'Continued guidance from RIZQ throughout development',
        ],
        disclaimer:
          'Registration support is subject to eligibility and approval; it is not a guarantee of registration or funding.',
      },
    },
    capacity: { cap: null, unit: 'teams' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Teams pitch new startup ideas or existing ventures that address real-world problems with social impact.',
          ],
        },
      ],
      format: [{ paragraphs: ['A 5-minute pitch followed by 3 minutes of Q&A.'] }],
      judging: [
        {
          bullets: ['Innovation', 'Feasibility', 'Business potential', 'Social impact'],
          paragraphs: ['Judges to be announced.'],
        },
      ],
      rules: null,
      whatToBring: null,
    },
    extraFields: [
      { key: 'teamName', label: 'Team name', required: true, pendingConfirmation: false },
      {
        key: 'startupName',
        label: 'Startup or idea name',
        required: true,
        pendingConfirmation: false,
      },
      {
        key: 'startupDescription',
        label: 'Short description',
        required: true,
        pendingConfirmation: false,
        helpText: 'A few sentences on the problem and your idea.',
      },
    ],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'mun',
    slug: 'mun',
    name: 'One Day MUN Committee (Crisis Committee)',
    shortName: 'MUN',
    tagline: null,
    summary:
      'A single full-day Crisis Committee where delegates represent countries, political figures or stakeholders.',
    category: 'debate',
    societyId: 'debates-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'landmark',
    entry: { kind: 'individual', label: 'Individual delegate' },
    duration: 'Full day',
    fee: munFee,
    prizes: {
      winner: { label: 'Best Delegate', amount: 5000 },
      runnerUp: { label: 'Outstanding Delegate', amount: 3000 },
      additional: [{ label: 'Honourable Mentions', amount: null, note: 'Certificates' }],
      awardedPer: 'participant',
      opportunityPackage: null,
    },
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'A single Crisis Committee with evolving scenarios. Delegates represent countries, political figures or stakeholders.',
            'Runs as a full-day committee, led by a Dais and a Crisis Directorate.',
          ],
        },
      ],
      format: [
        {
          steps: [
            'Opening briefing',
            'General debate',
            'Moderated and unmoderated caucuses',
            'Crisis updates',
            'Directives',
            'Final proceedings',
          ],
        },
      ],
      judging: null,
      rules: null,
      whatToBring: null,
    },
    extraFields: [
      {
        key: 'munExperience',
        label: 'Prior MUN experience',
        required: false,
        pendingConfirmation: true,
        helpText: 'Optional until confirmed by Debates Society BULC.',
      },
      {
        key: 'munPortfolioPreference',
        label: 'Portfolio preference',
        required: false,
        pendingConfirmation: true,
        helpText: 'Optional until confirmed by Debates Society BULC.',
      },
    ],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'chess',
    slug: 'chess',
    name: 'Gaming Arena: Chess',
    shortName: 'Chess',
    tagline: null,
    summary: 'A rapid chess tournament. Individual entry.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'crown',
    entry: { kind: 'individual', label: 'Individual' },
    duration: null,
    fee: individualFee('per_person_per_game'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: { ...noSections, format: [{ paragraphs: ['Rapid tournament.'] }] },
    extraFields: [optionalGamingHandle],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'tekken',
    slug: 'tekken',
    name: 'Gaming Arena: Tekken',
    shortName: 'Tekken',
    tagline: null,
    summary: 'A 1v1 knockout Tekken tournament. Individual entry.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'swords',
    entry: { kind: 'individual', label: 'Individual' },
    duration: null,
    fee: individualFee('per_person_per_game'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: { ...noSections, format: [{ paragraphs: ['1v1 knockout.'] }] },
    extraFields: [optionalGamingHandle],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'fifa',
    slug: 'fifa',
    name: 'Gaming Arena: FIFA / EA Sports FC',
    shortName: 'FIFA / EA FC',
    tagline: null,
    summary: 'A 1v1 knockout FIFA / EA Sports FC tournament. Individual entry.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'trophy',
    entry: { kind: 'individual', label: 'Individual' },
    duration: null,
    fee: individualFee('per_person_per_game'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: { ...noSections, format: [{ paragraphs: ['1v1 knockout.'] }] },
    extraFields: [optionalGamingHandle],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'pubg-mobile',
    slug: 'pubg-mobile',
    name: 'Gaming Arena: PUBG Mobile',
    shortName: 'PUBG Mobile',
    tagline: null,
    summary: 'Squads of four compete over multiple matches on placement points and eliminations.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'crosshair',
    entry: {
      kind: 'team',
      label: 'Squad of exactly 4',
      minMembers: 4,
      maxMembers: 4,
      unitNoun: 'squad',
    },
    duration: null,
    fee: teamFee('per_squad'),
    prizes: standardPrizes('squad'),
    capacity: { cap: null, unit: 'teams' },
    sections: {
      ...noSections,
      format: [
        {
          paragraphs: [
            'Squads of exactly four play multiple matches, scored on placement points and eliminations.',
          ],
        },
      ],
    },
    extraFields: [
      { key: 'teamName', label: 'Squad name', required: true, pendingConfirmation: false },
      {
        key: 'inGameId',
        label: 'In-game name / ID',
        required: true,
        pendingConfirmation: false,
      },
    ],
    registrationOpen: true,
    visible: true,
  },
];

// ---------------------------------------------------------------------------
// Full dataset
// ---------------------------------------------------------------------------

export const eventContent: EventContent = {
  schemaVersion: 1,
  event: {
    name: 'BULCATHON',
    edition: 2026,
    slogan: 'THINK. BUILD. LEAD.',
    date: {
      proposedDate: '2026-12-17',
      confirmed: false,
      startsAt: null,
      endsAt: null,
      timeZone: 'Asia/Karachi',
      unconfirmedLabel: 'Date to be announced',
    },
    venue: {
      name: 'Bahria University Lahore Campus',
      shortName: 'BULC',
      city: 'Lahore',
    },
    organizerId: 'gdgoc-bulc',
    eligibility: 'Open to BULC students and students from other universities.',
    format:
      'A one-day event. Competitions run in parallel within a window of up to 5 hours; the MUN runs all day.',
    contact: { email: null, whatsapp: null, instagram: null },
  },
  societies: [
    {
      id: 'gdgoc-bulc',
      name: 'Google Developer Group on Campus BULC',
      shortName: 'GDGoC BULC',
      role: 'organizer',
      description: null,
      logo: null,
      links: [],
      activitySummary: 'Organizer of BULCATHON 2026',
    },
    {
      id: 'debates-bulc',
      name: 'Debates Society BULC',
      shortName: 'Debates Society',
      role: 'collaborator',
      description: null,
      logo: null,
      links: [],
      activitySummary: 'Runs the One Day MUN Committee',
    },
    {
      id: 'rizq-bulc',
      name: 'RIZQ BULC Chapter',
      shortName: 'RIZQ BULC',
      role: 'collaborator',
      description: null,
      logo: null,
      links: [],
      activitySummary: 'Runs Launchpad Live and the Gaming Arena',
    },
    {
      id: 'owasp-bulc',
      name: 'OWASP BULC Chapter',
      shortName: 'OWASP BULC',
      role: 'collaborator',
      description: null,
      logo: null,
      links: [],
      activitySummary: 'Runs Capture the Flag',
    },
    {
      id: 'canva-bulc',
      name: 'Canva Student Chapter BULC',
      shortName: 'Canva BULC',
      role: 'collaborator',
      description: null,
      logo: null,
      links: [],
      activitySummary: 'Powers the Graphic Designing Competition',
    },
  ],
  competitions,
  sessions: [
    {
      id: 'professors-panel',
      slug: 'professors-panel',
      title: "The Professors' Panel",
      societyId: 'gdgoc-bulc',
      summary: 'Senior faculty from national and international universities talk about studies.',
      description: [
        'Senior faculty from national and international universities talk about studies.',
      ],
      icon: 'graduation-cap',
      freeEntry: true,
      registrationRequired: false,
      speakers: [],
      speakersConfirmed: false,
      visible: true,
    },
    {
      id: 'tedtalk',
      slug: 'tedtalk',
      title: 'TEDTalk Session',
      societyId: 'gdgoc-bulc',
      summary: 'A free-entry talk session hosted by GDGoC BULC.',
      description: ['A free-entry talk session hosted by GDGoC BULC. Details to be announced.'],
      icon: 'mic',
      freeEntry: true,
      registrationRequired: false,
      speakers: [],
      speakersConfirmed: false,
      visible: true,
    },
  ],
  community: [
    {
      id: 'rizq-little-stars',
      title: 'RIZQ Little Stars',
      societyId: 'rizq-bulc',
      summary:
        'About 20–25 children from a local child welfare organization visit the campus for a day of community engagement.',
      activities: [
        'Ice-breakers',
        'Games',
        'Educational and recreational activities',
        'Goodie bags',
      ],
      confirmed: false,
      visible: false,
      publicRegistration: false,
    },
  ],
  socialTicket: {
    standalone: { bulc: 500, outsider: 1000 },
    bulcAddOn: 500,
    description: 'Entry to the BULCATHON social.',
    inclusions: null,
  },
  clashGroups: [
    {
      id: 'parallel-window',
      label: 'Parallel competition window',
      description:
        'Competitions run in parallel, so one person can take part in only one of them. Applies to all paid competitions until the run-of-show is confirmed.',
      competitionIds: competitions.map((competition) => competition.id),
      confirmed: false,
    },
  ],
  registration: {
    globalOpen: true,
    deadline: null,
    liveRegistrationEnabled: false,
    configVersion: 1,
  },
  payment: {
    methods: [],
    evidence: {
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      maxFileBytes: 5 * 1024 * 1024,
    },
    refundPolicy: null,
  },
  faqs: [
    {
      id: 'eligibility',
      question: 'Who can take part?',
      answer: ['BULCATHON 2026 is open to BULC students and to students from other universities.'],
    },
    {
      id: 'multiple-competitions',
      question: 'Can I enter more than one competition?',
      answer: [
        'Not if they run at the same time. Competitions run in parallel within a window of up to 5 hours, and the MUN runs all day, so each person can take part in one competition.',
        'Each registration covers one competition. A second registration with the same email or phone number for a clashing competition is blocked. This may change once the final schedule is confirmed.',
      ],
    },
    {
      id: 'social-ticket',
      question: "What's included in the social ticket?",
      answer: [
        'Students from other universities get a social ticket with every paid competition registration. BULC students can add one for {{social.bulcAddOn}}; MUN delegates already have it included in their fee.',
        'If you only want to attend the social, a standalone ticket costs {{social.standalone.bulc}} for BULC students and {{social.standalone.outsider}} for students from other universities.',
        'Details of the social programme will be announced.',
      ],
    },
    {
      id: 'what-to-bring',
      question: 'What should I bring?',
      answer: [
        'It depends on the competition. Each competition page has a "What to bring" section — for example, most technical competitions need a laptop and charger.',
      ],
      link: { label: 'Browse competitions', to: '/competitions' },
    },
    {
      id: 'payment-verification',
      question: 'How is my payment verified?',
      answer: [
        'When you register you submit your transaction ID and a screenshot of your payment. Your registration starts as Pending verification.',
        'An organizer then checks the payment and changes your status to Confirmed. Payment details will be published when registration opens.',
      ],
    },
    {
      id: 'refunds',
      question: 'What is the refund policy?',
      answer: ['{{payment.refundPolicy}}'],
    },
    {
      id: 'free-sessions',
      question: 'Do I need to pay for the sessions?',
      answer: [
        "No. The Professors' Panel and the TEDTalk Session are free entry. Speakers will be announced.",
      ],
      link: { label: 'View sessions', to: '/sessions' },
    },
  ],
};
