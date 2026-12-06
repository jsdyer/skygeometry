import {patterns,project} from './wheel-model.mjs';
const tau=2*Math.PI, R=199;
export function draw(canvas,stars,path,name,sun) {
  const g=canvas.getContext('2d');
  g.setTransform(2,0,0,2,480,480);
  const circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,tau)};
  const line=(x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};
  const label=(s,x,y,size,colour)=>{
    g.font='600 '+size+'px system-ui';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=4;g.strokeStyle='#0a1831';g.strokeText(s,x,y);
    g.fillStyle=colour;g.fillText(s,x,y);
  };
  g.clearRect(-240,-240,480,480);
  const sky=g.createRadialGradient(0,-24,0,0,0,R);
  sky.addColorStop(0,sun>=0?'#165279':'#070d23');
  sky.addColorStop(.72,sun>=0?'#226990':'#142954');
  sky.addColorStop(1,sun>=0?'#5794ad':sun>-18?'#a05268':'#254762');
  circle(0,0,R);g.fillStyle=sky;g.fill();
  g.strokeStyle='#f9d391';g.lineWidth=1.6;g.stroke();
  for(let i=0;i<120;i++){
    const a=i*tau/120,c=Math.cos(a),s=Math.sin(a),r=i%5?205:212;
    line(c*201,s*201,c*r,s*r);
  }
  for(const [letter,x,y] of [['N',0,-226],['S',0,226],['E',-226,0],['W',226,0]])
    label(letter,x,y,19,'#ffdb96');
  g.save();circle(0,0,R);g.clip();g.strokeStyle='#a1c6ec55';g.lineWidth=1;
  g.setLineDash([3,5]);
  for(const r of [R/3,2*R/3]) {circle(0,0,r);g.stroke()}
  line(-R,0,R,0);line(0,-R,0,R);g.setLineDash([]);
  const named=new Map(stars.map(p=>[p.name,p]));
  g.strokeStyle='#8ad9ed';g.lineWidth=1.55;
  for(const pattern of patterns){
    let last;
    for(const key of pattern.split(' ')){
      const p=named.get(key);
      if(p&&last) line(R*p.x,R*p.y,R*last.x,R*last.y);
      last=p;
    }
  }
  g.strokeStyle='#ffca6a';g.lineWidth=2.2;g.setLineDash([5,4]);
  let last;
  for(const h of path){
    const p=h.altitude>=0?project(h):null;
    if(p&&last) line(R*p.x,R*p.y,R*last.x,R*last.y);
    last=p;
  }
  g.setLineDash([]);
  for(const p of stars){
    const x=R*p.x,y=R*p.y,r=Math.max(1,3.65-p.mag*.61);
    g.fillStyle=p.archive?'#82fff0':'#fff9e0';
    if(r>2){g.shadowColor=g.fillStyle;g.shadowBlur=11}
    circle(x,y,r);g.fill();g.shadowBlur=0;
    if(p.archive){g.beginPath();g.ellipse(x,y,7,3,-.6,0,tau);g.strokeStyle='#82fff0';g.lineWidth=1;g.stroke()}
  }
  g.restore();
  const chosen=named.get(name);
  if(chosen){circle(R*chosen.x,R*chosen.y,10);g.strokeStyle='#ffcb66';g.lineWidth=2.7;g.stroke()}
  const used=[];
  for(const key of new Set([name,'Polaris','Sirius','Vega','Capella','Arcturus','Dubhe','Andromeda Galaxy · M31','Orion Nebula · M42'])){
    const p=named.get(key);if(!p)continue;
    const text=p.archive||key,w=5*text.length+6;
    const x=Math.max(-190+w,Math.min(190-w,R*p.x)),y=R*p.y+(p.y>.74?-20:21);
    if(used.some(q=>Math.abs(q.x-x)<q.w+w&&Math.abs(q.y-y)<22))continue;
    label(text,x,y,18,key===name?'#ffcf70':'#e1efff');used.push({x,y,w});
  }
}
