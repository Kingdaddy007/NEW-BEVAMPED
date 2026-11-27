import {mountLight} from './light';
import {mountInstrument} from '../showroom/instrument';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
function finishArrival(){root.classList.remove('arrival')}
for(const event of ['wheel','touchstart','keydown','pointerdown']) window.addEventListener(event,finishArrival,{once:true,passive:true});
setTimeout(finishArrival,4400);
const mast = document.querySelector<HTMLElement>('.mast')!;
const footer = document.querySelector<HTMLElement>('.closing')!;
let pageFrame=0;
function updatePage(){
  pageFrame=0;
  mast.classList.toggle('docked', scrollY>30);
  const bounds=footer.getBoundingClientRect();
  if(bounds.top<innerHeight && bounds.bottom>0 && !reduced.matches){
    const exposure=Math.min(1,Math.max(0,(innerHeight-bounds.top)/(bounds.height+innerHeight*.35)));
    footer.style.setProperty('--beam', (20+exposure*62)+'%');
    footer.style.setProperty('--foot-rise',(12*(1-exposure))+'%');
  }
}
window.addEventListener('scroll',()=>{if(!pageFrame)pageFrame=requestAnimationFrame(updatePage)},{passive:true});
window.addEventListener('resize',updatePage);
updatePage();
footer.addEventListener('pointermove',e=>{if(e.pointerType==='mouse' && !reduced.matches)footer.style.setProperty('--beam',Math.round(e.clientX/innerWidth*100)+'%')});
document.querySelectorAll<HTMLElement>('.point h2 em,.method h2,.standard h2,.questions h2').forEach(el=>{
  el.classList.add('reveal');
  if(el.getBoundingClientRect().top>innerHeight)el.classList.add('pending');
  const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){el.classList.remove('pending');observer.disconnect()}},{threshold:.08});
  // Observe the section. A heading clipped shut can have no intersection area.
  observer.observe(el.closest('section')!);
});

const press=document.querySelector<HTMLElement>('.press')!;
const pages=Array.from(press.querySelectorAll<HTMLElement>('.leaf'));
const choices=Array.from(document.querySelectorAll<HTMLAnchorElement>('.leaves a'));
function turnPage(id:string){
  const selected=pages.find(page=>page.id===id);
  if(!selected)return;
  pages.forEach(page=>page.hidden=page!==selected);
  choices.forEach(link=>{
    if(link.hash==='#'+id)link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
}
press.classList.add('enhanced');
turnPage(pages.some(page=>'#'+page.id===location.hash)?location.hash.slice(1):pages[0].id);
for(const choice of choices)choice.addEventListener('click',event=>{
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
  event.preventDefault();
  turnPage(choice.hash.slice(1));
});
window.addEventListener('hashchange',()=>turnPage(location.hash.slice(1)));

type Preview = { article:HTMLElement; stop:()=>void; };
let active:Preview|undefined;
const hover=matchMedia('(hover:hover) and (pointer:fine)');
const reducedData=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData;
document.querySelectorAll<HTMLElement>('.print').forEach(article=>{
  const video=article.querySelector('video');
  const control=article.querySelector<HTMLButtonElement>('.motion-preview');
  if(!video||!control)return;
  let generation=0;
  const preview:Preview={article,stop};
  function stop(){
    generation++;
    video!.pause();
    article.classList.remove('playing');
    control!.textContent='Preview motion';
    control!.setAttribute('aria-pressed','false');
    if(active===preview)active=undefined;
  }
  async function play(){
    active?.stop();active=preview;
    const attempt=++generation;
    if(!video!.getAttribute('src'))video!.src=video!.dataset.src!;
    video!.currentTime=0;
    try{
      await video!.play();
      if(generation!==attempt)return;
      article.classList.add('playing');
      control!.textContent='Stop preview';
      control!.setAttribute('aria-pressed','true');
    }catch{if(generation===attempt)stop()}
  }
  control.hidden=false;
  control.addEventListener('click',()=>{if(active===preview)stop();else void play()});
  const media=article.querySelector('.print-media')!;
  media.addEventListener('pointerenter',()=>{if(hover.matches && !reduced.matches && !reducedData)void play()});
  media.addEventListener('pointerleave',()=>{if(hover.matches && active===preview)stop()});
  video.addEventListener('ended',stop);
  video.addEventListener('error',stop);
});
const projectLinks=Array.from(document.querySelectorAll<HTMLAnchorElement>('.work-rail nav a'));
const projects=Array.from(document.querySelectorAll<HTMLElement>('.print'));
const onStage=new Set<HTMLElement>();
const projectObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const article=entry.target as HTMLElement;
    if(entry.isIntersecting)onStage.add(article);
    else {onStage.delete(article);if(active?.article===article)active.stop()}
  }
  const current=projects.find(project=>onStage.has(project));
  projectLinks.forEach(link=>{
    if(current && link.hash==='#'+current.id)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
},{rootMargin:'-12% 0px -22% 0px'});
projects.forEach(project=>projectObserver.observe(project));
reduced.addEventListener('change',()=>{finishArrival();active?.stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)active?.stop()});
mountInstrument(document.querySelector<HTMLElement>('.instrument')!);
const study=document.querySelector<HTMLDetailsElement>('.lab')!;
function openStudy(){if(location.hash==='#direct-the-space'){study.open=true;document.querySelector('.instrument')?.scrollIntoView()}}
window.addEventListener('hashchange',openStudy);
openStudy();
mountLight(document.querySelector('.field')!,document.querySelector('.hero')!,reduced);
