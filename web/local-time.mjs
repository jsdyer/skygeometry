// Some browsers still turn these clocks back in November 2026. Check that
// first winter before applying a fallback so newer IANA rules stay in charge.
// Provincial and territorial sources are linked in the README. Adapted from CoolCode Nightfinder.
const winterOffsets = new Map([
  ['America/Vancouver', 7], ['America/Edmonton', 6],
  ['America/Yellowknife', 6], ['America/Inuvik', 6],
]);
const staleZones = new Map();
const november = Date.parse('2026-11-01T00:00:00Z');
export function localFormatter(locale, options) {
  const normal = new Intl.DateTimeFormat(locale, options);
  const zone = normal.resolvedOptions().timeZone;
  const offset = winterOffsets.get(zone);
  if (!offset) return normal;
  if (!staleZones.has(zone)) {
    const probe = new Intl.DateTimeFormat('en-CA', {timeZone:zone, hour:'2-digit', hourCycle:'h23'});
    staleZones.set(zone, Number(probe.format(Date.UTC(2026,11,1,12))) !== 12 - offset);
  }
  if (!staleZones.get(zone)) return normal;
  // Etc/GMT uses the opposite sign to the ordinary UTC offset.
  const fixed = new Intl.DateTimeFormat(locale, {...options, timeZone: 'Etc/GMT+' + offset});
  const at = instant => +instant >= november ? fixed : normal;
  return {
    format: instant => at(instant).format(instant),
    formatToParts: instant => at(instant).formatToParts(instant),
  };
}
