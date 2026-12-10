import {VectorTile, classifyRings, PbfReader} from './tile-reader.js';

const widths={motorway:14,trunk:12,primary:10,secondary:8.5,tertiary:7,minor:5.6,service:4.3,track:3.4};
const railway=new Set(['rail','transit']);
const neighborhoods=new Set(['residential','industrial','commercial','retail','parking','school','hospital']);
const path=line=>line.flatMap(point=>[point.x,point.y]);
export function decodeTile(bytes) {
  const tile=new VectorTile(new PbfReader(bytes));
  const roads=[], buildings=[], ground=[], details=[], names=[];
  const transport=tile.layers.transportation;
  for(let i=0;i<(transport?.length??0);i++) {
    const feature=transport.feature(i), props=feature.properties;
    const width=widths[props.class], bridge=props.brunnel==='bridge'?1:0;
    if(feature.type!==2||props.brunnel==='tunnel'||props.indoor)continue;
    if(width) {
      const surface=props.surface==='unpaved'||props.class==='track'?1:0;
      const oneWay=props.oneway===1?1:props.oneway===-1?-1:0;
      for(const line of feature.loadGeometry())if(line.length>1)roads.push([width,path(line),bridge,surface,oneWay]);
    } else if(railway.has(props.class)) {
      for(const line of feature.loadGeometry())if(line.length>1)details.push(['rail',path(line)]);
    }
  }
  const labels=tile.layers.transportation_name;
  for(let i=0;i<(labels?.length??0);i++){
    const feature=labels.feature(i), p=feature.properties;
    const name=p['name:ja']??p.name??p['name_int']??p.ref;
    if(feature.type!==2||!widths[p.class]||typeof name!=='string')continue;
    for(const line of feature.loadGeometry())if(line.length>1)names.push([name,path(line)]);
  }
  const waterways=tile.layers.waterway;
  for(let i=0;i<(waterways?.length??0);i++){
    const feature=waterways.feature(i), p=feature.properties;
    if(feature.type!==2||p.brunnel==='tunnel')continue;
    for(const line of feature.loadGeometry())if(line.length>1)details.push([p.class==='river'?'river':'canal',path(line)]);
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
  for(const tag of ['water','park','landcover','landuse']) {
    const layer=tile.layers[tag];
    for(let i=0;i<(layer?.length??0);i++) {
      const f=layer.feature(i), type=f.properties.class;
      if(f.type!==3||(tag==='landcover'&&!['wood','grass'].includes(type))||
        (tag==='landuse'&&!neighborhoods.has(type)))continue;
      const style=tag==='landuse'?type:tag==='landcover'&&type==='wood'?'wood':tag;
      for(const outline of classifyRings(f.loadGeometry())) if(outline[0]?.length>=4)ground.push([style,outline.map(path)]);
    }
  }
  return {roads,buildings,ground,details,names,extent:transport?.extent??structures?.extent??4096};
}
export const mapEndpoint='https://tiles.openfreemap.org/planet';
export async function readTile(template,z,x,y,signal) {
  const url=template.replace('{z}',z).replace('{x}',x).replace('{y}',y);
  const response=await fetch(url,{signal});
  if(!response.ok) throw new Error('地図タイル '+response.status);
  return decodeTile(new Uint8Array(await response.arrayBuffer()));
}
