import {config} from './config.mjs';
import {stars} from './stars.mjs';
import {parseAngle,equatorialToHorizontal} from './model.mjs';

export const targets = new Map(stars.map(([name,ra,dec,mag])=>[name,{ra:ra/15,dec,mag}]));
for(const t of config.targets) {
  const archive = t.name.match(/· (M31|M42)$/)?.[1];
  if(archive) targets.set(t.name,{ra:parseAngle(t.ra,'ra'),dec:parseAngle(t.dec),mag:2,archive});
}
export const patterns=[
  'Dubhe Merak Phecda Megrez Dubhe','Megrez Alioth Mizar Alkaid',
  'Betelgeuse Bellatrix Mintaka Alnilam Alnitak Saiph Rigel Mintaka','Betelgeuse Alnitak',
  'Vega Deneb Altair Vega'
];
// Looking up, east is left. Equal radial steps represent equal altitude changes.
export function project({altitude,azimuth}) {
  const r=1-altitude/90, a=(azimuth??0)*Math.PI/180;
  return {x:-r*Math.sin(a), y:-r*Math.cos(a)};
}
export function sky(place,date) {
  const visible=[];
  for(const [name,t] of targets) {
    const h=equatorialToHorizontal({...place,...t,date});
    if(h.altitude>=0) visible.push({...project(h),name,mag:t.mag,archive:t.archive});
  }
  return visible;
}

// Each sample owns half the interval to either side. Keep the exact times for
// labels and keyboard navigation, even through a repeated local clock hour.
export function skyBands(points) {
  const bands=[];
  points.forEach(({altitude,sunAltitude},i)=>{
    const state=altitude<0?'down':sunAltitude<=-18?'dark':'bright';
    if(bands.at(-1)?.state===state) bands.at(-1).end=i;
    else bands.push({state,start:i,end:i});
  });
  return bands;
}
