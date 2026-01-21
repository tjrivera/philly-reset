import { and, desc, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { follows, profiles } from './db/schema';

const OPENAI_REALTIME_SECRETS_URL = 'https://api.openai.com/v1/realtime/client_secrets';
const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';

interface Env {
  OPENAI_API_KEY: string;
  ALLOWED_ORIGINS?: string;
  REALTIME_MODEL?: string;
  REALTIME_EXPIRES_IN?: string;
  PROFILE_MODEL?: string;
  DB: D1Database;
}

type ClientSecretResponse = {
  client_secret?:
    | string
    | {
        value?: string;
        expires_at?: number;
      };
  expires_at?: number;
};

type TokenResponse = {
  token: string;
  expiresAt: number;
};

type ConversationMessage = {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: number;
};

type ProfileExtractRequest = {
  messages: ConversationMessage[];
};

type ProfileDraft = {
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

type ProfileExtractResponse = {
  profileDraft: ProfileDraft;
  suggestedIssues: string[];
  confidenceScores: {
    profileDraft: Record<keyof ProfileDraft, number>;
    suggestedIssues: number;
  };
};

type ProfileResponse = {
  profileDraft: ProfileDraft | null;
};

const EMPTY_PROFILE_DRAFT: ProfileDraft = {
  homeZip: null,
  neighborhood: null,
  ageRange: null,
  hoursPerMonth: null,
  preferredTimes: [],
  issueTags: [],
  actions: [],
  skills: [],
  tools: [],
  mobilityNeeds: null,
  childcare: null,
  languages: [],
};

type OrgMatch = {
  id: string;
  name: string;
  mission: string;
  issues: string[];
  reasons: string[];
};

type MatchesRequest = {
  issueTags?: string[];
};

type MatchesResponse = {
  matches: OrgMatch[];
};

type FeedItemType = 'event' | 'action' | 'update';

type FeedItem = {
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

type FeedResponse = {
  items: FeedItem[];
};


const PROFILE_SYSTEM_PROMPT = `You extract a civic onboarding profile for a Philadelphia resident.
Use only the conversation content. Do not infer ideology or add facts.
Return null for unknown scalar fields and empty arrays for unknown lists.
Normalize issue tags to short, Philly-relevant labels (no ideology labels).
Keep action preferences and skills concise (e.g., "attend_events", "software_engineering").`;

const PROFILE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['profileDraft', 'suggestedIssues', 'confidenceScores'],
  properties: {
    profileDraft: {
      type: 'object',
      additionalProperties: false,
      required: [
        'homeZip',
        'neighborhood',
        'ageRange',
        'hoursPerMonth',
        'preferredTimes',
        'issueTags',
        'actions',
        'skills',
        'tools',
        'mobilityNeeds',
        'childcare',
        'languages',
      ],
      properties: {
        homeZip: { type: ['string', 'null'] },
        neighborhood: { type: ['string', 'null'] },
        ageRange: { type: ['string', 'null'] },
        hoursPerMonth: { type: ['string', 'null'] },
        preferredTimes: { type: 'array', items: { type: 'string' } },
        issueTags: { type: 'array', items: { type: 'string' } },
        actions: { type: 'array', items: { type: 'string' } },
        skills: { type: 'array', items: { type: 'string' } },
        tools: { type: 'array', items: { type: 'string' } },
        mobilityNeeds: { type: ['string', 'null'] },
        childcare: { type: ['string', 'null'] },
        languages: { type: 'array', items: { type: 'string' } },
      },
    },
    suggestedIssues: { type: 'array', items: { type: 'string' } },
    confidenceScores: {
      type: 'object',
      additionalProperties: false,
      required: ['profileDraft', 'suggestedIssues'],
      properties: {
        profileDraft: {
          type: 'object',
          additionalProperties: false,
          required: [
            'homeZip',
            'neighborhood',
            'ageRange',
            'hoursPerMonth',
            'preferredTimes',
            'issueTags',
            'actions',
            'skills',
            'tools',
            'mobilityNeeds',
            'childcare',
            'languages',
          ],
          properties: {
            homeZip: { type: 'number', minimum: 0, maximum: 1 },
            neighborhood: { type: 'number', minimum: 0, maximum: 1 },
            ageRange: { type: 'number', minimum: 0, maximum: 1 },
            hoursPerMonth: { type: 'number', minimum: 0, maximum: 1 },
            preferredTimes: { type: 'number', minimum: 0, maximum: 1 },
            issueTags: { type: 'number', minimum: 0, maximum: 1 },
            actions: { type: 'number', minimum: 0, maximum: 1 },
            skills: { type: 'number', minimum: 0, maximum: 1 },
            tools: { type: 'number', minimum: 0, maximum: 1 },
            mobilityNeeds: { type: 'number', minimum: 0, maximum: 1 },
            childcare: { type: 'number', minimum: 0, maximum: 1 },
            languages: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
        suggestedIssues: { type: 'number', minimum: 0, maximum: 1 },
      },
    },
  },
};

const ORG_MATCHES: OrgMatch[] = [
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

const FEED_ITEMS: FeedItem[] = [
  {
    id: 'feed-001',
    type: 'event',
    title: 'Tenant rights clinic',
    summary: 'Get help with housing questions and connect with local organizers.',
    orgId: 'phl-housing-action',
    orgName: 'Philly Housing Action',
    issueTags: ['Housing justice'],
    publishedAt: '2026-01-16T18:00:00Z',
    startsAt: '2026-02-03T23:00:00Z',
    location: 'North Philly',
  },
  {
    id: 'feed-002',
    type: 'action',
    title: 'Call for safer bus shelters',
    summary: 'Quick call to support safer, well-lit bus stops in your corridor.',
    orgId: 'transit-forward-phl',
    orgName: 'Transit Forward Philly',
    issueTags: ['Transit access', 'Community safety'],
    publishedAt: '2026-01-16T16:30:00Z',
    timeEstimateMinutes: 5,
  },
  {
    id: 'feed-003',
    type: 'update',
    title: 'Mutual aid supply drive recap',
    summary: 'Thanks to everyone who helped restock neighborhood pantries.',
    orgId: 'neighborhood-mutual-aid',
    orgName: 'Neighborhood Mutual Aid',
    issueTags: ['Mutual aid', 'Food access'],
    publishedAt: '2026-01-15T20:10:00Z',
  },
  {
    id: 'feed-004',
    type: 'event',
    title: 'Youth justice town hall',
    summary: 'Community conversation on restorative safety and youth programs.',
    orgId: 'youth-justice-alliance',
    orgName: 'Youth Justice Alliance',
    issueTags: ['Youth programs', 'Community safety'],
    publishedAt: '2026-01-15T18:45:00Z',
    startsAt: '2026-02-10T00:00:00Z',
    location: 'West Philly',
  },
  {
    id: 'feed-005',
    type: 'action',
    title: 'Share your air quality story',
    summary: 'Submit a quick note to support a neighborhood clean air petition.',
    orgId: 'clean-air-phl',
    orgName: 'Clean Air Philly',
    issueTags: ['Climate resilience'],
    publishedAt: '2026-01-15T15:00:00Z',
    timeEstimateMinutes: 3,
  },
  {
    id: 'feed-006',
    type: 'update',
    title: 'Worker clinic scheduled for February',
    summary: 'Legal and workplace support sessions are planned for next month.',
    orgId: 'workers-rights-coalition',
    orgName: 'Workers Rights Coalition',
    issueTags: ['Workers rights'],
    publishedAt: '2026-01-14T22:20:00Z',
  },
  {
    id: 'feed-007',
    type: 'event',
    title: 'Community welcome dinner',
    summary: 'An evening to connect with immigrant families and local resources.',
    orgId: 'immigrant-support-network',
    orgName: 'Immigrant Support Network',
    issueTags: ['Immigrant support'],
    publishedAt: '2026-01-14T17:10:00Z',
    startsAt: '2026-02-05T23:30:00Z',
    location: 'South Philly',
  },
  {
    id: 'feed-008',
    type: 'action',
    title: 'Tutor sign-up survey',
    summary: 'Share your availability to support after-school tutoring sessions.',
    orgId: 'education-partners',
    orgName: 'Philly Education Partners',
    issueTags: ['Public education', 'Youth programs'],
    publishedAt: '2026-01-14T15:40:00Z',
    timeEstimateMinutes: 4,
  },
  {
    id: 'feed-009',
    type: 'update',
    title: 'Housing hotline volunteers needed',
    summary: 'Short shifts are open for intake and referral support.',
    orgId: 'phl-housing-action',
    orgName: 'Philly Housing Action',
    issueTags: ['Housing justice'],
    publishedAt: '2026-01-13T21:00:00Z',
  },
  {
    id: 'feed-010',
    type: 'event',
    title: 'Transit budget briefing',
    summary: 'Learn how upcoming budget changes affect SEPTA riders.',
    orgId: 'transit-forward-phl',
    orgName: 'Transit Forward Philly',
    issueTags: ['Transit access'],
    publishedAt: '2026-01-13T17:30:00Z',
    startsAt: '2026-02-02T23:30:00Z',
    location: 'Center City',
  },
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return withCors(new Response(null, { status: 204 }), request, env);
    }

    if (url.pathname === '/api/realtime/client-secret') {
      return handleRealtimeToken(request, env);
    }

    if (url.pathname === '/api/profile/extract') {
      return handleProfileExtract(request, env);
    }

    if (url.pathname === '/api/profile') {
      return handleProfile(request, env);
    }

    if (url.pathname === '/api/matches') {
      return handleMatches(request, env);
    }

    if (url.pathname === '/api/follows') {
      return handleFollows(request, env);
    }

    if (url.pathname.startsWith('/api/follows/')) {
      return handleFollowById(request, env);
    }

    if (url.pathname === '/api/feed') {
      return handleFeed(request, env);
    }

    return withCors(new Response('Not found', { status: 404 }), request, env);
  },
};

async function handleRealtimeToken(request: Request, env: Env) {
  if (request.method !== 'POST') {
    return withCors(new Response('Method not allowed', { status: 405 }), request, env);
  }

  if (!env.OPENAI_API_KEY) {
    return withCors(
      new Response('Missing OPENAI_API_KEY binding.', { status: 500 }),
      request,
      env
    );
  }

  const expiresIn = parseExpiresIn(env.REALTIME_EXPIRES_IN);

  const payload = {
    expires_in: expiresIn,
    session: {
      model: env.REALTIME_MODEL ?? 'gpt-realtime',
    },
  };

  const response = await fetch(OPENAI_REALTIME_SECRETS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const message = await response.text();
    return withCors(
      new Response(`OpenAI error (${response.status}): ${message}`, { status: 502 }),
      request,
      env
    );
  }

  const data = (await response.json()) as ClientSecretResponse;
  const tokenResponse = parseClientSecret(data);

  if (!tokenResponse) {
    return withCors(
      new Response('Unexpected OpenAI response shape.', { status: 502 }),
      request,
      env
    );
  }

  return withCors(
    json(tokenResponse, {
      headers: {
        'Cache-Control': 'no-store',
      },
    }),
    request,
    env
  );
}

async function handleProfileExtract(request: Request, env: Env) {
  if (request.method !== 'POST') {
    return withCors(new Response('Method not allowed', { status: 405 }), request, env);
  }

  if (!env.OPENAI_API_KEY) {
    return withCors(
      new Response('Missing OPENAI_API_KEY binding.', { status: 500 }),
      request,
      env
    );
  }

  let body: ProfileExtractRequest;
  try {
    body = (await request.json()) as ProfileExtractRequest;
  } catch {
    return withCors(new Response('Invalid JSON body.', { status: 400 }), request, env);
  }

  if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
    return withCors(new Response('Missing messages.', { status: 400 }), request, env);
  }

  const sanitizedMessages = body.messages
    .filter((message) => isValidMessage(message))
    .map((message) => ({
      role: message.role,
      content: message.content.trim(),
    }))
    .filter((message) => message.content.length > 0);

  if (sanitizedMessages.length === 0) {
    return withCors(new Response('No usable transcript messages.', { status: 400 }), request, env);
  }

  const input = [{ role: 'system', content: PROFILE_SYSTEM_PROMPT }, ...sanitizedMessages];

  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.PROFILE_MODEL ?? 'gpt-4o-mini',
      input,
      text: {
        format: {
          type: 'json_schema',
          name: 'profile_extract',
          strict: true,
          schema: PROFILE_SCHEMA,
        },
      },
      temperature: 0,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    return withCors(
      new Response(`OpenAI error (${response.status}): ${message}`, { status: 502 }),
      request,
      env
    );
  }

  const data = await response.json();
  const output = extractStructuredOutput(data);

  if (!output) {
    return withCors(
      new Response('Unexpected OpenAI response shape.', { status: 502 }),
      request,
      env
    );
  }

  return withCors(
    json(output, {
      headers: {
        'Cache-Control': 'no-store',
      },
    }),
    request,
    env
  );
}

async function handleProfile(request: Request, env: Env) {
  if (!env.DB) {
    return withCors(new Response('Missing DB binding.', { status: 500 }), request, env);
  }

  if (request.method === 'GET') {
    return handleGetProfile(request, env);
  }

  if (request.method === 'POST') {
    return handleSaveProfile(request, env);
  }

  if (request.method === 'PATCH') {
    return handlePatchProfile(request, env);
  }

  return withCors(new Response('Method not allowed', { status: 405 }), request, env);
}

async function handleGetProfile(request: Request, env: Env) {
  const db = drizzle(env.DB);
  const userId = getUserIdFromQuery(request);

  if (!userId) {
    return withCors(new Response('Missing userId.', { status: 400 }), request, env);
  }

  const result = await db
    .select({
      profileJson: profiles.profileJson,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const record = result[0];
  const profileDraft = record ? parseProfileDraft(record.profileJson) : null;

  return withCors(
    json({ profileDraft } satisfies ProfileResponse, {
      headers: { 'Cache-Control': 'no-store' },
    }),
    request,
    env
  );
}

async function handleSaveProfile(request: Request, env: Env) {
  const db = drizzle(env.DB);

  let body: { userId?: unknown; profileDraft?: unknown };
  try {
    body = (await request.json()) as { userId?: unknown; profileDraft?: unknown };
  } catch {
    return withCors(new Response('Invalid JSON body.', { status: 400 }), request, env);
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!userId) {
    return withCors(new Response('Missing userId.', { status: 400 }), request, env);
  }

  const normalizedDraft = normalizeProfileDraft(body.profileDraft);
  if (!normalizedDraft) {
    return withCors(new Response('Missing profileDraft.', { status: 400 }), request, env);
  }

  const now = sql`datetime('now')`;
  const profileJson = JSON.stringify(normalizedDraft);

  await db
    .insert(profiles)
    .values({
      userId,
      profileJson,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [profiles.userId],
      set: {
        profileJson,
        updatedAt: now,
      },
    });

  return withCors(
    json({ profileDraft: normalizedDraft } satisfies ProfileResponse, {
      headers: { 'Cache-Control': 'no-store' },
    }),
    request,
    env
  );
}

async function handlePatchProfile(request: Request, env: Env) {
  const db = drizzle(env.DB);

  let body: { userId?: unknown; profileDraft?: unknown };
  try {
    body = (await request.json()) as { userId?: unknown; profileDraft?: unknown };
  } catch {
    return withCors(new Response('Invalid JSON body.', { status: 400 }), request, env);
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!userId) {
    return withCors(new Response('Missing userId.', { status: 400 }), request, env);
  }

  const update = normalizeProfileDraftUpdate(body.profileDraft);
  if (!update) {
    return withCors(new Response('Missing profileDraft update.', { status: 400 }), request, env);
  }

  const result = await db
    .select({
      profileJson: profiles.profileJson,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const record = result[0];
  const baseDraft = record
    ? parseProfileDraft(record.profileJson) ?? EMPTY_PROFILE_DRAFT
    : EMPTY_PROFILE_DRAFT;
  const mergedDraft = normalizeProfileDraft({ ...baseDraft, ...update }) ?? baseDraft;
  const profileJson = JSON.stringify(mergedDraft);
  const now = sql`datetime('now')`;

  await db
    .insert(profiles)
    .values({
      userId,
      profileJson,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [profiles.userId],
      set: {
        profileJson,
        updatedAt: now,
      },
    });

  return withCors(
    json({ profileDraft: mergedDraft } satisfies ProfileResponse, {
      headers: { 'Cache-Control': 'no-store' },
    }),
    request,
    env
  );
}

async function handleMatches(request: Request, env: Env) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    return withCors(new Response('Method not allowed', { status: 405 }), request, env);
  }

  let issueTags: string[] = [];
  if (request.method === 'POST') {
    try {
      const body = (await request.json()) as MatchesRequest;
      if (Array.isArray(body.issueTags)) {
        issueTags = body.issueTags;
      }
    } catch {
      return withCors(new Response('Invalid JSON body.', { status: 400 }), request, env);
    }
  } else {
    const query = new URL(request.url);
    const value = query.searchParams.get('issueTags');
    if (value) {
      issueTags = value.split(',').map((entry) => entry.trim());
    }
  }

  const ranked = rankMatches(issueTags);
  const response: MatchesResponse = { matches: ranked };

  return withCors(
    json(response, {
      headers: {
        'Cache-Control': 'no-store',
      },
    }),
    request,
    env
  );
}

async function handleFeed(request: Request, env: Env) {
  if (request.method !== 'GET') {
    return withCors(new Response('Method not allowed', { status: 405 }), request, env);
  }

  const url = new URL(request.url);
  const issueTags = parseCsv(url.searchParams.get('issueTags'));
  const orgIds = parseCsv(url.searchParams.get('orgIds'));
  const types = parseCsv(url.searchParams.get('types')) as FeedItemType[];

  const items = filterFeedItems(FEED_ITEMS, issueTags, orgIds, types);
  const response: FeedResponse = { items };

  return withCors(
    json(response, {
      headers: {
        'Cache-Control': 'no-store',
      },
    }),
    request,
    env
  );
}

async function handleFollows(request: Request, env: Env) {
  if (request.method === 'GET') {
    return handleListFollows(request, env);
  }

  if (request.method !== 'POST') {
    return withCors(new Response('Method not allowed', { status: 405 }), request, env);
  }

  if (!env.DB) {
    return withCors(new Response('Missing DB binding.', { status: 500 }), request, env);
  }

  const db = drizzle(env.DB);

  try {
    const body = (await request.json()) as {
      userId?: string;
      orgId?: string;
      actions?: unknown;
    };
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const orgId = typeof body.orgId === 'string' ? body.orgId.trim() : '';
    const actions = normalizeActions(body.actions);

    if (!userId) {
      return withCors(new Response('Missing userId.', { status: 400 }), request, env);
    }

    if (!orgId) {
      return withCors(new Response('Missing orgId.', { status: 400 }), request, env);
    }

    const actionsValue = actions.length > 0 ? JSON.stringify(actions) : null;
    const now = sql`datetime('now')`;

    await db
      .insert(follows)
      .values({
        userId,
        orgId,
        actions: actionsValue,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [follows.userId, follows.orgId],
        set: {
          actions: actionsValue,
          updatedAt: now,
        },
      });

    return withCors(json({ ok: true, orgId, actions }), request, env);
  } catch {
    return withCors(new Response('Invalid JSON body.', { status: 400 }), request, env);
  }
}

async function handleListFollows(request: Request, env: Env) {
  if (!env.DB) {
    return withCors(new Response('Missing DB binding.', { status: 500 }), request, env);
  }

  const db = drizzle(env.DB);

  const userId = getUserIdFromQuery(request);
  if (!userId) {
    return withCors(new Response('Missing userId.', { status: 400 }), request, env);
  }

  const result = await db
    .select({
      orgId: follows.orgId,
      actions: follows.actions,
    })
    .from(follows)
    .where(eq(follows.userId, userId))
    .orderBy(desc(follows.createdAt));

  const followsList = result.map((row) => ({
    orgId: row.orgId,
    actions: parseActions(row.actions),
  }));

  return withCors(json({ follows: followsList }), request, env);
}

async function handleFollowById(request: Request, env: Env) {
  if (request.method !== 'DELETE') {
    return withCors(new Response('Method not allowed', { status: 405 }), request, env);
  }

  if (!env.DB) {
    return withCors(new Response('Missing DB binding.', { status: 500 }), request, env);
  }

  const db = drizzle(env.DB);

  const userId = getUserIdFromQuery(request);
  if (!userId) {
    return withCors(new Response('Missing userId.', { status: 400 }), request, env);
  }

  const url = new URL(request.url);
  const orgId = url.pathname.replace('/api/follows/', '').trim();

  if (!orgId) {
    return withCors(new Response('Missing orgId.', { status: 400 }), request, env);
  }

  await db
    .delete(follows)
    .where(and(eq(follows.userId, userId), eq(follows.orgId, orgId)));

  return withCors(json({ ok: true, orgId }), request, env);
}

function parseExpiresIn(value?: string) {
  if (!value) {
    return 600;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return 600;
  }
  return Math.min(Math.max(parsed, 10), 7200);
}

function parseClientSecret(data: ClientSecretResponse): TokenResponse | null {
  if (typeof data.client_secret === 'string') {
    return {
      token: data.client_secret,
      expiresAt: data.expires_at ?? Math.floor(Date.now() / 1000) + 600,
    };
  }

  if (data.client_secret && typeof data.client_secret.value === 'string') {
    return {
      token: data.client_secret.value,
      expiresAt: data.client_secret.expires_at ?? Math.floor(Date.now() / 1000) + 600,
    };
  }

  return null;
}

function extractStructuredOutput(data: unknown): ProfileExtractResponse | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  if (hasProfileFields(data)) {
    return data as ProfileExtractResponse;
  }

  const outputText = (data as { output_text?: unknown }).output_text;
  if (outputText) {
    const parsed = normalizeStructuredOutput(outputText);
    if (parsed) {
      return parsed;
    }
  }

  const content = (data as { content?: unknown }).content;
  if (typeof content === 'string') {
    const parsed = normalizeStructuredOutput(content);
    if (parsed) {
      return parsed;
    }
  }

  const output = (data as { output?: unknown }).output;
  if (Array.isArray(output)) {
    for (const item of output) {
      const maybe = extractFromOutputItem(item);
      if (maybe) {
        return maybe;
      }
    }
  }

  return null;
}

function extractFromOutputItem(item: unknown): ProfileExtractResponse | null {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const content = (item as { content?: unknown }).content;
  if (!Array.isArray(content)) {
    return null;
  }

  for (const part of content) {
    if (!part || typeof part !== 'object') {
      continue;
    }
    const text = (part as { text?: unknown }).text;
    if (typeof text === 'string') {
      const parsed = normalizeStructuredOutput(text);
      if (parsed) {
        return parsed;
      }
    }
  }

  return null;
}

function normalizeStructuredOutput(value: unknown): ProfileExtractResponse | null {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (hasProfileFields(parsed)) {
        return parsed as ProfileExtractResponse;
      }
    } catch {
      return null;
    }
  }

  if (hasProfileFields(value)) {
    return value as ProfileExtractResponse;
  }

  return null;
}

function hasProfileFields(value: unknown): value is ProfileExtractResponse {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.profileDraft === 'object' &&
    Array.isArray(record.suggestedIssues) &&
    typeof record.confidenceScores === 'object'
  );
}

function isValidMessage(message: ConversationMessage) {
  return (
    message &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string'
  );
}

function json(body: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
}

function withCors(response: Response, request: Request, env: Env) {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  const allowOrigin = allowed.length === 0 ? '*' : allowed.includes(origin) ? origin : '';

  if (allowOrigin) {
    response.headers.set('Access-Control-Allow-Origin', allowOrigin);
  }

  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  response.headers.set('Access-Control-Max-Age', '86400');
  return response;
}

function parseAllowedOrigins(value?: string) {
  if (!value) {
    return [];
  }
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseCsv(value: string | null) {
  if (!value) {
    return [];
  }
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getUserIdFromQuery(request: Request) {
  const url = new URL(request.url);
  return url.searchParams.get('userId')?.trim() ?? '';
}

function normalizeActions(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((entry) => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((entry) => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function normalizeNullableString(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeProfileDraft(value: unknown): ProfileDraft | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as Record<string, unknown>;
  return {
    homeZip: normalizeNullableString(record.homeZip),
    neighborhood: normalizeNullableString(record.neighborhood),
    ageRange: normalizeNullableString(record.ageRange),
    hoursPerMonth: normalizeNullableString(record.hoursPerMonth),
    preferredTimes: normalizeStringArray(record.preferredTimes),
    issueTags: normalizeStringArray(record.issueTags),
    actions: normalizeStringArray(record.actions),
    skills: normalizeStringArray(record.skills),
    tools: normalizeStringArray(record.tools),
    mobilityNeeds: normalizeNullableString(record.mobilityNeeds),
    childcare: normalizeNullableString(record.childcare),
    languages: normalizeStringArray(record.languages),
  };
}

function normalizeProfileDraftUpdate(value: unknown): Partial<ProfileDraft> | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as Record<string, unknown>;
  const update: Partial<ProfileDraft> = {};

  if ('homeZip' in record) update.homeZip = normalizeNullableString(record.homeZip);
  if ('neighborhood' in record)
    update.neighborhood = normalizeNullableString(record.neighborhood);
  if ('ageRange' in record) update.ageRange = normalizeNullableString(record.ageRange);
  if ('hoursPerMonth' in record)
    update.hoursPerMonth = normalizeNullableString(record.hoursPerMonth);
  if ('preferredTimes' in record)
    update.preferredTimes = normalizeStringArray(record.preferredTimes);
  if ('issueTags' in record) update.issueTags = normalizeStringArray(record.issueTags);
  if ('actions' in record) update.actions = normalizeStringArray(record.actions);
  if ('skills' in record) update.skills = normalizeStringArray(record.skills);
  if ('tools' in record) update.tools = normalizeStringArray(record.tools);
  if ('mobilityNeeds' in record)
    update.mobilityNeeds = normalizeNullableString(record.mobilityNeeds);
  if ('childcare' in record) update.childcare = normalizeNullableString(record.childcare);
  if ('languages' in record) update.languages = normalizeStringArray(record.languages);

  return Object.keys(update).length > 0 ? update : null;
}

function parseActions(value: string | null) {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((entry) => typeof entry === 'string');
    }
  } catch {
    return [];
  }
  return [];
}

function parseProfileDraft(value: string | null): ProfileDraft | null {
  if (!value) {
    return null;
  }
  try {
    const parsed = JSON.parse(value);
    return normalizeProfileDraft(parsed);
  } catch {
    return null;
  }
}

function rankMatches(issueTags: string[]) {
  if (issueTags.length === 0) {
    return ORG_MATCHES;
  }

  const normalized = issueTags.map((tag) => tag.toLowerCase().trim()).filter(Boolean);

  return [...ORG_MATCHES].sort((a, b) => {
    const scoreA = scoreMatch(a, normalized);
    const scoreB = scoreMatch(b, normalized);
    return scoreB - scoreA;
  });
}

function scoreMatch(match: OrgMatch, normalizedTags: string[]) {
  if (normalizedTags.length === 0) {
    return 0;
  }
  const matchTags = match.issues.map((tag) => tag.toLowerCase());
  return normalizedTags.reduce((score, tag) => {
    return score + (matchTags.includes(tag) ? 1 : 0);
  }, 0);
}

function filterFeedItems(
  items: FeedItem[],
  issueTags: string[],
  orgIds: string[],
  types: FeedItemType[]
) {
  const normalizedTags = issueTags.map((tag) => tag.toLowerCase());
  const orgSet = new Set(orgIds);
  const typeSet = new Set(types);

  return items
    .filter((item) => {
      if (normalizedTags.length > 0) {
        const itemTags = item.issueTags.map((tag) => tag.toLowerCase());
        if (!normalizedTags.some((tag) => itemTags.includes(tag))) {
          return false;
        }
      }
      if (orgSet.size > 0 && !orgSet.has(item.orgId)) {
        return false;
      }
      if (typeSet.size > 0 && !typeSet.has(item.type)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
