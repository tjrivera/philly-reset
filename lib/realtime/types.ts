export type TranscriptRole = 'user' | 'assistant';

export type RealtimeServerEvent = {
  type: string;
  [key: string]: unknown;
};

export type RealtimeToolDefinition = {
  type: 'function';
  name: string;
  description?: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
    additionalProperties?: boolean;
  };
};

export type RealtimeSessionOptions = {
  model: string;
  voice: string;
  instructions: string;
  tools?: RealtimeToolDefinition[];
  onEvent?: (event: RealtimeServerEvent) => void;
};

export type RealtimeClientEvent = {
  type: string;
  [key: string]: unknown;
};

export type RealtimeSessionHandle = {
  sendEvent: (event: RealtimeClientEvent) => void;
  disconnect: () => Promise<void>;
  setMuted: (muted: boolean) => void;
};
