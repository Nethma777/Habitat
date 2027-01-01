// What the screens may know about a person. Never a password or PIN, not even in its stored form.
export const publicUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  emailConfirmed: row.email_confirmed_at !== null,
  timeZone: row.time_zone,
  weekStart: row.week_start,
  textSize: row.text_size,
  reducedMotion: row.reduced_motion,
  recapsSeen: row.recaps_seen,
  hasPin: Boolean(row.pin_hash),
  isLocked: Boolean(row.isLocked), // right after logging in, a device is open
});
