import type { Question, QuestionType, Questionnaire } from '../types';

/**
 * Default competency assessment template shipped with SkillFolio.
 * Administrators edit this through the questionnaire builder and publish
 * immutable versions for students.
 */

const OPTION_SETS = {
  experience: [
    ['No experience — I have not studied or applied this.', 0],
    ['I have read about it but not applied it.', 1],
    ['I have completed guided exercises or a class activity.', 2],
    ['I have used it independently in a real task or project.', 3],
    ['I have designed or taught this and can justify trade-offs.', 4],
  ],
  frequency: [
    ['Never', 0],
    ['Rarely', 1],
    ['Sometimes with guidance', 2],
    ['Regularly and independently', 3],
    ['Always, including under pressure', 4],
  ],
  confidence: [
    ['Not confident', 0],
    ['Slightly confident', 1],
    ['Moderately confident', 2],
    ['Confident', 3],
    ['Very confident and able to explain why', 4],
  ],
} as const;

interface QuestionSeed {
  domain: string;
  type: QuestionType;
  prompt: string;
  options: readonly (readonly [string, number])[];
  weight?: number;
  maxSelections?: number;
  hint?: string;
}

const QUESTION_SEEDS: QuestionSeed[] = [
  { domain: 'SE', type: 'single', prompt: 'How would you describe your programming experience with at least one language?', options: OPTION_SETS.experience, weight: 1.5, hint: 'Programming fundamentals underpin most IT careers.' },
  { domain: 'SE', type: 'multiple', prompt: 'Which software engineering practices have you actually applied in a project?', options: [
    ['Breaking a feature into small functions', 3],
    ['Using branches and pull requests', 3],
    ['Writing automated tests', 4],
    ['Reading stack traces to debug', 3],
    ['Code review with a teammate', 3],
    ['No version control experience', 0],
  ], weight: 1, maxSelections: 4 },
  { domain: 'WEB', type: 'single', prompt: 'How comfortable are you building a responsive web page from scratch?', options: OPTION_SETS.confidence, weight: 1.5 },
  { domain: 'WEB', type: 'multiple', prompt: 'Which web concepts have you implemented yourself?', options: [
    ['Semantic HTML structure', 2],
    ['Responsive layouts with Flexbox or Grid', 3],
    ['Client-side routing', 3],
    ['Fetching data from an API', 3],
    ['Component state management', 3],
    ['Accessible forms and labels', 2],
  ], weight: 1.2, maxSelections: 4 },
  { domain: 'NET', type: 'single', prompt: 'Can you explain how a packet reaches a web server across networks?', options: OPTION_SETS.confidence, weight: 1.2 },
  { domain: 'NET', type: 'multiple', prompt: 'Which networking tasks have you performed in a lab or real environment?', options: [
    ['Subnetting an address range', 3],
    ['Configuring a router or switch', 4],
    ['Capturing traffic with Wireshark', 3],
    ['Diagnosing with ping, traceroute or dig', 3],
    ['Setting up DHCP or DNS', 3],
  ], weight: 1, maxSelections: 4 },
  { domain: 'SEC', type: 'single', prompt: 'How familiar are you with authentication, authorisation and least privilege?', options: OPTION_SETS.confidence, weight: 1.3 },
  { domain: 'SEC', type: 'multiple', prompt: 'Which security practices have you applied in your own work?', options: [
    ['Hashing passwords rather than storing them plainly', 4],
    ['Validating and sanitising user input', 3],
    ['Checking for common OWASP Top 10 issues', 4],
    ['Configuring permissions or firewall rules', 3],
    ['Documenting an incident or vulnerability', 3],
  ], weight: 1.2, maxSelections: 4 },
  { domain: 'DB', type: 'single', prompt: 'How would you rate your relational database modelling ability?', options: OPTION_SETS.confidence, weight: 1.4 },
  { domain: 'DB', type: 'multiple', prompt: 'Which database tasks have you completed?', options: [
    ['Normalising a schema to at least third normal form', 4],
    ['Writing joins across three or more tables', 3],
    ['Adding indexes to improve a query', 3],
    ['Using transactions', 3],
    ['Performing a backup and restore', 2],
  ], weight: 1.1, maxSelections: 4 },
  { domain: 'UX', type: 'single', prompt: 'Have you designed an interface and tested it with a real user?', options: OPTION_SETS.experience, weight: 1.3 },
  { domain: 'UX', type: 'multiple', prompt: 'Which design activities have you practised?', options: [
    ['Interviewing users about their needs', 3],
    ['Creating wireframes or prototypes', 3],
    ['Building a consistent visual hierarchy', 2],
    ['Running a usability test and recording findings', 4],
    ['Applying accessibility guidelines', 3],
  ], weight: 1, maxSelections: 4 },
  { domain: 'SYS', type: 'single', prompt: 'How often do you work with a command line to manage a system?', options: OPTION_SETS.frequency, weight: 1.2 },
  { domain: 'SYS', type: 'multiple', prompt: 'Which system administration tasks can you do unaided?', options: [
    ['Managing users, groups and permissions', 3],
    ['Installing and configuring a web or database service', 3],
    ['Reading logs to find a service failure', 4],
    ['Scheduling automated tasks', 2],
    ['Writing a shell or Python automation script', 3],
  ], weight: 1.1, maxSelections: 4 },
  { domain: 'CLOUD', type: 'single', prompt: 'What is your experience deploying an application to a cloud platform?', options: OPTION_SETS.experience, weight: 1.4 },
  { domain: 'CLOUD', type: 'multiple', prompt: 'Which cloud concepts have you used directly?', options: [
    ['Object or block storage', 2],
    ['A virtual machine or managed compute service', 3],
    ['Cloud identity and access roles', 3],
    ['CI/CD or infrastructure as code', 4],
    ['Monitoring, logging and cost alerts', 3],
  ], weight: 1.1, maxSelections: 4 },
  { domain: 'SUP', type: 'single', prompt: 'How confident are you troubleshooting a user problem you have never seen before?', options: OPTION_SETS.confidence, weight: 1.3 },
  { domain: 'SUP', type: 'rating', prompt: 'When documenting a support ticket, how consistently do you record reproduction steps and the resolution?', options: OPTION_SETS.frequency, weight: 1 },
  { domain: 'DATA', type: 'single', prompt: 'How would you rate your ability to clean and analyse a dataset?', options: OPTION_SETS.confidence, weight: 1.4 },
  { domain: 'DATA', type: 'multiple', prompt: 'Which analysis tasks have you completed end to end?', options: [
    ['Cleaning inconsistent or missing data', 3],
    ['Writing SQL aggregation queries', 3],
    ['Applying descriptive statistics', 3],
    ['Choosing an appropriate chart for an audience', 2],
    ['Presenting findings and stating assumptions', 4],
  ], weight: 1.1, maxSelections: 4 },
];

export const DEFAULT_QUESTIONNAIRE: Omit<Questionnaire, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> & { id: string } = {
  id: 'qn_core_it',
  title: 'SkillFolio IT Competency Diagnostic',
  description:
    'A 20-question diagnostic across the ten SkillFolio IT competency domains. Answer honestly: the result is a starting point for development, not a judgement.',
  status: 'published',
  currentVersion: 1,
};

export function buildQuestionnaireQuestions(questionnaireId: string, domainIdByCode: Record<string, string>): Question[] {
  return QUESTION_SEEDS.map((seed, index) => {
    const questionId = `${questionnaireId}_q${index + 1}`;
    const domainId = domainIdByCode[seed.domain];
    if (!domainId) throw new Error(`Unknown domain code in questionnaire template: ${seed.domain}`);
    return {
      id: questionId,
      questionnaireId,
      domainId,
      skillId: null,
      type: seed.type,
      prompt: seed.prompt,
      hint: seed.hint ?? null,
      weight: seed.weight ?? 1,
      maxSelections: seed.type === 'multiple' ? seed.maxSelections ?? 2 : 1,
      enabled: true,
      order: index + 1,
      options: seed.options.map(([label, score], optionIndex) => ({
        id: `${questionId}_o${optionIndex + 1}`,
        questionId,
        label,
        score,
        order: optionIndex + 1,
      })),
    };
  });
}
