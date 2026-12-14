export const maxSkylineBytes = 65536;

export function readSkyline(text) {
  if (text.length > maxSkylineBytes) throw Error("Skyline files must be 64 KiB or smaller.");
  let data;
  try { data = JSON.parse(text); } catch { /* Explain format errors below. */ }
  if (data?.format !== "sunledger-skyline-v1")
    throw Error("Choose a Skyline JSON file from Sun Ledger’s Terrain sunrise page.");
  const { latitude, longitude, timeZone, model, samples, retrieved } = data;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180)
    throw Error("The skyline needs valid coordinates.");
  if (typeof timeZone !== "string" || !timeZone || timeZone.length > 80)
    throw Error("The skyline needs a time zone.");
  try { new Intl.DateTimeFormat("en", { timeZone }); }
  catch { throw Error("Unknown skyline time zone."); }
  if (data.bearings !== "degrees-clockwise-from-true-north" ||
      data.heights !== "degrees-above-horizontal")
    throw Error("Use bearings clockwise from true north and heights above horizontal, both in degrees.");
  const count = model === "PVGIS" ? 48 : model === "Mapzen" ? 360 : 0;
  if (!count || !Array.isArray(samples) || samples.length !== count ||
      !samples.every((pair, i) => Array.isArray(pair) && pair.length === 2 &&
        pair[0] === 360 * i / count && Number.isFinite(pair[1]) && Math.abs(pair[1]) <= 90))
    throw Error("Incomplete skyline. Expected 48 PVGIS or 360 Mapzen heights in order, starting at true north.");
  const name = model === "PVGIS" && typeof data.name === "string" ? data.name.trim().slice(0,80) : "";
  return { latitude, longitude, timeZone, model, name, angles: samples.map(pair => pair[1]),
    retrieved: typeof retrieved === "string" && /^\d{4}-\d{2}-\d{2}$/.test(retrieved) ? retrieved : "" };
}

export function sameSite(profile, observer) {
  return Boolean(profile && observer && profile.latitude === observer.latitude &&
    profile.longitude === observer.longitude);
}

export function ridgeAt(angles, bearing) {
  if (!Number.isFinite(bearing)) return null;
  const position = (((bearing % 360) + 360) % 360) * angles.length / 360;
  const index = Math.floor(position);
  const next = angles[(index + 1) % angles.length];
  return angles[index] + (next - angles[index]) * (position - index);
}
