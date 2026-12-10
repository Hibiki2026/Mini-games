const key='quarry-user-courses-v1';

export function readCourses() {
  try {
    const list=JSON.parse(localStorage.getItem(key)??'[]');
    return Array.isArray(list)?list.filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.points)):[];
  } catch {
    return [];
  }
}
function commit(list) {
  localStorage.setItem(key,JSON.stringify(list));
}
export function createCourse(name,points,closed=true) {
  const title=name.trim().slice(0,42);
  if(!title)throw new Error('コース名を入力して');
  const course={id:crypto.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),
    name:title,points,closed,width:14,createdAt:Date.now(),plays:0,best:null};
  commit([...readCourses(),course]);
  return course;
}
export function editCourse(id,changes) {
  const list=readCourses(), item=list.find(c=>c.id===id);
  if(!item) return false;
  if(changes.name!==undefined) {
    const title=changes.name.trim().slice(0,42);
    if(!title)throw new Error('コース名を入力して');
    item.name=title;
  }
  if(changes.play) item.plays=(Number(item.plays)||0)+1;
  if(Number.isFinite(changes.lap)&&changes.lap>0&&(!Number.isFinite(item.best)||changes.lap<item.best))item.best=changes.lap;
  commit(list);
  return true;
}
export function deleteCourse(id) {
  commit(readCourses().filter(c=>c.id!==id));
}
export function lapLabel(seconds) {
  if(!Number.isFinite(seconds))return '—';
  const hundredths=Math.floor(seconds*100);
  return Math.floor(hundredths/6000)+':'+String(Math.floor(hundredths/100)%60).padStart(2,'0')+
    '.'+String(hundredths%100).padStart(2,'0');
}
