import type { RealtimeToolDefinition } from './types';

export const ONBOARDING_TOOLS: RealtimeToolDefinition[] = [
  {
    type: 'function',
    name: 'profile.updateDraft',
    description: 'Patch the local onboarding profile draft with new fields.',
    parameters: {
      type: 'object',
      properties: {
        draft: { type: 'object', description: 'Partial profile fields to merge.' },
      },
      required: ['draft'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'issues.suggest',
    description: 'Suggest issue tags inferred from the conversation.',
    parameters: {
      type: 'object',
      properties: {
        issueTags: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['issueTags'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'onboarding.complete',
    description: 'End the onboarding session when enough information is gathered.',
    parameters: {
      type: 'object',
      properties: {
        reason: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
];
