import type { ProfileDraft } from './types';

type HighlightItem = {
  label: string;
  value: string;
};

export function getProfileHighlights(profileDraft: ProfileDraft): HighlightItem[] {
  const highlights: HighlightItem[] = [
    {
      label: 'Location',
      value: [profileDraft.neighborhood, profileDraft.homeZip]
        .filter(Boolean)
        .join(' · '),
    },
    {
      label: 'Availability',
      value: profileDraft.hoursPerMonth ?? '',
    },
    {
      label: 'Preferred times',
      value: profileDraft.preferredTimes.join(', '),
    },
    {
      label: 'Actions',
      value: profileDraft.actions.join(', '),
    },
    {
      label: 'Skills',
      value: profileDraft.skills.join(', '),
    },
    {
      label: 'Tools',
      value: profileDraft.tools.join(', '),
    },
    {
      label: 'Constraints',
      value: [
        profileDraft.mobilityNeeds,
        profileDraft.childcare,
        profileDraft.languages.join(', '),
      ]
        .filter(Boolean)
        .join(' · '),
    },
  ];

  return highlights;
}

export function getFilledProfileFieldCount(profileDraft: ProfileDraft) {
  return Object.values(profileDraft).filter((value) => {
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    if (typeof value === 'string') {
      return value.trim().length > 0;
    }
    return value !== null;
  }).length;
}
