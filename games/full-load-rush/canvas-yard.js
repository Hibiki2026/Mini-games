import { Matrix4, SRGBColorSpace, Vector3 } from '../deep-clean/vendor/three.module.js';

// Preserve the same scene and world-space input when a browser has no WebGL context.
export function canvasYard(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Canvas context unavailable');
  const parts=new WeakMap();
  const combined=new Matrix4();
  const local=new Vector3(), projected=new Vector3(), tint=new Vector3();
  const light=new Vector3(-.44,.82,.35).normalize();
  let w=0,h=0, last=0;

  function triangulate(geometry){
    const positions=geometry.attributes.position;
    const normals=geometry.attributes.normal;
    const index=geometry.index;
    const triangles=[];
    if(geometry.type==='BoxGeometry'){
      for(const group of geometry.groups){
        const im=group.start;
        triangles.push({
          indices:[index.getX(im),index.getX(im+1),index.getX(im+4),index.getX(im+2)],
          normal:new Vector3().fromBufferAttribute(normals,index.getX(im))
        });
      }
    }else{
      const count=index?.count??positions.count;
      for(let i=0;i<count;i+=3){
        const indices=[0,1,2].map(offset=>index?index.getX(i+offset):i+offset);
        triangles.push({indices,normal:normals?new Vector3().fromBufferAttribute(normals,indices[0]):null});
      }
    }
    const data={positions,triangles};
    parts.set(geometry,data);
    return data;
  }

  function point(vector){
    return [(vector.x+1)*w*.5,(1-vector.y)*h*.5,vector.z];
  }

  return {
    setSize(width,height){
      const scale=Math.min(1,1080/Math.max(width,height));
      canvas.width=w=Math.round(width*scale);
      canvas.height=h=Math.round(height*scale);
    },
    render(scene,camera){
      const time=performance.now();
      if(time-last<29||!w||!h)return;
      last=time;
      scene.updateMatrixWorld();
      combined.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      ctx.fillStyle='#8e978e';
      ctx.fillRect(0,0,w,h);
      ctx.lineWidth=1;
      ctx.strokeStyle='#778478';
      ctx.beginPath();
      for(let i=-20;i<=20;i+=5){
        for(const [x1,z1,x2,z2] of [[i,-20,i,20],[-20,i,20,i]]){
          const a=point(local.set(x1,0,z1).applyMatrix4(combined));
          const b=point(local.set(x2,0,z2).applyMatrix4(combined));
          ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
        }
      }
      ctx.stroke();

      const faces=[];
      scene.traverseVisible(object=>{
        if(!object.isMesh||object.material.map?.wrapS===1000)return;
        const {geometry,material,matrixWorld}=object;
        if(material.opacity===0)return;
        const {positions,triangles}=parts.get(geometry)||triangulate(geometry);
        const transform=new Matrix4().multiplyMatrices(combined,matrixWorld);
        const vertices=Array.from({length:positions.count},(_,i)=>point(projected.fromBufferAttribute(positions,i).applyMatrix4(transform)));
        if(vertices.every(p=>p[0]<0)||vertices.every(p=>p[0]>w)||vertices.every(p=>p[1]<0)||vertices.every(p=>p[1]>h))return;
        if(material.map?.image){
          const x=geometry.parameters.width*.5,y=geometry.parameters.height*.5;
          const [a,b,c]=[[-x,y],[x,y],[-x,-y]].map(([px,py])=>point(projected.set(px,py,0).applyMatrix4(transform)));
          faces.push({image:material.map.image,points:[a,b,c],depth:(a[2]+b[2]+c[2])/3});
          return;
        }
        const color=material.color;
        for(const triangle of triangles){
          const list=triangle.indices.map(i=>vertices[i]);
          const [a,b,c]=list;
          const wind=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
          if(material.side===0&&wind>=0)continue;
          let shade=1;
          if(material.isMeshStandardMaterial&&triangle.normal){
            shade=.66+.34*Math.max(0,tint.copy(triangle.normal).transformDirection(matrixWorld).dot(light));
          }
          faces.push({points:list,depth:list.reduce((sum,p)=>sum+p[2],0)/list.length,
            fill:color.clone().multiplyScalar(shade).getStyle(SRGBColorSpace),alpha:material.opacity});
        }
      });
      faces.sort((a,b)=>b.depth-a.depth);
      for(const face of faces){
        const points=face.points;
        if(face.image){
          const [a,b,c]=points;
          const {image}=face;
          ctx.setTransform((b[0]-a[0])/image.width,(b[1]-a[1])/image.width,
            (c[0]-a[0])/image.height,(c[1]-a[1])/image.height,a[0],a[1]);
          ctx.drawImage(image,0,0);
          ctx.resetTransform();
          continue;
        }
        ctx.globalAlpha=face.alpha;
        ctx.fillStyle=face.fill;
        ctx.beginPath();
        ctx.moveTo(points[0][0],points[0][1]);
        for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha=1;
    }
  };
}
