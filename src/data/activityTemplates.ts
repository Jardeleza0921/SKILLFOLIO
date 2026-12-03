import type { CompetencyDomain, DevelopmentActivity, DevelopmentTier } from '../types';
import { uid } from '../lib/utils';

/**
 * Learning activity templates used to build a development plan from actual gaps.
 * Each template is generic enough to be reused across students but is instantiated
 * as a real activity row with its own progress and evidence fields.
 */

interface Template {
  domainCode: string;
  tier: DevelopmentTier;
  title: string;
  description: string;
  objectives: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  durationHours: number;
  instructions: string;
  completionCriteria: string;
  evidenceRequirements: string;
  knowledgeCheck: { question: string; options: string[]; correctIndex: number };
}

const TEMPLATES: Template[] = [
  {
    domainCode: 'SE', tier: 'foundation', title: 'Programming fundamentals workout',
    description: 'Rebuild fluency with control flow, functions and error handling using short daily exercises.',
    objectives: ['Break a problem into functions', 'Handle invalid input gracefully', 'Trace a program line by line'],
    difficulty: 'beginner', durationHours: 6,
    instructions: 'Complete ten small exercises (loops, conditionals, functions, exceptions). Commit each solution with a short note explaining the approach.',
    completionCriteria: 'Ten committed exercises plus a reflection describing two mistakes you fixed.',
    evidenceRequirements: 'Repository link with at least ten commits and a README summary.',
    knowledgeCheck: { question: 'Which structure best isolates a network failure from display logic?', options: ['A global variable', 'A try/except block around the request', 'Deleting the error', 'Retrying forever'], correctIndex: 1 },
  },
  {
    domainCode: 'SE', tier: 'core', title: 'Test-driven feature build',
    description: 'Implement one feature using tests written before the implementation.',
    objectives: ['Write a failing test first', 'Refactor safely with tests', 'Measure coverage meaningfully'],
    difficulty: 'intermediate', durationHours: 10,
    instructions: 'Choose a feature from your project backlog. Write at least five tests, implement until they pass, then refactor without changing behaviour.',
    completionCriteria: 'Tests pass, coverage reported, and a short design note explains trade-offs.',
    evidenceRequirements: 'Repository link and test output screenshot or CI log.',
    knowledgeCheck: { question: 'What is the main purpose of a unit test?', options: ['Increase line count', 'Verify one behaviour in isolation', 'Replace documentation', 'Slow down deployment'], correctIndex: 1 },
  },
  {
    domainCode: 'WEB', tier: 'foundation', title: 'Responsive layout rebuild',
    description: 'Reproduce a real page layout with semantic HTML and responsive CSS.',
    objectives: ['Use semantic landmarks', 'Apply Flexbox and Grid', 'Support three breakpoints'],
    difficulty: 'beginner', durationHours: 6,
    instructions: 'Pick a public page and rebuild its structure without copying source code. Use landmarks, labels and responsive units.',
    completionCriteria: 'Page works at 360px, 768px and 1280px with no horizontal scroll.',
    evidenceRequirements: 'Live link or repository plus screenshots at the three widths.',
    knowledgeCheck: { question: 'Which unit adapts to the root font size?', options: ['px', 'rem', 'vh', 'pt'], correctIndex: 1 },
  },
  {
    domainCode: 'WEB', tier: 'core', title: 'API-driven interface',
    description: 'Build an interface that loads, filters and displays data from an API with loading and error states.',
    objectives: ['Handle async states', 'Validate responses', 'Design empty states'],
    difficulty: 'intermediate', durationHours: 8,
    instructions: 'Consume a public API. Implement loading, empty, error and success states, plus a filter that works without a page reload.',
    completionCriteria: 'All four states demonstrated and a filter that updates results.',
    evidenceRequirements: 'Deployed link or recording plus repository.',
    knowledgeCheck: { question: 'What should the UI show while a request is still pending?', options: ['A blank screen', 'A loading indicator', 'An error', 'The previous error forever'], correctIndex: 1 },
  },
  {
    domainCode: 'NET', tier: 'core', title: 'Small network design and diagnosis',
    description: 'Design a segmented small-office network and document a troubleshooting run.',
    objectives: ['Subnet an address range', 'Explain VLAN separation', 'Use diagnostic tools methodically'],
    difficulty: 'intermediate', durationHours: 9,
    instructions: 'Design addressing for three departments. Build it in a simulator, break one link, and document the diagnosis using ping, traceroute and interface status.',
    completionCriteria: 'Addressing table, topology diagram and a fault report with the root cause.',
    evidenceRequirements: 'Packet Tracer file or diagram plus the fault report.',
    knowledgeCheck: { question: 'Which command traces the path packets take to a host?', options: ['ping', 'traceroute', 'netstat', 'arp'], correctIndex: 1 },
  },
  {
    domainCode: 'SEC', tier: 'core', title: 'Web vulnerability review',
    description: 'Assess a deliberately vulnerable practice application and write mitigation notes.',
    objectives: ['Identify injection and broken access control', 'Explain impact and likelihood', 'Recommend concrete mitigations'],
    difficulty: 'intermediate', durationHours: 8,
    instructions: 'Use a legal practice target. Record five findings with evidence, severity and a mitigation. Never test systems you do not own or have permission to test.',
    completionCriteria: 'Five documented findings, each with a working mitigation recommendation.',
    evidenceRequirements: 'Report PDF or repository with redacted evidence and a signed scope statement.',
    knowledgeCheck: { question: 'Which practice most directly prevents SQL injection?', options: ['Hiding error messages', 'Parameterised queries', 'Longer passwords', 'Renaming tables'], correctIndex: 1 },
  },
  {
    domainCode: 'DB', tier: 'foundation', title: 'Normalised schema from requirements',
    description: 'Turn a written scenario into a normalised relational schema with constraints.',
    objectives: ['Identify entities and relationships', 'Apply normalisation', 'Add keys and constraints'],
    difficulty: 'beginner', durationHours: 6,
    instructions: 'Model a library lending scenario. Produce an ERD, DDL and seed data, then justify each table.',
    completionCriteria: 'Schema in third normal form with working DDL and ten sample rows.',
    evidenceRequirements: 'SQL file and ERD image.',
    knowledgeCheck: { question: 'A foreign key primarily enforces what?', options: ['Referential integrity', 'Password length', 'File size', 'Network speed'], correctIndex: 0 },
  },
  {
    domainCode: 'DB', tier: 'core', title: 'Query performance investigation',
    description: 'Diagnose a slow query and improve it with evidence.',
    objectives: ['Read an execution plan', 'Add a justified index', 'Measure before and after'],
    difficulty: 'intermediate', durationHours: 7,
    instructions: 'Create a table with at least 100,000 rows, write a slow query, capture the plan, then optimise and measure again.',
    completionCriteria: 'Before/after timings and an execution plan comparison.',
    evidenceRequirements: 'SQL script plus timing output and a short explanation.',
    knowledgeCheck: { question: 'What does an index most directly improve?', options: ['Write durability', 'Read lookup speed', 'Backup size', 'User permissions'], correctIndex: 1 },
  },
  {
    domainCode: 'UX', tier: 'foundation', title: 'Usability review of a real interface',
    description: 'Review an interface against heuristics and test it with three users.',
    objectives: ['Apply usability heuristics', 'Run a short test', 'Prioritise findings'],
    difficulty: 'beginner', durationHours: 7,
    instructions: 'Choose an app you use. Run three short task-based tests, record friction, then prioritise fixes by impact and effort.',
    completionCriteria: 'Three test summaries and a prioritised recommendation list.',
    evidenceRequirements: 'Report with task scripts, observations and recommendations.',
    knowledgeCheck: { question: 'What is the main goal of a usability test?', options: ['Prove the design is perfect', 'Observe real users completing tasks', 'Collect marketing data', 'Test server load'], correctIndex: 1 },
  },
  {
    domainCode: 'SYS', tier: 'core', title: 'Linux service hardening',
    description: 'Deploy a service on Linux and harden it with documented controls.',
    objectives: ['Configure a systemd service', 'Apply least privilege', 'Collect logs'],
    difficulty: 'intermediate', durationHours: 8,
    instructions: 'Install a web service on a lab VM, run it as a dedicated user, enable a firewall, configure log rotation and record every change.',
    completionCriteria: 'Service reachable, runs unprivileged, firewall active, logs rotating.',
    evidenceRequirements: 'Command log and configuration files with explanations.',
    knowledgeCheck: { question: 'Why run a network service as a dedicated unprivileged user?', options: ['Faster responses', 'Limits the damage of a compromise', 'Smaller logs', 'Avoids DNS'], correctIndex: 1 },
  },
  {
    domainCode: 'CLOUD', tier: 'core', title: 'Deploy with an automated pipeline',
    description: 'Containerise an application and deploy it through an automated pipeline.',
    objectives: ['Write a container definition', 'Automate build and deploy', 'Add monitoring'],
    difficulty: 'intermediate', durationHours: 10,
    instructions: 'Containerise a small API, add a CI workflow that builds and deploys it, then add health monitoring and a cost note.',
    completionCriteria: 'Push to main triggers a successful deployment with a monitored health endpoint.',
    evidenceRequirements: 'Pipeline run link, public URL and a short cost/reliability note.',
    knowledgeCheck: { question: 'What does a CI pipeline primarily automate?', options: ['Design reviews', 'Building and validating changes', 'Hiring', 'Data entry'], correctIndex: 1 },
  },
  {
    domainCode: 'SUP', tier: 'foundation', title: 'Support ticket simulation',
    description: 'Work through realistic support tickets using a documented method.',
    objectives: ['Reproduce faults', 'Document resolution', 'Communicate plainly'],
    difficulty: 'beginner', durationHours: 5,
    instructions: 'Resolve five simulated tickets. For each, record symptoms, hypotheses, tests, resolution and a user-facing explanation.',
    completionCriteria: 'Five complete tickets with a user-friendly closing message.',
    evidenceRequirements: 'Knowledge-base entries or ticket export.',
    knowledgeCheck: { question: 'What is the best first step for an unfamiliar support issue?', options: ['Reinstall the operating system', 'Reproduce and gather symptoms', 'Close the ticket', 'Blame the network'], correctIndex: 1 },
  },
  {
    domainCode: 'DATA', tier: 'core', title: 'End-to-end dataset analysis',
    description: 'Clean, analyse and present a public dataset with stated assumptions.',
    objectives: ['Document cleaning decisions', 'Compute descriptive statistics', 'Select honest visualisations'],
    difficulty: 'intermediate', durationHours: 9,
    instructions: 'Choose a public dataset, document cleaning, answer three questions, and present two charts with a short narrative.',
    completionCriteria: 'Notebook or script, charts and a summary that states limitations.',
    evidenceRequirements: 'Repository or notebook plus exported charts.',
    knowledgeCheck: { question: 'A chart axis that does not start at zero can…', options: ['Improve accuracy', 'Exaggerate small differences', 'Remove outliers', 'Guarantee fairness'], correctIndex: 1 },
  },
];

export function buildActivityTemplates(
  domains: CompetencyDomain[],
  planId: string,
  studentId: string,
  options: { domainIds: string[]; perDomain?: number; timestamp: string },
): DevelopmentActivity[] {
  const domainByCode = Object.fromEntries(domains.map((domain) => [domain.code, domain]));
  const order: DevelopmentTier[] = ['foundation', 'core', 'advanced'];
  const selected = TEMPLATES.filter((template) => {
    const domain = domainByCode[template.domainCode];
    return domain ? options.domainIds.includes(domain.id) : false;
  }).slice(0, (options.perDomain ?? 2) * Math.max(1, options.domainIds.length));

  return selected.map((template, index) => {
    const domain = domainByCode[template.domainCode];
    return {
      id: uid('act'),
      planId,
      studentId,
      title: template.title,
      domainId: domain.id,
      description: template.description,
      objectives: template.objectives,
      difficulty: template.difficulty,
      tier: template.tier,
      durationHours: template.durationHours,
      instructions: template.instructions,
      completionCriteria: template.completionCriteria,
      knowledgeCheck: template.knowledgeCheck,
      evidenceRequirements: template.evidenceRequirements,
      status: 'pending',
      progressPct: 0,
      evidenceUrl: null,
      reflection: null,
      knowledgeCheckScore: null,
      startedAt: null,
      completedAt: null,
      order: order.indexOf(template.tier) * 100 + index,
    };
  });
}
