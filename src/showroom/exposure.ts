import { fragmentSource, vertexSource } from './exposure-shader';

function opticalFilm(canvas:HTMLCanvasElement) {
  const gl=canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,powerPreference:'low-power'});
  if(!gl) return;
  const program=gl.createProgram();
  if(!program) return;
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]] as const) {
    const shader=gl.createShader(kind);
    if(!shader) return;
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const uniforms=Object.fromEntries(['pointer','angle','phase','exitAmount','intro','portrait','quiet'].map(name=>[name,gl.getUniformLocation(program,name)]));
  function resize(){
    const box=canvas.getBoundingClientRect();
    const ratio=Math.min(devicePixelRatio,1.15,1480/Math.max(1,box.width),1180/Math.max(1,box.height));
    canvas.width=Math.max(1,Math.round(box.width*ratio));
    canvas.height=Math.max(1,Math.round(box.height*ratio));
    gl!.viewport(0,0,canvas.width,canvas.height);
  }
  return { resize, draw(x:number,y:number,angle:number,phase:number,exit:number,intro:number,quiet:number){
    gl.uniform2f(uniforms.pointer,x,y);gl.uniform1f(uniforms.angle,angle);
    gl.uniform1f(uniforms.phase,phase);gl.uniform1f(uniforms.exitAmount,exit);
    gl.uniform1f(uniforms.quiet,quiet);gl.uniform1f(uniforms.intro,intro);gl.uniform1f(uniforms.portrait,canvas.width<canvas.height?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }};
}

export function mountExposure(hero:HTMLElement,reduced:MediaQueryList) {
  const chapters=new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting){entry.target.classList.add('in-frame');chapters.unobserve(entry.target);}
  },{threshold:.12});
  document.querySelectorAll('.focus-study,.approach-steps article,.instrument .composition,.commission,.colophon').forEach(el=>chapters.observe(el));

  const run=hero.closest<HTMLElement>('.sequence-run')!;
  const canvas=run.querySelector('canvas')!;
  const identMs=parseFloat(getComputedStyle(hero).getPropertyValue('--ident-time'));
  const study=run.querySelector<HTMLElement>('.focus-study')!;
  const stage=study.querySelector<HTMLElement>('.focus-stage')!;
  const question=stage.querySelector<HTMLElement>('.focus-question')!;
  const answer=stage.querySelector<HTMLElement>('.focus-answer')!;
  const sufficientHeight=matchMedia('(min-height:610px)');
  const inRange=(v:number)=>Math.min(1,Math.max(0,v));
  const ease=(v:number)=>{const t=inRange(v);return t*t*(3-2*t);};
  let lastProgress=-1;
  function updateStudy(){
    if(!study.classList.contains('directed')) return;
    const progress=inRange(-study.getBoundingClientRect().top/Math.max(1,study.offsetHeight-stage.offsetHeight));
    if(progress===lastProgress)return;
    lastProgress=progress;
    // Follow the highlight left to the bend before the stairwell comes into view.
    const follow=ease((progress-.21)/.32);
    const widen=ease((progress-.54)/.31);
    const reveal=.46*follow+.54*widen;
    const lens=2.75-1.03*follow-.72*widen;
    const focalX=.74-.26*follow+.02*widen;
    const focalY=.51-.07*follow+.06*widen;
    study.style.setProperty('--pan-x',(50-focalX*100)*lens+'%');
    study.style.setProperty('--pan-y',(50-focalY*100)*lens+'%');
    study.style.setProperty('--lens',String(lens));
    study.style.setProperty('--close',String(1-reveal));
    study.style.setProperty('--ask',String(1-ease((progress-.26)/.20)));
    study.style.setProperty('--reply',String(ease((progress-.47)/.23)));
    question.setAttribute('aria-hidden',String(progress>.47));
    answer.setAttribute('aria-hidden',String(progress<=.47));
  }
  const toggle=hero.querySelector<HTMLButtonElement>('.light-playback')!;
  let paused=false;
  let clock=0;
  let film:ReturnType<typeof opticalFilm>;
  let visible=true,dirty=true,frame=0,previousPaint=-100;
  let x=0,y=0,tx=0,ty=0;
  let started: number | undefined;
  let opening=document.documentElement.classList.contains('play-ident') && scrollY<5;
  function paint(now:number) {
    frame=0;
    if(!visible || document.hidden || reduced.matches) return;
    updateStudy();
    if(!film) return;
    if(!dirty && now-previousPaint<30){schedule();return;}
    if(!paused) clock+=Math.min(100,Math.max(0,now-previousPaint))*.001;
    previousPaint=now;
    if(dirty){film.resize();dirty=false;}
    started ??= now;
    const elapsed=Math.max(0,now-started);
    const intro=opening?Math.min(1,elapsed/(identMs+900)):1;
    const phase=clock*.37;
    x+=(tx-x)*.13;y+=(ty-y)*.13;
    const scroll=Math.max(0,Math.min(1,-hero.getBoundingClientRect().top/hero.offsetHeight));
    const quiet=ease((scroll-.12)/.85);
    film.draw(x,y,.18*Math.sin(phase*.74),phase,scroll,intro,quiet);
    hero.style.setProperty('--departure',String(scroll));
    run.classList.add('live');
    if((!paused && scroll<1) || intro<1) schedule();
  }
  function schedule(){if(!frame && visible && !document.hidden && !reduced.matches) frame=requestAnimationFrame(paint);}
  function configure(){
    if(!reduced.matches && !film) film=opticalFilm(canvas);
    toggle.hidden=!film || reduced.matches;
    if(toggle.hidden) run.classList.remove('live');
    study.classList.toggle('directed',!reduced.matches && sufficientHeight.matches);
    lastProgress=-1;
    question.removeAttribute('aria-hidden');
    answer.removeAttribute('aria-hidden');
    updateStudy();
    dirty=true;schedule();
  }
  hero.addEventListener('pointermove',e=>{
    if(paused || e.pointerType!=='mouse')return;
    const r=hero.getBoundingClientRect();tx=2*(e.clientX-r.left)/r.width-1;ty=2*(e.clientY-r.top)/r.height-1;schedule();
  });
  hero.addEventListener('pointerleave',()=>{tx=ty=0;schedule();});
  toggle.addEventListener('click',()=>{
    paused=!paused;
    if(paused){tx=x;ty=y;}
    toggle.setAttribute('aria-label',paused?'Resume ambient light':'Pause ambient light');
    toggle.firstElementChild!.textContent=paused?'▷':'Ⅱ';
    schedule();
  });
  window.addEventListener('scroll',()=>{if(scrollY>12){opening=false;hero.classList.add('entered');}schedule();},{passive:true});
  new ResizeObserver(()=>{dirty=true;schedule();}).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(run);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',configure);
  sufficientHeight.addEventListener('change',configure);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();film=undefined;run.classList.remove('live');toggle.hidden=true;});
  canvas.addEventListener('webglcontextrestored',configure);
  if(!opening) hero.classList.add('entered');
  configure();
}
