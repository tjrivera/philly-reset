export type ConversationMessage = {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: number;
};

export type ProfileDraft = {
  homeZip: string | null;
  neighborhood: string | null;
  ageRange: string | null;
  hoursPerMonth: string | null;
  preferredTimes: string[];
  issueTags: string[];
  actions: string[];
  skills: string[];
  tools: string[];
  mobilityNeeds: string | null;
  childcare: string | null;
  languages: string[];
};

export type ProfileDraftField = keyof ProfileDraft;
export type ProfileDraftUpdate = Partial<ProfileDraft>;

export type ConfidenceScores = {
  profileDraft: Record<ProfileDraftField, number>;
  suggestedIssues: number;
};

export type ProfileExtractRequest = {
  messages: ConversationMessage[];
};

export type ProfileExtractResponse = {
  profileDraft: ProfileDraft;
  suggestedIssues: string[];
  confidenceScores: ConfidenceScores;
};
