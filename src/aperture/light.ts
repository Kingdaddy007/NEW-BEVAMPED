// The warm print supplies the colour and grain. Each glass leaf bends a different
// part of that same exposure, so the moving version matches the still on arrival.
export function mountLight(field: HTMLElement, hero: HTMLElement, motion: MediaQueryList) {
  const canvas = field.querySelector('canvas')!;
  const control = hero.querySelector<HTMLButtonElement>('.motion-switch')!;
  if (motion.matches || (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData) return;
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, powerPreference:'low-power'});
  if (!gl) return;
  const vertex = `attribute vec2 pos; varying vec2 uv;
  void main(){uv=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}`;
  const fragment = `precision mediump float; varying vec2 uv; uniform sampler2D plate;
  uniform vec2 fit, hand; uniform float t, travel;
  void main(){
    vec2 q=vec2(uv.x,1.-uv.y);
    vec2 p=(q-.5)*fit+vec2(.5);
    float glass=smoothstep(.19,.95,q.x+.10*q.y);
    float seam=q.x+.32*q.y-.83+.028*sin(t*.62);
    float leaf=smoothstep(.0,.004,seam);
    float band=sin(8.*p.x+4.*p.y+t*.64);
    p.x+=glass*(.016*band+.012*sin(t*.51-p.y*5.)+.012*leaf+hand.x*.012+.029*travel);
    p.y+=glass*(.025*sin(5.*p.x-t*.55)+.009*cos(p.y*9.+t)+hand.y*.012-.035*travel);
    p=clamp(p,.001,.999);
    vec3 colour=texture2D(plate,p).rgb;
    colour+=glass*.035*pow(max(0.,cos(10.*p.x+6.*p.y-t*.76)),8.);
    colour+=.032*exp(-abs(seam)*150.);
    gl_FragColor=vec4(colour,1.);
  }`;
  function compile(type: number, source: string) {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader,source);
    gl!.compileShader(shader);
    return shader;
  }
  const program = gl.createProgram()!;
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const geometry = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,geometry);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program,'pos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const fit = gl.getUniformLocation(program,'fit');
  const hand = gl.getUniformLocation(program,'hand');
  const time = gl.getUniformLocation(program,'t');
  const travel = gl.getUniformLocation(program,'travel');
  let pointerX=0, pointerY=0, x=0, y=0, visible=false, ready=false, paused=false, frame=0, previous=0, phase=0;
  const plate = new Image();
  function size(){
    const width = Math.max(1,Math.round(field.clientWidth * Math.min(1,1170/field.clientWidth)));
    canvas.width = width;
    canvas.height = Math.max(1,Math.round(width*field.clientHeight/field.clientWidth));
    gl!.viewport(0,0,canvas.width,canvas.height);
    const ratio=(field.clientWidth/field.clientHeight)/(plate.naturalWidth/plate.naturalHeight);
    gl!.uniform2f(fit,Math.min(1,ratio),Math.min(1,1/ratio));
    draw();
  }
  function draw(){
    if(!ready)return;
    x+=(pointerX-x)*.07; y+=(pointerY-y)*.07;
    gl!.uniform2f(hand,x,y);
    gl!.uniform1f(time,phase);
    gl!.uniform1f(travel,Math.min(1,Math.max(0,-hero.getBoundingClientRect().top/hero.clientHeight)));
    gl!.drawArrays(gl!.TRIANGLES,0,3);
  }
  function tick(now:number){
    frame=requestAnimationFrame(tick);
    if(previous && now-previous<32) return;
    phase+=previous?Math.min(80,now-previous)*.00048:0;
    previous=now;
    draw();
  }
  function sync(){
    cancelAnimationFrame(frame);previous=0;
    canvas.classList.toggle('ready',ready && !motion.matches);
    control.hidden=!ready || motion.matches;
    if(ready && visible && !paused && !document.hidden && !motion.matches)frame=requestAnimationFrame(tick);
  }
  plate.onload=()=>{
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,plate);
    ready=true;size();sync();
  };
  plate.src='/aperture/optical-bronze.webp';
  new ResizeObserver(size).observe(field);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()}).observe(hero);
  hero.addEventListener('pointermove',e=>{pointerX=e.clientX/innerWidth*2-1;pointerY=e.clientY/innerHeight*2-1});
  hero.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0});
  control.addEventListener('click',()=>{paused=!paused;control.textContent=paused?'▷':'Ⅱ';control.setAttribute('aria-pressed',String(paused));control.setAttribute('aria-label',paused?'Resume ambient light':'Pause ambient light');sync()});
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost',()=>{ready=false;sync()});
}