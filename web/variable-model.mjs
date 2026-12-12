import * as A from './vendor/astronomy.mjs';
import {parseWallTime, validateObserver, wallTime} from './model.mjs';

export const interval = 10;
const rad = Math.PI/180;

export function evening(now, zone) {
  const local = wallTime(now, zone);
  return +local.slice(11, 13) >= 6 ? local.slice(0,10)
    : wallTime(new Date(+now - 12*3600000), zone).slice(0,10);
}

// Share each rotation and solar position across the whole catalogue.
export function night(place, day) {
  const observer = validateObserver(place.latitude, place.longitude);
  const start = +parseWallTime(day+'T12:00', place.timeZone).date;
  return Array.from({length:1440/interval+1}, (_,i)=>{
    const date = new Date(start + i*interval*60000);
    const rotation = A.Rotation_EQJ_HOR(date,observer);
    const sun = A.Equator('Sun', date, observer, true, true);
    return {date, rotation, sun:A.Horizon(date,observer,sun.ra,sun.dec,null).altitude};
  });
}

export function track(star, frames) {
  const v = A.VectorFromSphere(new A.Spherical(star.dec,star.ra,1),frames[0].date);
  // Third component of the rotated unit vector equals the sine of altitude.
  const heights = frames.map(({rotation:{rot:r}})=>{
    const z = r[0][2]*v.x + r[1][2]*v.y + r[2][2]*v.z;
    return Math.asin(Math.max(-1,Math.min(1,z)))/rad;
  });
  return {star, heights};
}

export function windows(heights, frames, limit, darkness) {
  const runs = [];
  let best = -1, length = 0, start = -1;
  for (let i=0; i<=frames.length; i++) {
    if (i<frames.length && heights[i]>=limit && frames[i].sun<=darkness) {
      if (start===-1) start=i;
      if (best===-1 || heights[i]>heights[best]) best=i;
    } else if (start!==-1) {
      runs.push([start,i-1]);
      length += (i-1-start)*interval;
      start=-1;
    }
  }
  return {runs,best,length,peak:best<0?-Infinity:heights[best]};
}

export function nearby(star,names) {
  const ra=star.ra*rad, dec=star.dec*rad;
  const close=names.find(([_,lon,lat])=>{
    if (Math.abs(lat-star.dec)>2.5/3600) return false;
    const a=Math.sin((lat*rad-dec)/2)**2 + Math.cos(dec)*Math.cos(lat*rad)*Math.sin((lon*rad-ra)/2)**2;
    return 2*Math.asin(Math.sqrt(a)) <= 2.5/3600*rad;
  });
  return close && close[0]!==star.name?close[0]:'';
}

const normalized = s=>s.toLowerCase().replace(/\s+/g,'');
export function matches(star, query, category, bright, priority) {
  if (priority && !star.priority) return false;
  if (category && !star.sections.includes(category)) return false;
  if (bright && !(star.faintBand==='V' && star.faint!==null && star.faint<=bright)) return false;
  return !query.trim() || [star.name,star.near||"",star.constellation,star.type,...star.sections]
    .some(x=>normalized(x).includes(normalized(query)));
}
