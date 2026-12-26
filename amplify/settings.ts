/**
 * Event settings. These become AppSync environment variables that the
 * resolvers read at runtime (ctx.env). Change them here and push to redeploy.
 *
 * The group code is NOT here: it comes from the GROUP_CODE environment variable
 * set in the Amplify console (Hosting -> Environment variables), so it never
 * appears in the repository. See backend.ts.
 *
 * Times are in UTC. Nicosia is UTC+2 after the clocks change on 25 Oct 2026.
 */
/**
 * How long the public AppSync API key lasts, counted from each deploy (365 is AWS's maximum).
 * When it runs out the site can't load the homes, so redeploy at least once within this time.
 * The demo site shows the date and a reminder (see src/App.tsx).
 */
export const API_KEY_DAYS = 365;

export const EVENT_SETTINGS = {
  /** After this moment the map shows nothing and no changes are accepted. 1 Nov 2026, 02:00 Nicosia. */
  HIDE_AT: '2026-11-01T00:00:00Z',
  /** Entries are stamped to be deleted automatically (DynamoDB TTL) from this moment. 8 Nov 2026, 02:00 Nicosia. */
  DELETE_AT: '2026-11-08T00:00:00Z',
};
