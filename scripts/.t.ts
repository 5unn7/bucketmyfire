import './nodeMaps';
import { World } from '../src/three/World';
const w = new World(4242,{regionId:'saskatchewan'});
const b=w.bridgeSites().find(b=>b.name.startsWith('Pineh'))!; console.log(b);
for(let v=-140;v<=140;v+=14){const x=b.x+b.az*v,z=b.z-b.ax*v;console.log(v,'g',w.groundHeightAt(x,z).toFixed(1),'raster',w.raster!.height(x,z).toFixed(1),'shore',w.raster!.shore(x,z).toFixed(0),w.raster!.nearLake(x,z)?.level)}
console.log([...w.communities].sort((p,q)=>Math.hypot(p.x-b.x,p.z-b.z)-Math.hypot(q.x-b.x,q.z-b.z)).slice(0,2).map(c=>[c.name,Math.hypot(c.x-b.x,c.z-b.z)]));
let m=0,at:any;for(let x=-w.sizeX/2;x<w.sizeX/2;x+=40)for(let z=-w.sizeZ/2;z<w.sizeZ/2;z+=40){if(!w.isInProvince(x,z))continue;const h=w.groundHeightAt(x,z);if(h>m){m=h;at=[x,z]}}console.log('highest in province',m,at);
for(const c of w.communities)console.log(c.name,c.x.toFixed(0),c.z.toFixed(0));
