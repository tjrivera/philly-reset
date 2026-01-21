import type { OrgMatch } from './types';
import { ACTION_OPTIONS } from '../constants/profile-options';

export const ORG_MATCHES: OrgMatch[] = [
  {
    id: 'phl-housing-action',
    name: 'Philly Housing Action',
    mission: 'Supports tenant stability, neighborhood resources, and fair housing access.',
    issues: ['Housing justice', 'Community safety'],
    reasons: [
      'Issue overlap with housing and neighborhood stability.',
      'Offers monthly volunteer orientations and tenant support shifts.',
      'Welcomes tech and comms volunteers.',
    ],
  },
  {
    id: 'neighborhood-mutual-aid',
    name: 'Neighborhood Mutual Aid',
    mission: 'Coordinates local support networks for food, supplies, and care.',
    issues: ['Mutual aid', 'Food access'],
    reasons: [
      'Aligns with mutual aid and food access priorities.',
      'Short, time-boxed volunteer shifts are available.',
      'Opportunities to help with logistics and data entry.',
    ],
  },
  {
    id: 'transit-forward-phl',
    name: 'Transit Forward Philly',
    mission: 'Advocates for reliable, accessible public transit across the city.',
    issues: ['Transit access', 'Climate resilience'],
    reasons: [
      'Transit access and climate resilience align with your interests.',
      'Regular public meetings and advocacy campaigns.',
      'Research and policy support needed for upcoming initiatives.',
    ],
  },
  {
    id: 'youth-justice-alliance',
    name: 'Youth Justice Alliance',
    mission: 'Supports youth programs and restorative community initiatives.',
    issues: ['Youth programs', 'Community safety'],
    reasons: [
      'Focuses on youth programs and safer communities.',
      'Flexible volunteering for events and workshops.',
      'Opportunities for mentoring and program support.',
    ],
  },
  {
    id: 'clean-air-phl',
    name: 'Clean Air Philly',
    mission: 'Builds neighborhood-led campaigns for healthier air and green spaces.',
    issues: ['Climate resilience', 'Community safety'],
    reasons: [
      'Climate resilience is a shared focus.',
      'Campaigns include data collection and outreach.',
      'Remote-friendly research tasks are available.',
    ],
  },
  {
    id: 'workers-rights-coalition',
    name: 'Workers Rights Coalition',
    mission: 'Organizes for fair workplaces and worker protections.',
    issues: ['Workers rights', 'Community safety'],
    reasons: [
      'Workers rights is one of your selected issues.',
      'Phonebank and event support are available.',
      'Needs volunteer support for research and logistics.',
    ],
  },
  {
    id: 'immigrant-support-network',
    name: 'Immigrant Support Network',
    mission: 'Provides resources and advocacy for immigrant communities.',
    issues: ['Immigrant support', 'Community safety'],
    reasons: [
      'Issue overlap with immigrant support.',
      'Multilingual volunteer opportunities available.',
      'Rapid response shifts are short and time-bound.',
    ],
  },
  {
    id: 'education-partners',
    name: 'Philly Education Partners',
    mission: 'Supports public schools with tutoring, supplies, and family resources.',
    issues: ['Public education', 'Youth programs'],
    reasons: [
      'Public education and youth programs are central to their work.',
      'Weekend tutoring and supply drives are available.',
      'Comms and planning support needed for campaigns.',
    ],
  },
];

export const HELP_ACTIONS = ACTION_OPTIONS;
