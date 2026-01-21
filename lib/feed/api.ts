import { getApiBaseUrl } from '../api/base-url';
import type { FeedItem, FeedItemType } from '../../feeds/types';

type FeedResponse = {
  items: FeedItem[];
};

type FeedFilters = {
  issueTags?: string[];
  orgIds?: string[];
  types?: FeedItemType[];
};

export async function fetchFeed(filters: FeedFilters) {
  const params = new URLSearchParams();
  if (filters.issueTags && filters.issueTags.length > 0) {
    params.set('issueTags', filters.issueTags.join(','));
  }
  if (filters.orgIds && filters.orgIds.length > 0) {
    params.set('orgIds', filters.orgIds.join(','));
  }
  if (filters.types && filters.types.length > 0) {
    params.set('types', filters.types.join(','));
  }

  const query = params.toString();
  const response = await fetch(`${getApiBaseUrl()}/api/feed${query ? `?${query}` : ''}`);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Feed request failed (${response.status}): ${message}`);
  }

  const data = (await response.json()) as FeedResponse;
  return data.items;
}
