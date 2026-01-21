import { runEtl } from './etl';

interface Env {
  DB: D1Database;
  ETL_ENABLED?: string;
  ETL_DRY_RUN?: string;
}

export default {
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(handleScheduledEtl(env));
  },
};

async function handleScheduledEtl(env: Env) {
  try {
    const summary = await runEtl(env);
    console.log('etl_run', summary);
  } catch (error) {
    console.error('etl_run_failed', error);
  }
}
