import {VectorTile, classifyRings, PbfReader} from './tile-reader.js';

const widths={motorway:14,trunk:12,primary:10,secondary:8.5,tertiary:7,minor:5.6,service:4.3,track:3.4};
const path=line=>line.flatMap(point=>[point.x,point.y]);
export function decodeTile(bytes) {
  const tile=new VectorTile(new PbfReader(bytes));
  const roads=[], buildings=[], ground=[];
  const transport=tile.layers.transportation;
  for(let i=0;i<(transport?.length??0);i++) {
    const feature=transport.feature(i), props=feature.properties;
    const width=widths[props.class];
    if(feature.type!==2||!width||props.brunnel==='tunnel'||props.indoor) continue;
    for(const line of feature.loadGeometry()) if(line.length>1)roads.push([width,path(line),props.brunnel==='bridge'?1:0]);
  }
  const structures=tile.layers.building;
  for(let i=0;i<(structures?.length??0);i++) {
    const feature=structures.feature(i), p=feature.properties;
    if(feature.type!==3||p.hide_3d===true||p.hide_3d===1) continue;
    const height=Math.max(2.8,Math.min(245,Number(p.render_height)||5.5));
    for(const polygon of classifyRings(feature.loadGeometry())) {
      if(polygon[0]?.length>=4) buildings.push([height,polygon.map(path),typeof p.colour==='string'?p.colour:'',Math.max(0,Math.min(height-.2,Number(p.render_min_height)||0))]);
    }
  }
  for(const tag of ['water','park','landcover']) {
    const layer=tile.layers[tag];
    for(let i=0;i<(layer?.length??0);i++) {
      const f=layer.feature(i);
      if(f.type!==3||(tag==='landcover'&&!['wood','grass'].includes(f.properties.class))) continue;
      for(const outline of classifyRings(f.loadGeometry())) if(outline[0]?.length>=4)ground.push([tag,outline.map(path)]);
    }
  }
  return {roads,buildings,ground,extent:transport?.extent??structures?.extent??4096};
}
export const mapEndpoint='https://tiles.openfreemap.org/planet';
export async function readTile(template,z,x,y,signal) {
  const url=template.replace('{z}',z).replace('{x}',x).replace('{y}',y);
  const response=await fetch(url,{signal});
  if(!response.ok) throw new Error('地図タイル '+response.status);
  return decodeTile(new Uint8Array(await response.arrayBuffer()));
}
