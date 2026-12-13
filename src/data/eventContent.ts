import { REFUND_POLICY_TEXT } from './legalContent';
import type {
  AffiliationFee,
  LogoAsset,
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
 * prizes or competition details.
 *
 * Source: the organizers' updated brief of 10 Dec 2026, with their 13 review
 * instructions applied where they differ (no public seat counts, Rs 8,000
 * prize pool on cards, no standalone "open to all" promotion, DJ Night as the
 * event social). Unconfirmed facts stay `null` and are tracked in DECISIONS.md.
 * Do not replace them with guesses.
 */

// ---------------------------------------------------------------------------
// Shared fee and prize tiers (from the brief's fee and prize table)
// ---------------------------------------------------------------------------

// `social` is the DJ Night ticket policy (legacy field name, see DjNightContent).
const individualFee = (basis: CompetitionFee['basis']): CompetitionFee => ({
  basis,
  bulc: { amount: 300, social: 'optional_addon', socialCoverage: 'registrant' },
  outsider: { amount: 1000, social: 'included', socialCoverage: 'registrant' },
});

const teamFee = (basis: CompetitionFee['basis']): CompetitionFee => ({
  basis,
  bulc: { amount: 1000, social: 'optional_addon', socialCoverage: 'every_member' },
  outsider: { amount: 2500, social: 'included', socialCoverage: 'every_member' },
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

// ---------------------------------------------------------------------------
// Supplied logos (10 Dec 2026), prepared in public/assets/societies/ without
// recolouring or stretching. The OWASP mark is a clean circular crop of the
// supplied file; the university mark is the supplied 200 px original.
// ---------------------------------------------------------------------------

const logo = (file: string, background: string, size = 480): LogoAsset => ({
  src: `/assets/societies/${file}.webp`,
  width: size,
  height: size,
  background,
});

// ---------------------------------------------------------------------------
// Competitions (11)
// ---------------------------------------------------------------------------

const competitions: Competition[] = [
  // ----------------------------------------------------------------- Tech
  {
    id: 'cloud-quest',
    slug: 'cloud-quest',
    name: 'Cloud Quest',
    shortName: 'Cloud Quest',
    tagline: null,
    summary:
      'A hands-on Google Cloud competition in two rounds: a practical lab challenge and an MCQ assessment.',
    category: 'tech',
    societyId: 'gdgoc-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'cloud',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'An individual, hands-on Google Cloud competition in two rounds: a practical challenge on assigned Google Skills labs (100 marks) and a 30-question MCQ assessment (30 marks). Total: 130 marks.',
          ],
        },
      ],
      rules: [
        {
          paragraphs: [
            'Use only the Google Cloud environment and lab access assigned by the organizers. Practical instructions and access details are given during the competition.',
          ],
        },
        {
          heading: 'Permitted',
          bullets: [
            'Google Cloud Console',
            'The assigned Google Skills lab instructions',
            'Official Google Cloud documentation',
            'The Google Cloud CLI reference',
          ],
          paragraphs: ['AI tools may be used, but you must carry out and verify your own work.'],
        },
        {
          heading: 'Not allowed',
          bullets: [
            'Collaboration',
            'Sharing credentials, screenshots or solutions',
            'Pre-completed work',
            'Pre-built templates or copied external code',
          ],
        },
        {
          heading: 'Evidence',
          paragraphs: [
            'Screenshots are required for practical work. Each must show the full desktop, the relevant Google Cloud account or project details, and the taskbar clock. Cropped, zoomed or edited screenshots are not accepted.',
          ],
        },
      ],
      submission: [
        {
          paragraphs: [
            'All screenshots, labelled in order (Practical Task 1, Practical Task 2…), in one Word document named FullName_Cloud, plus the completed MCQ Google Form before the deadline. Late or wrongly named submissions may be rejected or penalized.',
          ],
        },
      ],
      judging: [
        {
          heading: 'Marking',
          paragraphs: [
            'Partial marks may be given for valid progress. Ties are decided on practical marks first, then a short oral technical check.',
          ],
        },
      ],
    },
    featured: null,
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
    // Official format and rules: "BULCathon Data Competition Format" (13 Dec
    // 2026), which supersedes the earlier NLP brief. Served as a download from
    // public/downloads/. Fees, prizes, capacity and entry stay unchanged.
    summary:
      'A 150-minute solo data competition where students from different universities investigate a cybersecurity incident at a fictional payment processor.',
    category: 'tech',
    societyId: 'gdgoc-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'database',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'A 150-minute solo data competition where students from different universities investigate a cybersecurity incident at a fictional payment processor.',
          ],
        },
        {
          heading: 'The challenge',
          paragraphs: [
            'Two merchants report changes to their payout details that they did not authorize. One batch of payments has already gone out, and the next is approaching its cutoff. Participants act as analysts, using synthetic records and threat intelligence to reconstruct what happened, assess how much money is at risk, and recommend which payouts to hold.',
          ],
        },
      ],
      rules: [
        {
          heading: 'Competition format',
          table: {
            caption: 'Data Hackathon competition format',
            columns: ['Component', 'Details'],
            rows: [
              ['Participation', 'Individual entries from participating universities.'],
              ['Duration', '150 minutes.'],
              ['Structure', 'One round and one case, with core and advanced objectives.'],
              [
                'Materials',
                'All datasets, instructions, and case constraints are available at the start.',
              ],
              [
                'Tools',
                'AI assistants are permitted. Participants may choose their own tools and analytical methods.',
              ],
              [
                'Evaluation',
                'Entries are assessed privately on the accuracy of their findings, the evidence supporting them, and the reasoning for their recommended response.',
              ],
              [
                'Progression',
                'All participants have the full competition window. There are no eliminations and no live leaderboard.',
              ],
            ],
          },
        },
      ],
      submission: null,
      judging: null,
    },
    featured: null,
    extraFields: [],
    registrationOpen: true,
    rulesDocument: {
      label: 'Download Competition Format',
      href: '/downloads/bulcathon-data-competition-format.docx',
      description: 'Official format and rules, Word document (37 KB)',
    },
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
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Turn an idea into a functional, visually appealing website using AI coding tools. The theme or problem statement is revealed at the start.',
          ],
        },
      ],
      rules: [
        {
          heading: 'Tools allowed',
          bullets: ['ChatGPT', 'Claude', 'Gemini', 'Cursor', 'Lovable', 'Bolt', 'Other AI tools'],
          paragraphs: ['AI-generated code is encouraged.'],
        },
        {
          heading: 'Rules',
          bullets: [
            'Pre-built projects are not allowed.',
            'All development must happen during the competition.',
            'You must be able to explain your solution.',
          ],
        },
      ],
      submission: [
        {
          paragraphs: [
            'A functional website, its source code and a live deployment link, followed by a live demo to the judges.',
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
    },
    featured: null,
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'ctf',
    slug: 'ctf',
    name: 'Capture the Flag',
    shortName: 'CTF',
    tagline: 'Hack smart. Hack fair. Stay in scope.',
    summary:
      'An onsite cybersecurity challenge covering web security, cryptography and forensics, on a live scoreboard.',
    category: 'tech',
    societyId: 'owasp-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'shield',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    // Internal cap from the 30 Nov brief; not in the 10 Dec brief and never
    // shown publicly. Confirm before live launch (DECISIONS V6).
    capacity: { cap: 25, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'An onsite cybersecurity challenge covering web security, cryptography and forensics, ranked on a live scoreboard.',
          ],
        },
      ],
      rules: [
        {
          paragraphs: [
            'Strictly onsite. Stay within the designated network and interact only with the challenges provided by OWASP BULC.',
          ],
        },
        {
          heading: 'In scope',
          bullets: [
            'Challenge servers',
            'CTF web applications',
            'Provided containers and services',
            'Downloadable files',
          ],
        },
        {
          heading: 'Out of scope',
          bullets: [
            'The scoreboard or platform',
            "Other participants' devices or accounts",
            'Organizer infrastructure',
            'External systems',
          ],
        },
        {
          heading: 'Flags',
          paragraphs: [
            'Flags are case-sensitive; submit them without extra spaces. The flag format is shown on the platform. Do not brute-force flag submissions.',
          ],
        },
        {
          heading: 'Not allowed',
          bullets: [
            'Attacking other participants (DoS, MITM, ARP spoofing, session hijacking, flag stealing)',
            'Exhausting or disrupting services',
            'Credential stuffing',
            'Using worms and disruptive tools',
          ],
        },
        {
          heading: 'Allowed',
          paragraphs: [
            'Standard CTF tools, scripts and VMs. The internet may be used for documentation and research, but not for outsourcing or live help.',
            'Do not share flags or solutions. Account sharing is forbidden; keep your credentials secure. Report bugs or issues to the organizers immediately.',
          ],
        },
      ],
      submission: null,
      judging: [
        {
          heading: 'Scoring',
          paragraphs: [
            'Ranked by total points, with tie-breakers. Organizers may adjust scoring or disqualify participants; their decisions are final.',
          ],
        },
      ],
    },
    featured: null,
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  // ------------------------------------------------------------- Creative
  {
    id: 'graphic-design',
    slug: 'graphic-design',
    name: 'Graphic Designing Competition',
    shortName: 'Graphic Design',
    tagline: null,
    summary:
      'A live design challenge revealed to everyone at the start. Original work only: no AI design tools.',
    category: 'creative',
    societyId: 'canva-bulc',
    societyCredit: 'powered',
    groupId: null,
    icon: 'palette',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'The design task is revealed to everyone at the same time when the competition starts. Planning counts within the competition time.',
          ],
        },
      ],
      rules: [
        {
          heading: 'Software',
          paragraphs: [
            'Any design software is allowed (for example Canva, Adobe Illustrator, Photoshop, Figma, Affinity). Bring your laptop fully charged with your charger, with your software installed, updated and signed in, and make sure you can export PNG or JPG and share an editable link.',
          ],
        },
        {
          heading: 'Do',
          bullets: [
            'Create original work during the competition.',
            'Include every element the task asks for.',
            "Follow the organizers' and judges' instructions.",
          ],
        },
        {
          heading: 'Do not',
          bullets: [
            'Use AI-generated images, designs or text, or AI design tools.',
            "Use a design made before the event or someone else's finished template.",
            "Copy another designer's work or use copyrighted characters or real brand logos.",
            'Talk to other participants about your design, share files or look at their screens.',
            'Use your phone for design help.',
          ],
        },
      ],
      submission: [
        {
          paragraphs: [
            'An editable design link, submitted before time ends. Make sure it opens and can be edited.',
          ],
        },
      ],
      judging: [
        {
          weights: [
            { label: 'Concept and message', percent: 30 },
            { label: 'Typography', percent: 20 },
            { label: 'Colour and composition', percent: 20 },
            { label: 'Consistency', percent: 15 },
            { label: 'Originality', percent: 15 },
          ],
        },
        {
          paragraphs: [
            'You can lose marks or be disqualified for AI use, non-original or pre-made work, copying, outside help, late submission, or a link that cannot be opened or edited.',
          ],
        },
      ],
    },
    featured: null,
    extraFields: [],
    registrationOpen: true,
    visible: true,
  },
  // -------------------------------------------------------------- Startup
  {
    id: 'launchpad-live',
    slug: 'launchpad-live',
    name: 'Launchpad Live: RIZQ Social Startup Challenge',
    shortName: 'Launchpad Live',
    tagline: null,
    summary:
      'Pitch an innovative, feasible and sustainable startup idea that solves a real-world problem and creates social or environmental impact.',
    category: 'startup',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'rocket',
    entry: { kind: 'team', label: 'Team of 1–4', minMembers: 1, maxMembers: 4, unitNoun: 'team' },
    fee: teamFee('per_team'),
    prizes: {
      ...standardPrizes('team'),
      opportunityPackage: {
        title: 'Winning team opportunity',
        shortLabel: 'RIZQ mentorship',
        providedBy: 'rizq-bulc',
        items: [
          'Mentorship from Musa Aamir, Co-founder of RIZQ, to refine the idea into a practical social business model',
          'Guidance towards the Yunus Centre network and the 3 Zero Club (Zero Poverty, Zero Unemployment, Zero Net Carbon Emissions)',
        ],
        disclaimer:
          'This is subject to mentor availability and eligibility; any registration with the Yunus Centre network is subject to its own review and approval.',
        context:
          'RIZQ is the only organization in Pakistan affiliated with Yunus Centre, Bangladesh.',
      },
    },
    capacity: { cap: null, unit: 'teams' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Pitch an innovative, feasible and sustainable startup idea that solves a real-world problem and creates positive social or environmental impact.',
          ],
        },
      ],
      rules: [
        {
          heading: 'Teams',
          bullets: [
            '1–4 members; solo participation is allowed. Open to BULC students and students of other universities.',
            'Each team may submit one startup idea, at concept, prototype, MVP or early-venture stage.',
            'All registered team members should be present during the pitch and carry a valid student ID.',
          ],
        },
        {
          heading: 'Pitch',
          paragraphs: [
            "A presentation followed by judges' Q&A. A prototype or working-model demo may be included. Cover the problem, solution, target beneficiaries or customers, social impact, business model, feasibility and growth plan.",
          ],
        },
        {
          heading: 'Originality',
          paragraphs: [
            "All ideas and materials must be the team's original work. Plagiarism or misrepresentation may lead to disqualification. Respect the time limit and the judges' instructions.",
          ],
        },
      ],
      submission: [
        {
          heading: 'At registration',
          paragraphs: [
            'Submit a short description of your startup (problem, solution, beneficiaries and expected impact). A prototype link is welcome.',
          ],
        },
        {
          heading: 'Pitch deck',
          paragraphs: [
            'Pitch deck submission is mandatory for Launchpad Live. Submission instructions and the deadline will be communicated separately by the organizers.',
          ],
        },
      ],
      judging: [
        {
          weights: [
            { label: 'Social impact and relevance', percent: 25 },
            { label: 'Innovation and originality', percent: 20 },
            { label: 'Feasibility', percent: 20 },
            { label: 'Business model and sustainability', percent: 20 },
            { label: 'Pitch and communication', percent: 15 },
          ],
        },
      ],
    },
    featured: {
      headline: 'Pitch a startup that solves a real-world problem.',
      tags: ["Pitch and judges' Q&A", 'Pitch deck submitted separately', 'Prototype demo welcome'],
      // Short labels for the winning-team opportunity above; its full text,
      // context and conditions stay on the competition page and the card.
      highlights: [
        { title: 'Mentorship', detail: 'From Musa Aamir, Co-founder of RIZQ' },
        { title: 'Social business model', detail: 'Refine the idea into a practical model' },
        { title: 'Yunus Centre and 3 Zero Club', detail: 'Guidance towards the network' },
      ],
    },
    extraFields: [
      { key: 'teamName', label: 'Team name', required: true, pendingConfirmation: false },
      {
        key: 'startupName',
        label: 'Startup or idea name',
        required: false,
        pendingConfirmation: false,
      },
      {
        key: 'startupDescription',
        label: 'Short startup description',
        required: true,
        pendingConfirmation: false,
        helpText: 'Cover the problem, your solution, the beneficiaries and the expected impact.',
      },
      {
        key: 'prototypeLink',
        label: 'Prototype or demo link',
        required: false,
        pendingConfirmation: false,
      },
    ],
    // Owner decision, 12 Dec 2026: the pitch deck is submitted after
    // registration, by instructions the organizers send separately.
    submissionNotice:
      'Pitch deck submission is mandatory for Launchpad Live. Submission instructions and the deadline will be communicated separately by the organizers.',
    registrationOpen: true,
    visible: true,
  },
  // --------------------------------------------------------------- Debate
  {
    id: 'mun',
    slug: 'mun',
    name: 'One Day MUN Committee',
    shortName: 'MUN',
    tagline: null,
    summary:
      'A one-day Crisis MUN: represent a country, political figure or stakeholder as a diplomatic crisis unfolds.',
    category: 'debate',
    societyId: 'debates-bulc',
    societyCredit: 'organized',
    groupId: null,
    icon: 'landmark',
    entry: { kind: 'individual', label: 'Individual delegate' },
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
            'A one-day Crisis MUN that simulates a diplomatic crisis. Delegates represent assigned countries, political figures or other stakeholders, analyse an unfolding situation, negotiate with other delegates and propose solutions. The crisis evolves through the day with unexpected developments that call for strategic decisions, diplomacy and collaboration.',
          ],
        },
      ],
      rules: [
        {
          heading: 'Structure',
          paragraphs: [
            'A single Crisis Committee with individual delegate registrations, open to students of all universities. A Dais moderates proceedings and a Crisis Directorate introduces developments and runs the simulation.',
          ],
        },
        {
          heading: 'Agenda and allotments',
          paragraphs: [
            'Revealed on social media and emailed to registered delegates before the event day.',
          ],
        },
        {
          heading: 'Proceedings',
          steps: [
            'Opening briefing: the crisis scenario, committee background and rules of procedure',
            'General debate: delegates present their positions on the initial crisis',
            'Moderated caucuses: focused discussion on specific parts of the situation',
            'Unmoderated caucuses: negotiation, alliances and strategy',
            'Crisis updates: new developments from the Crisis Directorate that need immediate responses',
            'Directives and policy proposals: delegates submit actions and solutions',
            'Final proceedings: delegates present final decisions and work towards resolving the crisis',
          ],
        },
      ],
      submission: null,
      judging: [
        {
          heading: 'Awards',
          bullets: [
            'Best Delegate: Rs 5,000',
            'Outstanding Delegate: Rs 3,000',
            'Certificates for Honourable Mentions',
          ],
        },
      ],
    },
    featured: {
      headline: 'Argue a crisis as it unfolds.',
      tags: ['Crisis Committee', 'Dais and Crisis Directorate', 'Allotments shared before the day'],
      // Awards are drawn from the prize configuration.
      highlights: [],
    },
    extraFields: [
      {
        key: 'munExperience',
        label: 'Prior MUN experience',
        required: false,
        pendingConfirmation: true,
        helpText: 'Optional until confirmed by the Debating Society.',
      },
      {
        key: 'munPortfolioPreference',
        label: 'Portfolio preference',
        required: false,
        pendingConfirmation: true,
        helpText: 'Optional until confirmed by the Debating Society.',
      },
    ],
    registrationOpen: true,
    visible: true,
  },
  // --------------------------------------------------------------- Gaming
  {
    id: 'chess',
    slug: 'chess',
    name: 'Chess',
    shortName: 'Chess',
    tagline: null,
    summary: 'A rapid tournament under the FIDE Laws of Chess, in Swiss or knockout rounds.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'crown',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person_per_game'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Rapid tournament. The format (Swiss rounds or knockout) depends on the number of players and is announced by the arbiter.',
          ],
        },
      ],
      rules: [
        {
          bullets: [
            'FIDE Laws of Chess apply. Touch-move is in force: a piece you touch must be moved if it has a legal move.',
            'Press the clock with the same hand you used to move. An illegal move must be corrected and may be penalized by the arbiter.',
            'A player whose flag falls loses, unless the opponent cannot checkmate with the remaining pieces (then it is a draw).',
            'Draws may be offered only after making your own move. Ties in the standings are decided by tie-break games announced by the arbiter.',
            'No talking, notes, electronic help or outside advice during games. Phones must stay silent and away from the board.',
            "Report to your board on time when called; failure to report may result in a forfeit. The arbiter's decision is final.",
          ],
        },
      ],
      submission: null,
      judging: null,
    },
    featured: null,
    extraFields: [optionalGamingHandle],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'tekken',
    slug: 'tekken',
    name: 'Tekken',
    shortName: 'Tekken',
    tagline: null,
    summary: 'A single-elimination Tekken 7 knockout, with best-of-3 finals.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'swords',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person_per_game'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Played on Tekken 7. Single elimination (knockout), with no losers bracket.',
            'Initial rounds are best of 1; quarter-finals and semi-finals best of 3; the grand final best of 3 or best of 5.',
          ],
        },
      ],
      rules: [
        {
          bullets: [
            'Standard competitive settings. Macros, turbo functions, unauthorized controller modifications and intentional use of exploits or glitches are not allowed.',
            'No pausing an active match without a valid reason or organizer approval. A match may only be restarted with organizer approval.',
            'Be ready when your match is called; failure to report on time may result in a walkover or disqualification.',
            "Respect opponents, organizers and spectators. Report any dispute to the tournament officials. The head organizer's decision is final.",
          ],
        },
      ],
      submission: null,
      judging: null,
    },
    featured: null,
    extraFields: [optionalGamingHandle],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'fifa',
    slug: 'fifa',
    name: 'FIFA / EA Sports FC',
    shortName: 'FIFA / EA FC',
    tagline: null,
    summary: 'EA Sports FC 25, 1v1: knockout or group stage, with best-of-3 semi-finals and final.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'trophy',
    entry: { kind: 'individual', label: 'Individual' },
    fee: individualFee('per_person_per_game'),
    prizes: standardPrizes('participant'),
    capacity: { cap: null, unit: 'participants' },
    sections: {
      overview: [
        {
          paragraphs: [
            'Played on EA Sports FC 25. 1v1 knockout or group stage, depending on the number of players. Semi-finals and final are best of 3.',
            'A draw after regular time is decided by extra time, then penalties.',
          ],
        },
      ],
      rules: [
        {
          heading: 'Match settings',
          paragraphs: [
            "Normal game speed, current squads, injuries on, handballs off; weather and stadium are the home player's choice. Settings cannot change during a match without mutual agreement.",
          ],
        },
        {
          heading: 'Play',
          bullets: [
            'Players may pick any club team; both players agree on teams before starting, and teams cannot change after the match starts. Custom tactics and formations are allowed.',
            'Pause only when the ball is out of play, at most 3 pauses per player per match. No glitches, exploits, intentional time-wasting or disconnecting to avoid defeat.',
            'Provide a screenshot of the final score. Report disputes to the organizer immediately.',
          ],
        },
        {
          heading: 'Penalties',
          paragraphs: [
            "First offence a warning; second offence a goal deduction or match penalty; serious offence disqualification. Late arrival gives the opponent a walkover; cheating means immediate disqualification. The organizer's decision is final.",
          ],
        },
      ],
      submission: null,
      judging: null,
    },
    featured: null,
    extraFields: [optionalGamingHandle],
    registrationOpen: true,
    visible: true,
  },
  {
    id: 'pubg-mobile',
    slug: 'pubg-mobile',
    name: 'PUBG Mobile',
    shortName: 'PUBG Mobile',
    tagline: null,
    summary:
      'Squads of four, four matches across four maps, ranked on placement points plus kills. On campus only.',
    category: 'gaming',
    societyId: 'rizq-bulc',
    societyCredit: 'organized',
    groupId: 'gaming-arena',
    icon: 'crosshair',
    entry: {
      kind: 'team',
      label: 'Squad of 4',
      minMembers: 4,
      maxMembers: 4,
      unitNoun: 'squad',
    },
    fee: teamFee('per_squad'),
    prizes: standardPrizes('squad'),
    capacity: { cap: null, unit: 'teams' },
    sections: {
      overview: [
        {
          paragraphs: [
            '4 matches across Erangel, Sanhok, Miramar and Rondo. The map order is decided by the organizers and announced at the event.',
          ],
        },
      ],
      rules: [
        {
          heading: 'On-campus only',
          paragraphs: [
            'Every player must be physically present at the university. Remote play is strictly prohibited; if any player is found playing from outside the university, the whole squad is disqualified.',
          ],
        },
        {
          heading: 'Squads and matches',
          bullets: [
            'Squads are identified by the name of the captain listed at registration. The complete squad must be present and ready before the tournament begins.',
            'Matches start once the room is ready and are not delayed for any player or team.',
            "Send questions about your squad, registration or rules to an organizer before the tournament begins. The organizers' decision is final.",
          ],
        },
      ],
      submission: null,
      judging: [
        {
          heading: 'Scoring',
          paragraphs: [
            'Squads are ranked by total points across all 4 matches: placement points plus 2 points for each kill.',
          ],
          table: {
            caption: 'Placement points per match',
            columns: ['Placement', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th–8th'],
            rows: [['Points', '10', '6', '5', '4', '3', '2', '1']],
          },
        },
      ],
    },
    // Squads are identified by the captain's name (10 Dec brief), so there is no
    // squad name. In-game names are kept as an optional convenience.
    featured: null,
    extraFields: [
      {
        key: 'inGameId',
        label: 'In-game name / ID',
        required: false,
        pendingConfirmation: false,
        helpText: 'Optional. Helps organizers set up matches.',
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
    editionLabel: 'First edition',
    slogan: 'THINK. BUILD. LEAD.',
    about:
      'BULCATHON 2026 is the first edition of a one-day inter-university festival of tech, ideas, debate and gaming at Bahria University Lahore Campus. Organized by GDGoC BULC & Debating Society with four co-organizing societies, it brings 11 competitions and 2 open sessions under one roof, and closes with a DJ Night.',
    // Reviewer overrides (F03, F06): the standalone "every university is
    // welcome" line is removed and "register your seat" reads "register".
    invitation: [
      'GDGoC BULC & Debating Society, together with TEDx Bahria University, OWASP BULC, RIZQ BULC and Canva Student Community BULC, invite you to the first-ever BULCATHON at Bahria University Lahore Campus on 16 December 2026.',
      'Code against the clock, hunt flags, pitch a startup, argue a crisis at MUN, or take the gaming crown. Hear from professors and TEDx speakers between rounds. Then stay for the DJ Night that closes the day.',
      'Pick your format, register, and come ready to Think. Build. Lead.',
    ],
    date: {
      proposedDate: '2026-12-16',
      confirmed: true,
      // No official start time yet (DECISIONS V9).
      startsAt: null,
      endsAt: null,
      timeZone: 'Asia/Karachi',
      unconfirmedLabel: 'Date to be announced',
    },
    venue: {
      name: 'Bahria University Lahore Campus',
      shortName: 'BULC',
      city: 'Lahore',
      logo: logo('bahria-university', '#ffffff', 200),
    },
    // Official co-organizers with equal standing (13 Dec 2026).
    organizerIds: ['gdgoc-bulc', 'debates-bulc'],
    eligibility: 'Open to BULC students and students of all universities.',
    // Official general event inquiries (13 Dec 2026). The privacy contact in
    // legalContent.ts is separate and unchanged.
    contact: { email: 'gdgoc.bulc@bahria.edu.pk', whatsapp: null, instagram: null },
  },
  societies: [
    {
      id: 'gdgoc-bulc',
      name: 'Google Developer Groups on Campus BULC',
      shortName: 'GDGoC BULC',
      role: 'organizer',
      description: null,
      logo: logo('gdg-on-campus-bulc', '#000000'),
      links: [
        {
          platform: 'instagram',
          label: 'GDGoC BULC on Instagram',
          url: 'https://www.instagram.com/gdgoc.bulc',
        },
      ],
      activitySummary:
        "Runs Cloud Quest, the Data Hackathon, the Vibe Coding Web Dev Competition and The Professors' Panel",
    },
    {
      id: 'debates-bulc',
      name: 'Debating Society, Bahria University',
      shortName: 'Debating Society',
      role: 'organizer',
      description: null,
      logo: logo('debating-society-bulc', '#f7f7f7'),
      links: [
        {
          platform: 'instagram',
          label: 'Debating Society on Instagram',
          url: 'https://www.instagram.com/bulc.debatingsociety',
        },
      ],
      activitySummary: 'Runs the One Day MUN Committee',
    },
    {
      id: 'tedx-bahria',
      name: 'TEDx Bahria University',
      shortName: 'TEDx Bahria University',
      role: 'co-organizer',
      description: null,
      logo: logo('tedx-bahria', '#000000'),
      links: [
        {
          platform: 'instagram',
          label: 'TEDx Bahria University on Instagram',
          url: 'https://www.instagram.com/tedxbulc',
        },
      ],
      activitySummary: 'Runs the TEDTalk Session',
    },
    {
      id: 'owasp-bulc',
      name: 'OWASP BULC Chapter',
      shortName: 'OWASP BULC',
      role: 'co-organizer',
      description: null,
      logo: logo('owasp-bulc', '#ffffff'),
      links: [
        {
          platform: 'instagram',
          label: 'OWASP BULC on Instagram',
          url: 'https://www.instagram.com/owasp.bulc',
        },
      ],
      activitySummary: 'Runs Capture the Flag',
    },
    {
      id: 'rizq-bulc',
      name: 'RIZQ BULC Chapter',
      shortName: 'RIZQ BULC',
      role: 'co-organizer',
      description: null,
      logo: logo('rizq-bulc', '#ffffff'),
      links: [
        {
          platform: 'instagram',
          label: 'RIZQ BULC on Instagram',
          url: 'https://www.instagram.com/rizq.bulc',
        },
      ],
      activitySummary:
        'Runs Launchpad Live: RIZQ Social Startup Challenge and the BULCATHON Gaming Arena',
    },
    {
      id: 'canva-bulc',
      name: 'Canva Student Community BULC',
      shortName: 'Canva BULC',
      role: 'co-organizer',
      description: null,
      logo: logo('canva-bulc', '#ffffff'),
      links: [
        {
          platform: 'instagram',
          label: 'Canva BULC on Instagram',
          url: 'https://www.instagram.com/canva.bulc',
        },
      ],
      activitySummary: 'Powers the Graphic Designing Competition',
    },
  ],
  competitions,
  groups: [
    {
      id: 'gaming-arena',
      name: 'BULCATHON Gaming Arena',
      societyId: 'rizq-bulc',
      notes: [
        'Consoles and controllers are provided for Tekken and FIFA; boards and clocks for Chess.',
        'Each game is registered and paid for separately.',
      ],
    },
  ],
  sessions: [
    {
      id: 'professors-panel',
      slug: 'professors-panel',
      title: "The Professors' Panel",
      societyId: 'gdgoc-bulc',
      summary:
        'Senior faculty from national and international universities talk to students about studies.',
      description: [
        'Senior faculty from national and international universities talk to students about studies.',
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
      societyId: 'tedx-bahria',
      summary: 'Talks by invited speakers.',
      description: ['Talks by invited speakers, hosted by TEDx Bahria University.'],
      icon: 'mic',
      freeEntry: true,
      registrationRequired: false,
      speakers: [],
      speakersConfirmed: false,
      visible: true,
    },
  ],
  djNight: {
    name: 'DJ Night',
    standalone: { bulc: 500, outsider: 1000 },
    bulcAddOn: 500,
    description:
      'BULCATHON closes with a DJ Night, the social that brings every division together after the last round. Coders, designers, founders, delegates and gamers swap the labs and the arena for music, lights and a dance floor to celebrate the first edition.',
    attendance: 'Every participant and ticket holder, BULC students and outsiders alike.',
  },
  generalRules: [
    {
      id: 'eligibility',
      title: 'Eligibility',
      text: 'Open to BULC students and students of all universities. Carry a valid student ID on the event day (outsiders may also carry a CNIC).',
    },
    {
      id: 'entry',
      title: 'Entry',
      text: 'All Tech and Creative competitions are individual. Compete only in the format stated for your competition.',
    },
    {
      id: 'devices',
      title: 'Devices and internet',
      text: 'Participants are encouraged to bring their own devices and internet. Devices and internet will also be provided by the organizers.',
    },
    {
      id: 'fees',
      title: 'Fees',
      text: 'Outsider fees include the DJ Night ticket. BULC participants can buy a DJ Night ticket for {{dj.bulcAddOn}} (included for MUN delegates).',
    },
    {
      id: 'prizes',
      title: 'Prizes',
      text: 'Every competition awards Rs 5,000 to the winner and Rs 3,000 to the runner-up.',
    },
    {
      id: 'time-slots',
      title: 'One competition per time slot',
      text: 'Competitions run in parallel, so a participant can enter only one of the competitions running at the same time.',
    },
    {
      id: 'integrity',
      title: 'Integrity',
      text: 'All work must be your own and created during the competition. Plagiarism, copying, sharing solutions or unauthorized help leads to disqualification.',
    },
    {
      id: 'conduct',
      title: 'Conduct',
      text: 'Respect fellow participants, organizers, judges and university staff, and follow Bahria University rules on campus. Abusive language, harassment and cheating will not be tolerated.',
    },
    {
      id: 'belongings',
      title: 'Belongings',
      text: 'You are responsible for your own devices and work. Save your work regularly.',
    },
    {
      id: 'decisions',
      title: 'Decisions',
      text: "Judges' and organizers' decisions are final. Rule updates will be posted on the website and shared with registered participants.",
    },
  ],
  clashGroups: [
    {
      id: 'parallel-window',
      label: 'Parallel competitions',
      description:
        'Competitions run in parallel, so a participant can enter only one of the competitions running at the same time. Applies to all paid competitions until the schedule is confirmed.',
      competitionIds: competitions.map((competition) => competition.id),
      confirmed: false,
    },
  ],
  registration: {
    globalOpen: true,
    deadline: null,
    liveRegistrationEnabled: false,
    // Fees are unchanged by the 10 Dec brief, so existing quotes stay valid.
    configVersion: 1,
    // Zero-payable registrations stay blocked until organizers approve (V4).
    allowZeroPayable: false,
    // Proposed limits (open question V8). Production validates again on the server.
    uploads: {
      pitchDeck: {
        allowedExtensions: ['.pdf', '.ppt', '.pptx'],
        allowedMimeTypes: [
          'application/pdf',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ],
        maxFileBytes: 10 * 1024 * 1024,
        label: 'PDF, PPT or PPTX',
      },
      productVisuals: {
        allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        maxFileBytes: 5 * 1024 * 1024,
        maxFiles: 3,
        label: 'JPEG, PNG or WebP',
      },
    },
  },
  payment: {
    // Official receiving account, confirmed by the owner on 12 Dec 2026.
    // Shown on the payment step only in live mode, so nobody pays into a demo.
    methods: [
      {
        kind: 'bank',
        label: 'Bank transfer',
        accountTitle: 'MUHAMMAD SHAH ZAMAN',
        accountNumber: '02200010137592730015',
        bankName: 'Allied Bank (ABL)',
        instructions: 'Transfer the exact amount payable in PKR.',
      },
    ],
    evidence: {
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      // 4 MB keeps the whole submission under Vercel's 4.5 MB request limit.
      maxFileBytes: 4 * 1024 * 1024,
    },
    refundPolicy: REFUND_POLICY_TEXT,
  },
  faqs: [
    {
      id: 'eligibility',
      question: 'Who can take part?',
      answer: ['BULC students and students from any other university.'],
    },
    {
      id: 'multiple-competitions',
      question: 'Can I enter more than one competition?',
      answer: [
        "Yes, as long as they don't run at the same time. Chess, Tekken and FIFA are paid per game.",
      ],
      link: { label: 'Browse competitions', to: '/competitions' },
    },
    {
      id: 'laptop',
      question: 'Do I need my own laptop?',
      answer: [
        "You're encouraged to bring your own devices and internet, but devices and internet will also be provided by the organizers.",
      ],
    },
    {
      id: 'what-to-carry',
      question: 'What should I carry?',
      answer: ['A valid student ID. Outsiders may also carry a CNIC.'],
    },
    {
      id: 'dj-night',
      question: 'Is the DJ Night included?',
      answer: [
        'Yes for outsiders with any paid registration, for every member of their team, and for all MUN delegates. BULC students in any other competition can add it for {{dj.bulcAddOn}} per person or register without it; in a team, the leader selects who gets a ticket.',
        'A DJ Night ticket on its own (no competition) costs {{dj.standalone.bulc}} for BULC students and {{dj.standalone.outsider}} for outsiders.',
      ],
      link: { label: 'About DJ Night', to: '/dj-night' },
    },
    {
      id: 'free-sessions',
      question: 'Are the sessions free?',
      answer: ["Yes. The Professors' Panel and TEDTalk Session are free for everyone."],
      link: { label: 'View sessions', to: '/sessions' },
    },
    {
      id: 'mun-allotments',
      question: 'When are MUN allotments shared?',
      answer: [
        'The agenda and allotments are posted on social media and emailed to registered delegates before the event day.',
      ],
    },
    {
      id: 'rule-updates',
      question: 'Where will rule updates be posted?',
      answer: ['On this website, and shared with registered participants.'],
      link: { label: 'Read the general rules', to: '/rules' },
    },
    {
      id: 'payment-verification',
      question: 'How is my payment verified?',
      answer: [
        'When you register you upload a screenshot of your payment and the details of the account you paid from. Your registration starts as Pending verification.',
        'An organizer then checks the payment and changes your status to Confirmed. Payment details will be published when registration opens.',
      ],
    },
    {
      id: 'refunds',
      question: 'What is the refund policy?',
      answer: ['{{payment.refundPolicy}}'],
    },
  ],
};
