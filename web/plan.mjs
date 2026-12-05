import { fixedJ2000, parseWallTime, validateObserver, wallTime } from "./model.mjs";

export function localInstant(date, zone) {
  const local = wallTime(date, zone);
  const first = parseWallTime(local, zone);
  return { local, fold: first.ambiguous && date - first.date >= 1000 ? "later" : "earlier" };
}

export function parsePlan(params) {
  for (const key of ["lat","lon","zone","at","ra","dec"])
    if (!params.get(key)?.trim()) throw Error("This observing link is incomplete.");
  const latitude=Number(params.get("lat")), longitude=Number(params.get("lon"));
  validateObserver(latitude, longitude);
  const timeZone=params.get("zone"), stamp=params.get("at"), date=new Date(stamp);
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:[.][0-9]{1,3})?Z$/.test(stamp)
      || !Number.isFinite(+date) || !date.toISOString().startsWith(stamp.slice(0,-1))) throw Error("Invalid UTC instant.");
  const ra=Number(params.get("ra")), dec=Number(params.get("dec"));
  if (!(ra>=0 && ra<24 && dec>=-90 && dec<=90)) throw Error("Invalid fixed target coordinates.");
  return { latitude,longitude,timeZone,date,ra,dec,epoch:"J2000",name:params.get("name")?.trim().slice(0,80)||"Fixed target",
    ...localInstant(date,timeZone) };
}

export function planFragment(options, instant, name) {
  const {latitude:lat,longitude:lon,timeZone:zone,ra,dec}=fixedJ2000(options);
  return "#" + new URLSearchParams({lat,lon,zone,at:new Date(instant).toISOString(),ra,dec,name});
}

export function light(alt) {
  return alt<=-18 ? "Astronomical night" : alt<0 ? "Twilight" : "Sun above horizon";
}

export function highestDark(points) {
  return points.reduce((best,p,i)=>p.sunAltitude<=-18 && p.altitude>=0 &&
    (best===-1 || p.altitude>points[best].altitude) ? i : best,-1);
}
