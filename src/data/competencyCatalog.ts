import type { CompetencyDomain, CompetencySkill } from '../types';

/** Default IT competency framework. Administrators may extend or edit domains and skills. */
export const COMPETENCY_DOMAINS: CompetencyDomain[] = [
  { id: 'dom_se', code: 'SE', name: 'Software Development', description: 'Designing, implementing and testing maintainable software using programming fundamentals, data structures and version control.', color: '#0c91f0' },
  { id: 'dom_web', code: 'WEB', name: 'Web Development', description: 'Building responsive, accessible web interfaces and the APIs that serve them.', color: '#1fae9b' },
  { id: 'dom_net', code: 'NET', name: 'Networking', description: 'Understanding addressing, routing, switching, protocols and network troubleshooting.', color: '#6a97cd' },
  { id: 'dom_sec', code: 'SEC', name: 'Cybersecurity', description: 'Applying security fundamentals, threat awareness, hardening and incident response practices.', color: '#e05a6d' },
  { id: 'dom_db', code: 'DB', name: 'Database Management', description: 'Modelling relational data, writing queries and administering database systems.', color: '#8b6ad4' },
  { id: 'dom_ux', code: 'UX', name: 'UI/UX Design', description: 'Researching user needs, structuring information and designing usable interfaces.', color: '#e39a3b' },
  { id: 'dom_sys', code: 'SYS', name: 'Systems Administration', description: 'Installing, configuring and maintaining operating systems and server services.', color: '#4878b5' },
  { id: 'dom_cloud', code: 'CLOUD', name: 'Cloud Computing', description: 'Deploying and operating workloads on cloud platforms with cost and reliability awareness.', color: '#2bb3c0' },
  { id: 'dom_sup', code: 'SUP', name: 'IT Support', description: 'Diagnosing user issues, documenting solutions and communicating effectively with users.', color: '#5d9c6b' },
  { id: 'dom_data', code: 'DATA', name: 'Data Analytics', description: 'Collecting, cleaning, analysing and visualising data to support decisions.', color: '#c96a9b' },
];

const skill = (domainId: string, index: number, code: string, name: string, description: string): CompetencySkill => ({
  id: `skl_${domainId.replace('dom_', '')}_${index}`,
  domainId,
  code,
  name,
  description,
});

export const COMPETENCY_SKILLS: CompetencySkill[] = [
  skill('dom_se', 1, 'SE-01', 'Programming fundamentals', 'Variables, control flow, functions, error handling and clean code.'),
  skill('dom_se', 2, 'SE-02', 'Data structures & algorithms', 'Choosing appropriate structures and reasoning about complexity.'),
  skill('dom_se', 3, 'SE-03', 'Version control & testing', 'Branching, reviewing code and writing automated tests.'),
  skill('dom_web', 1, 'WEB-01', 'Semantic HTML & CSS', 'Accessible document structure and responsive layout.'),
  skill('dom_web', 2, 'WEB-02', 'Frontend frameworks', 'Component-based UI development with state management.'),
  skill('dom_web', 3, 'WEB-03', 'APIs & integration', 'Consuming and building HTTP APIs securely.'),
  skill('dom_net', 1, 'NET-01', 'IP addressing & subnetting', 'IPv4/IPv6 addressing and subnet design.'),
  skill('dom_net', 2, 'NET-02', 'Routing & switching', 'Configuring and troubleshooting network devices.'),
  skill('dom_net', 3, 'NET-03', 'Network diagnostics', 'Using standard tools to isolate connectivity faults.'),
  skill('dom_sec', 1, 'SEC-01', 'Security fundamentals', 'CIA triad, authentication, authorisation and least privilege.'),
  skill('dom_sec', 2, 'SEC-02', 'Vulnerability awareness', 'Common web and system weaknesses and mitigations.'),
  skill('dom_sec', 3, 'SEC-03', 'Incident response', 'Detecting, containing and documenting security events.'),
  skill('dom_db', 1, 'DB-01', 'Relational modelling', 'Normalisation, keys, constraints and relationships.'),
  skill('dom_db', 2, 'DB-02', 'SQL querying', 'Joins, aggregation, transactions and indexing.'),
  skill('dom_db', 3, 'DB-03', 'Database administration', 'Backups, access control and performance tuning.'),
  skill('dom_ux', 1, 'UX-01', 'User research', 'Interviews, personas and task analysis.'),
  skill('dom_ux', 2, 'UX-02', 'Interaction & visual design', 'Wireframes, prototypes and visual hierarchy.'),
  skill('dom_ux', 3, 'UX-03', 'Usability evaluation', 'Heuristic review and usability testing.'),
  skill('dom_sys', 1, 'SYS-01', 'Operating systems', 'File systems, permissions, processes and services.'),
  skill('dom_sys', 2, 'SYS-02', 'Server configuration', 'Provisioning services, logging and scheduled jobs.'),
  skill('dom_sys', 3, 'SYS-03', 'Automation & scripting', 'Shell or Python automation of routine operations.'),
  skill('dom_cloud', 1, 'CLOUD-01', 'Cloud fundamentals', 'Regions, identity, storage, compute and shared responsibility.'),
  skill('dom_cloud', 2, 'CLOUD-02', 'Deployment', 'Containers, CI/CD and infrastructure as code basics.'),
  skill('dom_cloud', 3, 'CLOUD-03', 'Operations & cost', 'Monitoring, scaling and cost-aware architecture.'),
  skill('dom_sup', 1, 'SUP-01', 'Troubleshooting method', 'Systematic isolation of hardware and software faults.'),
  skill('dom_sup', 2, 'SUP-02', 'Ticket documentation', 'Clear reproduction steps, notes and resolution records.'),
  skill('dom_sup', 3, 'SUP-03', 'User communication', 'Explaining technical issues to non-technical users.'),
  skill('dom_data', 1, 'DATA-01', 'Data preparation', 'Cleaning, transforming and validating datasets.'),
  skill('dom_data', 2, 'DATA-02', 'Analysis & statistics', 'Descriptive statistics and appropriate comparisons.'),
  skill('dom_data', 3, 'DATA-03', 'Visualisation & storytelling', 'Charts and narratives that support decisions.'),
];

export const DOMAIN_BY_ID = Object.fromEntries(COMPETENCY_DOMAINS.map((domain) => [domain.id, domain]));
export const DOMAIN_BY_CODE = Object.fromEntries(COMPETENCY_DOMAINS.map((domain) => [domain.code, domain]));
