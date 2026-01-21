import { useEffect, useMemo, useState } from 'react';
import { FEED_ITEMS } from '../feeds/fixtures';
import type { FeedItem, FeedItemType } from '../feeds/types';
import { fetchFeed } from '../lib/feed/api';

type FeedFilters = {
  issueTags: string[];
  orgIds: string[];
  types: FeedItemType[];
};

export function useFeed(filters: FeedFilters) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const issueKey = filters.issueTags.join('|');
  const orgKey = filters.orgIds.join('|');
  const typeKey = filters.types.join('|');

  useEffect(() => {
    let isMounted = true;
    setStatus('loading');
    setError(null);

    fetchFeed(filters)
      .then((data) => {
        if (!isMounted) {
          return;
        }
        setItems(data);
        setStatus('idle');
      })
      .catch((err) => {
        if (!isMounted) {
          return;
        }
        setItems(filterFeedItems(FEED_ITEMS, filters));
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Unable to load feed.');
      });

    return () => {
      isMounted = false;
    };
  }, [issueKey, orgKey, typeKey]);

  return useMemo(
    () => ({
      items,
      status,
      error,
      isLoading: status === 'loading',
    }),
    [items, status, error]
  );
}

function filterFeedItems(items: FeedItem[], filters: FeedFilters) {
  const issueTags = filters.issueTags.map((tag) => tag.toLowerCase());
  const orgIds = new Set(filters.orgIds);
  const types = new Set(filters.types);

  return items
    .filter((item) => {
      if (issueTags.length > 0) {
        const itemTags = item.issueTags.map((tag) => tag.toLowerCase());
        if (!issueTags.some((tag) => itemTags.includes(tag))) {
          return false;
        }
      }
      if (orgIds.size > 0 && !orgIds.has(item.orgId)) {
        return false;
      }
      if (types.size > 0 && !types.has(item.type)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
