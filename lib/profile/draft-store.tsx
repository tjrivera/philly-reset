import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { emptyProfileDraft } from './empty-draft';
import type { ProfileDraft } from './types';

type ProfileDraftContextValue = {
  profileDraft: ProfileDraft;
  suggestedIssues: string[];
  setProfileDraft: (draft: ProfileDraft) => void;
  updateProfileDraft: (partial: Partial<ProfileDraft>) => void;
  setSuggestedIssues: (issues: string[]) => void;
  resetProfileDraft: () => void;
};

const ProfileDraftContext = createContext<ProfileDraftContextValue | null>(null);

export function ProfileDraftProvider({ children }: { children: ReactNode }) {
  const [profileDraft, setProfileDraft] = useState<ProfileDraft>(() => ({
    ...emptyProfileDraft,
  }));
  const [suggestedIssues, setSuggestedIssues] = useState<string[]>([]);

  const updateProfileDraft = useCallback((partial: Partial<ProfileDraft>) => {
    setProfileDraft((current) => ({ ...current, ...partial }));
  }, []);

  const resetProfileDraft = useCallback(() => {
    setProfileDraft({ ...emptyProfileDraft });
    setSuggestedIssues([]);
  }, []);

  const value = useMemo(
    () => ({
      profileDraft,
      suggestedIssues,
      setProfileDraft,
      updateProfileDraft,
      setSuggestedIssues,
      resetProfileDraft,
    }),
    [
      profileDraft,
      suggestedIssues,
      setProfileDraft,
      updateProfileDraft,
      setSuggestedIssues,
      resetProfileDraft,
    ]
  );

  return <ProfileDraftContext.Provider value={value}>{children}</ProfileDraftContext.Provider>;
}

export function useProfileDraft() {
  const context = useContext(ProfileDraftContext);
  if (!context) {
    throw new Error('ProfileDraftProvider is missing in the app tree.');
  }
  return context;
}
