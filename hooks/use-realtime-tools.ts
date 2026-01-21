import { useCallback } from 'react';
import type { RealtimeServerEvent } from '../lib/realtime/types';

type ToolHandlers = {
  onProfileUpdate?: (draft: Record<string, unknown>) => void;
  onIssuesSuggest?: (issueTags: string[]) => void;
  onComplete?: (reason?: string) => void;
};

type ToolArguments = {
  draft?: Record<string, unknown>;
  issueTags?: string[];
  reason?: string;
};

export function useRealtimeTools(handlers: ToolHandlers) {
  return useCallback(
    (event: RealtimeServerEvent) => {
      if (event.type !== 'response.function_call_arguments.done') {
        return;
      }

      const name = typeof event.name === 'string' ? event.name : undefined;
      const rawArguments =
        typeof event.arguments === 'string'
          ? event.arguments
          : JSON.stringify(event.arguments ?? {});

      if (!name) {
        return;
      }

      let parsed: ToolArguments = {};
      try {
        parsed = JSON.parse(rawArguments) as ToolArguments;
      } catch {
        return;
      }

      if (name === 'profile.updateDraft' && parsed.draft) {
        handlers.onProfileUpdate?.(parsed.draft);
      }

      if (name === 'issues.suggest' && parsed.issueTags) {
        handlers.onIssuesSuggest?.(parsed.issueTags);
      }

      if (name === 'onboarding.complete') {
        handlers.onComplete?.(parsed.reason);
      }
    },
    [handlers]
  );
}
