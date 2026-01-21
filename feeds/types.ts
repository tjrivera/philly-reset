export type FeedItemType = 'event' | 'action' | 'update';

export type FeedItem = {
  id: string;
  type: FeedItemType;
  title: string;
  summary: string;
  orgId: string;
  orgName: string;
  issueTags: string[];
  publishedAt: string;
  startsAt?: string;
  location?: string;
  timeEstimateMinutes?: number;
  sourceUrl?: string;
};
