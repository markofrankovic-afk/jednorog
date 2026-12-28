
(function(){
const $=id=>document.getElementById(id);
const GEM_SVG='<svg viewBox="0 0 30 30"><path d="M8 4h14l6 8-13 15L2 12z" fill="#ff6fa5"/><path d="M8 4l7 8 7-8M2 12h26M15 12v15" stroke="#ffd6e8" stroke-width="1.6" fill="none"/></svg>';
const FOAL_SVG='<svg viewBox="0 0 30 30"><path d="M15 27C6 20 3 15 3 10a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-3 10-12 17z" fill="#c77dff"/><path d="M15 3l2 7h-4z" fill="#ffd166"/></svg>';
const BONE_SVG='<svg viewBox="0 0 30 30"><g transform="rotate(-35 15 15)"><rect x="7" y="12" width="16" height="6" rx="3" fill="#fff6e6" stroke="#4a2c6b" stroke-width="1.6"/><circle cx="7" cy="11" r="3.6" fill="#fff6e6" stroke="#4a2c6b" stroke-width="1.6"/><circle cx="7" cy="19" r="3.6" fill="#fff6e6" stroke="#4a2c6b" stroke-width="1.6"/><circle cx="23" cy="11" r="3.6" fill="#fff6e6" stroke="#4a2c6b" stroke-width="1.6"/><circle cx="23" cy="19" r="3.6" fill="#fff6e6" stroke="#4a2c6b" stroke-width="1.6"/><rect x="7.5" y="13.4" width="15" height="3.2" fill="#fff6e6"/></g></svg>';
document.querySelectorAll('.gemIcon').forEach(e=>e.innerHTML=GEM_SVG);$('foalIcon').innerHTML=FOAL_SVG;$('boneIcon').innerHTML=BONE_SVG;
const HEART=(on)=>`<svg viewBox="0 0 32 30"><path d="M16 28C6 20 2 15 2 9a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-4 11-14 19z" fill="${on?'#ff6fa5':'#fff'}" stroke="#4a2c6b" stroke-width="2.5"/></svg>`;

/* ================= NOVA GRAFIKA (1. dio): zajednička magla uz tlo za sve materijale ================= */
const VF={vfCam:{value:new THREE.Vector3()},vfT:{value:0},vfC:{value:new THREE.Color(0xffffff)},vfS:{value:new THREE.Vector3(0,1,0)},vfSC:{value:new THREE.Color(0xfff0d0)},vfP:{value:new THREE.Vector4(0,0,.2,.5)}};
if((()=>{try{return localStorage.getItem('leonin-jednorog-gfx')!=='0';}catch(e){return true;}})()){
  const SC=THREE.ShaderChunk;
  SC.fog_pars_vertex='#ifdef USE_FOG\nvarying float fogDepth;\n#ifndef NOVF\nuniform vec3 vfCam;varying vec3 vFW;\n#endif\n#endif';
  SC.fog_vertex='#ifdef USE_FOG\nfogDepth=-mvPosition.z;\n#ifndef NOVF\nvFW=vfCam+mvPosition.xyz*mat3(viewMatrix);\n#endif\n#endif';
  SC.fog_pars_fragment+='\n#if defined(USE_FOG)&&!defined(NOVF)\nuniform vec3 vfCam;uniform float vfT;uniform vec3 vfC;uniform vec3 vfS;uniform vec3 vfSC;uniform vec4 vfP;varying vec3 vFW;\n#endif';
  /* gustoća pada s visinom, oblaci magle polako putuju, a prema suncu magla zasvijetli */
  SC.fog_fragment=SC.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`
  #ifndef NOVF
  vec3 vfr=vFW-vfCam;float vfd=length(vfr);float sunk=pow(max(dot(vfr/max(vfd,.001),vfS),0.),6.);
  if(vfP.x>0.){float vf_a0=max(vfCam.y-vfP.y,-1.)*vfP.z,vf_a1=max(vFW.y-vfP.y,-1.)*vfP.z,vf_dy=vf_a1-vf_a0;
    float vf_av=abs(vf_dy)<.01?exp(-vf_a0):(exp(-vf_a0)-exp(-vf_a1))/vf_dy;
    vec2 vfq=vFW.xz*.045+vec2(vfT*.05,vfT*.03);float vf_nz=.62+.38*sin(vfq.x+sin(vfq.y*1.7+vfT*.08)*1.4)*sin(vfq.y*1.3+sin(vfq.x*.8)*1.2)+.18*sin(vfq.x*3.1-vfq.y*2.3+vfT*.17);
    float vf_vk=min(vfP.w,1.-exp(-vfP.x*vf_av*max(vfd-9.,0.)*max(vf_nz,.12)));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vfC,vfSC,sunk*.75),vf_vk);}
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vfSC,sunk*.35*step(.0001,vfP.x)),fogFactor);
  #else
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #endif`);
  for(const k of ['points','sprite']){const L=THREE.ShaderLib[k];L.vertexShader='#define NOVF\n'+L.vertexShader;L.fragmentShader='#define NOVF\n'+L.fragmentShader;}
  /* svaki materijal, i onaj s vlastitim dodatkom, dobije iste zajedničke vrijednosti */
  const OBC=Symbol('obc'),WR=Symbol('wr'),none=function(){};
  Object.defineProperty(THREE.Material.prototype,'onBeforeCompile',{configurable:true,
    get(){const f=this[OBC]||none;if(this[WR]&&this[WR].f===f)return this[WR];const w=function(sh,r){if(!sh.uniforms.vfP)Object.assign(sh.uniforms,VF);f.call(this,sh,r);};w.f=f;w.toString=()=>f.toString();this[WR]=w;return w;},
    set(f){this[OBC]=f;this[WR]=null;}});
  THREE.Material.prototype.hasOBC=function(){return !!this[OBC];};
}else THREE.Material.prototype.hasOBC=function(){return this.hasOwnProperty('onBeforeCompile');};

/* ---------- renderer ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
$('app').appendChild(renderer.domElement);
/* presvijetle boje se ublaže prije nego što postanu bijele; nijansa ostaje ista */
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{[^}]*\}/,'vec3 CustomToneMapping(vec3 color){color*=toneMappingExposure;float m=max(max(color.r,color.g),max(color.b,1e-4));float k=m<.68?m:.68+.32*(1.-exp(-(m-.68)/.32));return color*(k/m);}');
renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=1;
const scene=new THREE.Scene();
let duo=false;let camera=new THREE.PerspectiveCamera(58,1,0.1,800);const camera1=camera,camera2=new THREE.PerspectiveCamera(58,1,0.1,800);
let viewShift=false;
function applyView(){const W=innerWidth,H=innerHeight;camera.aspect=W/H;camera.fov=W<H?Math.min(85,58+(H/W-1)*30):58;
  if(viewShift){if(W>=760)camera.setViewOffset(W,H,W*.22,0,W,H);else camera.setViewOffset(W,H,0,H*.26,W,H);}else camera.clearViewOffset();
  camera.updateProjectionMatrix();}
function resize(){renderer.setSize(innerWidth,innerHeight);applyView();if(duo)duoView();if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);}}
/* ---------- nicer graphics: bloom + outlines ("lijepa") or plain ("brza") ---------- */
const GFX_KEY='leonin-jednorog-gfx';let GFXON=(()=>{try{const v=localStorage.getItem(GFX_KEY);return v===null?true:v==='1';}catch(e){return true;}})();
let raysP=null,gradeP=null,composer=null,rpass=null,bloom=null,fxP={s:.35,t:.9,r:.45};
const PERF_KEY='leonin-jednorog-perf';let PERF=(()=>{try{const v=localStorage.getItem(PERF_KEY);return v===null?2:+v;}catch(e){return 2;}})();
const PRMAX=()=>PERF>=2?1.6:PERF===1?1.2:1.0;
let RSC=1;/* oštrina: 1 = puna, .6 = najmanja */const PRX=()=>Math.min(window.devicePixelRatio||1,PRMAX())*RSC;
function setupFX(){composer=null;if(!GFXON||!THREE.EffectComposer||!THREE.UnrealBloomPass)return;
  try{const pr=renderer.getPixelRatio(),W=Math.floor(innerWidth*pr),H=Math.floor(innerHeight*pr);
    const rt=PERF>=2&&renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget?new THREE.WebGLMultisampleRenderTarget(W,H,{format:THREE.RGBAFormat}):undefined;
    composer=new THREE.EffectComposer(renderer,rt);rpass=new THREE.RenderPass(scene,camera);composer.addPass(rpass);
    const lowq=matchMedia('(pointer:coarse)').matches;bloom=new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth*(lowq?.5:1),innerHeight*(lowq?.5:1)),fxP.s,fxP.r,fxP.t);composer.addPass(bloom);
    raysP=null;if(PERF>=2&&THREE.FullScreenQuad){const q=LOWQ?6:4,rw=Math.max(64,Math.floor(W/q)),rh=Math.max(64,Math.floor(H/q)),o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false},A=new THREE.WebGLRenderTarget(rw,rh,o),B=new THREE.WebGLRenderTarget(rw,rh,o);const vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
      const mk=(f,u)=>new THREE.FullScreenQuad(new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false}));const u1={t:{value:null},s:{value:new THREE.Vector2()},a:{value:W/H}},u2={t:{value:null},s:{value:new THREE.Vector2()},k:{value:1}};
      const f1=mk('uniform sampler2D t;uniform vec2 s;uniform float a;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=dot(c,vec3(.35,.5,.15));vec2 d=vUv-s;d.x*=a;float n=1.-smoothstep(.0,.55,length(d));gl_FragColor=vec4(vec3(smoothstep(.72,1.,l)*n*n),1.);}',u1),f2=mk('uniform sampler2D t;uniform vec2 s;uniform float k;varying vec2 vUv;void main(){vec2 d=(s-vUv)*k;float r=0.,w=1.,W=0.;for(int i=0;i<8;i++){r+=texture2D(t,clamp(vUv+d*float(i)/8.,0.,1.)).r*w;W+=w;w*=.93;}gl_FragColor=vec4(vec3(r/W),1.);}',u2);
      raysP={enabled:true,needsSwap:false,renderToScreen:false,setSize(w,h){const rw=Math.max(64,Math.floor(w/q)),rh=Math.max(64,Math.floor(h/q));A.setSize(rw,rh);B.setSize(rw,rh);u1.a.value=w/h;},dispose(){A.dispose();B.dispose();},tex:A.texture,render(r,wb,rb){if(RAYP.z<=.001)return;const t0=r.getRenderTarget();u1.s.value.set(RAYP.x,RAYP.y);u2.s.value.copy(u1.s.value);u1.t.value=rb.texture;r.setRenderTarget(A);f1.render(r);u2.t.value=A.texture;u2.k.value=.7;r.setRenderTarget(B);f2.render(r);u2.t.value=B.texture;u2.k.value=.16;r.setRenderTarget(A);f2.render(r);r.setRenderTarget(t0);}};composer.addPass(raysP);}
    const grade=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},sat:{value:1.06},con:{value:1.04},warm:{value:new THREE.Vector3(1.025,1.0,.975)},res:{value:new THREE.Vector2(W,H)},tilt:{value:1},gk:{value:1},sh:{value:new THREE.Vector3()},hi:{value:new THREE.Vector3(1,1,1)},vig:{value:.15},tR:{value:null},rk:{value:0},rc:{value:new THREE.Color(0xfff0d0)}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:`uniform sampler2D tDiffuse;uniform float sat;uniform float con;uniform vec3 warm;uniform vec2 res;uniform float tilt;uniform float gk;uniform vec3 sh;uniform vec3 hi;uniform float vig;uniform sampler2D tR;uniform float rk;uniform vec3 rc;varying vec2 vUv;
      void main(){vec4 c=texture2D(tDiffuse,vUv);float b=(smoothstep(.56,.98,vUv.y)+smoothstep(.2,0.,vUv.y)*.7)*tilt;
        if(b>.01){vec3 acc=c.rgb;float px=b*3.2*res.y/900.;for(int i=1;i<10;i++){float fi=float(i);float a=fi*2.39996;float r=sqrt(fi/9.)*px;acc+=texture2D(tDiffuse,vUv+vec2(cos(a),sin(a))*r/res).rgb;}c.rgb=acc/10.;}
        if(rk>.001){float ry=texture2D(tR,vUv).r*rk;c.rgb=1.-(1.-c.rgb)*(1.-rc*ry);}
        float l=dot(c.rgb,vec3(.299,.587,.114));vec3 r=mix(vec3(l),c.rgb,sat);r=(r-.5)*con+.5;r=mix(r,r*r*(3.-2.*r),.22);r*=warm;float gd=smoothstep(.12,.55,r.g-max(r.r,r.b));r*=mix(vec3(1.),vec3(1.12,.87,.98),gd*gk);float sk=(1.-l)*(1.-l);r+=sh*sk*1.6;r*=mix(vec3(1.),hi,smoothstep(.25,.95,l));vec2 vq=vUv-.5;r*=1.-vig*smoothstep(.18,.62,dot(vq,vq)*1.35);
        gl_FragColor=vec4(clamp(r,0.,1.),c.a);}`});composer.addPass(grade);gradeP=grade;if(raysP)grade.uniforms.tR.value=raysP.tex;
    composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight);}catch(e){composer=null;}}
function fxTune(s,t,r=.45){fxP={s,t,r};if(bloom){bloom.strength=s;bloom.threshold=t;bloom.radius=r;bloom.enabled=s>0;}}
function applyPerf(){BATCH.fr=0;const pr=PRX();if(!duo){renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);}setupFX();
  const sh=PERF>=1;if(renderer.shadowMap.enabled!==sh){renderer.shadowMap.enabled=sh;scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});}
  if(sh){const ms=PERF>=2&&!LOWQ?2048:1024;if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}}
  if(PERF<1&&LUSH){for(const sl of LUSH.slots){sl.im.visible=false;sl.fl.visible=false;}LUSH=null;LUSHU.on.value=0;}else if(PERF<2&&LUSH_RAD>2){LUSH_RAD=2;LUSHU.fa.value=9;LUSHU.fb.value=15;}
  if(PERF<2)world.traverse(o=>{if(o.isMesh&&o.material.userData&&o.material.userData.old)o.material=o.material.userData.old;});if(PERF<1)scene.environment=null;for(const c of FTCARDS)c.visible=PERF>=1;for(const k in FTM){if(FTM[k].color&&!k.endsWith('c')&&k!=='trunkk')FTM[k].color.setScalar(PERF>=1?1:1.3);}
  try{localStorage.setItem(PERF_KEY,String(PERF));}catch(e){}}
const perfMon={t:0,n:0,last:0,warm:0,from:0,bad:0,good:0,ups:0};
function setRes(v){RSC=Math.max(.6,Math.min(1,v));if(duo)return;renderer.setPixelRatio(PRX());if(composer){composer.setPixelRatio(PRX());composer.setSize(innerWidth,innerHeight);}}
/* kad zapne: prvo se smanjuje oštrina, a tek ako to ne pomogne, gase se efekti */
function perfTick(){const m=perfMon,now=performance.now();if(mode!=='ride'||!GFXON||PERF<=0){m.last=0;m.warm=0;return;}
  if(m.last){const ft=now-m.last;m.warm+=ft;if(m.warm>2500&&ft<400){m.t+=ft;m.n++;}}m.last=now;
  if(m.t<1500||m.n<8)return;const avg=m.t/m.n,T=m.t;m.t=0;m.n=0;const lim=PERF>=2?21:27;
  if(avg>lim){m.good=0;m.bad=m.from&&avg>m.from*.96?m.bad+1:0;m.from=avg;m.warm=1500;if(RSC>.61&&m.bad<2){setRes(RSC-.14);return;}m.bad=0;m.from=0;PERF--;RSC=PERF>0?.86:1;applyPerf();m.warm=0;}
  else{m.from=0;m.bad=0;if(avg<17.6&&RSC<1&&m.ups<2){m.good+=T;if(m.good>15000){m.good=0;m.ups++;setRes(RSC+.14);}}}}
function draw(){if(STBTW&&mode!=='fly'&&mode!=='ride'){const tt=performance.now()/1000;for(const m of STBTW){if(!m.parent){STBTW=null;break;}m.position.y=m.userData.y0+Math.sin(tt*.6+m.userData.tw)*.35;const k=.5+.5*Math.sin(tt*2.2+m.userData.tw*3);m.scale.setScalar(.1+.2*k);}}syncLeonas();perfTick();fxUpdate();moodTick();animateStableFx(performance.now()/1000);if(gradeP){gradeP.uniforms.gk.value=th&&(th.sea||th.night)?0:1;const pr=renderer.getPixelRatio();gradeP.uniforms.res.value.set(innerWidth*pr,innerHeight*pr);gradeP.uniforms.tilt.value=PERF<2?0:mode==='ride'?1:.55;const gr=GRADES[gradeKey()],gu=gradeP.uniforms;gu.sh.value.set(...gr[0]);gu.hi.value.set(...gr[1]);gu.sat.value=gr[2]*(glamOn()?1.1:1);gu.con.value=gr[3];gu.vig.value=gr[4];gu.warm.value.set(1,1,1);if(raysP&&!duo){sunRays(camera);gu.rk.value=RAYP.z;gu.rc.value.copy(VF.vfSC.value);}else gu.rk.value=0;}if(mode==='ride')lushUpdate();else lushCenters.length=0;if(composer&&!duo){rpass.camera=camera;composer.render();}else renderer.render(scene,camera);}
function setGfx(on){GFXON=on;try{localStorage.setItem(GFX_KEY,on?'1':'0');}catch(e){}setupFX();document.body.classList.toggle('gfx',on);}
const OUTM={};function outlineMat(skin){const k=skin?'s':'m';if(OUTM[k])return OUTM[k];const m=new THREE.MeshBasicMaterial({color:0x3d2457,side:THREE.BackSide,skinning:!!skin});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);
    #ifdef USE_SKINNING
    mat4 sM=bindMatrixInverse*(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w)*bindMatrix;vec3 oN=normalize(normalMatrix*(sM*vec4(normal,0.0)).xyz);
    #else
    vec3 oN=normalize(normalMatrix*normal);
    #endif
    mvPosition.xyz+=oN*0.0007*clamp(-mvPosition.z,2.0,40.0);gl_Position=projectionMatrix*mvPosition;`);};
  return OUTM[k]=m;}
/* cartoon outline: an inflated back-face copy of every solid mesh */
function addOutline(root){if(true)return root;const list=[];root.traverse(o=>{if(o.isMesh&&!o.userData.isOutline&&o.material&&!o.material.isMeshBasicMaterial&&!o.isInstancedMesh)list.push(o);});
  for(const o of list){const s=o.scale;if(!o.isSkinnedMesh&&Math.min(s.x,s.y,s.z)<.05&&o.geometry.type!=='BufferGeometry')continue;
    if(!o.isSkinnedMesh){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const ws=new THREE.Vector3();o.getWorldScale(ws);const rs=root.getWorldScale(new THREE.Vector3()).x||1;if(o.geometry.boundingSphere.radius*Math.max(ws.x,ws.y,ws.z)/rs<.075)continue;}
    let q;if(o.isSkinnedMesh){q=new THREE.SkinnedMesh(o.geometry,outlineMat(true));q.bind(o.skeleton,o.bindMatrix);q.bindMode=o.bindMode;q.frustumCulled=false;
      q.position.copy(o.position);q.quaternion.copy(o.quaternion);q.scale.copy(o.scale);o.parent.add(q);}
    else{q=new THREE.Mesh(o.geometry,outlineMat(false));o.add(q);}
    q.userData.isOutline=true;q.castShadow=false;q.receiveShadow=false;q.renderOrder=-0.5;}
  return root;}
resize();addEventListener('resize',resize);renderer.setPixelRatio(PRX());renderer.setSize(innerWidth,innerHeight);setupFX();document.body.classList.toggle('gfx',GFXON);
$('bGfx').textContent=GFXON?'✨ Grafika: lijepa':'⚡ Grafika: brza';$('bGfx').onclick=()=>{if(!GFXON){try{localStorage.setItem(PERF_KEY,'2');}catch(e){}}setGfx(!GFXON);location.reload();};
const hemi=new THREE.HemisphereLight(0xffffff,0xb48ad8,0.75);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,0.7);sun.position.set(30,60,-20);scene.add(sun);
const rimL=new THREE.DirectionalLight(0xffd6f0,0);rimL.position.set(-40,25,60);scene.add(rimL);

const G={box:new THREE.BoxGeometry(1,1,1),sph:new THREE.SphereGeometry(1,28,20),cyl:new THREE.CylinderGeometry(1,1,1,28),
  cone:new THREE.ConeGeometry(1,1,18),cone4:new THREE.ConeGeometry(1,1,4),circ:new THREE.CircleGeometry(1,24),gem:new THREE.OctahedronGeometry(1,0)};
const TOON=(()=>{const t=new THREE.DataTexture(new Uint8Array([100,155,205,240]),4,1,THREE.LuminanceFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;})();
const MATS={};
function mat(c){return MATS[c]||(MATS[c]=new THREE.MeshToonMaterial({color:c,gradientMap:TOON}));}
const basic=(c,o={})=>new THREE.MeshBasicMaterial(Object.assign({color:c},o));
let world=new THREE.Group();scene.add(world);
function put(geo,c,x,y,z,sx,sy,sz,p){const m=new THREE.Mesh(geo,geo===G.gem&&GFXON&&(typeof c==='number'||c.isMeshToonMaterial)?gemMat(typeof c==='number'?c:c.color.getHex()):typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);(p||world).add(m);return m;}
const box=(x,y,z,w,h,d,c,p)=>put(G.box,c,x,y,z,w,h,d,p);
const sph=(x,y,z,rx,ry,rz,c,p)=>put(G.sph,c,x,y,z,rx,ry,rz,p);
const cyl=(x,y,z,r,h,c,p)=>put(G.cyl,c,x,y,z,r,h,r,p);
const cone=(x,y,z,r,h,c,p)=>put(G.cone,c,x,y,z,r,h,r,p);
const starGeo=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.45:1;const x=Math.cos(a)*r,y=-Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
  return new THREE.ExtrudeGeometry(s,{depth:.35,bevelEnabled:false});})();
const heartGeo=(()=>{const s=new THREE.Shape();s.moveTo(0,-.9);s.bezierCurveTo(-1.2,-.1,-1,.9,0,.45);s.bezierCurveTo(1,.9,1.2,-.1,0,-.9);
  return new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});})();


/* ---------- graphics helpers ---------- */
const LOWQ=matchMedia('(pointer:coarse)').matches;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(LOWQ?1024:2048,LOWQ?1024:2048);
{const sc=sun.shadow.camera;sc.left=-28;sc.right=28;sc.top=28;sc.bottom=-28;sc.near=1;sc.far=170;}
sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.04;scene.add(sun.target);
const SUNOFF=new THREE.Vector3(30,60,-22);const TODS=[['dan','🌤️ Dan'],['zalazak','🌅 Zalazak'],['jutro','🌄 Jutro']];
function todNow(){return th&&!th.night&&GFXON&&save.tod&&save.tod!=='dan'?save.tod:'dan';}
function followSun(x,y,z){if(lushCenters.length<2)lushCenters.push([x,z]);sun.position.set(x+SUNOFF.x,y+SUNOFF.y,z+SUNOFF.z);sun.target.position.set(x,y,z);}
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
const GLOWM={};
function glowMat(c,fog=true,op=1){const k=c+'|'+fog+'|'+op;return GLOWM[k]||(GLOWM[k]=new THREE.SpriteMaterial({map:glowTex,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog,opacity:op}));}
function glow(parent,x,y,z,s,c,fog=true,op=1){const sp=new THREE.Sprite(glowMat(c,fog,op));sp.position.set(x,y,z);sp.scale.set(s,s,s);parent.add(sp);return sp;}
function castAll(root){root.traverse(o=>{if(o.isMesh&&!(o.material&&o.material.isMeshBasicMaterial))o.castShadow=true;});}
let skyMesh=null;
let _detail=null;function detailTex(){if(_detail)return _detail;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);
  for(let i=0;i<900;i++){const v=215+Math.floor(Math.random()*40);x.fillStyle=`rgba(${v},${v},${v},${.25+Math.random()*.35})`;const px=Math.random()*128,py=Math.random()*128;x.fillRect(px,py,1+Math.random()*2.5,1+Math.random()*2.5);}
  for(let i=0;i<120;i++){x.strokeStyle='rgba(205,215,205,.35)';x.lineWidth=1;const px=Math.random()*128,py=Math.random()*128;x.beginPath();x.moveTo(px,py);x.lineTo(px+(Math.random()-.5)*3,py-3-Math.random()*4);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return _detail=t;}
function SUNSPOT(){const t=todNow();return t==='zalazak'?new THREE.Vector3(-150,28,300):t==='jutro'?new THREE.Vector3(260,45,-180):new THREE.Vector3(-120,130,290);}
function skyDome(base){
  const tod=todNow();let top=new THREE.Color(base).offsetHSL(0,.1,-.07),bot=new THREE.Color(base).offsetHSL(0,-.04,.08);
  if(tod==='zalazak'){top=new THREE.Color(0x6a5cc4);bot=new THREE.Color(0xffb48a);}else if(tod==='jutro'){top=new THREE.Color(0x9cc8f2);bot=new THREE.Color(0xffe0d2);}
  const day=th&&!th.night&&GFXON;const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:top},bot:{value:bot},sd:{value:SUNSPOT().normalize()},sg:{value:day?(tod==='dan'?.85:1.15):0}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top;uniform vec3 bot;uniform vec3 sd;uniform float sg;varying vec3 vP;void main(){float h=clamp(vP.y*1.5+.06,0.,1.);vec3 c=mix(bot,top,pow(h,.75));float k=max(dot(normalize(vP),sd),0.);c+=sg*(vec3(1.,.93,.75)*pow(k,48.)*.55+vec3(1.,.9,.8)*pow(k,6.)*.16);c=mix(c,vec3(1.,.97,.95),sg*(1.-smoothstep(0.,.18,vP.y))*.22);gl_FragColor=vec4(c,1.);}'});
  const s=new THREE.Mesh(new THREE.SphereGeometry(600,32,16),m);s.renderOrder=-1;s.frustumCulled=false;skyMesh=s;return {mesh:s,horizon:bot};
}
const windU={value:0};
/* ================= NOVA GRAFIKA (2. dio) ================= */
/* --- samostalno instanciranje: jednaki predmeti crtaju se odjednom, a izvan pogleda se preskaču --- */
const BATCH={on:true,root:new THREE.Group(),groups:new Map(),items:new Set(),wait:new Map(),ims:[],world:null,n:0,sig:new WeakMap(),fr:0};
scene.add(BATCH.root);scene.autoUpdate=false;
const _fru=new THREE.Frustum(),_pm=new THREE.Matrix4(),_WHITE=new THREE.Color(0xffffff);
const lowSph=new THREE.SphereGeometry(1,12,8),midSph=new THREE.SphereGeometry(1,18,12);
function bSig(m){let s=BATCH.sig.get(m);if(s!==undefined)return s;
  if(m&&m.userData.batOK&&!m.transparent)s='u'+m.uuid;else if(!m||Array.isArray(m)||m.transparent||m.hasOBC()||m.isShaderMaterial||m.wireframe||m.polygonOffset||m.alphaTest||m.skinning||m.vertexColors||m.depthTest===false||m.depthWrite===false||m.colorWrite===false||(m.clippingPlanes&&m.clippingPlanes.length))s=null;
  else{const own=(m.emissive&&(m.emissive.r+m.emissive.g+m.emissive.b)*(m.emissiveIntensity===undefined?1:m.emissiveIntensity)>0)||!m.color;
    s=own?'u'+m.uuid:[m.type,m.map?m.map.uuid:'',m.gradientMap?m.gradientMap.uuid:'',m.side,m.fog,m.flatShading,m.toneMapped,m.shininess,m.specular?m.specular.getHex():'',m.roughness,m.metalness,m.envMapIntensity].join('|');}
  BATCH.sig.set(m,s);return s;}
for(const l of [hemi,sun,rimL])l.layers.enable(2);
/* jednaka geometrija napravljena više puta prepoznaje se po sadržaju */
const GH=new WeakMap();let ghN=0;function gKey(g){let k=GH.get(g);if(k)return k;const p=g.attributes.position;if(!p||p.count>6000||p.isInterleavedBufferAttribute||g.morphAttributes.position||g.groups.length>6&&!g.parameters){k='g'+(ghN++);GH.set(g,k);return k;}let h=5381,h2=p.count;for(const n of ['position','color','uv']){const a=g.attributes[n];if(!a)continue;const A=a.array;for(let i=0;i<A.length;i++){const v=Math.round(A[i]*4096)|0;h=(h*33^v)|0;h2=(h2*31+v)|0;}}k=g.type+p.count+(g.index?'i'+g.index.count:'')+'_'+h+'_'+h2;GH.set(g,k);return k;}
function bHide(o,h){if(h)o.layers.set(1);else o.layers.set(0);}
function bReset(){for(const it of BATCH.items)bHide(it.o,false);BATCH.items.clear();BATCH.wait.clear();for(const g of BATCH.groups.values())for(const im of [g.im,g.lo])if(im){BATCH.root.remove(im);im.dispose();}BATCH.groups.clear();BATCH.ims=[];for(const o of SPR.list)o.layers.set(0);SPR.list=[];BATCH.world=world;BATCH.fr=0;}
function bMakeIM(g,geo,cap){const im=new THREE.InstancedMesh(geo,g.mat,cap);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(g.tint){im.setColorAt(0,_WHITE);im.instanceColor.setUsage(THREE.DynamicDrawUsage);}im.castShadow=g.cast;im.receiveShadow=g.recv;im.frustumCulled=false;im.count=0;im.matrixAutoUpdate=false;im.layers.enable(2);BATCH.root.add(im);return im;}
function bGrow(g){const need=g.list.length;if(need<=g.cap)return;const cap=Math.ceil(need*1.35)+4;for(const k of ['im','lo'])if(g[k]){BATCH.root.remove(g[k]);g[k].dispose();}g.cap=cap;g.im=bMakeIM(g,g.geo,cap);if(g.geo===G.sph)g.lo=bMakeIM(g,lowSph,cap);}
function bScan(){const W=BATCH.wait;W.clear();
  world.traverse(o=>{if(!o.isMesh||(o.layers.mask&~4)!==1)return;if(o.geometry.boundingSphere&&!o.isSkinnedMesh&&o.geometry.boundingSphere.radius*o.scale.x>9)o.layers.enable(2);
    if(o.isInstancedMesh){if(!o.userData.bat&&o.count>=24&&o.instanceMatrix.usage===THREE.StaticDrawUsage&&!o.parent.userData.dyn&&o.parent===world){o.userData.bat=1;const n=o.count,g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
        const c=g.boundingSphere.center,src=o.instanceMatrix.array.slice(),cs=o.instanceColor?o.instanceColor.array.slice():null,B=new Float32Array(n*4),m=new THREE.Matrix4(),v=new THREE.Vector3();
        for(let i=0;i<n;i++){m.fromArray(src,i*16);v.copy(c).applyMatrix4(m);B[i*4]=v.x;B[i*4+1]=v.y;B[i*4+2]=v.z;B[i*4+3]=g.boundingSphere.radius*m.getMaxScaleOnAxis()+.5;}
        {let mr=0;for(let i=0;i<n;i++)mr=Math.max(mr,B[i*4+3]);if(mr>1.6)o.layers.enable(2);if(g===G.sph&&mr<1.1)o.geometry=mr<.8?lowSph:midSph;}o.frustumCulled=false;let o2=null;if(o.userData.lod){o2=new THREE.InstancedMesh(o.userData.lod,o.material,n);o2.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(cs){o2.setColorAt(0,_WHITE);o2.instanceColor.setUsage(THREE.DynamicDrawUsage);}o2.castShadow=false;o2.receiveShadow=false;o2.frustumCulled=false;o2.layers.mask=o.layers.mask;o2.count=0;o2.visible=false;world.add(o2);}
        BATCH.ims.push({o,o2,n,src,cs,B,last:-1,sum:0,far:new Uint8Array(n)});}return;}
    if(o.isSkinnedMesh||o.userData.nobatch||o.renderOrder||o.customDepthMaterial||o.morphTargetInfluences)return;const s=bSig(o.material);if(s===null)return;
    const k=gKey(o.geometry)+'|'+s+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0);const g=BATCH.groups.get(k);if(g){bAdd(g,o);return;}let l=W.get(k);if(!l)W.set(k,l=[]);l.push(o);});
  for(const [k,l] of W){if(l.length<3)continue;const m0=l[0].material,tint=bSig(m0)[0]!=='u';let mat=m0;if(tint){mat=m0.clone();mat.color.set(0xffffff);}const geo=l[0].geometry;if(!geo.boundingSphere)geo.computeBoundingSphere();
    const g={k,geo,mat,tint,cast:l[0].castShadow,recv:l[0].receiveShadow,list:[],cap:0,im:null,lo:null,c:geo.boundingSphere.center,r:geo.boundingSphere.radius};BATCH.groups.set(k,g);for(const o of l)bAdd(g,o);}
  for(const g of BATCH.groups.values())bGrow(g);W.clear();}
function bAdd(g,o){const it={o,g,m:o.material,geo:o.geometry,cs:o.castShadow};g.list.push(it);BATCH.items.add(it);bHide(o,true);}
const _bv=new THREE.Vector3();
function bSees(x,y,z,r,tx,tz,sh){let vis=true;for(let i=0;i<5;i++){if(i===2||i===3)continue;const p=_fru.planes[i],n=p.normal;if(n.x*x+n.y*y+n.z*z+p.constant<-r){vis=false;break;}}
  if(vis)return true;return sh&&(x-tx)*(x-tx)+(z-tz)*(z-tz)<1100;}
function bUpdate(cam,all){if(BATCH.world!==world)bReset();if(BATCH.fr++%24===0||BATCH.fr<4){bScan();sprScan();}
  _pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_fru.setFromProjectionMatrix(_pm);const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,tx=sun.target.position.x,tz=sun.target.position.z,K=.013*Math.tan(cam.fov*Math.PI/360)*2,sh=renderer.shadowMap.enabled;
  sprUpdate();
  for(const g of BATCH.groups.values()){let n=0,nl=0;const A=g.im.instanceMatrix.array,C=g.tint?g.im.instanceColor.array:null,Al=g.lo?g.lo.instanceMatrix.array:null,Cl=g.lo&&g.tint?g.lo.instanceColor.array:null,L=g.list;
    for(let i=0;i<L.length;i++){const it=L[i],o=it.o;
      if(o.material!==it.m||o.geometry!==it.geo||o.castShadow!==it.cs){bHide(o,false);BATCH.items.delete(it);L[i--]=L[L.length-1];L.pop();continue;}
      let p=o,vis=true;while(p&&p!==scene){if(!p.visible){vis=false;break;}p=p.parent;}if(!p){bHide(o,false);BATCH.items.delete(it);L[i--]=L[L.length-1];L.pop();continue;}if(!vis)continue;
      const e=o.matrixWorld.elements;const s=Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]));if(!(s>1e-5))continue;
      const c=g.c,x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],y=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13],z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14],r=g.r*s;
      const det=e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5]);if(det<0&&g.mat.side!==THREE.DoubleSide){bHide(o,false);o.userData.nobatch=1;BATCH.items.delete(it);L[i--]=L[L.length-1];L.pop();continue;}
      if(!all&&!bSees(x,y,z,r,tx,tz,sh&&g.cast))continue;const d=Math.sqrt((x-cx)*(x-cx)+(y-cy)*(y-cy)+(z-cz)*(z-cz));if(!all&&r<d*K*.085)continue;
      if(Al&&r<d*K*3.6){Al.set(e,nl*16);if(Cl){const q=o.material.color;Cl[nl*3]=q.r;Cl[nl*3+1]=q.g;Cl[nl*3+2]=q.b;}nl++;}
      else{A.set(e,n*16);if(C){const q=o.material.color;C[n*3]=q.r;C[n*3+1]=q.g;C[n*3+2]=q.b;}n++;}}
    for(const [im,k] of [[g.im,n],[g.lo,nl]]){if(!im)continue;im.count=k;im.visible=k>0;if(k){im.instanceMatrix.updateRange.count=k*16;im.instanceMatrix.needsUpdate=true;if(im.instanceColor){im.instanceColor.updateRange.count=k*3;im.instanceColor.needsUpdate=true;}}}}
  /* drveće i grmlje: crta se samo ono što se vidi ili baca sjenu u kadar */
  for(const q of BATCH.ims){const o=q.o,o2=q.o2,B=q.B;let n=0,m=0,h=0;for(let i=0;i<q.n;i++){const j=i*4,x=B[j],y=B[j+1],z=B[j+2];if(!all&&!bSees(x,y,z,B[j+3],tx,tz,sh&&o.castShadow))continue;
      if(o2){/* LOD: daleko stablo ima jednostavniji model; mala razlika u udaljenosti sprječava treperenje */const d=(x-cx)*(x-cx)+(y-cy)*(y-cy)+(z-cz)*(z-cz),L0=q.far[i]?LODD-2.5:LODD+2.5;const f=!all&&d>L0*L0&&(x-tx)*(x-tx)+(z-tz)*(z-tz)>1100?1:0;q.far[i]=f;if(f){h=(h*31+i+7919)|0;BIF[m++]=i;continue;}}
      h=(h*31+i+1)|0;BIX[n++]=i;}
    if(o2){o2.visible=o.visible&&m>0;if(o2.material!==o.material)o2.material=o.material;}if(h===q.sum&&n+m===q.last)continue;q.sum=h;q.last=n+m;bPut(o,q,BIX,n);if(o2)bPut(o2,q,BIF,m);}}
const LODD=LOWQ?40:62,BIF=new Int32Array(60000);
function bPut(o,q,X,n){const A=o.instanceMatrix.array,C=q.cs?o.instanceColor.array:null;for(let k=0;k<n;k++){const i=X[k]*16;for(let t=0;t<16;t++)A[k*16+t]=q.src[i+t];if(C){const i3=X[k]*3;C[k*3]=q.cs[i3];C[k*3+1]=q.cs[i3+1];C[k*3+2]=q.cs[i3+2];}}
  o.count=n;o.instanceMatrix.updateRange.count=n*16;o.instanceMatrix.needsUpdate=true;if(C){o.instanceColor.updateRange.count=n*3;o.instanceColor.needsUpdate=true;}}
const BIX=new Int32Array(60000);
const SPR={list:[],im:[null,null],cap:0};const sprGeo=new THREE.PlaneGeometry(1,1);
function sprMat(fog){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,uniforms:{map:{value:glowTex},fg:{value:new THREE.Vector2(1,0)}},
  vertexShader:'varying vec2 vU;varying vec3 vC;varying float vD;void main(){vU=uv;vC=instanceColor;vec4 mv=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);mv.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vD=-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D map;uniform vec2 fg;varying vec2 vU;varying vec3 vC;varying float vD;void main(){vec4 t=texture2D(map,vU);float f=fg.y>fg.x?1.-smoothstep(fg.x,fg.y,vD):1.;gl_FragColor=vec4(vC*t.rgb*f,t.a);}'});m.userData.f=fog;return m;}
function sprScan(){world.traverse(o=>{if(!o.isSprite||o.layers.mask!==1||o.renderOrder||o.userData.nobatch)return;const m=o.material;if(m.map!==glowTex||m.blending!==THREE.AdditiveBlending||m.rotation||m.sizeAttenuation===false||m.depthTest===false)return;o.layers.set(1);SPR.list.push(o);});
  if(SPR.list.length>SPR.cap){SPR.cap=Math.ceil(SPR.list.length*1.4)+16;for(let i=0;i<2;i++){if(SPR.im[i]){BATCH.root.remove(SPR.im[i]);SPR.im[i].dispose();}const im=new THREE.InstancedMesh(sprGeo,SPR.im[i]?SPR.im[i].material:sprMat(!!i),SPR.cap);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.setColorAt(0,_WHITE);im.instanceColor.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.matrixAutoUpdate=false;im.renderOrder=.5;BATCH.root.add(im);SPR.im[i]=im;}}}
function sprUpdate(tx,tz){if(!SPR.cap)return;const n=[0,0],L=SPR.list;for(let i=0;i<L.length;i++){const o=L[i];let p=o,vis=true;while(p&&p!==scene){if(!p.visible)vis=false;p=p.parent;}if(!p){o.layers.set(0);L[i--]=L[L.length-1];L.pop();continue;}if(!vis)continue;const e=o.matrixWorld.elements,m=o.material,op=m.opacity;if(op<=.003||!m.visible)continue;const s=Math.hypot(e[0],e[1],e[2]);if(s<1e-4||!bSees(e[12],e[13],e[14],s*.8,0,0,false))continue;
    const f=m.fog&&scene.fog?1:0,im=SPR.im[f],k=n[f]++;im.instanceMatrix.array.set(e,k*16);const C=im.instanceColor.array;C[k*3]=m.color.r*op;C[k*3+1]=m.color.g*op;C[k*3+2]=m.color.b*op;}
  for(let i=0;i<2;i++){const im=SPR.im[i];im.count=n[i];im.visible=n[i]>0;if(!n[i])continue;im.instanceMatrix.updateRange.count=n[i]*16;im.instanceMatrix.needsUpdate=true;im.instanceColor.updateRange.count=n[i]*3;im.instanceColor.needsUpdate=true;}
  if(scene.fog)SPR.im[1].material.uniforms.fg.value.set(scene.fog.near,scene.fog.far);}

/* --- PBR ploče i odraz neba na svemu što se sjaji --- */
const PLO={trava:'data:image/webp;base64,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',staza:'data:image/webp;base64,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',pijesak:'data:image/webp;base64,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',snijeg:'data:image/webp;base64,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',stijena:'data:image/webp;base64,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'};const PLT={};
function plo(k){if(PLT[k])return PLT[k];const t=new THREE.Texture();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=LOWQ?2:6;const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src=PLO[k];
  const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='rgb(128,128,150)';x.fillRect(0,0,2,2);t.image=c;t.needsUpdate=true;return PLT[k]=t;}
if(GFXON)for(const k in PLO)plo(k);
let ENVRT=null,ENVK='';
function setEnv(top,bot,gnd,sunC,sunD,k=1){if(!GFXON||PERF<1){scene.environment=null;return;}const key=[top.getHex(),bot.getHex(),gnd.getHex(),sunC.getHex(),sunD.x.toFixed(2),sunD.y.toFixed(2),k].join();if(key===ENVK&&ENVRT){scene.environment=ENVRT.texture;return;}
  try{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{t:{value:top},b:{value:bot},g:{value:gnd},c:{value:sunC},d:{value:sunD},k:{value:k}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 p;uniform vec3 t;uniform vec3 b;uniform vec3 g;uniform vec3 c;uniform vec3 d;uniform float k;void main(){vec3 n=normalize(p);vec3 q=mix(mix(b,t,pow(clamp(n.y,0.,1.),.6)),g,smoothstep(.04,-.12,n.y));float s=max(dot(n,d),0.);q+=c*(pow(s,120.)*6.+pow(s,10.)*.5);gl_FragColor=vec4(q*k,1.);\n#include <encodings_fragment>\n}'})));
    const pg=new THREE.PMREMGenerator(renderer),tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;const rt=pg.fromScene(s,.02,.1,100);renderer.toneMapping=tm;pg.dispose();if(ENVRT)ENVRT.dispose();ENVRT=rt;ENVK=key;scene.environment=rt.texture;}catch(e){console.warn('env',e);scene.environment=null;}}
const GEMM={};function gemMat(c){const k=c;return GEMM[k]||(GEMM[k]=GFXON?new THREE.MeshStandardMaterial({color:c,roughness:.1,metalness:.25,envMapIntensity:1.5,flatShading:true,emissive:new THREE.Color(c).multiplyScalar(.28)}):mat(c));}
/* tlo: trava / staza / pijesak / stijena s normalama, sjenama u udubinama i različitim sjajem */
function terrainMat(old,size){if(!GFXON||PERF<2)return old;const base=th.snow?'snijeg':th.sea?'pijesak':'trava';const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,envMapIntensity:th.night?.3:th.snow?.34:.17});m.userData.old=old;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tA:{value:plo(base)},tB:{value:plo(th.snow?'snijeg':'staza')},tC:{value:plo('pijesak')},tD:{value:plo('stijena')},pK:{value:new THREE.Vector4(th.snow?.16:.24,th.candy?.3:.42,th.snow?.55:1,th.dark?.7:1)}});
    sh.vertexShader='attribute vec3 lay;varying vec3 vLay;varying vec3 vGW;varying vec3 vGN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLay=lay;vGW=position;vGN=normal;');
    sh.fragmentShader='varying vec3 vLay;varying vec3 vGW;varying vec3 vGN;uniform sampler2D tA;uniform sampler2D tB;uniform sampler2D tC;uniform sampler2D tD;uniform vec4 pK;vec2 gN;float gR;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 p=vGW.xz;float far=smoothstep(22.,75.,distance(vGW,cameraPosition));
       vec3 a=texture2D(tA,p*pK.x);vec3 a2=texture2D(tA,p*pK.x*.31+.37).rgb;a.rg=mix(a.rg,a2.rg,.4);a.b=a.b*.6+a2.b*.4;
       vec3 b=texture2D(tB,p*pK.y).rgb,c=texture2D(tC,p*.3).rgb,d=texture2D(tD,p*.17).rgb;
       float wb=smoothstep(.3,.62,vLay.x+(b.b-.55)*.55*step(.02,vLay.x));float wc=smoothstep(.25,.75,vLay.y+(c.b-.5)*.35*step(.02,vLay.y));float wd=smoothstep(.17,.34,1.-normalize(vGN).y+(d.b-.5)*.12);
       vec3 q=mix(a,b,wb);q=mix(q,c,wc);q=mix(q,d,wd);gN=(q.rg-.5)*2.*mix(1.,.25,far)*pK.z;
       float ao=mix(mix(mix(.68+.5*a.b,.5+.62*b.b,wb),.84+.24*c.b,wc),.6+.55*d.b,wd);ao=mix(ao,1.,far*.65);diffuseColor.rgb*=mix(1.,ao,pK.z>.9?1.:.35);
       diffuseColor.rgb*=1.+(a2.b-.5)*.22*(1.-wb);gR=mix(mix(mix(.92,.62,wb),.8,wc),.75,wd);gR=mix(gR,.22,vLay.z);diffuseColor.rgb*=mix(1.,.74,vLay.z);gN*=1.-vLay.z*.7;}`.replace('vec3 a=texture2D(tA,p*pK.x);','vec3 a=texture2D(tA,p*pK.x).rgb;'))
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gN.x,0.,gN.y,0.)).xyz*.95);');};return m;}

/* --- odraz u vodi: svijet nacrtan naopako u malu sliku --- */
const REF={rt:null,cam:new THREE.PerspectiveCamera(),m:new THREE.Matrix4(),u:{tRef:{value:null},uRM:{value:null},uRK:{value:0}},pts:null,on:false,rig:null,fr:0,busy:false,mesh:null,y:0};REF.u.uRM.value=REF.m;
function refSetup(mesh,y){REF.mesh=mesh;REF.y=y;REF.pts=[];if(!WD.H){REF.pts=null;return;}const R=(WD.R||120)+10,cx=WD.cx||0,cz=WD.cz||0;for(let x=-R;x<=R;x+=7)for(let z=-R;z<=R;z+=7)if(WD.H(cx+x,cz+z)<y-.05)REF.pts.push(cx+x,cz+z);}
function refRender(cam){REF.u.uRK.value=0;if(!GFXON||PERF<2||duo||mode==='fly'||!REF.mesh||!REF.pts||REF.mesh.parent!==world)return;const h=cam.position.y-REF.y;if(h<.3)return;let see=false;const P=REF.pts,cx=cam.position.x,cz=cam.position.z;
  for(let i=0;i<P.length;i+=2){const dx=P[i]-cx,dz=P[i+1]-cz;if(dx*dx+dz*dz>9000)continue;_bv.set(P[i],REF.y,P[i+1]);if(bSees(P[i],REF.y,P[i+1],4,0,0,false)){see=true;break;}}
  if(!see)return;REF.u.uRK.value=1;if(REF.rt&&REF.fr++%(LOWQ?3:2))return;
  if(!REF.rt){const w=LOWQ?384:640;REF.rt=new THREE.WebGLRenderTarget(w,Math.round(w*.6),{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat});REF.u.tRef.value=REF.rt.texture;}
  const c=REF.cam;const f=new THREE.Vector3();cam.getWorldDirection(f);c.position.set(cam.position.x,2*REF.y-cam.position.y,cam.position.z);c.up.set(0,-1,0).applyQuaternion(cam.quaternion);c.up.set(-c.up.x,c.up.y,-c.up.z);const up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1;c.up.copy(up);c.lookAt(c.position.x+f.x,c.position.y-f.y,c.position.z+f.z);c.near=cam.near;c.far=cam.far;c.projectionMatrix.copy(cam.projectionMatrix);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
  REF.m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-REF.y+.02).applyMatrix4(c.matrixWorldInverse),cp=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),pe=c.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(cp.x)+pe[8])/pe[0],(Math.sign(cp.y)+pe[9])/pe[5],-1,(1+pe[10])/pe[14]);cp.multiplyScalar(2/cp.dot(q));pe[2]=cp.x;pe[6]=cp.y;pe[10]=cp.z+1;pe[14]=cp.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  c.layers.set(2);if(skyMesh)skyMesh.layers.enable(2);if(rig&&REF.rig!==rig){REF.rig=rig;rig.wrap.traverse(o=>{if(o.isSkinnedMesh)o.layers.enable(2);});}
  const hid=[];const hide=o=>{if(o&&o.visible){o.visible=false;hid.push(o);}};hide(REF.mesh);hide(sparks);hide(petals);if(LUSH)for(const s of LUSH.slots){hide(s.im);hide(s.fl);}
  const rt0=renderer.getRenderTarget(),sa=renderer.shadowMap.autoUpdate,vp=VF.vfCam.value.clone();renderer.shadowMap.autoUpdate=false;VF.vfCam.value.copy(c.position);REF.busy=true;
  try{renderer.setRenderTarget(REF.rt);renderer.clear();_render(scene,c);}finally{renderer.setRenderTarget(rt0);renderer.shadowMap.autoUpdate=sa;VF.vfCam.value.copy(vp);REF.busy=false;for(const o of hid)o.visible=true;}}

/* --- jedno mjesto prije svakog crtanja --- */
let shF=0;const _render=renderer.render.bind(renderer);
renderer.render=function(s,c){if(s!==scene||REF.busy)return _render(s,c);scene.updateMatrixWorld();if(!c.parent)c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();VF.vfCam.value.setFromMatrixPosition(c.matrixWorld);VF.vfT.value=windU.value;
  if(BATCH.on)bUpdate(c,false);const sm=renderer.shadowMap;if(duo){sm.autoUpdate=true;refRender(c);_render(s,c);return;}
  sm.autoUpdate=false;sm.needsUpdate=false;refRender(c);/* sjene se pamte i računaju svaku drugu sličicu, u štali svaku treću */if(BATCH.fr<8||shF%(mode==='ride'||mode==='fly'?2:3)===0)sm.needsUpdate=true;shF++;_render(s,c);};

/* --- ugođaj svijeta: boja magle, sunce i kolor grading --- */
const GRADES={/* sjene, svjetla, zasićenost, kontrast, rub */
  dan:[[-.008,.0,.03],[1.05,1.01,.93],1.13,1.08,.16],zalazak:[[.012,-.01,.045],[1.1,.98,.87],1.14,1.08,.26],jutro:[[.012,.008,.03],[1.05,1.0,.96],1.06,1.02,.14],noc:[[-.01,.0,.05],[.98,1.0,1.08],1.16,1.1,.3],
  snijeg:[[-.012,.004,.05],[1.01,1.01,1.03],1.08,1.08,.18],slatko:[[.015,-.004,.03],[1.05,.99,1.01],1.12,1.04,.12],more:[[-.02,.012,.05],[.96,1.02,1.05],1.12,1.08,.26],toplo:[[.01,.0,.02],[1.04,1.0,.96],1.08,1.04,.14]};
const RAYP=new THREE.Vector3();
function gradeKey(){if(mode==='fly')return 'zalazak';if(mode==='cave')return 'noc';if(mode!=='ride'||!th)return 'toplo';const t=todNow();if(t!=='dan')return t;return th.sea?'more':th.night?'noc':th.snow?'snijeg':th.candy?'slatko':'dan';}
const LEAFU={value:0};function mood(){LEAFU.value=!th||th.night?.05:th.snow?.05:.1;const P4=VF.vfP.value;if(mode!=='ride'||!th||levelIdx===2&&!isRace){P4.x=0;if(mode==='cave')P4.set(.02,0,.35,.4);}
  if(mode==='cave'){VF.vfC.value.setHex(0x6a3f8a);VF.vfSC.value.setHex(0xff9a5a);VF.vfS.value.set(0,0,1);}
  if(mode==='ride'&&th){const t=todNow();VF.vfS.value.copy(th.dark?new THREE.Vector3(-40,110,320):th.night?new THREE.Vector3(-90,140,300):SUNSPOT()).normalize();
    if(!(levelIdx===2&&!isRace)){const d=PERF<1?0:t==='jutro'?.05:t==='zalazak'?.018:th.sea?.02:th.night?.024:th.snow?.016:.0105;P4.set(d,(WD.waterY!==null?WD.waterY:0)+.2,th.sea?.12:.32,t==='jutro'?.66:th.night?.5:.42);}
    const f=scene.fog?scene.fog.color:_WHITE;VF.vfC.value.copy(f);if(t==='jutro')VF.vfC.value.set(0xffe6dc);else if(th.night)VF.vfC.value.lerp(new THREE.Color(th.sparkle?0xc58cff:0x9fb4ff),.38);else if(th.sea)VF.vfC.value.set(0x5fb8c8);else VF.vfC.value.lerp(_WHITE,t==='zalazak'?.1:.45);
    VF.vfSC.value.setHex(t==='zalazak'?0xffb070:th.sparkle?0xffb8f0:th.night?0xc4d0ff:th.sea?0xa8f0e8:0xfff1cf);}}
function applyEnv(){if(!GFXON)return;const c=h=>new THREE.Color(h);if(mode==='ride'&&th){const t=todNow(),sky=c(th.sky),top=t==='zalazak'?c(0x6a5cc4):t==='jutro'?c(0x9cc8f2):sky.clone().offsetHSL(0,.1,-.05),bot=t==='zalazak'?c(0xffb48a):t==='jutro'?c(0xffe0d2):sky.clone().offsetHSL(0,0,.08);
    setEnv(top,bot,c(th.grass).multiplyScalar(.6),c(th.night?0x8890c0:t==='zalazak'?0xffa060:0xfff0c8),(th.night?new THREE.Vector3(-90,140,300):SUNSPOT()).normalize(),1);}
  else if(mode==='cave')setEnv(c(0x3a2850),c(0x6a3f8a),c(0x2a1830),c(0xff9a5a),new THREE.Vector3(0,.4,1).normalize(),1);else setEnv(c(0xfff6fa),c(0xffd9ea),c(0xc79a80),c(0xfff2d0),new THREE.Vector3(-.5,.75,.45).normalize(),.9);}
function sunRays(cam){const R=RAYP;R.set(0,0,0);if(mode!=='ride'||!th||th.sea||duo)return;const s=th.dark?_bv.set(-40,110,320):th.night?_bv.set(-90,140,300):_bv.copy(SUNSPOT());const f=new THREE.Vector3();cam.getWorldDirection(f);const d=s.clone().sub(cam.position).normalize().dot(f);if(d<.25)return;s.project(cam);
  const x=s.x*.5+.5,y=s.y*.5+.5;const o=Math.max(Math.abs(s.x),Math.abs(s.y));const k=Math.max(0,1-Math.max(0,o-.95)/.75);if(k<=0)return;const t=todNow();R.set(x,y,k*(t==='dan'?(th.night?.38:th.snow?.12:.2):.34));}
let ENVW=null;
function moodTick(){if(!GFXON)return;if(ENVW!==world){ENVW=world;applyEnv();}mood();}

const GLU={value:0};const RAMP0={};
function glamOn(){return save.glam!==false;}
function smoothGeo(g){const p=g.attributes.position,n=g.attributes.normal;if(!p||!n||g.userData.n0)return;
  const A=n.data?n.data.array:n.array,sc=A instanceof Int8Array?127:A instanceof Int16Array?32767:1;const n0=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){n0[i*3]=n.getX(i);n0[i*3+1]=n.getY(i);n0[i*3+2]=n.getZ(i);}g.userData.n0=n0;
  const acc=new Map(),P=i=>[p.getX(i),p.getY(i),p.getZ(i)];let mx=0;for(let i=0;i<p.count;i++)mx=Math.max(mx,Math.abs(p.getX(i)),Math.abs(p.getY(i)),Math.abs(p.getZ(i)));const q=2000/(mx||1);
  const key=i=>Math.round(p.getX(i)*q)+'|'+Math.round(p.getY(i)*q)+'|'+Math.round(p.getZ(i)*q);const ix=g.index?g.index.array:null,nt=(ix?ix.length:p.count)/3;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),fn=new THREE.Vector3();
  for(let t=0;t<nt;t++){const i0=ix?ix[t*3]:t*3,i1=ix?ix[t*3+1]:t*3+1,i2=ix?ix[t*3+2]:t*3+2;a.fromBufferAttribute(p,i0);b.fromBufferAttribute(p,i1);c.fromBufferAttribute(p,i2);fn.copy(b).sub(a).cross(c.sub(a));
    for(const i of [i0,i1,i2]){const k=key(i);let v=acc.get(k);if(!v){v=[0,0,0];acc.set(k,v);}v[0]+=fn.x;v[1]+=fn.y;v[2]+=fn.z;}}
  const n1=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=acc.get(key(i))||[0,1,0];const l=Math.hypot(v[0],v[1],v[2])||1;for(let k=0;k<3;k++){const w=v[k]/l*sc;n1[i*3+k]=sc>1?Math.round(w):w;}}g.userData.n1=n1;}
function smoothHorse(on){if(typeof HORSE==='undefined'||!HORSE)return;HORSE.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;smoothGeo(g);const src=on?g.userData.n1:g.userData.n0;if(!src)return;const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,src[i*3],src[i*3+1],src[i*3+2]);n.needsUpdate=true;});}
function applyGlam(){const on=glamOn();GLU.value=on?1:0;try{smoothHorse(on);}catch(e){console.warn(e);}
  for(const [k,t,lo] of [['T',TOON,[100,155,205,240]],['L',typeof LTOON!=='undefined'?LTOON:null,[125,172,212,232]]]){if(!t)continue;
    if(on){const n=32,d=new Uint8Array(n);for(let i=0;i<n;i++){const x=i/(n-1);const y=lo[0]+(lo[3]-lo[0])*(x*x*(3-2*x));d[i]=Math.round(y+(1-Math.abs(x-.5)*2)*6);}t.image={data:d,width:n,height:1};t.minFilter=t.magFilter=THREE.LinearFilter;}
    else{t.image={data:new Uint8Array(lo),width:4,height:1};t.minFilter=t.magFilter=THREE.NearestFilter;}t.needsUpdate=true;}}
function grassField(count,ca,area,topFn){
  const geo=new THREE.ConeGeometry(.055,.38,4);geo.translate(0,.19,0);
  const m=new THREE.MeshToonMaterial({color:0xffffff,gradientMap:TOON});
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;if(GFXON){sh.vertexShader='varying float vGH;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGH=position.y/.38;');
      sh.fragmentShader='varying float vGH;\n'+sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse*mix(.72,1.18,clamp(vGH,0.,1.)), opacity );');}
    Object.assign(sh.uniforms,LUSHU);sh.vertexShader='uniform float uTime;uniform vec2 c1;uniform vec2 c2;uniform float fa;uniform float on;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ix=instanceMatrix[3][0],iz=instanceMatrix[3][2];\ntransformed*=mix(1.0,smoothstep(fa-2.0,fa+5.0,min(distance(vec2(ix,iz),c1),distance(vec2(ix,iz),c2))),on);\ntransformed.x+=sin(uTime*2.1+ix*.35+iz*.27)*.14*position.y;\ntransformed.z+=cos(uTime*1.6+ix*.21)*.07*position.y;\n#endif');};
  const im=new THREE.InstancedMesh(geo,m,count),d=new THREE.Object3D(),c=new THREE.Color(),A=new THREE.Color(ca).offsetHSL(0,.05,-.1),B=new THREE.Color(ca).offsetHSL(.02,.06,.06);let n=0;
  for(let i=0;i<count*4&&n<count;i++){const x=area.x0+Math.random()*(area.x1-area.x0),z=area.z0+Math.random()*(area.z1-area.z0);
    const t=topFn(x,z);if(t===null)continue;
    d.position.set(x,t-.02,z);d.rotation.set((Math.random()-.5)*.35,Math.random()*6.3,(Math.random()-.5)*.35);const s=.7+Math.random()*.9;d.scale.set(s,s*(.7+Math.random()*.7),s);
    d.updateMatrix();im.setMatrixAt(n,d.matrix);c.copy(A).lerp(B,Math.random());im.setColorAt(n,c);n++;}
  im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.receiveShadow=true;return im;
}
/* ---------- lush grass carpet: dense blades in chunks that follow the player ---------- */
const LUSHU={c1:{value:new THREE.Vector2(0,0)},c2:{value:new THREE.Vector2(1e5,1e5)},fa:{value:15},fb:{value:22},on:{value:0}};
const LUSH_CH=8;let LUSH_RAD=3,lushPerf={t:0,n:0,cut:false};const LUSH_FIXED=0,LUSH_N=LOWQ?950:1700;let LUSH=null,lushCenters=[];
function lushGeo(){const g=new THREE.BufferGeometry(),P=[],H=[],I=[];const L=[[0,1],[.33,.82],[.66,.52],[1,0]],w=.045;
  L.forEach(([y,s],k)=>{const z=.16*y*y;if(s>0){P.push(-w*s,y,z,w*s,y,z);H.push(y,y);}else{P.push(0,y,z);H.push(y);}});
  I.push(0,1,2,1,3,2,2,3,4,3,5,4,4,5,6);g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('gh',new THREE.Float32BufferAttribute(H,1));
  const N=[];for(let i=0;i<P.length/3;i++)N.push(0,1,0);g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;}
function lushMat(){const m=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;Object.assign(sh.uniforms,LUSHU);
    sh.vertexShader='uniform float uTime;uniform vec2 c1;uniform vec2 c2;uniform float fa;uniform float fb;attribute float gh;varying float vGH;\n'+sh.vertexShader.replace('#include <begin_vertex>',
`#include <begin_vertex>
vGH=gh;vec2 ip=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);float d1=distance(ip,c1),d2=distance(ip,c2);float dm=min(d1,d2);
float fs=1.0-smoothstep(fa,fb,dm);transformed*=fs;
float gust=sin(uTime*1.3+ip.x*.11+ip.y*.07)*.5+.5;float bend=(sin(uTime*2.4+ip.x*.6+ip.y*.45)*.18+gust*.35)*gh*gh;
transformed.x+=bend;transformed.z+=bend*.4;
vec2 pd=ip-(d1<d2?c1:c2);float pl=length(pd);float push=(1.0-smoothstep(.3,1.6,pl))*gh*.55;transformed.xz+=normalize(pd+.0001)*push;transformed.y*=1.0-push*.5;`);
    sh.fragmentShader='varying float vGH;\n'+sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse*mix(vec3(.78,.81,.8),vec3(1.1,1.12,1.0),smoothstep(0.,1.,vGH)), opacity );');};return m;}
function flowerGeo(){const P=[0,0,0],C=[1,.95,.55],I=[];const n=10;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,r=i%2?.05:.12;P.push(Math.cos(a)*r,0,Math.sin(a)*r);C.push(1,1,1);}
  for(let i=1;i<=n;i++)I.push(0,i+1,i);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  const N=[];for(let i=0;i<P.length/3;i++)N.push(0,1,0);g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;}
const FLC=[0xffffff,0xfff3a0,0xffb3d9,0xd7b8ff,0xff8fb8];
function lushInit(gTop,col){LUSH=null;LUSHU.on.value=0;if(!GFXON||PERF<1||!th||th.snow||th.sea||levelIdx===2||glamOn())return;if(PERF<2)LUSH_RAD=2;
  LUSH={gTop,slots:[],map:new Map(),geo:lushGeo(),mat:lushMat(),A:new THREE.Color(col).offsetHSL(-.01,.04,-.04),B:new THREE.Color(col).offsetHSL(.03,.1,.05),queue:[],fgeo:flowerGeo(),fmat:(()=>{const m=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,emissive:0x221a22});m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;Object.assign(sh.uniforms,LUSHU);sh.vertexShader='uniform float uTime;uniform vec2 c1;uniform vec2 c2;uniform float fa;uniform float fb;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 ip=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);transformed*=1.0-smoothstep(fa,fb,min(distance(ip,c1),distance(ip,c2)));');};return m;})()};
  LUSHU.on.value=1;LUSHU.fa.value=LUSH_RAD>2?11:9;LUSHU.fb.value=LUSH_RAD>2?23:15;}
function lushFill(slot,cx,cz){const L=LUSH,im=slot.im,r=mulberry((cx*73856093)^(cz*19349663)^levelIdx),d=new THREE.Object3D(),c=new THREE.Color();let n=0;
  for(let i=0;i<LUSH_N;i++){const x=(cx+r())*LUSH_CH,z=(cz+r())*LUSH_CH,t=L.gTop(x,z);const a=r(),b=r(),e=r(),f=r();if(t===null)continue;
    d.position.set(x,t-.03,z);d.rotation.set((b-.5)*.3,a*6.283,(e-.5)*.3);const s=.6+f*.5;d.scale.set(1.1+e*.7,s*(.3+b*.26),1);d.updateMatrix();im.setMatrixAt(n,d.matrix);
    c.copy(L.A).lerp(L.B,(a+f)*.5);if(e>.93)c.offsetHSL(.05,.1,.06);im.setColorAt(n,c);n++;}
  im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;slot.key=cx+','+cz;slot.im.visible=n>0;
  const fl=slot.fl;let m=0;const nf=th.night?14:34;for(let i=0;i<nf;i++){const x=(cx+r())*LUSH_CH,z=(cz+r())*LUSH_CH,t=L.gTop(x,z),q=r(),w=r();if(t===null)continue;
    d.position.set(x,t+.24+q*.16,z);d.rotation.set((w-.5)*.5,q*6.283,(q-.5)*.4);d.scale.setScalar(1.5+w*.9);d.updateMatrix();fl.setMatrixAt(m,d.matrix);c.setHex(th.night?0x9ef0ff:FLC[Math.floor(w*FLC.length)]);fl.setColorAt(m,c);m++;}
  fl.count=m;fl.instanceMatrix.needsUpdate=true;if(fl.instanceColor)fl.instanceColor.needsUpdate=true;fl.visible=m>0;}
function lushUpdate(){const L=LUSH;if(!L){lushCenters.length=0;return;}const nw=performance.now();if(lushPerf.last){const ft=nw-lushPerf.last;if(ft<200){lushPerf.t+=ft;lushPerf.n++;}}lushPerf.last=nw;
  if(!lushPerf.cut&&lushPerf.n>=90){if(lushPerf.t/lushPerf.n>38){lushPerf.cut=true;LUSH_RAD=2;LUSHU.fa.value=9;LUSHU.fb.value=15;}lushPerf.t=0;lushPerf.n=0;}const cs=lushCenters.length?lushCenters:[[P.x,P.z]];
  LUSHU.c1.value.set(cs[0][0],cs[0][1]);if(cs[1])LUSHU.c2.value.set(cs[1][0],cs[1][1]);else LUSHU.c2.value.set(1e5,1e5);
  const want=new Set();for(const [x,z] of cs){const kx=Math.floor(x/LUSH_CH),kz=Math.floor(z/LUSH_CH);for(let i=-LUSH_RAD;i<=LUSH_RAD;i++)for(let j=-LUSH_RAD;j<=LUSH_RAD;j++)want.add((kx+i)+','+(kz+j));}
  lushCenters.length=0;
  const free=[];for(const s of L.slots){if(!want.has(s.key)){if(s.key)L.map.delete(s.key);s.key=null;s.im.visible=false;s.fl.visible=false;free.push(s);}}
  let budget=L.slots.length?3:999;
  for(const k of want){if(L.map.has(k))continue;if(budget--<=0)break;let s=free.pop();
    if(!s){const im=new THREE.InstancedMesh(L.geo,L.mat,LUSH_N);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.receiveShadow=true;im.setColorAt(0,new THREE.Color());world.add(im);const fl=new THREE.InstancedMesh(L.fgeo,L.fmat,40);fl.frustumCulled=false;fl.setColorAt(0,new THREE.Color());world.add(fl);s={im,fl,key:null};L.slots.push(s);}
    const [a,b]=k.split(',').map(Number);lushFill(s,a,b);L.map.set(k,s);}}
function waterPlane(color,y,cx,cz,size=520){
  const g=new THREE.PlaneGeometry(size,size,150,150);
  const m=new THREE.MeshPhongMaterial({color,shininess:90,specular:0xffffff,transparent:true,opacity:.86});
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;Object.assign(sh.uniforms,REF.u);sh.uniforms.uSky={value:new THREE.Color(th?th.sky:0xa8dcff).lerp(new THREE.Color(0xffffff),.35)};sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntransformed.z+=sin(position.x*.45+uTime*1.4)*.07+cos(position.y*.55+uTime*1.1)*.07;')
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(vec3(-cos(position.x*.45+uTime*1.4)*.03,sin(position.y*.55+uTime*1.1)*.04,1.));');
    if(GFXON){sh.vertexShader='varying vec3 vWP;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
      sh.fragmentShader='uniform float uTime;uniform vec3 uSky;varying vec3 vWP;uniform sampler2D tRef;uniform mat4 uRM;uniform float uRK;\n'+sh.fragmentShader.replace('#include <tonemapping_fragment>',
      'float sp=sin(vWP.x*2.3+uTime*1.9)*sin(vWP.z*2.1-uTime*1.6)*sin((vWP.x-vWP.z)*1.1+uTime*.8);gl_FragColor.rgb+=vec3(smoothstep(.55,.85,sp)*.5);'+
      'float rp=sin(length(vWP.xz*.35)-uTime*1.2)*.5+.5;gl_FragColor.rgb+=vec3(.05,.07,.09)*rp;'+
      'vec3 vd=normalize(cameraPosition-vWP);float fr=pow(1.-max(dot(vd,vec3(0.,1.,0.)),0.),3.);vec2 q=vWP.xz*.08+vec2(uTime*.02,uTime*.013);float cl=smoothstep(.55,.8,sin(q.x*3.1+sin(q.y*2.3))*.5+.5);vec3 sky=mix(uSky,vec3(1.),cl*.45);float rk=clamp(fr*.55+.04,0.,.6);if(uRK>.5){vec4 rc=uRM*vec4(vWP.x,vWP.y,vWP.z,1.);vec2 ru=rc.xy/rc.w;float rl=1.-exp(-distance(vWP,cameraPosition)*.06);ru+=vec2(sin(vWP.x*1.7+vWP.z*.9+uTime*1.7)+.6*sin(vWP.z*3.3-uTime*2.1),cos(vWP.z*1.9-vWP.x*.7+uTime*1.3)+.6*sin(vWP.x*3.9+uTime*1.9))*mix(.004,.011,rl)*(1.-.88*smoothstep(18.,70.,distance(vWP,cameraPosition)));sky=mix(sky,texture2D(tRef,clamp(ru,.002,.998)).rgb,.9);rk=clamp(fr*.85+.2,0.,.82);}gl_FragColor.rgb=mix(gl_FragColor.rgb,sky,rk);gl_FragColor.a=mix(gl_FragColor.a,1.,fr*.5);\n#include <tonemapping_fragment>');}};
  const w=new THREE.Mesh(g,m);w.rotation.x=-Math.PI/2;w.position.set(cx,y,cz);w.receiveShadow=true;return w;
}
const SPARK_N=LOWQ?90:180;
const sparkGeo=new THREE.BufferGeometry();const sparkPos=new Float32Array(SPARK_N*3);const sparkSeed=[];
for(let i=0;i<SPARK_N;i++)sparkSeed.push([Math.random()*40-20,Math.random()*8,Math.random()*40-20,Math.random()*6]);
sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkPos,3));
const sparkMat=new THREE.PointsMaterial({map:glowTex,size:.3,color:0xfff3c4,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8});
const sparks=new THREE.Points(sparkGeo,sparkMat);sparks.frustumCulled=false;scene.add(sparks);
const PET_N=LOWQ?70:150;const petGeo=new THREE.BufferGeometry();const petPos=new Float32Array(PET_N*3);const petSeed=[];for(let i=0;i<PET_N;i++)petSeed.push([Math.random()*50-25,Math.random()*14,Math.random()*50-25,Math.random()*6.3]);
petGeo.setAttribute('position',new THREE.BufferAttribute(petPos,3));
const petTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();x.ellipse(16,16,13,7,.6,0,Math.PI*2);x.fill();return new THREE.CanvasTexture(c);})();
const snowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);})();
const petMat=new THREE.PointsMaterial({map:petTex,size:.32,color:0xffb3d1,transparent:true,depthWrite:false,opacity:.9,alphaTest:.05});
const petals=new THREE.Points(petGeo,petMat);petals.frustumCulled=false;petals.visible=false;scene.add(petals);
function updatePetals(t,cx,cy,cz){const on=GFXON&&mode==='ride'&&th&&!th.night&&!th.sea;petals.visible=on;if(!on)return;const snow=!!th.snow;
  petMat.map=snow?snowTex:petTex;petMat.size=snow?.42:.3;petMat.color.setHex(snow?0xffffff:th.candy?0xffd1ec:levelIdx===5?0xfff3c4:0xffb3d1);
  for(let i=0;i<PET_N;i++){const s=petSeed[i];let x=s[0]+Math.sin(t*.7+s[3])*1.8+t*.6,z=s[2]+Math.cos(t*.5+s[3])*1.4,y=14-((s[1]+t*(snow?1.1:.7))%14);
    x=((x-cx)%50+75)%50-25+cx;z=((z-cz)%50+75)%50-25+cz;petPos[i*3]=x;petPos[i*3+1]=cy+y-3;petPos[i*3+2]=z;}petGeo.attributes.position.needsUpdate=true;}
function updateSparks(t,cx,cy,cz,color){if(mode==='ride'&&todNow()==='zalazak')color=0xfff27a;sparkMat.color.setHex(color);updatePetals(t,cx,cy,cz);
  for(let i=0;i<SPARK_N;i++){const s=sparkSeed[i];let x=s[0]+Math.sin(t*.3+s[3])*1.5,z=s[2]+Math.cos(t*.25+s[3])*1.5,y=(s[1]+t*.25)%8;
    x=((x-cx)%40+60)%40-20+cx;z=((z-cz)%40+60)%40-20+cz;sparkPos[i*3]=x;sparkPos[i*3+1]=cy+y-1;sparkPos[i*3+2]=z;}
  sparkGeo.attributes.position.needsUpdate=true;}

/* ---------- save data ---------- */
const BODY=[{n:'Bijela',c:0xfbf7ff},{n:'Roza',c:0xffc2dc},{n:'Ljubičasta',c:0xdcc8ff},{n:'Plava',c:0xc4e6ff},{n:'Mentol',c:0xc8f2dd},{n:'Zlatna',c:0xffe7a6}];
const MANE=[{n:'Duga',c:[0xff6b6b,0xffa94d,0xffe066,0x7ed957,0x5ec8ff,0xb08cff]},{n:'Roza',c:[0xff6fa5,0xff9ec7]},{n:'Ljubičasta',c:[0x9d4edd,0xc77dff]},
  {n:'Zlatna',c:[0xffc93c,0xffe08a]},{n:'Plava',c:[0x3a86ff,0x8ecae6]},{n:'Srebrna',c:[0xcfd8e3,0xffffff]}];
const NAMES=['Iskrica','Duga','Zvjezdica','Mjesečina','Bombončić','Leptirica'];
const DECOR=[
  {id:'bow',n:'Roza mašna',cost:0},{id:'flowers',n:'Cvjetni vijenac',cost:30},{id:'star',n:'Zvijezda na rogu',cost:60},
  {id:'saddle',n:'Sedlo sa srcima',cost:90},{id:'wings',n:'Krila',cost:140},{id:'hooves',n:'Sjajna kopita',cost:200},
  {id:'necklace',n:'Ogrlica sa srcem',cost:120},{id:'crown',n:'Kruna',cost:250},{id:'startrail',n:'Zvjezdani trag',cost:300},{id:'glitter',n:'Svjetlucanje',cost:320},{id:'hearttrail',n:'Trag od srca',cost:350},{id:'rainbowhorn',n:'Dugin rog',cost:400},{id:'santa',n:'Božićna kapica',gift:1},{id:'scarf',n:'Crveni šal',gift:1},{id:'snowtrail',n:'Snježni trag',gift:1}];
const RACE_PRIZE=['necklace','crown','startrail','glitter','hearttrail','rainbowhorn','wings','hooves'];
const HSTYLES=[{id:'rep',n:'Rep'},{id:'repici',n:'Repići'},{id:'pundja',n:'Punđa'},{id:'duga',n:'Duga kosa'},{id:'pletenica',n:'Pletenica'},{id:'kratka',n:'Kratka'}];
const HCOLS=[{n:'Svijetlosmeđa',c:[0xc9a26b,0xe6c590]},{n:'Smeđa',c:[0x7a4a2a,0x9a6238]},{n:'Plava',c:[0xf3d27a,0xffe9a8]},{n:'Crna',c:[0x2b1d1a,0x4a3530]},{n:'Riđa',c:[0xd9662e,0xf08a4b]},{n:'Roza',c:[0xff8fc8,0xffc2e0]},{n:'Ljubičasta',c:[0xa58cff,0xcdbcff]}];
const OUTFITS=[{id:'trenirka',n:'Trenirka'},{id:'haljina',n:'Haljina'},{id:'balerina',n:'Balerina'},{id:'jahacica',n:'Jahačica'},{id:'princeza',n:'Princeza'}];
const OCOLS=[{n:'Roza',c:0xff6fa5},{n:'Ljubičasta',c:0xb08cff},{n:'Plava',c:0x5ec8ff},{n:'Mentol',c:0x6fd6a0},{n:'Žuta',c:0xffd166},{n:'Crvena',c:0xff5a5a},{n:'Bijela',c:0xffffff}];
const HATS=[{id:'',n:'Ništa'},{id:'kruna',n:'Kruna'},{id:'masna',n:'Mašna'},{id:'cvijet',n:'Cvijet'},{id:'rog',n:'Rog'},{id:'sesir',n:'Šešir'},{id:'kaciga',n:'Kaciga'},{id:'bozicna',n:'Božićna kapa'}];
function lookOpts(){const L=save.look||{};const h=HCOLS[L.hc||0]||HCOLS[0];
  return {style:(HSTYLES[L.hs||0]||HSTYLES[0]).id,hair:h.c[0],hair2:h.c[1],outfit:(OUTFITS[L.out||0]||OUTFITS[0]).id,shirt:(OCOLS[L.oc||0]||OCOLS[0]).c,hat:(HATS[L.hat||0]||HATS[0]).id,glasses:!!L.gl};}
const LASTW=10; /* zadnji svijet koji se otključava redom (Božićna šuma je uvijek otvorena) */
const SAVE_KEY='leonin-jednorog-v2';
let hadSave=false;
function loadSave(){const d={body:0,mane:0,name:0,gems:0,owned:['bow'],wear:{bow:true},maxWorld:0,made:false,look:{hs:0,hc:0,out:0,oc:0,hat:0,gl:0}};
  try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s){hadSave=true;return Object.assign(d,s);}}catch(e){}return d;}
let save=loadSave();
function store(){gemTrack();try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}}

if(!save.trophies)save.trophies={};save.hearts={feed:true,brush:true,pet:true};

/* ---------- people ---------- */
function makeLeona(o={}){
  const g=new THREE.Group();
  const C=new THREE.Color(),tint=(c,k)=>C.setHex(c).lerp(new THREE.Color(k>0?0xffffff:0x2b1b3d),Math.abs(k)).getHex();
  const HAIR=o.hair||0xc9a26b,HAIR2=o.hair2||0xe6c590,SKIN=0xf7d4ba,OUT=o.outfit||'trenirka',HS=o.style||(o.short?'kratka':'rep');
  const MAIN=o.shirt||0xff6fa5,LIGHT=tint(MAIN,.55),DARK=tint(MAIN,-.18),ACC=o.acc||(MAIN===0xffffff?0xff6fa5:MAIN);
  let LEG=o.legs||0x6c5ba8,LOW=null,SHOE=o.shoe||0xff8fab,SLEEVE=MAIN,FORE=MAIN,SHOULDER=MAIN;
  if(OUT==='haljina'){LEG=0xfdf6ff;SHOE=DARK;FORE=SKIN;}
  else if(OUT==='balerina'){LEG=0xffe3ee;SHOE=LIGHT;SLEEVE=SKIN;FORE=SKIN;SHOULDER=SKIN;}
  else if(OUT==='jahacica'){LEG=0xf7f2e6;LOW=0x3a2a3a;SHOE=0x2b1f2b;}
  else if(OUT==='princeza'){LEG=LIGHT;SHOE=0xffd166;SHOULDER=LIGHT;FORE=SKIN;}
  const hips=new THREE.Group();hips.position.y=.56;g.add(hips);
  const legs=[];
  for(const sx of [-.12,.12]){
    const hip=new THREE.Group();hip.position.set(sx,0,0);hips.add(hip);
    cyl(0,-.13,0,.09,.27,LEG,hip);sph(0,-.27,0,.085,.085,.085,LOW||LEG,hip);
    const knee=new THREE.Group();knee.position.y=-.27;hip.add(knee);
    cyl(0,-.12,0,LOW?.088:.08,.25,LOW||LEG,knee);box(0,-.26,.05,.17,.1,.28,SHOE,knee);box(0,-.31,.05,.18,.03,.29,OUT==='jahacica'?0x1a121a:0xffffff,knee);
    legs.push({hip,knee});
  }
  const torso=new THREE.Group();hips.add(torso);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.24,OUT==='trenirka'||OUT==='jahacica'?.31:.27,.56,18),mat(MAIN));body.position.y=.27;torso.add(body);
  let skirt=null;
  if(OUT==='trenirka'){box(0,.29,.265,.15,.42,.05,o.zip||LIGHT,torso);
    const hood=new THREE.Mesh(new THREE.TorusGeometry(.2,.06,8,18),mat(o.hood||DARK));hood.rotation.x=Math.PI/2;hood.position.set(0,.55,-.04);torso.add(hood);}
  else if(OUT==='haljina'){skirt=new THREE.Group();hips.add(skirt);put(new THREE.CylinderGeometry(.27,.5,.4,24),MAIN,0,-.14,0,1,1,1,skirt);put(new THREE.CylinderGeometry(.5,.51,.05,24),LIGHT,0,-.33,0,1,1,1,skirt);
    const belt=cyl(0,.05,0,.272,.07,LIGHT,torso);sph(.0,.06,.27,.07,.05,.04,LIGHT,torso);
    const col=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,6,16),mat(0xffffff));col.rotation.x=Math.PI/2;col.position.y=.55;torso.add(col);
    for(let k=0;k<3;k++)sph(0,.38-k*.1,.245,.025,.025,.02,0xffffff,torso);}
  else if(OUT==='balerina'){skirt=new THREE.Group();hips.add(skirt);
    for(let k=0;k<3;k++){const t=put(new THREE.CylinderGeometry(.62-k*.08,.66-k*.08,.05,28),k%2?LIGHT:tint(MAIN,.3),0,-.02+k*.04,0,1,1,1,skirt);}
    for(const sx of [-.13,.13])box(sx,.48,.07,.05,.18,.04,MAIN,torso);
    const gm=sph(0,.42,.235,.05,.05,.03,0xfff3b0,torso);}
  else if(OUT==='jahacica'){for(let k=0;k<3;k++)sph(0,.4-k*.12,.27,.03,.03,.02,0xffd166,torso);
    const col=new THREE.Mesh(new THREE.TorusGeometry(.15,.045,6,16),mat(0xffffff));col.rotation.x=Math.PI/2;col.position.y=.55;torso.add(col);
    box(0,.03,0,.56,.06,.5,0x5a3a22,torso);box(0,.03,.27,.08,.07,.02,0xffd166,torso);}
  else if(OUT==='princeza'){skirt=new THREE.Group();hips.add(skirt);put(new THREE.CylinderGeometry(.27,.62,.6,26),MAIN,0,-.24,0,1,1,1,skirt);
    const hem=new THREE.Mesh(new THREE.TorusGeometry(.6,.04,6,30),mat(LIGHT));hem.rotation.x=Math.PI/2;hem.position.y=-.53;skirt.add(hem);
    for(let k=0;k<7;k++){const a=k/7*6.283;sph(Math.sin(a)*.47,-.32,Math.cos(a)*.47,.05,.05,.05,0xfff3b0,skirt);}
    cyl(0,.05,0,.272,.06,0xffd166,torso);const nk=new THREE.Mesh(new THREE.TorusGeometry(.14,.02,6,16),mat(0xffd166));nk.rotation.x=Math.PI/2;nk.position.y=.54;torso.add(nk);
    sph(0,.46,.2,.045,.045,.03,0xff4f9a,torso);}
  const arms=[];
  for(const sx of [-.31,.31]){
    const sh=new THREE.Group();sh.position.set(sx,.47,0);torso.add(sh);
    if(OUT==='princeza'||OUT==='haljina')sph(0,-.02,0,.13,.12,.13,SHOULDER,sh);else sph(0,0,0,.09,.09,.09,SHOULDER,sh);
    cyl(0,-.11,0,.08,.23,SLEEVE,sh);
    const el=new THREE.Group();el.position.y=-.22;sh.add(el);
    sph(0,0,0,.075,.075,.075,FORE===SKIN?SKIN:SLEEVE,el);cyl(0,-.1,0,.07,.21,FORE,el);sph(0,-.24,0,.085,.085,.085,SKIN,el);
    arms.push({sh,el});
  }
  const head=new THREE.Group();head.position.y=.82;torso.add(head);
  sph(0,0,0,.32,.32,.32,SKIN,head);sph(0,.04,-.06,.34,.34,.32,HAIR,head);sph(0,.22,.05,.31,.14,.27,HAIR,head);
  const pony=new THREE.Group();pony.position.set(0,.24,-.3);head.add(pony);
  const sides=(len=.13)=>{for(const sx of [-.3,.3])sph(sx,-.1,-.02,.1,len,.1,HAIR,head);};
  const tie=(x,y,z,p)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.06,.025,6,12),mat(ACC));t.position.set(x,y,z);t.rotation.x=Math.PI/2;p.add(t);};
  if(HS==='rep'){sph(0,.4,-.02,.15,.13,.15,HAIR,head);sph(.11,.36,.01,.11,.1,.11,HAIR,head);sph(-.09,.38,.03,.1,.09,.1,HAIR2,head);sides();
    sph(0,-.08,-.06,.13,.14,.13,HAIR,pony);sph(0,-.22,-.1,.1,.11,.1,HAIR,pony);sph(0,-.12,-.1,.05,.06,.04,HAIR2,pony);}
  else if(HS==='repici'){sides(.11);pony.position.set(0,.14,-.06);
    for(const sx of [-1,1]){const p=new THREE.Group();p.position.set(sx*.33,0,-.04);pony.add(p);tie(0,0,0,p);
      sph(sx*.07,-.1,0,.11,.13,.11,HAIR,p);sph(sx*.1,-.25,0,.09,.11,.09,HAIR,p);sph(sx*.06,-.12,.04,.04,.06,.03,HAIR2,p);}}
  else if(HS==='pundja'){sides(.11);const b=sph(0,.36,-.16,.19,.17,.19,HAIR,head);sph(.05,.42,-.1,.07,.05,.06,HAIR2,head);
    const t=new THREE.Mesh(new THREE.TorusGeometry(.15,.03,6,16),mat(ACC));t.position.set(0,.27,-.13);t.rotation.x=Math.PI/2-.5;head.add(t);}
  else if(HS==='duga'){sph(.1,.36,.02,.12,.09,.12,HAIR,head);for(const sx of [-.29,.29])sph(sx,-.24,-.03,.1,.3,.11,HAIR,head);
    sph(0,-.42,.1,.32,.46,.15,HAIR,pony);sph(.08,-.35,.0,.08,.3,.05,HAIR2,pony);}
  else if(HS==='pletenica'){sides();tie(0,-.02,-.02,pony);
    for(let k=0;k<6;k++){const r=.105-k*.008;sph((k%2?.025:-.025),-.1-k*.12,-.04-k*.012,r,r*1.1,r,k%2?HAIR2:HAIR,pony);}
    tie(0,-.82,-.1,pony);sph(0,-.92,-.11,.06,.08,.06,HAIR,pony);}
  else {for(const sx of [-.27,.27])sph(sx,-.06,-.05,.1,.15,.12,HAIR,head);}
  const hat=o.hat||'';
  if(hat==='kruna'){const k=new THREE.Group();k.position.set(0,.31,.03);k.rotation.x=-.3;head.add(k);const r=new THREE.Mesh(new THREE.TorusGeometry(.19,.03,6,24),mat(0xffd166));r.rotation.x=Math.PI/2;k.add(r);
    for(let i=0;i<5;i++){const a=(i-2)*.55;const c=cone(Math.sin(a)*.19,.08,Math.cos(a)*.19,.035,.14,0xffd166,k);sph(Math.sin(a)*.19,.17,Math.cos(a)*.19,.025,.025,.025,[0xff4f9a,0x5ec8ff,0xff4f9a,0x5ec8ff,0xff4f9a][i],k);}
    sph(0,.06,.2,.045,.045,.03,0xff4f9a,k);}
  else if(hat==='masna'){const b=new THREE.Group();b.position.set(.17,.3,.02);b.rotation.set(-.3,0,-.4);head.add(b);for(const sx of [-1,1])sph(sx*.1,0,0,.11,.08,.05,0xff4f9a,b);sph(0,0,.01,.045,.045,.045,0xff8fc8,b);}
  else if(hat==='cvijet'){const f=new THREE.Group();f.position.set(.25,.22,.12);f.rotation.set(0,.9,0);head.add(f);for(let i=0;i<5;i++){const a=i/5*6.283;sph(Math.cos(a)*.07,Math.sin(a)*.07,0,.055,.055,.03,i%2?0xffffff:0xffb3d9,f);}sph(0,0,.02,.04,.04,.03,0xffd166,f);}
  else if(hat==='rog'){const band=new THREE.Mesh(new THREE.TorusGeometry(.33,.03,6,20,Math.PI),mat(0xff8fc8));band.position.set(0,.02,.02);band.rotation.y=Math.PI/2;head.add(band);
    const h=cone(0,.47,.08,.06,.26,0xffd166,head);h.rotation.x=.25;for(const sx of [-1,1]){const e=cone(sx*.17,.4,0,.06,.14,0xffffff,head);e.rotation.z=-sx*.4;}glow(head,0,.5,.08,.5,0xfff3b0,true,.6);}
  else if(hat==='sesir'){const s=new THREE.Group();s.position.set(0,.3,-.02);s.rotation.x=-.12;head.add(s);put(G.cyl,0xf2d8a8,0,0,0,.52,.03,.52,s);put(G.cyl,0xf2d8a8,0,.1,0,.27,.2,.27,s);put(G.cyl,ACC,0,.04,0,.275,.06,.275,s);
    sph(.22,.07,.12,.06,.06,.04,0xffffff,s);sph(.22,.07,.15,.025,.025,.02,0xffd166,s);}
  else if(hat==='kaciga'){put(new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),0x2b2d55,0,.06,-.03,.37,.37,.37,head);const v=put(new THREE.CylinderGeometry(.2,.2,.03,16,1,false,-Math.PI/2,Math.PI),0x1d1f3d,0,.08,.2,1,1,1,head);sph(0,.43,-.03,.04,.03,.04,ACC,head);}
  if(o.glasses){for(const sx of [-.11,.11]){const r=new THREE.Mesh(new THREE.TorusGeometry(.07,.014,6,14),mat(0x2b1b3d));r.position.set(sx,.04,.31);head.add(r);}box(0,.05,.31,.08,.015,.015,0x2b1b3d,head);}
  const eyes=[];const IRIS=o.iris||0x6b4226;
  for(const sx of [-.11,.11]){const e=new THREE.Group();e.position.set(sx,.035,.29);head.add(e);
    sph(0,0,0,.062,.074,.03,0xffffff,e);sph(0,-.008,.02,.048,.058,.02,IRIS,e);sph(0,-.008,.033,.027,.033,.012,0x1b1020,e);
    sph(sx>0?.016:-.008,.022,.043,.014,.016,.008,0xffffff,e);sph(sx>0?-.014:.016,-.026,.042,.007,.007,.005,0xffffff,e);
    for(let k=0;k<3;k++){const l=box((sx>0?1:-1)*(.03+k*.02),.066-k*.008,.02,.014,.035,.01,0x2b1b3d,e);l.rotation.z=(sx>0?-1:1)*(.5+k*.35);}
    eyes.push(e);
    const br=new THREE.Mesh(new THREE.TorusGeometry(.055,.011,6,12,Math.PI*.8),mat(HAIR===0xffffff?0x8a6a4a:new THREE.Color(HAIR).multiplyScalar(.75).getHex()));br.position.set(sx,.1,.29);br.rotation.z=Math.PI*.1;head.add(br);}
  sph(0,-.025,.318,.022,.017,.015,0xf0b49a,head);
  for(const sx of [-.18,.18])sph(sx,-.06,.26,.06,.035,.03,0xffa3b8,head);
  const mouth=new THREE.Mesh(new THREE.TorusGeometry(.06,.016,6,12,Math.PI),mat(0xb3544e));mouth.position.set(0,-.08,.305);mouth.rotation.z=Math.PI;head.add(mouth);
  g.userData={hips,torso,head,legs,arms,pony,eyes,skirt};
  return g;
}
function makeZara(){
  const g=new THREE.Group();
  const WH=0xfbfaf7,TAN=0xb8743a,TAN2=0x8a5328;
  const body=new THREE.Group();body.position.y=.48;g.add(body);
  sph(0,0,0,.26,.24,.42,WH,body);sph(0,.21,-.1,.17,.07,.2,TAN,body);
  const legs=[];
  for(const [x,z] of [[-.13,.24],[.13,.24],[-.13,-.24],[.13,-.24]]){const l=new THREE.Group();l.position.set(x,-.06,z);body.add(l);cyl(0,-.18,0,.06,.36,WH,l);sph(0,-.36,.02,.07,.05,.08,WH,l);legs.push(l);}
  const col=new THREE.Mesh(new THREE.TorusGeometry(.17,.035,6,18),mat(0xff6fa5));col.position.set(0,.16,.32);col.rotation.x=Math.PI/2-.4;body.add(col);
  const head=new THREE.Group();head.position.set(0,.3,.4);body.add(head);
  sph(0,0,0,.21,.2,.21,WH,head);sph(0,-.06,.18,.12,.1,.14,WH,head);sph(0,-.03,.31,.045,.04,.04,0x222222,head);sph(.09,.06,.12,.11,.1,.08,TAN,head);
  for(const sx of [-.08,.08])sph(sx,.06,.185,.03,.035,.02,0x1d3557,head);
  const tongue=sph(0,-.13,.24,.04,.02,.06,0xff8fab,head);
  const ears=[];for(const sx of [-1,1]){const ep=new THREE.Group();ep.position.set(sx*.15,.13,-.03);head.add(ep);const e=sph(0,-.04,0,.08,.05,.11,TAN2,ep);e.rotation.z=sx*.7;ears.push(ep);}
  sph(-.05,.21,-.02,.07,.05,.04,0xff6fa5,head);sph(.05,.21,-.02,.07,.05,.04,0xff6fa5,head);
  const tail=new THREE.Group();tail.position.set(0,.18,-.4);body.add(tail);cyl(0,.15,0,.04,.3,WH,tail);sph(0,.31,0,.05,.05,.05,TAN,tail);tail.rotation.x=-.5;
  g.userData={body,legs,head,ears,tail,tongue};
  return g;
}


/* ---------- unicorn rigs from the animated horse ---------- */
// Builds a cute unicorn from the CC0 Quaternius horse (gltf scene + animations).
// Everything decorative is attached to bones so it moves with the real animations.
/* pramen: nekoliko tankih vlasi koje teku zajedno, tamniji korijen i svijetli vrhovi */
const LOCKG={},LOCKM={};
function strandInto(A,o){const n=o.n||13,sd=o.sd||6,b0=A.p.length/3,c=new THREE.Color(o.c),dk=c.clone().multiplyScalar(o.root||.74),lt=o.tip?new THREE.Color(o.tip):c.clone().lerp(new THREE.Color(0xffffff),.42),q=new THREE.Color();const T=new THREE.Vector3(),N=new THREE.Vector3(),B=new THREE.Vector3(),v=new THREE.Vector3();
  for(let i=0;i<=n;i++){const t=i/n,P=o.path(t);T.copy(o.path(Math.min(1,t+.03))).sub(o.path(Math.max(0,t-.03))).normalize();N.copy(o.nrm?o.nrm(t):v.set(0,0,1));B.crossVectors(T,N).normalize();N.crossVectors(B,T).normalize();
    const pr=Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.62)*(1-.35*t),w=o.w*pr+.002,h=o.h*pr+.002;
    if(t<.3)q.copy(dk).lerp(c,t/.3);else q.copy(c).lerp(lt,Math.max(0,(t-.45)/.55)*.8);
    for(let k=0;k<=sd;k++){const a=k/sd*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);A.p.push(P.x+B.x*ca*w+N.x*sa*h,P.y+B.y*ca*w+N.y*sa*h,P.z+B.z*ca*w+N.z*sa*h);
      v.copy(B).multiplyScalar(ca/w).addScaledVector(N,sa/h).normalize();A.n.push(v.x,v.y,v.z);const e=(o.tone||1)*(.94+.06*sa);A.c.push(q.r*e,q.g*e,q.b*e);
      if(i<n&&k<sd){const x=b0+i*(sd+1)+k,y=x+sd+1;A.i.push(x,x+1,y,x+1,y+1,y);}}}}
function strandGeo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));g.setIndex(A.i);return g;}
function hairLockMat(k='m'){return LOCKM[k]||(LOCKM[k]=(()=>{const m=new THREE.MeshToonMaterial({color:0xffffff,vertexColors:true,gradientMap:k==='m'?TOON:LTOON,side:THREE.DoubleSide});m.userData.batOK=1;
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','vec3 nn=normalize(normal),vv=normalize(vViewPosition);float hs=pow(max(0.,1.-abs(dot(nn,normalize(vv+vec3(-.2,.9,.3)))-.86)*6.),2.);gl_FragColor.rgb+=(gl_FragColor.rgb*.5+.12)*hs*.45;\n#include <dithering_fragment>');};return m;})());}
const LOCKK={u_lock:[.95,.11,.2],u_lock2:[1.72,.15,.34],u_tlock2:[2.45,.17,.5]};
let LOCKLOW=false;
function maneLock(kind,c,v){v=v%2;const k=kind+c+'|'+v+LOCKLOW;let g=LOCKG[k];if(!g){const [L,w,bk]=LOCKK[kind],A={p:[],n:[],c:[],i:[]},s=v%2?1:-1;
    [[0,1,1,0,0],[-.62,.86,.93,.5,-.03],[.62,.92,1.05,-.4,-.03],[.15,.68,.9,.9,.05]].slice(0,LOCKLOW?3:4).forEach(([ox,ln,tone,ph,oz],j)=>{const l=L*ln;strandInto(A,{c,n:LOCKLOW?7:13,sd:LOCKLOW?4:6,w:w*(j?.52:.72),h:w*.42,tone,path:t=>new THREE.Vector3(ox*w*(1-.25*t)+s*Math.sin(t*4.4+ph)*L*.045*t+s*L*.1*Math.pow(t,4),-l*t+L*.07*Math.pow(t,5),oz-bk*Math.sin(t*2.5)*.8+L*.13*Math.pow(t,3))});});
    g=LOCKG[k]=strandGeo(A);}
  const G0=new THREE.Group();G0.add(new THREE.Mesh(g,hairLockMat()));return G0;}
/* gornji kapak s trepavicama; dijele ga jednorog i Leona */
function lidArc(rx,ry,th,sx,c,lash=3){const mid=Math.PI*(.5-sx*.09);const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:c});const pts=[];for(let i=0;i<=14;i++){const a=mid+(i/14-.5)*.6*Math.PI;pts.push(new THREE.Vector3(Math.cos(a)*rx,Math.sin(a)*ry,0));}
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),18,th,6),m));
  for(let i=0;i<lash;i++){const a=Math.PI*(.5-sx*(.2+i*.115)),l=ry*(.42-.05*i);const q=new THREE.Mesh(new THREE.ConeGeometry(th*.95,l,6),m);q.position.set(Math.cos(a)*(rx+l*.36),Math.sin(a)*(ry+l*.36),0);q.rotation.z=a-Math.PI/2-sx*.25;g.add(q);}return g;}
function buildUnicornFromHorse(gltf,opts){
  const glowSprite=c=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:opts.glowTex,color:c,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(2.6,2.6,2.6);sp.position.set(0,.9,-.2);if(!opts.glowTex)sp.visible=false;return sp;};
  const root=THREE.SkeletonUtils.clone(gltf.scene);
  root.updateMatrixWorld(true);
  const bones={};root.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  const toon=opts.toon;
  const body=new THREE.Color(opts.body),light=body.clone().lerp(new THREE.Color(0xffffff),.5),dark=body.clone().multiplyScalar(.9);
  const tm=(c,sk=true)=>new THREE.MeshToonMaterial({color:c,gradientMap:toon,skinning:sk});
  const nM=opts.mane.length;const mane=[];for(let i=0;i<6;i++)mane.push(opts.mane[i%nM]);
  const hairMat=new THREE.MeshToonMaterial({color:0xffffff,gradientMap:toon,skinning:true});
  hairMat.onBeforeCompile=sh=>{sh.uniforms.mc={value:mane.map(c=>new THREE.Color(c))};sh.uniforms.uGl=GLU;sh.uniforms.uTime=windU;
    sh.vertexShader='varying float vH;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y*1.6+position.z*1.0;');
    sh.fragmentShader='varying float vH;uniform vec3 mc[6];uniform float uGl;uniform float uTime;\n'+sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
      'float f=fract(vH*.8)*'+nM+'.0;float fi=floor(f);float fb=smoothstep(.55,1.,f-fi);vec3 hc=vec3(0.);for(int k=0;k<6;k++){float fk=float(k);if(fk==fi)hc+=mc[k]*(1.-fb);if(fk==mod(fi+1.,'+nM+'.0))hc+=mc[k]*fb;}vec4 diffuseColor=vec4(hc,opacity);')
      .replace('#include <dithering_fragment>','float hrim=1.0-abs(dot(normalize(normal),normalize(vViewPosition)));float wv=.5+.5*sin(vH*7.-uTime*2.6);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.55+hc*.62+vec3(1.)*(pow(wv,6.)*.22+pow(hrim,2.)*.3),uGl);\n#include <dithering_fragment>');};
  const wear=opts.wear||{};
  const pearl=m=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','float rim=1.0-abs(dot(normalize(normal),normalize(vViewPosition)));vec3 wn=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz);float shd=smoothstep(-.75,.7,wn.y+.22*wn.x);gl_FragColor.rgb*=mix(vec3(.83,.77,.96),vec3(1.),shd);gl_FragColor.rgb+=pow(rim,2.2)*mix(vec3(.45,.65,1.0),vec3(1.0,.55,.9),clamp(normal.y*.5+.5,0.,1.))*(.16+.16*uGl);vec3 hv=normalize(normalize(vViewPosition)+vec3(.35,.8,.45));gl_FragColor.rgb+=vec3(1.,.97,.92)*pow(max(dot(normalize(normal),hv),0.),26.)*.3*uGl;\n#include <dithering_fragment>').replace('void main() {','uniform float uGl;\nvoid main() {');sh.uniforms.uGl=GLU;};return m;};
  const MAP={Main:pearl(tm(body)),Main_Dark:pearl(tm(dark)),Main_Light:pearl(tm(light)),Hooves:tm(wear.hooves?0xffb3e0:0xf2c14e),
    Hair:hairMat,Muzzle:tm(0xffd9e6),Eye_White:tm(0xffffff),Eye_Black:tm(0x2b1b3d)};
  root.traverse(o=>{if(o.isMesh){o.material=MAP[o.material.name]||o.material;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});

  const mat=c=>new THREE.MeshToonMaterial({color:c,gradientMap:toon});
  const tmpQ=new THREE.Quaternion(),tmpV=new THREE.Vector3();
  function attach(boneName,wp,obj,euler){
    const b=bones[boneName];b.updateWorldMatrix(true,false);
    obj.position.copy(b.worldToLocal(tmpV.set(wp[0],wp[1],wp[2])));
    b.getWorldQuaternion(tmpQ);const want=new THREE.Quaternion().setFromEuler(new THREE.Euler(...(euler||[0,0,0])));
    obj.quaternion.copy(tmpQ.clone().invert().multiply(want));
    const s=new THREE.Vector3();b.getWorldScale(s);obj.scale.divide(s);
    b.add(obj);obj.traverse(q=>{if(q.isMesh){q.castShadow=true;}});return obj;
  }
  const ball=(r,c,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,18,14),mat(c));m.scale.set(sx,sy,sz);return m;};
  const bonePos=n=>{const p=new THREE.Vector3();bones[n].getWorldPosition(p);return p;};
  const nearest=(p,list)=>{let best=list[0],bd=1e9;for(const n of list){if(!bones[n])continue;const d=bonePos(n).distanceTo(p);if(d<bd){bd=d;best=n;}}return best;};

  const P=opts.parts;const flutter=[],eyes=[];
  if(P)for(const sx of [-1,1]){const g=P('u_eye',{iris:opts.iris});g.traverse(q=>{if(/^lash/.test(q.name))q.visible=false;});{const ld=lidArc(.165,.175,.02,sx,0x2b1b3d);ld.position.z=.045;g.add(ld);}g.scale.setScalar(.68);attach('Head',[sx*.3,4.21,2.96],g,[0,sx*.25,0]);eyes.push({o:g,s:g.scale.clone()});}
  else for(const sx of [-1,1]){const g=new THREE.Group();
    const w=ball(.15,0xffffff,.45,1,1);g.add(w);const pupil=ball(.105,0x2b1b3d,.5,1.05,.95);pupil.position.set(sx*.03,-.01,.02);g.add(pupil);
    const hl=ball(.035,0xffffff);hl.position.set(sx*.07,.05,.06);g.add(hl);
    for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.BoxGeometry(.02,.1,.025),mat(0x2b1b3d));l.position.set(sx*.02,.15,.02-k*.05);l.rotation.x=-.5+k*.4;l.rotation.z=sx*.3;g.add(l);}
    attach('Head',[sx*.31,4.2,2.96],g,[0,sx*.25,0]);}
  const horn=new THREE.Group();
  if(P){horn.add(P('u_horn',{}));}
  else{const hc=new THREE.Mesh(new THREE.ConeGeometry(.11,.95,18),mat(0xffd166));hc.position.y=.47;horn.add(hc);
  for(let i=0;i<5;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.1-.018*i,.018,6,16),mat(0xfff0b8));t.rotation.x=Math.PI/2;t.position.y=.1+i*.16;horn.add(t);}}
  if(wear.star){const s=new THREE.Mesh(opts.starGeo,mat(0xfff3b0));s.scale.setScalar(.2);s.position.set(0,1.0,-.05);horn.add(s);}
  attach('Head',[0,4.5,2.93],horn,[.6,0,0]);
  horn.scale.multiply(new THREE.Vector3(1.05,1.32,1.05));
  if(P){for(const sx of [-1,1])for(const [bn,x,y,z,sc,rot] of [['Torso3',.66,2.75,1.15,.5,.2],['Torso3',.66,2.42,1.38,.3,.7],['Torso2',.68,2.6,.82,.22,1.1],['Back',.66,3.0,-1.05,.46,.5],['Back',.68,2.7,-1.3,.28,.1],['Back',.64,3.22,-1.42,.2,.9]]){
    const st=P('u_star');st.scale.setScalar(sc);attach(bn,[sx*x,y,z],st,[0,sx*Math.PI/2,rot]);st.traverse(q=>{if(q.isMesh){q.material=new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:.95,side:THREE.DoubleSide});q.castShadow=false;q.userData.noOutline=true;}});}}
  const GM=glamOn();
  const crest=[[0,4.62,2.42],[0,4.45,2.2],[0,4.22,1.98],[0,3.98,1.76],[0,3.74,1.52],[0,3.5,1.28],[0,3.28,1.04]];
  const NB=['Head','Neck3','Neck2','Neck1','Torso3'];
  if(P){crest.forEach((p,i)=>{for(const sx of [-1,1]){const l=maneLock('u_lock',mane[(i+(sx>0?1:0))%6],i);l.scale.setScalar((1.05-i*.05)*(GM?1.1:1));
      const v=new THREE.Vector3(p[0]+sx*.13,p[1]+.12,p[2]-.02);attach(nearest(v,NB),[v.x,v.y,v.z],l,[0,sx*.2,sx*(.42+i*.03)]);flutter.push({o:l,q0:l.quaternion.clone(),ph:i*.7+(sx>0?.3:0),k:'m',sx});
      if(sx>0||i%2===0){const L=maneLock('u_lock2',mane[(i+(sx>0?3:4))%6],i+(sx>0?0:1));L.scale.setScalar((1.08-i*.07)*(GM?(sx>0?1.35:1.1):1));const w=new THREE.Vector3(p[0]+sx*.2,p[1]+.05,p[2]+.02);attach(nearest(w,NB),[w.x,w.y,w.z],L,[.12,sx*.15,sx*(.22+i*.02)]);flutter.push({o:L,q0:L.quaternion.clone(),ph:i*.6+(sx>0?.9:0),k:'m',sx});}}});
    {const L=maneLock('u_lock2',mane[1],0);L.scale.setScalar(.5);attach('Head',[.1,4.72,2.66],L,[-.75,0,.45]);flutter.push({o:L,q0:L.quaternion.clone(),ph:2.2,k:'f',sx:1});}
    for(const [x,c,rz] of [[0,0,0],[-.13,1,-.35],[.13,2,.35]]){const l=maneLock('u_lock',mane[c],c);l.scale.setScalar(GM?.6:.48);attach('Head',[x,4.7,2.72],l,[-1.1,0,rz]);flutter.push({o:l,q0:l.quaternion.clone(),ph:c*1.3,k:'f',sx:Math.sign(rz)});}}
  else{crest.forEach((p,i)=>{for(const sx of [-1,1]){const r=.27-i*.012;const b=ball(r,mane[(i+(sx>0?1:0))%6],.75,1,1.1);
    const v=new THREE.Vector3(p[0]+sx*.16,p[1],p[2]-.04);attach(nearest(v,NB),[v.x,v.y,v.z],b);}});
  for(const [x,y,z,c] of [[0,4.62,2.75,0],[-.12,4.55,2.85,1],[.12,4.55,2.85,2]])attach('Head',[x,y,z],ball(.17,mane[c],1,.9,1));}
  if(GM){const BC=new THREE.Color(mane[nM>1?1:0]).lerp(new THREE.Color(0xffffff),.25).getHex(),bm=mat(BC),gm=mat(0xffd166);const Y=new THREE.Vector3(0,1,0);
    const strap=(a,b,r=.022)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),bm);const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y,d.clone().normalize()));attach('Head',[(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2],m,[e.x,e.y,e.z]);};
    const BR=window.__br||{n:[0,3.72,3.22],r:.2,t:1.0,c:[.19,3.8,3.16],e:[.25,4.42,2.72],f:[.2,4.44,3.0]};
    const nb=new THREE.Mesh(new THREE.TorusGeometry(BR.r,.024,6,24),bm);nb.scale.set(1,1.15,1);attach('Head',BR.n,nb,[BR.t,0,0]);
    for(const sx of [-1,1]){strap([sx*BR.c[0],BR.c[1],BR.c[2]],[sx*BR.e[0],BR.e[1],BR.e[2]]);const st=new THREE.Mesh(opts.starGeo,gm);st.scale.setScalar(.055);attach('Head',[sx*(BR.c[0]+.03),BR.c[1],BR.c[2]],st,[0,sx*Math.PI/2,0]);}
    strap([-BR.f[0],BR.f[1],BR.f[2]],[BR.f[0],BR.f[1],BR.f[2]]);for(const sx of [-1,1])strap([sx*BR.f[0],BR.f[1],BR.f[2]],[sx*BR.e[0],BR.e[1],BR.e[2]]);}
  const tails=Object.keys(bones).filter(n=>/^Tail\d$/.test(n)).sort();
  if(P&&tails[0]){const p=bonePos(tails[0]);[[-.22,0],[0,1],[.22,2],[-.12,3],[.12,4],[0,5],[-.3,2],[.3,4]].forEach(([rz,k],j)=>{const l=maneLock('u_tlock2',mane[k%6],j);l.scale.setScalar((j<3?1.0:j<6?.92:.8)*(GM?1.2:1));
      attach(tails[0],[p.x+rz*.3,p.y+.05,p.z-.05],l,[j<3?.22:j<6?.12:.32,0,rz*.7]);flutter.push({o:l,q0:l.quaternion.clone(),ph:j*.9,k:'t',sx:Math.sign(rz)});});}
  else tails.forEach((n,i)=>{const p=bonePos(n);for(const [ox,oz,k] of [[.13,0,0],[-.13,0,1],[0,-.12,2]]){
    attach(n,[p.x+ox,p.y,p.z+oz],ball(.25-.018*i,mane[(i+k)%6],1,1.1,1));}});
  if(wear.bow&&tails[0]){const p=bonePos(tails[0]);const g=new THREE.Group();
    for(const sx of [-1,1]){const w=ball(.16,0xff6fa5,1.2,.75,.5);w.position.x=sx*.17;g.add(w);}g.add(ball(.08,0xff8fbd));attach(tails[0],[p.x,p.y+.12,p.z+.1],g);}
  if(wear.flowers){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;attach('Head',[Math.cos(a)*.26,4.56+Math.sin(a)*.04,2.82+Math.sin(a)*.2],ball(.08,[0xff6fa5,0xffe066,0xffffff][i%3]));}}
  const seat=new THREE.Group();attach('Torso2',[0,3.2,.05],seat);
  if(GM){const sc0=window.__sd||[0,3.12,.05];const hs_={};const sat=c=>{new THREE.Color(c).getHSL(hs_);return hs_.s*(1-Math.abs(hs_.l-.55));};const ms=opts.mane.slice().sort((p,q)=>sat(q)-sat(p));const c1=new THREE.Color(sat(ms[0])>.3?ms[0]:0xff4f9a).multiplyScalar(.82).getHex(),c2=new THREE.Color(sat(ms[1]||0)>.3?ms[1]:0x6f7cff).multiplyScalar(.85).getHex();
    const K=window.__sk||1.9;const cl=ball(.5*K,c2,1.05,.16,1.35);attach('Torso2',[sc0[0],sc0[1]-.12,sc0[2]],cl);const sd=ball(.36*K,c1,1.05,.3,1.3);attach('Torso2',sc0,sd);
    const pm=ball(.12*K,0xffd166,1.6,1,.8);attach('Torso2',[sc0[0],sc0[1]+.1*K,sc0[2]+.42*K],pm);const cn=ball(.1*K,0xffd166,1.8,1.2,.7);attach('Torso2',[sc0[0],sc0[1]+.06*K,sc0[2]-.44*K],cn);
    for(const sx of [-1,1]){const st=new THREE.Mesh(opts.starGeo,mat(0xffd166));st.scale.setScalar(.09*K);attach('Torso2',[sx*.62*K,sc0[1]-.2*K,sc0[2]],st,[0,sx*Math.PI/2,0]);}}
  if(wear.necklace){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.TorusGeometry(.52,.05,8,36),mat(0xffd166));g.add(t);
    if(opts.heartGeo){const h=new THREE.Mesh(opts.heartGeo,mat(0xff4f9a));h.scale.setScalar(.2);h.position.set(0,-.55,.04);g.add(h);}
    for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*.32;const b=ball(.05,[0xff6fa5,0xffffff,0x8ecae6][i%3]);b.position.set(Math.cos(a)*.5,Math.sin(a)*.5,.03);g.add(b);}
    attach('Neck1',[0,2.98,1.62],g,[-.95,0,0]);}
  if(wear.crown){const g=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(.24,.26,.12,20,1,true),new THREE.MeshToonMaterial({color:0xffd166,gradientMap:toon,side:THREE.DoubleSide}));g.add(base);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const c=new THREE.Mesh(new THREE.ConeGeometry(.06,.2,8),mat(0xffd166));c.position.set(Math.cos(a)*.24,.15,Math.sin(a)*.24);g.add(c);
      const j=ball(.04,[0xff4f9a,0x5ec8ff,0x7ed957][i%3]);j.position.set(Math.cos(a)*.255,0,Math.sin(a)*.255);g.add(j);}
    attach('Head',[0,4.6,2.84],g,[.35,0,0]);}
  if(wear.santa){const g=new THREE.Group();const wh=mat(0xffffff),rd=mat(0xe03131);const rim=new THREE.Mesh(new THREE.TorusGeometry(.25,.08,10,24),wh);rim.rotation.x=Math.PI/2;g.add(rim);
    const c1=new THREE.Mesh(new THREE.ConeGeometry(.25,.5,20),rd);c1.position.set(0,.24,-.02);g.add(c1);const c2=new THREE.Mesh(new THREE.ConeGeometry(.13,.34,16),rd);c2.position.set(.1,.5,-.05);c2.rotation.z=-1;g.add(c2);const pm=ball(.09,0xffffff);pm.position.set(.27,.56,-.05);g.add(pm);
    attach('Head',[0,wear.crown?4.74:4.58,2.62],g,[-.05,0,0]);}
  if(wear.scarf){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.TorusGeometry(.47,.14,10,32),mat(0xe03131));g.add(t);for(const [sx,l] of [[-.12,.62],[.14,.5]]){const e=new THREE.Mesh(new THREE.BoxGeometry(.2,l,.07),mat(0xe03131));e.position.set(sx,-.5-l/2,.12);e.rotation.z=sx*1.2;g.add(e);const w=new THREE.Mesh(new THREE.BoxGeometry(.205,.1,.075),mat(0xffffff));w.position.set(sx*(1+l*.6),-.42-l,.12);w.rotation.z=sx*1.2;g.add(w);}
    attach('Neck2',[0,3.5,2.0],g,[-.9,0,0]);}
  if(wear.rainbowhorn){horn.traverse(q=>{if(q.isMesh&&q.name!=='hpearl'){const m=new THREE.MeshToonMaterial({color:0xffffff,gradientMap:toon});m.onBeforeCompile=sh=>{sh.uniforms.rc={value:[0xff6b6b,0xffa94d,0xffe066,0x7ed957,0x5ec8ff,0xb08cff].map(c=>new THREE.Color(c))};
      sh.vertexShader='varying float vY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvY=position.y+position.z;');
      sh.fragmentShader='varying float vY;uniform vec3 rc[6];\n'+sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','int i=int(floor(fract(vY*2.2)*6.0));vec3 hc=rc[0];for(int k=0;k<6;k++){if(k==i)hc=rc[k];}vec4 diffuseColor=vec4(hc,opacity);');};q.material=m;}});}
  let glit=null;if(wear.glitter&&opts.glowTex){const N=46,pp=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*6.283,u=Math.random()*2-1,r=Math.sqrt(1-u*u);pp[i*3]=Math.cos(a)*r*.75;pp[i*3+1]=u*.75;pp[i*3+2]=Math.sin(a)*r*1.6;}
    const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(pp,3));glit=new THREE.Points(gg,new THREE.PointsMaterial({map:opts.glowTex,color:0xfff3b0,size:.28,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glit.frustumCulled=false;
    attach('Torso2',[0,2.85,.1],glit);}
  if(wear.saddle){const s=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24),mat(0xff6fa5));s.scale.set(.62,.08,.75);
    const g=new THREE.Group();g.add(s);const r=new THREE.Mesh(new THREE.BoxGeometry(.7,.14,.12),mat(0xffd166));r.position.set(0,.08,-.45);g.add(r);
    if(opts.heartGeo)for(const sx of [-1,1]){const h=new THREE.Mesh(opts.heartGeo,mat(0xffd6e8));h.scale.setScalar(.14);h.position.set(sx*.6,-.25,0);h.rotation.y=sx*Math.PI/2;g.add(h);}
    attach('Torso2',[0,3.12,.05],g);}
  else{const s=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24),mat(0xb9a6ff));s.scale.set(.6,.06,.7);attach('Torso2',[0,3.1,.05],s);}
  const wings=[];
  if(wear.wings){
    const featherGeo=new THREE.SphereGeometry(1,14,10);featherGeo.translate(0,1,0);
    const fm=(c)=>new THREE.MeshToonMaterial({color:c,gradientMap:toon});
    for(const sx of [-1,1]){const root=new THREE.Group();const g=new THREE.Group();root.add(g);
      // long primary feathers fanning up and back like an angel wing
      const rows=[{n:9,len:1.25,w:.16,r0:.15,c:0xffffff},{n:8,len:.9,w:.18,r0:.12,c:0xfffaf0},{n:7,len:.6,w:.2,r0:.08,c:0xfff3dc}];
      rows.forEach((row,ri)=>{for(let i=0;i<row.n;i++){const t=i/(row.n-1);
        const f=new THREE.Mesh(featherGeo,fm(row.c));f.scale.set(row.w,row.len*(.75+.5*Math.sin(t*Math.PI*.85+.3)),.05);
        const ang=-.15-t*1.25;f.rotation.z=sx*ang;f.position.set(sx*(row.r0+t*1.1),t*.45-ri*.12,-ri*.05-t*.15);f.rotation.y=sx*(-.25);g.add(f);}});
      const arm=new THREE.Mesh(featherGeo,fm(0xffffff));arm.scale.set(.22,.75,.18);arm.rotation.z=sx*-1.1;arm.position.set(sx*.1,0,0);g.add(arm);
      g.rotation.set(-.35,0,sx*.35);
      root.add(glowSprite(0xfff3c4));
      attach('Torso3',[sx*.42,3.55,.6],root);wings.push({g:root,s:sx});}}
  for(const f of flutter){const t=f.k==='t'?.6:.58;f.o.scale.x*=t;f.o.scale.z*=t;}
  return {root,bones,seat,horn,wings,flutter,eyes,glit};
}

let HORSE=null;const SC=.55;

/* ---------- Leona as a real rigged 3D model (leona.glb from Blender) ---------- */
let LEONA_G=null;
const LTOON=(()=>{const t=new THREE.DataTexture(new Uint8Array([125,172,212,232]),4,1,THREE.LuminanceFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;})();
/* kosa s vlasima i odsjajem */
function hairMatL(c,geo){if(!geo.boundingBox)geo.computeBoundingBox();const bb=geo.boundingBox,cc=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());const m=new THREE.MeshToonMaterial({color:c,gradientMap:LTOON});
  m.onBeforeCompile=sh=>{sh.uniforms.hcn={value:cc};sh.uniforms.hsz={value:sz};sh.vertexShader='varying vec3 vHp;uniform vec3 hcn;uniform vec3 hsz;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHp=(position-hcn)/max(hsz,vec3(1e-4));');
    sh.fragmentShader='varying vec3 vHp;\n'+sh.fragmentShader.replace('#include <dithering_fragment>','float an=atan(vHp.x,vHp.z);float st=.5+.5*sin(an*21.+sin(vHp.y*9.)*.9);float s2=.5+.5*sin(an*47.+vHp.y*5.);float hy=vHp.y-.2-.035*st-.02*s2;float ring=smoothstep(.075,.0,abs(hy));gl_FragColor.rgb*=.86+.12*st+.06*s2;gl_FragColor.rgb*=mix(.84,1.04,smoothstep(-.5,.3,vHp.y));gl_FragColor.rgb+=(gl_FragColor.rgb*.35+.05)*ring*(.45+.55*st);\n#include <dithering_fragment>');};return m;}
/* šiške: pramenovi koji od razdjeljka klize po čelu */
function leonaFringe(c,tip){const A={p:[],n:[],c:[],i:[]};const O=new THREE.Vector3(0,.33,-.025),R=[.352,.352,.358];
  const on=(az,el,k)=>new THREE.Vector3(Math.sin(az)*Math.cos(el)*R[0]*k,Math.sin(el)*R[1]*k,Math.cos(az)*Math.cos(el)*R[2]*k).add(O);
  const L=[[-.95,.02,.062],[-.72,.13,.064],[-.47,.2,.066],[-.2,.235,.062],[.02,.3,.05],[.24,.27,.056],[.5,.21,.066],[.76,.12,.066],[.98,.0,.06]];
  L.forEach(([a1,e1,w],i)=>{const a0=.14+a1*.42,e0=.98-Math.abs(a1)*.12;for(const [da,de,ww,tone,kk] of [[0,0,1,1,1.03],[.07,.05,.55,.93,1.045]]){
    const f=t=>{const u=Math.pow(t,1.5);return on(a0+(a1+da*(a1<.1?-1:1)-a0)*(.25*t+.75*u)+(a1<.05?-1:1)*.1*Math.pow(t,4),e0+(e1-.17+de-e0)*t,kk-.1*Math.pow(1-t,2.2)+.022*Math.sin(t*3.1));};
    strandInto(A,{c,tip,root:.93,w:w*ww,h:.017,tone,n:12,path:f,nrm:t=>f(t).sub(O).normalize()});}});
  const m=new THREE.Mesh(strandGeo(A),hairLockMat('l'));m.name='siske';m.castShadow=true;return m;}
const HAIR_PREFIX=['rep_','repici_','pundja_','duga_','pletenica_'];
function makeLeonaModel(o={}){
  const root=THREE.SkeletonUtils.clone(LEONA_G.scene);const g=new THREE.Group();g.add(root);root.updateMatrixWorld(true);
  const C=new THREE.Color(),tint=(c,k)=>C.setHex(c).lerp(new THREE.Color(k>0?0xffffff:0x2b1b3d),Math.abs(k)).getHex();
  const OUT=o.outfit||'trenirka',HS=o.style||(o.short?'kratka':'rep'),HAT=o.hat||'';
  const MAIN=o.shirt||0xff6fa5,LIGHT=tint(MAIN,.55),DARK=tint(MAIN,-.18),ACC=o.acc||(MAIN===0xffffff?0xff6fa5:MAIN),SKIN=0xf8d0b4,HAIR=o.hair||0xc9a26b;
  const col={skin:SKIN,top:MAIN,sleeve:MAIN,fore:MAIN,pants:o.legs||0x6c5ba8,lowleg:o.legs||0x6c5ba8,shoe:o.shoe||0xff8fab,hair:HAIR,hair2:o.hair2||0xe6c590,acc:ACC,dark:o.hood||DARK,light:o.zip||LIGHT,
    brow:new THREE.Color(HAIR).multiplyScalar(.72).getHex(),gown:MAIN,tutu:tint(MAIN,.3),iris:o.iris||0x6b4226};
  if(OUT==='haljina'){col.pants=col.lowleg=0xfdf6ff;col.shoe=DARK;col.fore=SKIN;}
  else if(OUT==='balerina'){col.sleeve=col.fore=SKIN;col.pants=col.lowleg=0xffe3ee;col.shoe=LIGHT;}
  else if(OUT==='jahacica'){col.pants=0xf7f2e6;col.lowleg=0x3a2a3a;col.shoe=0x2b1f2b;}
  else if(OUT==='princeza'){col.pants=col.lowleg=LIGHT;col.shoe=0xffd166;col.fore=SKIN;}
  const mats={};const getM=(m,skin)=>{const k=m.name+(skin?'|s':'');if(mats[k])return mats[k];const c=col[m.name]!==undefined?col[m.name]:m.color.clone().convertLinearToSRGB().getHex();
    return mats[k]=new THREE.MeshToonMaterial({color:new THREE.Color(c),gradientMap:LTOON,skinning:!!skin});};
  const want=n=>{if(n.startsWith('out_'))return n.startsWith('out_'+OUT+'_');if(n.startsWith('hat_'))return !!HAT&&n.startsWith('hat_'+HAT+'_');if(n.startsWith('glasses_'))return !!o.glasses;
    for(const p of HAIR_PREFIX)if(n.startsWith(p))return p===HS+'_';if(n.startsWith('bangs')||/^lash/.test(n))return false;return true;};
  root.updateMatrixWorld(true);root.traverse(q=>{if(q.name&&q.name.startsWith('out_princeza_hem')&&!q.userData.uz){q.userData.uz=1;q.scale.x*=.84;q.scale.z*=.95;}if(q.name&&!want(q.name))q.visible=false;if(q.isMesh){const mn=q.material.name;q.material=/^hair2?$/.test(mn)&&!q.isSkinnedMesh?hairMatL(col[mn],q.geometry):getM(q.material,q.isSkinnedMesh);if(mn==='cheek'){q.material.transparent=true;q.material.opacity=.55;q.material.depthWrite=false;q.castShadow=false;}q.castShadow=mn!=='cheek';q.frustumCulled=false;}});
  {const hd=root.getObjectByName('head');if(hd&&HAT!=='kaciga')hd.add(leonaFringe(HAIR,new THREE.Color(HAIR).lerp(new THREE.Color(col.hair2),.55).getHex()));
    for(const n of ['eye_n','eye_p']){const e=root.getObjectByName(n);if(!e)continue;const sx=n==='eye_n'?-1:1,w=new THREE.Group();while(e.children.length)w.add(e.children[0]);w.add(lidArc(.066,.074,.0085,sx,0x3a2230));w.children[w.children.length-1].position.z=.028;w.scale.set(1.14,1.18,1);e.add(w);}
    for(const n of ['brow','brow001']){const b=root.getObjectByName(n);if(b){b.position.y+=.022;}}
    /* popuna ramena i ruba majice, gdje se model razmakne */
    const fill=(bn,obj)=>{const b=root.getObjectByName(bn);if(!b)return;b.updateWorldMatrix(true,false);obj.updateMatrix();const m=b.matrixWorld.clone().invert().multiply(root.matrixWorld).multiply(obj.matrix);m.decompose(obj.position,obj.quaternion,obj.scale);b.add(obj);obj.castShadow=true;};
    const tm=c=>new THREE.MeshToonMaterial({color:c,gradientMap:LTOON});
    for(const [n,sx] of [['upper_n',-1],['upper_p',1]]){const a=new THREE.Vector3(sx*.158,.972,0),b=new THREE.Vector3(sx*.212,.85,0),c=new THREE.Mesh(new THREE.CylinderGeometry(.046,.05,a.distanceTo(b),14,1),tm(col.sleeve));c.position.copy(a).lerp(b,.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),b.clone().sub(a).normalize());fill(n,c);
      const q=new THREE.Mesh(new THREE.SphereGeometry(.055,16,12),tm(col.sleeve));q.position.copy(a);fill(n,q);}
    if(OUT==='trenirka'||OUT==='jahacica'){const h=new THREE.Mesh(new THREE.TorusGeometry(1,.1,10,36),tm(OUT==='trenirka'?col.dark:MAIN));h.position.set(0,.565,0);h.rotation.x=Math.PI/2;h.scale.set(.172,.105,.22);fill('hips',h);}
    if(OUT==='trenirka'){const tb=root.getObjectByName('torso');if(tb){const h=new THREE.Mesh(heartGeo,new THREE.MeshToonMaterial({color:LIGHT,gradientMap:LTOON}));h.scale.set(.036,.036,.03);h.position.set(.085,.29,.118);h.rotation.set(-.1,.35,0);tb.add(h);}}}
  const B={};root.traverse(q=>{if(q.isBone)B[q.name]=q;});const N={};root.traverse(q=>{if(q.name)N[q.name]=q;});
  const rootInv=new THREE.Quaternion();root.getWorldQuaternion(rootInv);rootInv.invert();
  const map=[];const prox=()=>new THREE.Object3D();
  const bind=(proxy,bn)=>{const b=B[bn];if(!b)return proxy;const P=new THREE.Quaternion();b.parent.getWorldQuaternion(P);P.premultiply(rootInv);
    map.push({proxy,b,P,Pi:P.clone().invert(),R:b.quaternion.clone()});return proxy;};
  const U={hips:prox(),torso:bind(prox(),'torso'),head:bind(prox(),'head'),pony:bind(prox(),'pony'),
    legs:['n','p'].map(s=>({hip:bind(prox(),'thigh_'+s),knee:bind(prox(),'shin_'+s)})),arms:['n','p'].map(s=>({sh:bind(prox(),'upper_'+s),el:bind(prox(),'fore_'+s)})),
    eyes:[N.eye_n,N.eye_p].filter(Boolean),skirt:null};
  const skirts=[];root.traverse(q=>{if(q.visible&&/^out_(haljina_skirt|balerina_tutu|princeza_gown|princeza_hem)/.test(q.name))skirts.push({q,s:q.scale.clone()});});
  if(skirts.length)U.skirt=prox();
  const tq=new THREE.Quaternion();
  U.sync=()=>{for(const m of map){tq.setFromEuler(m.proxy.rotation);m.b.quaternion.copy(m.Pi).multiply(tq).multiply(m.P).multiply(m.R);}
    if(U.skirt)for(const k of skirts){k.q.scale.set(k.s.x*U.skirt.scale.x,k.s.y*U.skirt.scale.y,k.s.z*U.skirt.scale.z);}};
  g.userData=U;U.sync();return g;}
let ZARA_G=null,ENV_G=null;const ENVM={};
/* clone a named node from env.glb with toon materials; options recolour named materials */
function envPart(name,opt={}){const src=ENV_G.scene.getObjectByName(name);if(!src)return new THREE.Group();const o=src.clone(true);o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);
  o.traverse(q=>{if(!q.isMesh)return;const mn=q.material.name;let c=q.material.color.clone().convertLinearToSRGB().getHex();
    if(mn==='mane'&&opt.mane!==undefined)c=opt.mane;if(mn==='iris'&&opt.iris!==undefined)c=opt.iris;if(mn==='wall'&&opt.wall!==undefined)c=opt.wall;
    if(mn==='roof'&&opt.roof!==undefined)c=opt.roof;if(mn==='roof2'&&opt.roof!==undefined)c=new THREE.Color(opt.roof).multiplyScalar(.85).getHex();
    const k=mn+'|'+c;q.material=ENVM[k]||(ENVM[k]=new THREE.MeshToonMaterial({color:c,gradientMap:LTOON}));q.castShadow=true;q.receiveShadow=true;});return o;}
function swapZaraModel(){const root=THREE.SkeletonUtils.clone(ZARA_G.scene);const N={};root.traverse(q=>{if(q.name)N[q.name]=q;if(q.isMesh){q.material=new THREE.MeshToonMaterial({color:q.material.color.clone().convertLinearToSRGB(),gradientMap:LTOON});q.castShadow=true;}});
  if(!N.body||!N.head)return;while(zara.children.length)zara.remove(zara.children[0]);zara.add(root);N.tail.rotation.x=-.5;
  zara.userData={body:N.body,legs:[N.leg0,N.leg1,N.leg2,N.leg3],head:N.head,ears:[N.ear_n,N.ear_p],tail:N.tail,tongue:N.tongue};
  if(typeof carryBone!=='undefined')N.head.add(carryBone);addOutline(zara);}
function makeLeonaAny(o){try{if(LEONA_G)return makeLeonaModel(o);}catch(e){console.warn(e);}return makeLeona(o);}
function syncLeonas(){for(const c of [C1,typeof C2!=='undefined'?C2:null]){const L=c&&c.leona;if(L&&L.userData.sync)L.userData.sync();}}
const _fq=new THREE.Quaternion(),_fe=new THREE.Euler();
function animateRigExtras(rig){if(!rig||!rig.flutter)return;const now=performance.now()/1000,dt=Math.min(.05,now-(rig._t||now));rig._t=now;
  const amp=rig.cur==='Gallop'?1:rig.cur==='Walk'?.45:.18,spd=rig.cur==='Gallop'?11:rig.cur==='Walk'?6:2.2;rig._a=(rig._a||amp)+(amp-(rig._a||amp))*Math.min(1,dt*3);const A=rig._a,t=now*spd+rig.ph;
  for(const f of rig.flutter){if(f.k==='m'){_fe.set(Math.sin(t+f.ph)*.12*A,0,f.sx*(Math.sin(t*1.1+f.ph)*.18*A+.12*A));}
    else if(f.k==='f'){_fe.set(-Math.abs(Math.sin(t+f.ph))*.25*A,0,Math.sin(t*.9+f.ph)*.12*A);}
    else{_fe.set(-.55*A*(rig.cur==='Gallop'?1:0)+Math.sin(t*.8+f.ph)*.22*A,0,Math.sin(t*1.2+f.ph)*.3*A+f.sx*.08);}
    f.o.quaternion.copy(f.q0).multiply(_fq.setFromEuler(_fe));}
  if(rig.bones&&rig.bones.Head)rig.bones.Head.scale.setScalar(rig.hd||1.2);rig.blink-=dt;const b=rig.blink<0?Math.max(.08,Math.abs(rig.blink+.07)/.07):1;if(rig.blink<-.14)rig.blink=2+Math.random()*3.5;
  for(const e of rig.eyes)e.o.scale.set(e.s.x,e.s.y*b,e.s.z);
  if(rig.gls)for(const q of rig.gls){q.s.visible=GLU.value>0;q.s.material.opacity=q.o*(.8+.2*Math.sin(now*3+rig.ph));q.s.scale.setScalar(q.k*(1+.06*Math.sin(now*2.2+rig.ph)));}
  if(rig.glit){rig.glit.material.opacity=.55+.45*Math.sin(now*5+rig.ph);rig.glit.rotation.y=now*.4;}}
function makeRig(body,mane,wear,scale=SC){if(!HORSE.noHS){HORSE.noHS=1;for(const c of HORSE.animations)c.tracks=c.tracks.filter(t=>!/(Head|FF[BF][LR]|LowerLeg[LR])\.scale$/.test(t.name));}
  LOCKLOW=PERF<1||scale<SC*.9;const u=buildUnicornFromHorse(HORSE,{body,mane,wear,toon:TOON,starGeo,heartGeo,glowTex,parts:ENV_G?envPart:null});addOutline(u.root);
  const wrap=new THREE.Group();wrap.add(u.root);u.root.scale.setScalar(scale);
  const mixer=new THREE.AnimationMixer(u.root);const acts={};for(const c of HORSE.animations)acts[c.name]=mixer.clipAction(c);
  const gls=[];if(glowTex&&u.horn){const mc=new THREE.Color(mane[0]||0xffffff).lerp(new THREE.Color(0xffffff),.35);
    const hs=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff2c0,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));hs.position.set(0,.9,0);hs.scale.setScalar(.7);u.horn.add(hs);gls.push({s:hs,o:.5,k:.7});
    const au=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:mc,transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending}));au.position.set(0,1.5,0);au.scale.setScalar(5.2);wrap.add(au);gls.push({s:au,o:.12,k:5.2*scale/SC});}
  const rig={wrap,mixer,acts,cur:null,gls,seat:u.seat,wings:u.wings,bones:u.bones,horn:u.horn,scale,once:null,flutter:u.flutter||[],eyes:u.eyes||[],glit:u.glit||null,hd:scale<SC*.9?1.34:1.2,blink:1+Math.random()*3,ph:Math.random()*6};{const mu=mixer.update.bind(mixer);mixer.update=d=>{const r=mu(d);animateRigExtras(rig);return r;};}play(rig,'Idle');for(const n of ['FFL','FFR','FFBL','FFBR'])if(u.bones[n])u.bones[n].scale.setScalar(1.22);for(const n of ['FrontLowerLegL','FrontLowerLegR','BackLowerLegL','BackLowerLegR'])if(u.bones[n])u.bones[n].scale.set(1.18,1,1.18);return rig;
}
function play(rig,name,ts=1,fade=.25,once=false){
  const a=rig.acts[name];if(!a)return;
  if(rig.cur===name){a.setEffectiveTimeScale(ts);return;}
  a.reset();a.setEffectiveTimeScale(ts);a.setEffectiveWeight(1);
  if(once){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;rig.once=name;}else{a.setLoop(THREE.LoopRepeat,Infinity);rig.once=null;}
  a.fadeIn(fade).play();if(rig.cur&&rig.acts[rig.cur])rig.acts[rig.cur].fadeOut(fade);rig.cur=name;
}

/* ---------- noise ---------- */
function hash2(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z){return vnoise(x,z)*.55+vnoise(x*2.1+5,z*2.1+3)*.3+vnoise(x*4.3+9,z*4.3+1)*.15;}
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function segDist(px,pz,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,wx=px-ax,wz=pz-az,l=vx*vx+vz*vz;let t=l?(wx*vx+wz*vz)/l:0;t=Math.max(0,Math.min(1,t));const dx=px-(ax+vx*t),dz=pz-(az+vz*t);return Math.hypot(dx,dz);}
function polyDist(px,pz,pts,loop){let d=1e9;const n=pts.length;for(let i=0;i<n-(loop?0:1);i++){const a=pts[i],b=pts[(i+1)%n];d=Math.min(d,segDist(px,pz,a[0],a[1],b[0],b[1]));}return d;}
function smoothPath(pts,loop,per=6){const out=[],n=pts.length;const P=i=>pts[loop?((i%n)+n)%n:Math.max(0,Math.min(n-1,i))];
  for(let i=0;i<(loop?n:n-1);i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);
    for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
      out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
  if(!loop)out.push(pts[n-1]);return out;}

/* ---------- world state ---------- */
let bones=[],S=[],gems=[],rings=[],springs=[],sweepers=[],movers=[],flies=[],foals=[],boosts=[],arches=[],castle=null,start={x:0,z:0,face:0},th=null,levelIdx=0,WD=null;
let rng=Math.random;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function inside(s,x,z,m){if(s.t==='box')return x>=s.x0-m&&x<=s.x1+m&&z>=s.z0-m&&z<=s.z1+m;const dx=x-s.x,dz=z-s.z;return dx*dx+dz*dz<=(s.r+m)*(s.r+m);}
let gSolid=null;
function terrainAt(x,z){if(!WD||!WD.H)return -1e9;const h=WD.H(x,z);return WD.waterY!==null&&h<WD.waterY-.55?WD.waterY-.55:h;}
function topAt(x,z){let b=terrainAt(x,z);for(const s of S){if(s.tall)continue;if(inside(s,x,z,0)&&s.top>b)b=s.top;}return b;}
function groundAt(x,z,feet){let b=terrainAt(x,z);gSolid=null;if(b>feet+.6)b=b;for(const s of S){if(s.tall)continue;if(inside(s,x,z,s.one?.5:.15)&&s.top<=feet+.65&&s.top>b){b=s.top;gSolid=s;}}return b;}
const RAIN=[0xff6b6b,0xffa94d,0xffe066,0x7ed957,0x5ec8ff,0xb08cff];
const GEMC=[0xff6fa5,0x8ecae6,0xc77dff,0xffd166,0x7ed9c4];

/* procedural low-poly trees and rocks (instanced) */
function blobGeo(r,detail,seed,flatY=1){const g=new THREE.IcosahedronGeometry(r,detail);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=1+(hash2(x*3+seed,z*3+y*2)-.5)*.28;p.setXYZ(i,x*k,y*k*flatY,z*k);}
  g.computeVertexNormals();return g;}
function puffGeo(r,seed,flatY=1,amp=.16,sw=22,sh=16){const g=new THREE.SphereGeometry(r,sw,sh);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=vnoise(x*1.7+seed,z*1.7+y*1.3)*.6+vnoise(x*3.3+seed*2,y*3.1+z)*.4;const k=1+(n-.5)*amp*2;p.setXYZ(i,x*k,y*k*flatY,z*k);}
  g.computeVertexNormals();return g;}
const TREEG=GFXON?{
  trunk:(()=>{const g=new THREE.CylinderGeometry(.18,.34,2.1,10);g.translate(0,1,0);return g;})(),
  canopy:(()=>{const g=puffGeo(1.5,1);g.translate(0,3,0);return g;})(),
  canopy2:(()=>{const g=puffGeo(1.05,4);g.translate(.85,2.55,.45);return g;})(),
  canopy3:(()=>{const g=puffGeo(.9,7);g.translate(-.7,3.6,-.3);return g;})(),
  pine:(()=>{const a=new THREE.ConeGeometry(1.5,2.2,16);a.translate(0,2.2,0);return a;})(),
  pine2:(()=>{const a=new THREE.ConeGeometry(1.1,1.9,16);a.translate(0,3.3,0);return a;})(),
  pine3:(()=>{const a=new THREE.ConeGeometry(.7,1.5,16);a.translate(0,4.3,0);return a;})(),
  rock:puffGeo(1,7,.6,.22)
}:{
  trunk:(()=>{const g=new THREE.CylinderGeometry(.2,.32,2,7);g.translate(0,1,0);return g;})(),
  canopy:(()=>{const g=blobGeo(1.5,1,1);g.translate(0,3,0);return g;})(),
  canopy2:(()=>{const g=blobGeo(1,1,4);g.translate(.8,2.6,.4);return g;})(),
  pine:(()=>{const a=new THREE.ConeGeometry(1.5,2.2,8);a.translate(0,2.2,0);return a;})(),
  pine2:(()=>{const a=new THREE.ConeGeometry(1.1,1.9,8);a.translate(0,3.3,0);return a;})(),
  pine3:(()=>{const a=new THREE.ConeGeometry(.7,1.5,8);a.translate(0,4.3,0);return a;})(),
  rock:blobGeo(1,1,7,.6)
};
const FLATM={};const flatMat=c=>FLATM[c]||(FLATM[c]=GFXON?new THREE.MeshLambertMaterial({color:c}):new THREE.MeshPhongMaterial({color:c,flatShading:true,shininess:0,specular:0x000000}));
function instanced(geo,material,list,cast=true){
  const im=new THREE.InstancedMesh(geo,material,list.length),d=new THREE.Object3D(),col=new THREE.Color();
  list.forEach((t,i)=>{d.position.set(t.x,t.y,t.z);d.rotation.set(0,t.ry||0,0);d.scale.setScalar(t.s);d.updateMatrix();im.setMatrixAt(i,d.matrix);if(t.c!==undefined){col.setHex(t.c);im.setColorAt(i,col);}});
  im.castShadow=cast;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;world.add(im);return im;}
let _canM=null;function canopyMat(){if(_canM)return _canM;const m=new THREE.MeshLambertMaterial({color:0xffffff});
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ix=instanceMatrix[3][0],iz=instanceMatrix[3][2];float hk=max(0.,position.y-1.8);transformed.x+=sin(uTime*1.3+ix*.21+iz*.13)*.07*hk;transformed.z+=cos(uTime*1.1+iz*.19)*.05*hk;\n#endif');};
  return _canM=m;}
let _shTex=null;function shadowTex(){if(_shTex)return _shTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(40,20,60,.42)');gr.addColorStop(.6,'rgba(40,20,60,.18)');gr.addColorStop(1,'rgba(40,20,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return _shTex=new THREE.CanvasTexture(c);}
function contactShadows(list,k=2.4){if(!GFXON||!list.length)return;const geo=new THREE.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
  const m=new THREE.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});const im=instanced(geo,m,list.map(t=>({x:t.x,y:t.y+.14,z:t.z,s:t.s*k,ry:0})),false);im.receiveShadow=false;im.renderOrder=1;}
/* ---------- fluffy 3D trees: leaf-card canopies + branchy trunks ---------- */
function mergeG(list){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3);let o=0;
  for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;const p=g.attributes.position,nn=g.attributes.normal,uv=g.attributes.uv,c=g.attributes.color;
    for(let i=0;i<p.count;i++){P.set([p.getX(i),p.getY(i),p.getZ(i)],(o+i)*3);N.set([nn.getX(i),nn.getY(i),nn.getZ(i)],(o+i)*3);if(uv)U.set([uv.getX(i),uv.getY(i)],(o+i)*2);C.set(c?[c.getX(i),c.getY(i),c.getZ(i)]:[1,1,1],(o+i)*3);}o+=p.count;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('color',new THREE.BufferAttribute(C,3));return g;}
function tint(g,v){g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){const k=typeof v==='function'?v(g.attributes.position,i):v;c[i*3]=k;c[i*3+1]=k;c[i*3+2]=k;}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;}
let _leafT=null;function leafTex(kind){const key=kind||'leaf';_leafT=_leafT||{};if(_leafT[key])return _leafT[key];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const r=mulberry(kind==='pine'?77:33);
  if(kind==='pine'){x.lineCap='round';for(let k=0;k<3;k++){const bx=40+k*24;x.strokeStyle='rgb(150,150,150)';x.lineWidth=3;x.beginPath();x.moveTo(bx,124);x.lineTo(64,8);x.stroke();
      for(let i=0;i<26;i++){const t=i/26,px=bx+(64-bx)*t,py=124-116*t,l=(1-t)*26+6;const v=170+Math.floor(r()*85);x.strokeStyle=`rgb(${v},${v},${v})`;x.lineWidth=2.2;
        x.beginPath();x.moveTo(px,py);x.lineTo(px-l,py+l*.35);x.stroke();x.beginPath();x.moveTo(px,py);x.lineTo(px+l,py+l*.35);x.stroke();}}}
  else{for(let i=0;i<34;i++){const a=r()*6.283,d=Math.sqrt(r())*40,px=64+Math.cos(a)*d,py=64+Math.sin(a)*d,v=205+Math.floor(r()*50);
      x.save();x.translate(px,py);x.rotate(r()*6.283);x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.ellipse(0,0,15,8,0,0,6.283);x.fill();
      x.strokeStyle=`rgba(255,255,255,.35)`;x.lineWidth=1.2;x.beginPath();x.moveTo(-12,0);x.lineTo(12,0);x.stroke();x.restore();}}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return _leafT[key]=t;}
function leafCards(cx,cy,cz,R,n,seed,size,flat=.85){const r=mulberry(seed),P=[],N=[],U=[],C=[];const up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),q=new THREE.Quaternion();
  for(let i=0;i<n;i++){let dy=r()*2-1;dy=dy<-.5?dy*.6:dy;const ph=r()*6.283,rr=Math.sqrt(1-dy*dy);v.set(Math.cos(ph)*rr,dy,Math.sin(ph)*rr);
    const d=R*(.62+Math.sqrt(r())*.4),px=cx+v.x*d,py=cy+v.y*d*flat,pz=cz+v.z*d;const s=size*(.8+r()*.45);
    a.crossVectors(v,Math.abs(v.y)>.9?new THREE.Vector3(1,0,0):up).normalize();b.crossVectors(v,a).normalize();q.setFromAxisAngle(v,r()*6.283);a.applyQuaternion(q);b.applyQuaternion(q);
    const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];const sh=.9+r()*.25;
    for(const [u,w] of corners){P.push(px+(a.x*u+b.x*w)*s*.5,py+(a.y*u+b.y*w)*s*.5,pz+(a.z*u+b.z*w)*s*.5);
      const nx=px+(a.x*u+b.x*w)*s*.5-cx,ny=(py+(a.y*u+b.y*w)*s*.5-cy)/flat,nz=pz+(a.z*u+b.z*w)*s*.5-cz,l=Math.hypot(nx,ny,nz)||1;N.push(nx/l,ny/l,nz/l);U.push(u*.5+.5,w*.5+.5);
      const k=Math.min(1.15,sh*(.9+.25*Math.max(0,(ny/l)*.5+.5)));C.push(k,k,k);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g;}
function branchyTrunk(seed){const r=mulberry(seed),parts=[];const t=new THREE.CylinderGeometry(.16,.36,2.5,10,3);t.translate(0,1.25,0);
  const p=t.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+Math.sin(y*1.3+seed)*.06);}t.computeVertexNormals();parts.push(tint(t,1));
  for(let i=0;i<3;i++){const b=new THREE.CylinderGeometry(.05,.11,1.3,6);b.translate(0,.65,0);const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.9+r()*.3,i*2.1+r(),0,'YXZ'));b.applyMatrix4(m);b.translate(0,1.9+r()*.5,0);parts.push(tint(b,1));}
  const root=new THREE.ConeGeometry(.55,.5,10);root.translate(0,.2,0);parts.push(tint(root,.9));return mergeG(parts);}
const FTREE=GFXON?(()=>{const LOBES=[[0,3.05,0,1.55,LOWQ?110:160],[.95,2.6,.5,1.1,LOWQ?60:85],[-.8,3.6,-.35,.95,LOWQ?50:72],[-.55,2.55,.75,.9,LOWQ?42:60]];
  const core=mergeG(LOBES.map(([x,y,z,R],i)=>{const g=puffGeo(R*.7,i*3+1,.9,.16,14,10);g.translate(x,y,z);return tint(g,(pp,k)=>.7+.2*Math.max(0,(pp.getY(k)-y)/R));}));
  const coreL=mergeG(LOBES.map(([x,y,z,R],i)=>{const g=puffGeo(R*.78,i*3+1,.9,.16,7,5);g.translate(x,y,z);return tint(g,(pp,k)=>.78+.2*Math.max(0,(pp.getY(k)-y)/R));}));
  const cardsL=mergeG(LOBES.map(([x,y,z,R,n],i)=>leafCards(x,y,z,R,Math.round(n*.3),11+i*7,R*1.05)));
  const cards=mergeG(LOBES.map(([x,y,z,R,n],i)=>leafCards(x,y,z,R,n,11+i*7,R*.66)));
  const pc=[],pcore=[],pcL=[],pcoreL=[];[[2.0,1.75,1.5],[3.05,1.35,1.25],[4.0,1.0,1.0],[4.85,.65,.8],[5.5,.35,.55]].forEach(([y,R,h],i)=>{const c=new THREE.ConeGeometry(R*.8,h*1.2,14);c.translate(0,y,0);pcore.push(tint(c,(pp,k)=>.55+.15*((pp.getY(k)-y)/h+.5)));const c2=new THREE.ConeGeometry(R*.92,h*1.25,7);c2.translate(0,y,0);pcoreL.push(tint(c2,(pp,k)=>.62+.18*((pp.getY(k)-y)/h+.5)));
    const r=mulberry(500+i),n=LOWQ?14:20;for(let k=0;k<n;k++){const ang=k/n*6.283+r()*.3,len=R*1.05,w=R*.75;const g=new THREE.PlaneGeometry(w,len);g.translate(0,len/2,0);
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI/2+.55+r()*.2));g.applyMatrix4(new THREE.Matrix4().makeRotationY(-ang+Math.PI/2));g.translate(0,y+h*.35,0);
      const pn=g.attributes.normal;for(let j=0;j<pn.count;j++){const vx=g.attributes.position.getX(j),vz=g.attributes.position.getZ(j),l=Math.hypot(vx,vz)||1;pn.setXYZ(j,vx/l*.6,.8,vz/l*.6);}const tg=tint(g,.85+r()*.25);pc.push(tg);if(k%2===0){const g2=tg.clone(),p2=g2.attributes.position,am=-ang+Math.PI/2,ux=Math.cos(am),uz=-Math.sin(am);for(let j=0;j<p2.count;j++){const d=p2.getX(j)*ux+p2.getZ(j)*uz;p2.setX(j,p2.getX(j)+ux*d*.75);p2.setZ(j,p2.getZ(j)+uz*d*.75);}pcL.push(g2);}}});
  const tl=new THREE.CylinderGeometry(.17,.42,2.6,5,1);tl.translate(0,1.25,0);return {trunk:branchyTrunk(3),core,cards,pcore:mergeG(pcore),pcards:mergeG(pc),L:{trunk:mergeG([tint(tl,1)]),core:coreL,cards:cardsL,pcore:mergeG(pcoreL),pcards:mergeG(pcL)}};})():null;
const FTM={};function ftMat(kind,cards){const k=kind+(cards?'c':'k');if(FTM[k])return FTM[k];
  const m=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:cards?THREE.DoubleSide:THREE.FrontSide,map:cards?leafTex(kind==='pine'?'pine':''):null,alphaTest:cards?.5:0});if(cards&&GFXON)m.alphaToCoverage=true;
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ix=instanceMatrix[3][0],iz=instanceMatrix[3][2];float hk=max(0.,position.y-1.6);float gs=sin(uTime*1.1+ix*.05)*.5+.8;transformed.x+=sin(uTime*1.3+ix*.21+iz*.13)*.06*hk*gs;transformed.z+=cos(uTime*1.1+iz*.19)*.045*hk*gs;'+(cards?'transformed+=normal*sin(uTime*4.2+position.x*3.1+position.y*2.3+ix)*.035;':'')+'\n#endif').replace('#include <project_vertex>','#include <project_vertex>\nvec4 tw=modelMatrix*instanceMatrix*vec4(transformed,1.0);vTW=tw.xyz;');sh.vertexShader='varying vec3 vTW;\n'+sh.vertexShader;
    sh.uniforms.uLf=LEAFU;sh.uniforms.uCm=VF.vfCam;sh.fragmentShader='uniform float uLf;uniform vec3 uCm;varying vec3 vTW;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>',cards&&GFXON?'{diffuseColor.rgb/=pow(clamp(diffuseColor.a,.3,1.),.55);float la=diffuseColor.a*(1.+min(distance(vTW,uCm)*.012,.7));diffuseColor.a=clamp((la-.5)/max(fwidth(la),.0001)+.5,0.,1.);if(diffuseColor.a<.02)discard;}':'#include <alphatest_fragment>').replace('#include <fog_fragment>',kind==='trunk'?'#include <fog_fragment>':'gl_FragColor.rgb+=diffuseColor.rgb*uLf;\n#include <fog_fragment>').replace('void main() {','void main() {\nfloat cd=distance(vTW,uCm);float dth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(cd<10.&&dth+.004>smoothstep(5.,10.,cd))discard;');};
  return FTM[k]=m;}
function leafDepth(kind){const k='d'+kind;if(FTM[k])return FTM[k];return FTM[k]=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leafTex(kind==='pine'?'pine':''),alphaTest:.5,side:THREE.DoubleSide});}
let FTCARDS=[];
function lodI(k,mt,list,cast){const im=instanced(FTREE[k],mt,list,cast);im.userData.lod=FTREE.L[k];return im;}
function plantFluffy(list,kind){const F=FTREE;const trunkC=kind==='pine'?0x7a5238:0x9c6b4f;
  lodI('trunk',ftMat('trunk',false),list.map(t=>Object.assign({},t,{c:trunkC})));
  if(kind==='pine'){lodI('pcore',ftMat('pine',false),list);const im=lodI('pcards',ftMat('pine',true),list);im.customDepthMaterial=leafDepth('pine');FTCARDS.push(im);
    if(th&&th.snow){const sn=list.map(t=>Object.assign({},t,{y:t.y+.06*t.s,s:t.s*1.02,c:0xffffff}));const s2=lodI('pcards',ftMat('pine',true),sn,false);s2.scale&&0;}}
  else{lodI('core',ftMat('round',false),list);const im=FTCARDS[FTCARDS.push(lodI('cards',ftMat('round',true),list.map(t=>Object.assign({},t,{c:new THREE.Color(t.c).offsetHSL(0,.02,.03).getHex()}))))-1];im.customDepthMaterial=leafDepth('round');}
  contactShadows(list,2.8);for(const t of list)S.push({t:'cyl',x:t.x,z:t.z,r:.5*t.s,top:t.y+60,bottom:t.y-2,tall:true});}
function plantTrees(list,kind,leaf){
  if(!list.length)return;
  if(FTREE){plantFluffy(list,kind);return;}
  instanced(TREEG.trunk,flatMat(0x9c6b4f),list);
  if(kind==='pine'){const m=flatMat(0xffffff);[TREEG.pine,TREEG.pine2,TREEG.pine3].forEach(g=>instanced(g,m,list.map(t=>Object.assign({},t,{c:t.c}))));
    if(th&&th.snow){instanced(TREEG.pine3,m,list.map(t=>Object.assign({},t,{y:t.y+.08*t.s,s:t.s*1.04,c:0xffffff})),false);instanced(TREEG.pine2,m,list.map(t=>({x:t.x,y:t.y+.55*t.s,z:t.z,s:t.s*.7,ry:t.ry,c:0xf4f9ff})),false);}}
  else{const m=GFXON?canopyMat():flatMat(0xffffff);instanced(TREEG.canopy,m,list);instanced(TREEG.canopy2,m,list.map(t=>Object.assign({},t,{c:new THREE.Color(t.c).offsetHSL(0,0,.06).getHex()})));if(TREEG.canopy3)instanced(TREEG.canopy3,m,list.map(t=>Object.assign({},t,{c:new THREE.Color(t.c).offsetHSL(.01,.02,.1).getHex()})));}
  contactShadows(list);
  for(const t of list)S.push({t:'cyl',x:t.x,z:t.z,r:.5*t.s,top:t.y+60,bottom:t.y-2,tall:true});
}

/* building blocks */
function drawPlat(parent,x,z,w,d,top,style){
  if(style==='cloud'){box(x,top-.3,z,w,.45,d,0xffffff,parent);for(let i=0;i<5;i++)sph(x+(i%2?.3:-.3)*w,top-.3,z+(i-2)*d*.2,w*.35,.35,d*.3,0xffffff,parent);box(x,top-.04,z,w*.9,.08,d*.9,0xfff0f8,parent);}
  else if(style==='rock'){put(G.sph,0xb6a9c9,x,top-.45,z,w*.62,.55,d*.62,parent);box(x,top-.06,z,w*.85,.12,d*.85,0xd2c8e0,parent);}
  else if(style==='cookie'){const r=Math.min(w,d)*.62;put(G.cyl,0xd9a05b,x,top-.25,z,r,.5,r,parent);put(G.cyl,0xe8b878,x,top-.01,z,r*.92,.04,r*.92,parent);
    for(let i=0;i<9;i++){const a=i*2.4,q=Math.sqrt((i+.5)/9)*r*.8;sph(x+Math.cos(a)*q,top+.02,z+Math.sin(a)*q,.28,.12,.28,0x5a3220,parent);}}
  else if(style==='block'){const cs=[0xff5a5a,0x5ec8ff,0xffd166,0x7ed957];box(x,top-.6,z,w,1.2,d,cs[Math.floor(Math.abs(x*3+z))%4],parent);for(let i=0;i<4;i++)for(let k=0;k<2;k++)cyl(x-w*.3+i*w*.2,top+.08,z-d*.2+k*d*.4,.32,.18,0xffffff,parent);}
  else{box(x,top-.25,z,w,.5,d,0x9c6b4f,parent);box(x,top-.02,z,w-.2,.06,d-.2,0xc99a6e,parent);}
}
function face(p,x,y,z,s=1,ry=0){const f=new THREE.Group();f.position.set(x,y,z);f.rotation.y=ry;f.scale.setScalar(s);p.add(f);
  for(const sx of [-.28,.28]){sph(sx,0,0,.11,.14,.06,0x2b1b3d,f);sph(sx+.03,.05,.04,.04,.04,.02,0xffffff,f);sph(sx*1.6,-.16,-.02,.1,.06,.03,0xff8fb3,f);}
  const m=new THREE.Mesh(new THREE.TorusGeometry(.12,.03,6,12,Math.PI),mat(0x2b1b3d));m.position.set(0,-.14,0);m.rotation.z=Math.PI;f.add(m);return f;}
const api={
  pier(x1,z1,x2,z2){const len=Math.hypot(x2-x1,z2-z1),ang=Math.atan2(x2-x1,z2-z1),n=Math.ceil(len/1.2);const y=WD.waterY+.6;
    const g=new THREE.Group();g.position.set((x1+x2)/2,y,(z1+z2)/2);g.rotation.y=ang;world.add(g);box(0,0,0,3,.22,len,0xb07945,g);
    for(let i=0;i<n;i++)box(0,.115,-len/2+.6+i*1.2,3,.01,.05,0x7a4f2e,g);for(const sx of [-1.4,1.4])for(let i=0;i<=n;i+=2)cyl(sx,-.7,-len/2+i*1.2,.12,1.6,0x5c3a20,g);castAll(g);
    for(let i=0;i<=n;i++){const t=i/n;S.push({t:'cyl',x:x1+(x2-x1)*t,z:z1+(z2-z1)*t,r:1.6,top:y+.11,bottom:y-.5,one:true});}},
  boat(x,z){const g=new THREE.Group();world.add(g);sph(0,0,0,1.1,.42,2.4,0xffffff,g);sph(0,.15,0,.9,.25,2,0x3a86ff,g);cyl(0,1.5,0,.06,3,0x8d6e63,g);
    const sail=new THREE.Mesh(new THREE.ConeGeometry(1.2,2.4,3),mat(0xffe3ef));sail.scale.set(.05,1,.8);sail.position.set(0,1.7,-.3);g.add(sail);castAll(g);
    flies.push({g,x,z,ph:rng()*6,r:8+rng()*8,swan:true,boat:true});},
  snowman(x,z,ry){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
    sph(0,.8,0,.85,.8,.85,0xffffff,g);sph(0,1.95,0,.6,.58,.6,0xffffff,g);sph(0,2.85,0,.42,.42,.42,0xffffff,g);
    const n=cone(0,2.85,.5,.08,.4,0xff8a3d,g);n.rotation.x=Math.PI/2;for(const sx of [-.14,.14])sph(sx,2.98,.36,.05,.05,.04,0x2b1b3d,g);
    for(let i=0;i<3;i++)sph(0,1.75+i*.2,.58,.05,.05,.04,0x2b1b3d,g);const sc=new THREE.Mesh(new THREE.TorusGeometry(.42,.1,8,16),mat(0xff6fa5));sc.rotation.x=Math.PI/2;sc.position.y=2.45;g.add(sc);
    cyl(0,3.25,0,.32,.08,0x4a2c6b,g);cyl(0,3.5,0,.22,.45,0x4a2c6b,g);castAll(g);S.push({t:'cyl',x,z,r:.9,top:y+3,bottom:y-2,deco:true});},
  igloo(x,z,ry){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
    put(new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),0xf4f9ff,0,0,0,3,2.4,3,g);const d=put(new THREE.CylinderGeometry(1,1,1.6,16,1,false,0,Math.PI),0xe6f0ff,0,0,2.7,.9,1,.9,g);d.rotation.x=Math.PI/2;d.position.y=0;
    box(0,.55,3.4,1.2,1.1,.05,0x6b8fb5,g);castAll(g);S.push({t:'cyl',x,z,r:3.1,top:y+2.4,bottom:y-2,deco:true});},
  palm(x,z,s=1){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rng()*6;world.add(g);let px=0,py=0;
    for(let i=0;i<7;i++){const seg=cyl(px,py+.45*s,0,(.28-.025*i)*s,.95*s,i%2?0xb98a5a:0xa77a4c,g);px+=.12*s*i*.4;py+=.9*s;seg.rotation.z=-.05*i;}
    for(let i=0;i<7;i++){const a=i/7*6.283,l=new THREE.Group();l.position.set(px,py,0);l.rotation.y=a;g.add(l);const f=sph(1.4*s,-.35*s,0,1.5*s,.12*s,.45*s,i%2?0x3fae5a:0x4fc46a,l);f.rotation.z=-.35;}
    for(let i=0;i<3;i++)sph(px+Math.cos(i*2)*.3,py-.4,Math.sin(i*2)*.3,.22,.22,.22,0x8a5a3b,g);castAll(g);S.push({t:'cyl',x,z,r:.5*s,top:60,bottom:y-2,tall:true});},
  umbrella(x,z,c){const y=topAt(x,z);S.push({t:'cyl',x,z,r:1.1,top:y+3,bottom:y-2,deco:true});cyl(x,y+1.3,z,.06,2.6,0xffffff);const u=put(new THREE.ConeGeometry(1.8,.7,12),c,x,y+2.7,z,1,1,1);castAll(u);
    box(x+1.4,y+.12,z,1.1,.12,2,0xffffff);},
  shell(x,z){const y=topAt(x,z);const c=[0xffb3c6,0xfff0d0,0xffd6a5][Math.floor(rng()*3)];const sh=put(new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),c,x,y,z,.3,.18,.3);sh.rotation.y=rng()*6;},
  starfish(x,z){const y=topAt(x,z);const m=put(starGeo,0xff8a5c,x,y+.05,z,.35,.35,.35);m.rotation.x=-Math.PI/2;},
  lighthouse(x,z){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);world.add(g);
    for(let i=0;i<5;i++)put(new THREE.CylinderGeometry(1.6-i*.18,1.75-i*.18,2,20),i%2?0xe63946:0xffffff,0,1+i*2,0,1,1,1,g);
    cyl(0,10.6,0,1,1.2,0xfff3b0,g);cone(0,11.8,0,1.2,1.2,0xe63946,g);glow(g,0,10.6,0,6,0xfff0b8,true,.7);castAll(g);S.push({t:'cyl',x,z,r:1.8,top:y+10,bottom:y-2,deco:true});},
  plat(x,z,w,d,top,style){const gnd=terrainAt(x,z),low=gnd>-1e8&&top-gnd<5.8;style=style||'cloud';
    S.push(low?{t:'box',x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top,bottom:gnd-2}:{t:'box',x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top,bottom:top-.5,one:true});drawPlat(world,x,z,w,d,top,style);
    if(low){const h=top-.4-gnd,r=Math.min(w,d)*(style==='cookie'?.5:.38),c={cookie:0xc98a4b,cloud:0xffffff,rock:0xa999c2,wood:0x8a5a3c,block:0x5ec8ff}[style]||0xffffff;
      if(h>.1){put(G.cyl,c,x,gnd+h/2,z,r,h+.2,r);if(style==='cookie')for(let y=gnd+.6;y<top-.6;y+=.9)put(G.cyl,0xe8b878,x,y,z,r*1.06,.12,r*1.06);}}},
  island(x,z,r,top){S.push({t:'cyl',x,z,r,top,bottom:-30});
    put(G.cyl,th.grass,x,top-.12,z,r,.24,r);put(new THREE.CylinderGeometry(r,r*.85,1,28),th.dirt,x,top-.6,z,1,.8,1);
    const c=cone(x,top-1-r*.6,z,r*.85,r*1.2,th.rock);c.rotation.x=Math.PI;
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2+r;sph(x+Math.cos(a)*r*.9,top-1.2,z+Math.sin(a)*r*.9,1.3,.8,1.3,0xffffff);}},
  gem(x,y,z){const gc=GEMC[gems.length%GEMC.length];const m=th&&th.candy?(()=>{const q=new THREE.Group();q.position.set(x,y,z);world.add(q);const cc=[0xff4f9a,0x5ec8ff,0xffd166,0x7ed957,0xc77dff][gems.length%5];sph(0,0,0,.3,.24,.24,cc,q);
      for(const sx of [-1,1]){const k=cone(sx*.38,0,0,.17,.24,cc,q);k.rotation.z=sx*Math.PI/2;}sph(0,.06,.18,.08,.05,.05,0xffffff,q);return q;})():th&&th.toys?put(G.box,[0xff5a5a,0x5ec8ff,0xffd166,0x7ed957,0xc77dff][gems.length%5],x,y,z,.42,.42,.42):th&&th.hearts?put(heartGeo,[0xff4f9a,0xff8fc8,0xc77dff,0xff6b8a][gems.length%4],x,y,z,.36,.36,.36):put(G.gem,gc,x,y,z,.3,.42,.3);glow(m,0,0,0,4,gc,true,.6);gems.push({m,x,y,z,c:gc,got:false,ph:rng()*6});},
  ring(x,z,r,n){for(let i=0;i<n;i++){const a=i/n*Math.PI*2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;api.gem(px,topAt(px,pz)+1.1,pz);}},
  star(x,y,z,ry=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
    const t=new THREE.Mesh(new THREE.TorusGeometry(1.5,.15,8,30),mat(0xffd166));g.add(t);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const s=new THREE.Mesh(starGeo,mat(0xfff3b0));s.scale.setScalar(.2);s.position.set(Math.cos(a)*1.5,Math.sin(a)*1.5,-.05);g.add(s);}
    glow(g,0,0,0,4,0xffe08a,true,.45);rings.push({g,x,y,z,ry,got:false});},
  spring(x,z){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);world.add(g);
    cyl(0,.1,0,1.5,.2,0xb08cff,g);const coil=cyl(0,.24,0,.55,.24,0xfff0b8,g);const top=new THREE.Group();top.position.y=.36;g.add(top);
    for(let i=0;i<6;i++){const s=cyl(0,i*.012,0,1,.06,RAIN[i],top);s.scale.set(1.6-i*.22,.06,1.6-i*.22);}
    for(let i=0;i<8;i++){const a=i/8*6.283;cyl(Math.cos(a)*1.35,.2,Math.sin(a)*1.35,.07,.3,0xfff0b8,g);}
    S.push({t:'cyl',x,z,r:1.6,top:y+.4,bottom:y,spring:true});springs.push({x,z,y:y+.4,g,coil,top,t:0});castAll(g);},
  rainbow(x1,z1,x2,z2,base,H=3,w=3.4,base2){if(base2===undefined)base2=base;const len=Math.hypot(x2-x1,z2-z1),n=Math.max(6,Math.round(len/.5)),ang=Math.atan2(x2-x1,z2-z1);
    const br={x1,z1,x2,z2,ang,len,w};
    for(let i=0;i<n;i++){const t=(i+.5)/n,xc=x1+(x2-x1)*t,zc=z1+(z2-z1)*t,top=base+(base2-base)*t+H*Math.sin(Math.PI*t)+.05,step=len/n;
      S.push({t:'cyl',x:xc,z:zc,r:w/2,top,bottom:top-.4,one:true,bridge:br});
      const g=new THREE.Group();g.position.set(xc,top-.12,zc);g.rotation.y=ang;world.add(g);
      for(let k=0;k<6;k++)box(-w/2+w/6*(k+.5),0,0,w/6+.01,.24,step+.05,RAIN[k],g);}},
  flowerPatch(x,z,n,rad){const list=[];for(let i=0;i<n;i++){const a=rng()*6.3,r=Math.sqrt(rng())*rad,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;const y=topAt(px,pz);
      if(WD.waterY!==null&&y<=WD.waterY)continue;list.push({x:px,y:y+.32,z:pz,s:.07+rng()*.05,c:[0xff6fa5,0xffe066,0xffffff,0xb08cff,0x8ecae6,0xff9e5e][Math.floor(rng()*6)]});}
    if(list.length){instanced(G.sph,flatMat(0xffffff),list,false);instanced((()=>{const g=new THREE.CylinderGeometry(.18,.18,4.2,4);g.translate(0,-2.1,0);return g;})(),flatMat(0x4caf50),list.map(t=>({x:t.x,y:t.y,z:t.z,s:.07})),false);}},
  rock(x,z,s,c){const y=topAt(x,z);instanced(TREEG.rock,flatMat(c||th.rock),[{x,y:y+.1,z,s,ry:rng()*6}]);S.push({t:'cyl',x,z,r:s*.85,top:y+s*.55,bottom:y-2,deco:true});},
  lantern(x,z){const y=topAt(x,z);S.push({t:'cyl',x,z,r:.35,top:y+3.3,bottom:y-2,deco:true});cyl(x,y+1.4,z,.07,2.8,0x6b4f8f);put(G.sph,basic(0xffe9a8),x,y+2.85,z,.25,.3,.25);cone(x,y+3.2,z,.3,.25,0x6b4f8f);glow(world,x,y+2.85,z,3,0xffd98a);},
  glowflower(x,z){const y=topAt(x,z);cyl(x,y+.35,z,.035,.7,0x2f6b4f);const gc=[0x9ef0ff,0xffb3f0,0xfff3a0][Math.floor(rng()*3)];put(G.sph,basic(gc),x,y+.75,z,.18,.22,.18);glow(world,x,y+.75,z,1.5,gc);},
  fence(pts){for(let i=0;i<pts.length-1;i++){const [x1,z1]=pts[i],[x2,z2]=pts[i+1];const n=Math.max(1,Math.round(Math.hypot(x2-x1,z2-z1)/3));
    for(let k=0;k<=n;k++){const t=k/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;cyl(x,topAt(x,z)+.55,z,.08,1.1,0xffffff);}
    {const m=Math.max(1,Math.round(Math.hypot(x2-x1,z2-z1)/.9));for(let k=0;k<=m;k++){const t=k/m,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t,yy=topAt(x,z);S.push({t:'cyl',x,z,r:.45,top:yy+1.15,bottom:yy-2,deco:true});}}
    const len=Math.hypot(x2-x1,z2-z1),ang=Math.atan2(x2-x1,z2-z1),ym=topAt((x1+x2)/2,(z1+z2)/2);
    for(const hy of [.55,.9]){const b=box((x1+x2)/2,ym+hy,(z1+z2)/2,.06,.08,len,0xffd6e8);b.rotation.y=ang;}}},
  cottage(x,z,rot,wall,roof){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;world.add(g);
    if(ENV_G){g.add(envPart('cottage',{wall,roof}));castAll(g);S.push({t:'cyl',x,z,r:2,top:y+2.4,bottom:y-2,deco:true});return;}
    box(0,1.2,0,3.2,2.4,2.8,wall,g);const r=put(G.cone4,roof,0,3.2,0,2.6,1.6,2.6,g);r.rotation.y=Math.PI/4;box(0,.8,1.41,.8,1.6,.06,0x9c6b4f,g);
    for(const sx of [-1,1])box(sx*1,1.5,1.42,.6,.6,.05,0xa5d8ff,g);box(1,3.5,-.5,.4,1,.4,0xc99a6e,g);
    castAll(g);S.push({t:'cyl',x,z,r:2,top:y+2.4,bottom:y-2,deco:true});},
  swan(x,z){const g=new THREE.Group();world.add(g);sph(0,0,0,.4,.26,.6,0xffffff,g);const n=cyl(0,.42,.42,.07,.7,0xffffff,g);n.rotation.x=-.3;
    sph(0,.78,.54,.13,.13,.16,0xffffff,g);cone(0,.76,.72,.05,.15,0xffa94d,g).rotation.x=Math.PI/2;
    flies.push({g,x,z,ph:rng()*6,r:3+rng()*3,swan:true});},
  butterfly(x,z){const g=new THREE.Group();world.add(g);const c=[0xff6fa5,0xffd166,0x8ecae6,0xc77dff][Math.floor(rng()*4)];
    const wm=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
    const w1=new THREE.Mesh(new THREE.CircleGeometry(.22,10),wm),w2=w1.clone();w1.position.x=-.2;w2.position.x=.2;
    const l=new THREE.Group();l.add(w1);const r=new THREE.Group();r.add(w2);g.add(l);g.add(r);sph(0,0,0,.04,.04,.18,0x4a2c6b,g);
    flies.push({g,x,z,y:topAt(x,z)+1.2,ph:rng()*6,r:2+rng()*3,bf:true,l,r2:r});},
  firefly(x,y,z){const m=put(G.sph,basic(0xfff3a0),x,y,z,.07,.07,.07);glow(m,0,0,0,8,0xfff3a0);flies.push({g:m,x,y,z,ph:rng()*6,r:.8});},
  sweeper(x0,z0,x1,z1,speed=5){const y=topAt((x0+x1)/2,(z0+z1)/2),g=new THREE.Group();world.add(g);const roll=new THREE.Group();g.add(roll);const r=1.15;
    for(const [a,b,c,s] of [[0,0,0,1.1],[.7,-.15,.25,.8],[-.7,-.15,-.1,.8],[0,.3,-.55,.7],[0,-.1,.6,.7]])sph(a,b,c,s,s*.85,s,0xffffff,roll);
    for(const sx of [-.3,.3])sph(sx,.12,1.02,.1,.14,.06,0x4a2c6b,roll);sph(0,-.18,1.04,.14,.06,.05,0xff8fbd,roll);
    const len=Math.hypot(x1-x0,z1-z0)/2;sweepers.push({g,roll,mx:(x0+x1)/2,mz:(z0+z1)/2,dx:(x1-x0)/2/len,dz:(z1-z0)/2/len,amp:len,w:speed/len,ph:rng()*6,y,r,x:(x0+x1)/2,z:(z0+z1)/2,vx:0,vz:0});castAll(g);},
  foal(x,z,body,mane){const rig=makeRig(body,mane,{},.3);const y=topAt(x,z);rig.wrap.position.set(x,y,z);rig.wrap.rotation.y=rng()*6;world.add(rig.wrap);
    const beacon=new THREE.Group();world.add(beacon);beacon.position.set(x,y,z);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.5,.9,30,16,1,true),new THREE.MeshBasicMaterial({color:0xffe6fb,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=15;beacon.add(beam);
    const h=new THREE.Mesh(heartGeo,basic(0xff6fa5));h.scale.setScalar(.35);h.position.y=2.4;beacon.add(h);glow(beacon,0,2.4,0,2.4,0xff9ec7);
    foals.push({rig,x,z,y,found:false,home:false,beacon,heart:h,face:0,ph:rng()*6});},
  castle(x,z,rot=Math.PI){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;world.add(g);
    if(ENV_G){const m=envPart('castle');g.add(m);const st=new THREE.Mesh(starGeo,mat(0xffd166));st.scale.setScalar(.7);st.position.set(0,12.3,-.6);g.add(st);glow(g,0,12.3,-.6,5,0xffe08a);
      const hp=ENV_G.scene.getObjectByName('heartpos');const hrt=new THREE.Mesh(heartGeo,mat(0xff6fa5));hrt.scale.setScalar(.6);hrt.position.set(0,4.3,3.45);g.add(hrt);
      for(const [tx,tz] of [[-4,-3.2],[4,-3.2],[-4,3.2],[4,3.2]])glow(g,tx,11.1,tz,1.2,0xffe08a,true,.6);
      castAll(g);const fx=Math.sin(rot),fz=Math.cos(rot);S.push({t:'cyl',x,z,r:5,top:y+5,bottom:y-3,deco:true});castle={x,z,y,door:{x:x+fx*5.6,z:z+fz*5.6},star:st};return;}
    box(0,2.5,0,8,5,6.5,0xfff4fb,g);for(let i=0;i<9;i++)box(-3.6+i*.9,5.3,3.2,.5,.6,.3,0xfff4fb,g);
    for(const [tx,tz] of [[-4,-3.2],[4,-3.2],[-4,3.2],[4,3.2]]){cyl(tx,3.8,tz,1.25,7.6,0xf3e6ff,g);cone(tx,8.9,tz,1.55,2.8,0xff8fc8,g);
      box(tx,10.6,tz,.06,1.1,.06,0x8d6e63,g);box(tx+.4,10.8,tz,.7,.45,.04,RAIN[(tx>0?2:0)+(tz>0?1:0)],g);}
    cyl(0,6.6,-1,1.7,3.2,0xf3e6ff,g);cone(0,9.4,-1,2.1,3,0xff8fc8,g);const st=new THREE.Mesh(starGeo,mat(0xffd166));st.scale.setScalar(.65);st.position.set(0,11.4,-1);g.add(st);glow(g,0,11.4,-1,5,0xffe08a);
    box(0,1.5,3.27,2.2,3,.12,0xb98ae6,g);const arch=cyl(0,3,3.27,1.1,.12,0xb98ae6,g);arch.rotation.x=Math.PI/2;
    for(const sx of [-2.4,2.4])box(sx,3.2,3.28,.9,1.1,.06,0xa5d8ff,g);
    const hrt=new THREE.Mesh(heartGeo,mat(0xff6fa5));hrt.scale.setScalar(.55);hrt.position.set(0,4.3,3.4);g.add(hrt);castAll(g);
    const fx=Math.sin(rot),fz=Math.cos(rot);
    S.push({t:'cyl',x,z,r:5,top:y+5,bottom:y-3,deco:true});castle={x,z,y,door:{x:x+fx*5.6,z:z+fz*5.6},star:st};},
  arch(x,z,ry,idx){const g=new THREE.Group();g.position.set(x,topAt(x,z),z);g.rotation.y=ry;world.add(g);
    RAIN.forEach((c,i)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(5.2-i*.32,.17,8,40,Math.PI),mat(c));g.add(t);});
    for(const sx of [-1,1])sph(sx*4.4,.2,0,1,.6,1,0xffffff,g);castAll(g);arches.push({g,x,z,ry,idx});},
  bone(x,z,y){if(y===undefined)y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rng()*6;world.add(g);
    put(new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),th.dirt||0x9c6b4f,0,0,0,.75,.22,.6,g);
    const b=new THREE.Group();b.position.set(0,.16,0);b.rotation.set(0,0,.25);g.add(b);const c=cyl(0,0,0,.075,.62,0xfff6e6,b);c.rotation.z=Math.PI/2;
    for(const [sx,sz] of [[-.32,-.07],[-.32,.07],[.32,-.07],[.32,.07]])sph(sx,0,sz,.1,.1,.1,0xfff6e6,b);castAll(g);
    const gl=glow(g,0,.4,0,2.2,0xfff3b0,true,.9);gl.visible=false;bones.push({g,b,x,z,y,got:false,gl,hinted:false});},
  mushroom(x,z,s=1){const y=topAt(x,z);S.push({t:'cyl',x,z,r:.45*s,top:y+.8*s,bottom:y-2,deco:true});const gc=[0x9ef0ff,0xffa3f0,0xc9a3ff,0xfff3a0][Math.floor(rng()*4)];const g=new THREE.Group();g.position.set(x,y,z);world.add(g);
    cyl(0,.3*s,0,.12*s,.6*s,0xf4f0ff,g);put(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),basic(gc),0,.55*s,0,.42*s,.32*s,.42*s,g);
    for(let i=0;i<4;i++){const a=i*1.7;put(G.sph,basic(0xffffff),Math.cos(a)*.24*s,.72*s,Math.sin(a)*.24*s,.06*s,.04*s,.06*s,g);}glow(g,0,.7*s,0,2.4*s,gc,true,.8);},
  stone(x,z){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y+.04,z);world.add(g);const m=new THREE.MeshBasicMaterial({color:0x5a5f9a});
    const st=new THREE.Mesh(starGeo,m);st.scale.setScalar(.38);st.rotation.x=-Math.PI/2;g.add(st);const gl=glow(g,0,.3,0,1.7,0xfff3b0,true,1);gl.visible=false;
    WD.stones.push({x,z,y,m,gl,lit:false});},
  mostic(x1,z1,x2,z2,H=1.8,w=3.6,cols){const C=cols||[0xffe3f3,0xf7c6e6,0xffffff,0xff8fc8,0xff4f9a];const len=Math.hypot(x2-x1,z2-z1),n=Math.max(8,Math.round(len/.5)),ang=Math.atan2(x2-x1,z2-z1),br={x1,z1,x2,z2,ang,len,w};
    const b1=Math.max(0,topAt(x1,z1)),b2=Math.max(0,topAt(x2,z2));
    for(let i=0;i<n;i++){const t=(i+.5)/n,xc=x1+(x2-x1)*t,zc=z1+(z2-z1)*t,top=b1+(b2-b1)*t+H*Math.sin(Math.PI*t)+.05,step=len/n;
      S.push({t:'cyl',x:xc,z:zc,r:w/2,top,bottom:top-.4,one:true,bridge:br});
      const gp=new THREE.Group();gp.position.set(xc,top-.12,zc);gp.rotation.y=ang;world.add(gp);
      box(0,0,0,w,.22,step+.04,i%2?C[0]:C[1],gp);
      for(const sx of [-1,1]){box(sx*(w/2-.08),.85,0,.1,.08,step+.06,C[2],gp);
        if(i%4===0){cyl(sx*(w/2-.08),.45,0,.07,.9,C[2],gp);const h=new THREE.Mesh(heartGeo,mat(i%8?C[3]:C[4]));h.scale.setScalar(.16);h.position.set(sx*(w/2-.08),1.02,0);gp.add(h);}}}
    const mid=[(x1+x2)/2,(z1+z2)/2];glow(world,mid[0],Math.max(b1,b2)+H+1.4,mid[1],3,0xffb3e6,true,.5);},
  heartLamp(x,z){const y=topAt(x,z);S.push({t:'cyl',x,z,r:.35,top:y+3,bottom:y-2,deco:true});cyl(x,y+1.3,z,.06,2.6,0xf3e6ff);const h=new THREE.Mesh(heartGeo,basic(0xff9ed2));h.scale.setScalar(.3);h.position.set(x,y+2.75,z);world.add(h);glow(world,x,y+2.8,z,3,0xff9ed2);WD.spin.push({m:h,s:1.2,ph:rng()*6});},
  floatHeart(x,y,z){const c=[0xff4f9a,0xff8fc8,0xd2a8ff,0xffb3e6][Math.floor(rng()*4)];const h=new THREE.Mesh(heartGeo,basic(c));h.scale.setScalar(.3+rng()*.3);world.add(h);glow(h,0,0,.15,5,c,true,.7);
    flies.push({g:h,x,y,z,ph:rng()*6,r:.6+rng()*.8,spin:true});},
  crystal(x,z,s=1){const y=topAt(x,z);const c=[0x9ef0ff,0xffb3f0,0xd2a8ff][Math.floor(rng()*3)];const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=rng()*6;world.add(gp);
    for(let i=0;i<4;i++){const m=put(G.cone4,basic(c,{transparent:true,opacity:.85}),(i?Math.cos(i*2.1)*.5:0)*s,(i?.6:1)*s,(i?Math.sin(i*2.1)*.5:0)*s,(i?.25:.4)*s,(i?1.2:2)*s,(i?.25:.4)*s,gp);m.rotation.z=i?Math.cos(i*2.1)*.35:0;m.rotation.x=i?Math.sin(i*2.1)*.35:0;}
    glow(gp,0,1*s,0,3.5*s,c,true,.6);S.push({t:'cyl',x,z,r:.7*s,top:y+2*s,bottom:y-2,deco:true});},
  bigRainbowHeart(x,z,ry,R=17){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y-1,z);gp.rotation.y=ry;world.add(gp);for(const sx of [-1,1])S.push({t:'cyl',x:x+Math.cos(ry)*sx*(R-1.5),z:z-Math.sin(ry)*sx*(R-1.5),r:2.2,top:y+1.4,bottom:y-2,deco:true});
    RAIN.forEach((c,i)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(R-i*.7,.38,10,64,Math.PI),basic(c));gp.add(t);});
    for(const sx of [-1,1])for(let k=0;k<4;k++)sph(sx*(R-1.7)+(k-1.5)*.9,.3+k%2*.4,(k%2-.5)*1.2,1.5,1,1.5,0xffffff,gp);
    const hg=new THREE.Group();hg.position.set(0,R+3.2,0);gp.add(hg);const h=new THREE.Mesh(heartGeo,basic(0xff3d8b));h.scale.setScalar(3.4);h.position.z=-.5;hg.add(h);
    const h2=new THREE.Mesh(heartGeo,basic(0xff9ed2));h2.scale.setScalar(2.3);h2.position.set(0,.35,.6);hg.add(h2);glow(hg,0,0,0,22,0xff8fc8,false,.75);
    for(let i=0;i<10;i++){const a=i/10*6.283;const st=new THREE.Mesh(starGeo,basic(0xfff3b0));st.scale.setScalar(.6);st.position.set(Math.cos(a)*5.5,Math.sin(a)*5.5,0);hg.add(st);}
    WD.spin.push({m:hg,s:0,pulse:true,ph:0});castAll(gp);},
  lollipop(x,z,s=1){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=rng()*6;world.add(gp);cyl(0,1.8*s,0,.1*s,3.6*s,0xffffff,gp);
    const cs=[[0xff4f9a,0xffffff],[0x5ec8ff,0xffffff],[0xffd166,0xff6b6b],[0x7ed957,0xffffff],[0xc77dff,0xffb3e6]][Math.floor(rng()*5)];
    const d=new THREE.Group();d.position.y=4.4*s;gp.add(d);put(G.cyl,cs[0],0,0,0,1.25*s,.3*s,1.25*s,d).rotation.x=Math.PI/2;
    for(let k=0;k<4;k++){const t=new THREE.Mesh(new THREE.TorusGeometry(.25+k*.27,.07,6,24),mat(cs[1]));t.scale.setScalar(s);t.position.z=.16*s;d.add(t);const t2=t.clone();t2.position.z=-.16*s;d.add(t2);}
    if(rng()<.4)face(d,0,0,.2*s,s*.9);castAll(gp);S.push({t:'cyl',x,z,r:.4*s,top:y+60,bottom:y-2,tall:true});},
  candyCane(x,z,s=1){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=rng()*6;world.add(gp);
    for(let k=0;k<10;k++)cyl(0,(k+.5)*.35*s,0,.18*s,.36*s,k%2?0xffffff:0xff3b5c,gp);
    for(let k=0;k<8;k++){const a=k/7*Math.PI;const q=sph(.55*s-Math.cos(a)*.55*s,3.5*s+Math.sin(a)*.55*s,0,.19*s,.19*s,.19*s,k%2?0xffffff:0xff3b5c,gp);}castAll(gp);S.push({t:'cyl',x,z,r:.35*s,top:y+60,bottom:y-2,tall:true});},
  cupcake(x,z,ry){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=ry;world.add(gp);const lc=[0x8ecae6,0xffd166,0xc9a3ff,0x9be08a][Math.floor(rng()*4)];
    put(new THREE.CylinderGeometry(2.4,1.9,2.4,16),lc,0,1.2,0,1,1,1,gp);for(let k=0;k<16;k++){const a=k/16*6.283;const b=box(Math.sin(a)*2.17,1.2,Math.cos(a)*2.17,.12,2.4,.3,0xffffff,gp);b.rotation.y=a;b.rotation.x=Math.cos(a)*.18;b.rotation.z=-Math.sin(a)*.18;}
    const fc=[0xffb3d9,0xfff0f8,0xc98a5a][Math.floor(rng()*3)];sph(0,2.9,0,2.7,1.1,2.7,fc,gp);sph(0,3.8,0,1.9,.9,1.9,fc,gp);sph(0,4.5,0,1.1,.7,1.1,fc,gp);sph(0,5.4,0,.45,.45,.45,0xff2d55,gp);
    for(let k=0;k<26;k++){const a=rng()*6.283,e=rng();const b=box(Math.cos(a)*(2.3-e*1.4),3.2+e*1.4,Math.sin(a)*(2.3-e*1.4),.08,.08,.28,RAIN[k%6],gp);b.rotation.set(rng()*3,rng()*3,0);}
    box(0,.8,2.12,1,1.6,.1,0xb07945,gp);face(gp,0,1.9,2.25,1.1);castAll(gp);S.push({t:'cyl',x,z,r:2.6,top:y+3,bottom:y-2,deco:true});},
  donut(x,z,ry,s=1,through=false){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,through?y+.55*s-.1:y+1.65*s,z);gp.rotation.y=ry;world.add(gp);
    put(new THREE.TorusGeometry(1.1*s,.55*s,12,28),0xd9a05b,0,0,0,1,1,1,gp);const ic=[0xff8fc8,0x7a4428,0xfff0f8,0xc9a3ff][Math.floor(rng()*4)];const ir=put(new THREE.TorusGeometry(1.1*s,.5*s,10,28),ic,0,0,.14*s,1,1,.75,gp);
    for(let k=0;k<20;k++){const a=k/20*6.283,q=1.1*s+(rng()-.5)*.5*s;const b=box(Math.cos(a)*q,Math.sin(a)*q,.5*s,.06,.06,.22*s,RAIN[k%6],gp);b.rotation.set(0,0,rng()*3);}
    face(gp,0,1.12*s,.56*s,.8*s);castAll(gp);for(const sx of [-1,1])S.push({t:'cyl',x:x+Math.cos(ry)*1.1*s*sx,z:z-Math.sin(ry)*1.1*s*sx,r:.6*s,top:y+3*s,bottom:y-2,deco:true});if(!through)S.push({t:'cyl',x,z,r:.75*s,top:y+3*s,bottom:y-2,deco:true});},
  iceCream(x,z,s=1){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);world.add(gp);const c=cone(0,1.4*s,0,.9*s,2.8*s,0xe3a95a,gp);c.rotation.x=Math.PI;
    const sc=[0xff9ec7,0xfff0d0,0x7a4428,0x9ef0c8,0xc9a3ff];for(let k=0;k<3;k++)sph(0,(3.1+k*.95)*s,0,(.95-k*.12)*s,(.85-k*.1)*s,(.95-k*.12)*s,sc[Math.floor(rng()*5)],gp);sph(0,5.4*s,0,.25*s,.25*s,.25*s,0xff2d55,gp);
    if(rng()<.5)face(gp,0,3.2*s,.93*s,.9*s);castAll(gp);S.push({t:'cyl',x,z,r:.9*s,top:y+5*s,bottom:y-2,deco:true});},
  gummy(x,z,c){const y=topAt(x,z);const m=basic(c||[0xff4f6e,0x7ed957,0xffd166,0x5ec8ff,0xff9e3d][Math.floor(rng()*5)],{transparent:true,opacity:.85});const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=rng()*6;world.add(gp);
    put(G.sph,m,0,.9,0,.65,.8,.55,gp);put(G.sph,m,0,1.95,0,.5,.45,.45,gp);for(const sx of [-1,1]){put(G.sph,m,sx*.38,2.32,0,.17,.17,.12,gp);put(G.sph,m,sx*.62,1.1,.15,.2,.35,.2,gp);put(G.sph,m,sx*.32,.3,.15,.24,.3,.26,gp);}
    face(gp,0,1.95,.42,.55);flies.push({g:gp,hop:true,y,ph:rng()*6});S.push({t:'cyl',x,z,r:.7,top:y+2.4,bottom:y-2,deco:true});},
  marshmallow(x,z){const gp=new THREE.Group();world.add(gp);const c=[0xffffff,0xffd6e8,0xd6f0ff][Math.floor(rng()*3)];put(G.cyl,c,0,.3,0,.6,.9,.6,gp);face(gp,0,.4,.61,.5);flies.push({g:gp,x,z,ph:rng()*6,r:3+rng()*4,swan:true});},
  ginger(x,z,ry){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=ry;world.add(gp);box(0,1.5,0,4,3,3.4,0xb5763c,gp);
    const r=put(new THREE.CylinderGeometry(0,1,1,4,1),0xff9ec7,0,4,0,3.3,2.2,2.9,gp);r.rotation.y=Math.PI/4;for(let k=0;k<4;k++)box(0,3+k*.01,0,4.1+k*.0,.12,3.5,0xffffff,gp);
    box(0,1,1.72,1,2,.08,0xff4f9a,gp);for(const sx of [-1.3,1.3]){box(sx,1.9,1.72,.8,.8,.08,0xffe9a8,gp);box(sx,1.9,1.75,.85,.08,.04,0xffffff,gp);}
    for(let k=0;k<7;k++)sph(-1.8+k*.6,2.9,1.72,.13,.13,.08,RAIN[k%6],gp);castAll(gp);S.push({t:'cyl',x,z,r:2.6,top:y+3,bottom:y-2,deco:true});},
  toyBlock(x,z,s,c,ry=0){const y=topAt(x,z);const b=box(x,y+s/2,z,s,s,s,c);b.rotation.y=ry;castAll(b);for(const fz of [-1,1]){const st=new THREE.Mesh(starGeo,basic(0xffffff));st.scale.setScalar(s*.25);st.position.set(x+Math.sin(ry)*fz*s*.51,y+s*.5,z+Math.cos(ry)*fz*s*.51);st.rotation.y=ry;world.add(st);}
    S.push({t:'cyl',x,z,r:s*.62,top:y+s,bottom:y-2,deco:true});},
  beachBall(x,z,s=1.2){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y+s,z);world.add(gp);
    [0xff5a5a,0xffffff,0x5ec8ff,0xffffff,0xffd166,0xffffff].forEach((c,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(s,16,12,i*Math.PI/3,Math.PI/3),mat(c));gp.add(m);});
    flies.push({g:gp,ball:true,x,y:y+s,z,ph:rng()*6,s});S.push({t:'cyl',x,z,r:s,top:y+2*s,bottom:y-2,deco:true});},
  duck(x,z){const gp=new THREE.Group();world.add(gp);sph(0,0,0,.55,.42,.7,0xffd93d,gp);sph(0,.62,.35,.38,.36,.36,0xffd93d,gp);const bk=sph(0,.55,.74,.16,.07,.2,0xff8a3d,gp);
    for(const sx of [-.15,.15])sph(sx,.72,.66,.06,.07,.04,0x2b1b3d,gp);sph(0,.25,-.62,.2,.25,.18,0xffd93d,gp);flies.push({g:gp,x,z,ph:rng()*6,r:3+rng()*5,swan:true});},
  teddy(x,z,ry,s=1.6){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=ry;gp.scale.setScalar(s);world.add(gp);const B=0xb07945,L=0xe8c9a0;
    sph(0,.8,0,.75,.8,.65,B,gp);sph(0,.8,.35,.45,.5,.35,L,gp);sph(0,1.95,0,.55,.5,.5,B,gp);sph(0,1.85,.42,.22,.17,.15,L,gp);sph(0,1.92,.56,.07,.06,.05,0x2b1b3d,gp);
    for(const sx of [-1,1]){sph(sx*.42,2.35,0,.19,.19,.12,B,gp);sph(sx*.7,1.1,.2,.22,.42,.22,B,gp);sph(sx*.42,.2,.3,.26,.24,.4,B,gp);sph(sx*.18,2.05,.45,.05,.06,.04,0x2b1b3d,gp);}
    const bw=new THREE.Group();bw.position.set(0,1.5,.5);gp.add(bw);for(const sx of [-1,1])sph(sx*.14,0,0,.16,.1,.06,0xff4f9a,bw);castAll(gp);S.push({t:'cyl',x,z,r:1.1*s,top:y+2.5*s,bottom:y-2,deco:true});},
  top(x,z){const y=topAt(x,z);const gp=new THREE.Group();gp.position.set(x,y,z);world.add(gp);const c=[0xff5a5a,0x5ec8ff,0xc77dff][Math.floor(rng()*3)];
    const a=cone(0,.9,0,1,1.2,c,gp);a.rotation.x=Math.PI;cone(0,1.75,0,1,.5,0xffffff,gp);cyl(0,2.3,0,.08,.7,0xffd166,gp);flies.push({g:gp,spinTop:true,ph:rng()*6});castAll(gp);S.push({t:'cyl',x,z,r:1,top:y+2,bottom:y-2,deco:true});},
  train(cx,cz,R){const y=Math.max(0,topAt(cx+R,cz));const track=new THREE.Mesh(new THREE.TorusGeometry(R,.12,6,80),mat(0x8d6e63));track.rotation.x=Math.PI/2;track.position.set(cx,y+.06,cz);world.add(track);
    const t2=track.clone();t2.geometry=new THREE.TorusGeometry(R+1.1,.12,6,80);world.add(t2);
    const cars=[];const cs=[0xff5a5a,0x5ec8ff,0xffd166,0x7ed957,0xc77dff];for(let k=0;k<5;k++){const gp=new THREE.Group();world.add(gp);
      if(!k){box(0,.9,0,1.5,1.2,2.6,0xff5a5a,gp);box(0,1.9,-.6,1.5,.9,1.2,0x3a86ff,gp);cyl(0,1.9,.8,.28,.9,0x2b1b3d,gp);face(gp,0,1,1.32,.9);}
      else{box(0,.9,0,1.4,1.1,2.3,cs[k],gp);sph(0,1.6,0,.45,.45,.45,[0xffffff,0xff9ec7,0x9ef0ff,0xfff3b0][k%4],gp);}
      for(const sx of [-.8,.8])for(const sz of [-.7,.7]){const w=cyl(sx,.35,sz,.33,.15,0x2b1b3d,gp);w.rotation.z=Math.PI/2;}castAll(gp);cars.push(gp);}
    flies.push({train:true,cars,cx,cz,R:R+.55,y,ph:0});},
  boost(x,z,ry){const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y+.06,z);g.rotation.y=ry;world.add(g);
    for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.ConeGeometry(.9,1,3),basic(RAIN[k*2],{transparent:true,opacity:.9}));c.rotation.x=Math.PI/2;c.scale.set(1,1,.05);c.position.z=-1+k*1;g.add(c);}
    boosts.push({x,z,g});}
};

/* ---------- world definitions ---------- */
const THEMES=[
  {name:'Livada akademije',sky:0xa8dcff,fog:[140,330],grass:0x7fd46a,path:0xf2d8a8,dirt:0xb07c5a,rock:0xb6a9c9,mount:0xc9b8ff,water:0x6cc5f0,plat:'cloud',leaf:[0xffb3d1,0xffc9de,0xffffff],
   msg:'Pronađi 3 mala jednoroga i dojaši do akademije!',spark:0xfff0f8},
  {name:'Dugina dolina',sky:0x9fd5ff,fog:[140,330],grass:0x74cc6e,path:0xf2d8a8,dirt:0xa8775a,rock:0xa38fb8,mount:0xb7c8ff,water:0x5ec0ee,plat:'rock',leaf:[0x8edb7a,0xa6e88f,0xffe066],
   msg:'Prijeđi rijeku preko duginih mostova!',spark:0xfffbe6},
  {name:'Oblačni otoci',sky:0xffd6ec,fog:[110,300],grass:0xb9f0c0,dirt:0xc6a3d8,rock:0xc9b3e6,mount:0xffffff,water:null,plat:'cloud',leaf:[0xffb3d1,0xffffff,0xffe066],
   msg:'Skači s otoka na otok preko duga!',spark:0xffffff},
  {name:'Šuma vila',sky:0x6b5aa6,fog:[70,220],grass:0x5f9e7a,path:0x9a8bc0,dirt:0x6b4f5a,rock:0x8a7aa6,mount:0x4a3f7a,water:0x3a5f9a,plat:'wood',leaf:[0x3f8f6a,0x4aa078,0x9ef0ff],
   msg:'Svjetleće cvijeće i krijesnice!',spark:0xbfe9ff,night:true},
  {name:'Snježna zemlja',sky:0xb9dcff,fog:[120,320],grass:0xeef5ff,path:0xc9dcf0,dirt:0xb8c6d8,rock:0xa9b8cc,mount:0xe6eeff,water:null,plat:'cloud',leaf:[0x2f6b55,0x3b7d63],
   msg:'Snijeg i led! Kliži po zaleđenom jezeru.',spark:0xffffff,snow:true},
  {name:'Sunčana plaža',sky:0x7fd0ff,fog:[140,340],grass:0x86cf68,path:0xf2dfae,dirt:0xd9b77a,rock:0xc9b08a,mount:0x9fc8e8,water:0x2fb4e0,plat:'wood',leaf:[0x3fae5a,0x56c46e],
   msg:'More, pijesak i školjke! Pronađi male jednoroge.',spark:0xfffbe6},
  {name:'Zvjezdana noć',sky:0x2a2468,fog:[80,250],grass:0x2c5460,path:0x6f74b8,dirt:0x3a3050,rock:0x6a6a9a,mount:0x2a2660,water:0x23448a,plat:'cloud',leaf:[0x2f6a78,0x3b7d8a,0x9ef0ff],
   msg:'Rog svijetli u mraku! Upali zvjezdane kamenčiće na stazi.',spark:0xd8d0ff,night:true,dark:true},
  {name:'Svijet Iskrice',sky:0x3a1f78,fog:[90,270],grass:0x7a62c8,path:0xa877c4,dirt:0x4a3070,rock:0x9a86d0,mount:0x4a2a8a,water:0x7a6af0,plat:'cloud',leaf:[0xff9ed2,0xd2a8ff,0x9ef0ff],
   msg:'Svijet Iskrice! Popni se po dugi do velikog srca i skupljaj srca!',spark:0xffd6f5,night:true,dark:true,sparkle:true,hearts:true,special:true},
  {name:'Svijet slatkiša',sky:0xffc9ea,fog:[130,320],grass:0x7fd9a2,path:0xffd59a,dirt:0xc98a5a,rock:0xffc2dc,mount:0xffa8d6,water:0x7a4428,plat:'cookie',leaf:[0xff8fc8,0xffd166,0x9ef0ff],
   msg:'Svijet slatkiša! Čokoladna rijeka, lizalice i krafne. Skupljaj bombone!',spark:0xfff0f8,candy:true,special:true},
  {name:'Svijet igračaka',sky:0x9ed8ff,fog:[140,330],grass:0x8fd86e,path:0xffe9b8,dirt:0xb07c5a,rock:0xb6a9c9,mount:0xa8c8ff,water:0x5ec0ee,plat:'block',leaf:[0x6fd06a,0x8fe07a,0xffe066],
   msg:'Svijet igračaka! Kocke, lopte, patkice i vlakić. Pronađi male jednoroge!',spark:0xfffbe6,toys:true,special:true}
];
const FOALC=[[0xffc2dc,[0xff6fa5,0xffffff]],[0xc4e6ff,[0x3a86ff,0x8ecae6]],[0xffe7a6,[0xffc93c,0xff9ec7]],[0xdcc8ff,[0x9d4edd,0xffffff]],[0xc8f2dd,[0x7ed957,0xffe066]]];

/* terrain worlds: height function + content */
function makeTerrainWorld(def){
  const path=smoothPath(def.path,!!def.loop,6);WD.path=path;WD.loop=!!def.loop;
  const R=def.R,cx=def.cx||0,cz=def.cz||0;
  WD.H=(x,z)=>{let h=def.base+(fbm(x*def.f,z*def.f)-.5)*2*def.amp;
    const dp=polyDist(x,z,path,!!def.loop);h=def.base+(h-def.base)*(.18+.82*ss(3,12,dp));
    for(const f of def.flats||[]){const d=Math.hypot(x-f[0],z-f[1]);const w=1-ss(f[2]*.6,f[2],d);h=h+(f[3]-h)*w;}
    if(def.river){const d=polyDist(x,z,def.river,false);h=h+(-1.6-h)*(1-ss(3,7,d));}
    if(def.extraH)h=def.extraH(x,z,h);
    const r=Math.hypot(x-cx,z-cz);if(r>R-14)h+=Math.min(9,Math.pow(r-(R-14),2)*.04)+Math.max(0,r-R-6)*.25;
    return h;};
  WD.R=R;WD.cx=cx;WD.cz=cz;
  const size=2*R+60,seg=LOWQ?150:200;
  const g=new THREE.PlaneGeometry(size,size,seg,seg);g.rotateX(-Math.PI/2);g.translate(cx,0,cz);
  const lay=new Float32Array(g.attributes.position.count*3);const p=g.attributes.position,cols=new Float32Array(p.count*3),c=new THREE.Color(),G1=new THREE.Color(th.grass).multiplyScalar(GFXON&&!th.snow?.87:1),G2=new THREE.Color(th.grass).offsetHSL(.03,.04,.07).multiplyScalar(GFXON&&!th.snow?.89:1),PC=new THREE.Color(th.path),SA=new THREE.Color(0xf3e3b5),RK=new THREE.Color(th.rock);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=WD.H(x,z);p.setY(i,h);
    c.copy(G1).lerp(G2,vnoise(x*.08,z*.08));const dp=polyDist(x,z,path,!!def.loop);if(th.path&&dp<2.6)c.lerp(PC,1-ss(1.8,2.6,dp));if(th.path&&!th.sea)lay[i*3]=1-ss(1.2,3.1,dp);if(WD.waterY!==null){lay[i*3+1]=Math.max(0,1-ss(WD.waterY+.1,WD.waterY+.75,h));lay[i*3+2]=Math.max(0,1-ss(WD.waterY+.02,WD.waterY+.24,h));}
    if(WD.waterY!==null&&h<WD.waterY+.35)c.lerp(SA,1-ss(WD.waterY-.2,WD.waterY+.35,h));
    if(def.paint)def.paint(x,z,h,c);
    const r=Math.hypot(x-cx,z-cz);if(r>R-4)c.lerp(G2,ss(R-4,R+8,r)*.6);
    cols[i*3]=c.r;cols[i*3+1]=c.g;cols[i*3+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(cols,3));if(def.paint&&th.path)for(let i=0;i<p.count;i++){const dr=Math.abs(cols[i*3]-SA.r)+Math.abs(cols[i*3+1]-SA.g)+Math.abs(cols[i*3+2]-SA.b);if(dr<.28)lay[i*3+1]=Math.max(lay[i*3+1],1-dr/.28*.5);}g.setAttribute('lay',new THREE.BufferAttribute(lay,3));g.computeVertexNormals();
  const tm=new THREE.MeshLambertMaterial({vertexColors:true});if(GFXON){const dt=detailTex();dt.repeat.set(size/7,size/7);tm.map=dt;}const mesh=new THREE.Mesh(g,terrainMat(tm,size));mesh.receiveShadow=true;mesh.layers.enable(2);world.add(mesh);REF.mesh=null;REF.pts=null;
  if(WD.waterY!==null){const wm=waterPlane(th.water,WD.waterY,cx,cz,size);world.add(wm);if(!th.candy)refSetup(wm,WD.waterY);}
}
function pathPoint(t){const P=WD.path,n=P.length-1;const f=Math.max(0,Math.min(.9999,t))*n,i=Math.floor(f),k=f-i;const a=P[i],b=P[Math.min(n,i+1)];return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,Math.atan2(b[0]-a[0],b[1]-a[1])];}
function freeSpot(minPath,tries=200){for(let i=0;i<tries;i++){const a=rng()*6.3,r=Math.sqrt(rng())*(WD.R-20),x=WD.cx+Math.cos(a)*r,z=WD.cz+Math.sin(a)*r;
    if(polyDist(x,z,WD.path,WD.loop)<minPath)continue;if(WD.waterY!==null&&WD.H(x,z)<WD.waterY+.2)continue;if(WD.noTree&&WD.noTree(x,z))continue;if(S.some(s=>(s.tall||s.deco)&&inside(s,x,z,2.5)))continue;
    if(castle&&Math.hypot(x-castle.x,z-castle.z)<10)continue;if(Math.hypot(x-start.x,z-start.z)<14)continue;return [x,z];}return null;}
function scatterTrees(n,kind,minPath=5){const list=[];for(let i=0;i<n;i++){const s=freeSpot(minPath,40);if(!s)continue;const y=WD.H(s[0],s[1]);
  list.push({x:s[0],y:y-.1,z:s[1],s:.8+rng()*.7,ry:rng()*6,c:th.leaf[Math.floor(rng()*2)]});S.push({t:'cyl',x:s[0],z:s[1],r:1.2,top:-999,bottom:-999,tall:true,tmp:true});}
  S=S.filter(s=>!s.tmp);plantTrees(list,kind);}
function gemsAlongPath(n){for(let i=0;i<n;i++){const t=.03+i/n*.92,p=pathPoint(t),side=(i%6<3?1:-1)*(i%3===1?1.8:0);
  const x=p[0]+Math.cos(p[2])*side,z=p[1]-Math.sin(p[2])*side;api.gem(x,topAt(x,z)+1.1,z);}}
function fillGems(target){let n=0;while(gems.length<target&&n<4000){n++;const s=freeSpot(6,5);if(!s)continue;
  const k=Math.min(5,target-gems.length);if(k>=4&&rng()<.7){api.ring(s[0],s[1],1.8,k);}else{api.gem(s[0],topAt(s[0],s[1])+1.1,s[1]);}}
  while(gems.length>target){const it=gems.pop();world.remove(it.m);}}
function placeBones(n=5){let tries=0;while(bones.length<n&&tries<600){tries++;let x,z,y;
    if(WD.H){const sp=freeSpot(9,30);if(!sp)continue;[x,z]=sp;y=topAt(x,z);if(Math.hypot(x-start.x,z-start.z)<25)continue;}
    else{const I=WD.isl[1+Math.floor(rng()*(WD.isl.length-1))];const a=rng()*6.3,d=(.35+rng()*.4)*I[2];x=I[0]+Math.cos(a)*d;z=I[1]+Math.sin(a)*d;y=I[3];if(WD.links.some(l=>segDist(x,z,l[0],l[1],l[2],l[3])<3))continue;}
    if(bones.some(b=>Math.hypot(b.x-x,b.z-z)<(WD.H?32:14)))continue;if(castle&&Math.hypot(x-castle.x,z-castle.z)<9)continue;api.bone(x,z,y);}}
function placeFoals(){for(let i=0;i<3;i++){const s=freeSpot(16)||freeSpot(8);if(!s)continue;const fc=FOALC[(i+levelIdx)%FOALC.length];api.foal(s[0],s[1],fc[0],fc[1]);}}

const LEVELS=[
  ()=>{ // Livada akademije
    WD.waterY=-.6;
    const def={R:128,base:0,amp:2.4,f:.035,path:[[0,-70],[-8,-48],[10,-25],[-6,0],[12,24],[-4,48],[2,66]],
      flats:[[0,-70,10,0],[2,72,14,0],[-38,10,13,-2.2],[40,-30,9,-2.2]]};
    makeTerrainWorld(def);start={x:0,z:-70,face:0};
    api.castle(2,74,Math.PI);
    api.spring(-60,-40);api.plat(-66,-34,8,8,6.5);api.ring(-66,-34,2,6);api.star(-63,9,-37,.8);api.spring(64,30);api.plat(70,36,8,8,6.5);api.ring(70,36,2,6);
    for(const [x,z] of [[-70,40],[70,-60],[-50,-80],[56,74]])api.ring(x,z,2.4,6);
    api.rainbow(-26,10,-50,10,0,3.2);
    api.spring(22,-8);api.plat(30,-8,8,8,6.5);api.ring(30,-8,2,6);api.star(26,8.2,-8,Math.PI/2);
    api.spring(-22,40);api.plat(-30,46,8,8,6.5);api.ring(-30,46,2,6);
    api.plat(-14,-30,5,5,1.6);api.plat(-19,-24,5,5,2.8);api.plat(-24,-18,5,5,4);api.ring(-24,-18,1.4,4);api.star(-21,5.8,-21,.8);
    gemsAlongPath(34);
    for(const t of [.18,.42,.66])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.3,.55,.8]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4+t*3);}
    api.fence([[-30,-62],[-18,-56],[-12,-44]]);api.fence([[18,-60],[24,-46],[20,-34]]);
    for(const [x,z,r] of [[-30,-40,0],[28,40,2],[45,10,4]])api.cottage(x,z,r,[0xfff1d6,0xfde8e0,0xffe9f3][Math.floor(rng()*3)],0xff8fc8);
    for(let i=0;i<4;i++)api.swan(-38+Math.cos(i)*4,10+Math.sin(i)*4);api.swan(40,-30);
    scatterTrees(LOWQ?110:190,'round',6);
    for(let i=0;i<24;i++){const s=freeSpot(5,20);if(s)api.flowerPatch(s[0],s[1],LOWQ?40:70,5);}
    for(let i=0;i<10;i++){const s=freeSpot(5,20);if(s)api.rock(s[0],s[1],.8+rng()*1.2);}
    for(let i=0;i<40;i++){const s=freeSpot(3,20);if(s)api.butterfly(s[0],s[1]);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Dugina dolina
    WD.waterY=-.6;
    const river=smoothPath([[-110,-20],[-60,-8],[-20,-24],[20,-6],[60,-26],[110,-10]],false,6);
    const def={R:128,base:0,amp:3,f:.03,path:[[0,-72],[12,-52],[-4,-38],[-10,-16],[8,10],[-12,34],[4,56],[0,70]],river,
      flats:[[0,-72,10,0],[0,74,14,0],[44,40,12,-2]]};
    makeTerrainWorld(def);start={x:0,z:-72,face:0};
    api.castle(0,76,Math.PI);
    api.spring(-64,20);api.plat(-70,26,8,8,6.5,'rock');api.ring(-70,26,2,6);api.spring(66,-60);api.plat(72,-54,8,8,6.5,'rock');api.ring(72,-54,2,6);
    for(const [x,z] of [[-72,-70],[70,50],[-60,80]])api.ring(x,z,2.4,6);
    api.rainbow(-8,-30,-11,-6,0,3.4);
    api.rainbow(44,-36,52,-10,0,3.4);api.star(48,5.2,-23,.3);
    api.plat(-38,-24,2.8,2.8,.4,'rock');api.plat(-38,-19,2.8,2.8,.8,'rock');api.plat(-38,-14,2.8,2.8,.4,'rock');
    api.spring(20,30);api.plat(26,36,8,8,6.5,'cloud');api.ring(26,36,2,6);api.star(23,9.5,33,.8);
    api.spring(-30,48);api.plat(-36,54,8,8,6.5,'cloud');api.ring(-36,54,2,6);
    gemsAlongPath(34);
    for(const t of [.15,.5,.78])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.25,.62,.88]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.5+t*3);}
    for(let i=0;i<6;i++){const p=river[Math.floor(rng()*river.length)];api.swan(p[0],p[1]);}
    for(const [x,z,r] of [[30,-50,1],[-34,20,3],[46,40,4.5]])api.cottage(x,z,r,0xfff1d6,0xff8a5c);
    scatterTrees(LOWQ?100:170,'round',6);scatterTrees(LOWQ?30:55,'pine',8);
    for(let i=0;i<24;i++){const s=freeSpot(5,20);if(s)api.flowerPatch(s[0],s[1],LOWQ?40:70,5);}
    for(let i=0;i<10;i++){const s=freeSpot(5,20);if(s)api.rock(s[0],s[1],.8+rng()*1.2);}
    for(let i=0;i<40;i++){const s=freeSpot(3,20);if(s)api.butterfly(s[0],s[1]);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Oblačni otoci
    WD.waterY=null;WD.H=null;WD.R=135;WD.cx=0;WD.cz=0;
    const isl=[[0,-60,10,0],[22,-42,7,1],[-18,-32,8,.5],[4,-14,9,1.5],[30,-6,7,2.5],[-28,0,8,1],[-6,18,10,2],[24,26,8,3],[-26,34,7,2.5],[4,48,9,3.5],[-14,66,8,4],[16,70,7,4.5],[0,90,13,4],[-44,-14,8,.5],[50,12,8,3],[-42,70,8,4.5]];
    WD.path=smoothPath([[0,-60],[4,-14],[-6,18],[4,48],[0,90]],false,6);WD.loop=false;
    WD.isl=isl;for(const [x,z,r,t] of isl)api.island(x,z,r,t);
    WD.links=[];const link=(a,b)=>{const A=isl[a],B=isl[b];WD.links.push([A[0],A[1],B[0],B[1]]);const dx=B[0]-A[0],dz=B[1]-A[1],d=Math.hypot(dx,dz);const ux=dx/d,uz=dz/d;
      api.rainbow(A[0]+ux*(A[2]-1.6),A[1]+uz*(A[2]-1.6),B[0]-ux*(B[2]-1.6),B[1]-uz*(B[2]-1.6),A[3],1.8+d*.03,4.8,B[3]);};
    [[0,1],[0,2],[1,4],[2,3],[2,5],[3,6],[4,7],[5,8],[6,9],[7,9],[8,10],[9,11],[10,12],[11,12],[2,13],[5,13],[4,14],[7,14],[8,15],[10,15]].forEach(l=>link(...l));
    start={x:0,z:-60,face:0};api.castle(0,94,Math.PI);
    api.spring(-6,18);api.plat(-6,26,8,8,8,'cloud');api.ring(-6,26,2,6);api.star(-6,11,22,0);
    api.spring(24,26);api.plat(30,32,7,7,8,'cloud');api.ring(30,32,1.5,5);
    for(const [x,z,r,t] of isl){if(r>=8)api.ring(x,z,r*.55,6);}
    for(const [x,z,r,t] of isl){for(let k=0;k<Math.floor(r/4)+2;k++){const a=rng()*6.3,d=(.4+rng()*.4)*r;const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(WD.links.some(l=>segDist(px,pz,l[0],l[1],l[2],l[3])<3.5)||Math.hypot(px,pz+60)<5)continue;
      const tl=[{x:px,y:t-.1,z:pz,s:.7+rng()*.4,ry:rng()*6,c:th.leaf[Math.floor(rng()*2)]}];plantTrees(tl,'round');}
      api.flowerPatch(x,z,LOWQ?25:45,r*.8);}
    for(const k of [6,9]){const I=isl[k];api.sweeper(I[0]-I[2]+3,I[1]-2,I[0]+I[2]-3,I[1]-2,3);}
    for(const [x,z,r,t] of isl.slice(1,11))if(rng()<.5)api.star(x,t+2.6,z,rng()*3);
    for(let i=0;i<16;i++){const I=isl[Math.floor(rng()*isl.length)];api.butterfly(I[0]+(rng()-.5)*I[2],I[1]+(rng()-.5)*I[2]);}
    const fi=[3,8,11];fi.forEach((k,i)=>{const I=isl[k];const fc=FOALC[(i+2)%FOALC.length];api.foal(I[0]+I[2]*.4,I[1],fc[0],fc[1]);});
    let n=0;while(gems.length<100&&n<3000){n++;const I=isl[Math.floor(rng()*isl.length)],a=rng()*6.3,d=Math.sqrt(rng())*(I[2]-1.2),x=I[0]+Math.cos(a)*d,z=I[1]+Math.sin(a)*d;
      if(gems.some(g=>Math.hypot(g.x-x,g.z-z)<1.8))continue;if(castle&&Math.hypot(x-castle.x,z-castle.z)<7)continue;api.gem(x,I[3]+1.1,z);}
  },
  ()=>{ // Šuma vila
    WD.waterY=-.6;
    const def={R:122,base:0,amp:2.2,f:.04,path:[[0,-66],[-12,-44],[6,-22],[-8,2],[10,26],[-6,48],[0,64]],flats:[[0,-66,10,0],[0,70,14,0],[30,-10,9,-2],[-34,30,8,-2]]};
    makeTerrainWorld(def);start={x:0,z:-66,face:0};api.castle(0,72,Math.PI);
    for(let i=0;i<20;i++){const p=pathPoint(i/20),nx=Math.cos(p[2]),nz=-Math.sin(p[2]),sd=i%2?1:-1;api.lantern(p[0]+nx*3.4*sd,p[1]+nz*3.4*sd);}
    api.spring(14,-34);api.plat(20,-28,8,8,6.5,'wood');api.ring(20,-28,2,6);api.star(17,9.5,-31,.8);
    api.spring(-22,18);api.plat(-28,24,8,8,6.5,'wood');api.ring(-28,24,2,6);
    gemsAlongPath(34);
    for(const t of [.2,.45,.75])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.3,.6,.85]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.5+t*3);}
    scatterTrees(LOWQ?140:250,'pine',5);scatterTrees(LOWQ?30:50,'round',6);
    for(let i=0;i<85;i++){const s=freeSpot(3,20);if(s)api.glowflower(s[0],s[1]);}
    for(let i=0;i<110;i++){const s=freeSpot(1,10);if(s)api.firefly(s[0],topAt(s[0],s[1])+1+rng()*4,s[1]);}
    for(let i=0;i<10;i++){const s=freeSpot(5,20);if(s)api.rock(s[0],s[1],.8+rng()*1.2);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Snježna zemlja
    WD.waterY=null;
    const lake=[20,0,30];
    const def={R:128,base:0,amp:3.2,f:.03,path:[[0,-96],[-14,-70],[6,-46],[-12,-18],[-30,10],[-14,40],[8,66],[0,92]],flats:[[0,-96,10,0],[0,98,14,0],[lake[0],lake[1],lake[2],-.2]],
      paint:(x,z,h,c)=>{const d=Math.hypot(x-lake[0],z-lake[1]);if(d<lake[2]-3)c.lerp(new THREE.Color(0xbfe4ff),1-ss(lake[2]-9,lake[2]-3,d));}};
    makeTerrainWorld(def);start={x:0,z:-96,face:0};api.castle(0,100,Math.PI);
    WD.ice=lake;
    for(let i=0;i<6;i++){const a=i/6*6.283;api.snowman(lake[0]+Math.cos(a)*(lake[2]+3),lake[1]+Math.sin(a)*(lake[2]+3),-a-Math.PI/2);}
    for(const [x,z,r] of [[-50,-40,1],[-60,30,2.2],[60,-60,4],[50,64,3.6]])api.igloo(x,z,r);
    for(const [x,z] of [[-40,-70],[44,-34],[-56,60],[60,80],[-70,-10]])api.snowman(x,z,rng()*6);
    api.spring(-34,-40);api.plat(-40,-34,8,8,6.5,'cloud');api.ring(-40,-34,2,6);api.star(-37,9,-37,.8);
    api.spring(40,40);api.plat(46,46,8,8,6.5,'cloud');api.ring(46,46,2,6);
    api.ring(lake[0],lake[1],8,10);api.ring(lake[0],lake[1],16,14);for(const a of [0,2.1,4.2])api.star(lake[0]+Math.cos(a)*12,2.6,lake[1]+Math.sin(a)*12,a);
    gemsAlongPath(30);
    for(const t of [.2,.5,.8]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.5+t*3);}
    scatterTrees(LOWQ?130:230,'pine',6);
    for(let i=0;i<12;i++){const s=freeSpot(5,20);if(s)api.rock(s[0],s[1],.8+rng()*1.2,0xc9d6e6);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Sunčana plaža
    WD.waterY=-.6;
    const shore=x=>18+Math.sin(x*.05)*6;
    const def={R:128,base:.2,amp:1.8,f:.03,path:[-96,-70,-40,-14,14,40,70,96].map((z,i)=>[shore(z)-15+(i%2?3:-3),z]),flats:[[shore(-96)-18,-96,10,.2],[shore(100)-16,100,14,.2]],
      extraH:(x,z,h)=>{const d=x-shore(z);return h-ss(-6,30,d)*5.5;},
      paint:(x,z,h,c)=>{const d=x-shore(z);c.lerp(new THREE.Color(0xf6e2b0),ss(-26,-12,d));}};
    makeTerrainWorld(def);WD.noTree=(x,z)=>x>shore(z)-26;start={x:WD.path[0][0],z:-96,face:0};api.castle(shore(104)-16,104,Math.PI);
    api.lighthouse(60,-30);
    for(let i=0;i<34;i++){const z=-110+i*6.5,x=shore(z)-8-rng()*12;if(polyDist(x,z,WD.path,false)>6)api.palm(x,z,.9+rng()*.4);}
    for(let i=0;i<10;i++){const z=-80+i*18,x=shore(z)-5-rng()*3;if(polyDist(x,z,WD.path,false)>4)api.umbrella(x,z,[0xff6fa5,0xffd166,0x4cc9f0,0xc77dff][i%4]);}
    for(let i=0;i<80;i++){const z=-115+rng()*230,x=shore(z)-2-rng()*14;if(rng()<.6)api.shell(x,z);else api.starfish(x,z);}
    for(const [x,z] of [[20,-60],[30,10],[24,60]]){api.pier(x-6,z,x+18,z);}
    api.plat(46,-60,6,6,1,'wood');api.plat(52,-54,6,6,2.2,'wood');api.ring(52,-54,2,5);api.star(40,2,10,Math.PI/2);api.star(44,2,60,Math.PI/2);
    for(let i=0;i<4;i++)api.boat(45+rng()*30,-80+rng()*160);
    for(let i=0;i<6;i++)api.swan(30+rng()*20,-90+rng()*180);
    api.spring(-80,-20);api.plat(-86,-14,8,8,6.5,'wood');api.ring(-86,-14,2,6);api.star(-83,9,-17,.8);
    gemsAlongPath(30);
    for(let i=0;i<18;i++){const z=-100+i*11,x=shore(z)-4;api.gem(x,topAt(x,z)+1.1,z);}
    for(const t of [.25,.55,.85]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.5+t*3);}
    scatterTrees(LOWQ?70:120,'round',6);
    for(let i=0;i<20;i++){const s=freeSpot(5,20);if(s&&s[0]<shore(s[1])-20)api.flowerPatch(s[0],s[1],LOWQ?40:60,5);}
    for(let i=0;i<30;i++){const s=freeSpot(3,20);if(s)api.butterfly(s[0],s[1]);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Zvjezdana noć
    WD.waterY=-.6;WD.stones=[];
    const def={R:126,base:0,amp:2.6,f:.035,path:[[0,-92],[-16,-66],[4,-40],[18,-14],[0,12],[-20,38],[-6,64],[0,90]],
      flats:[[0,-92,10,0],[0,96,14,0],[40,30,15,-2.2],[-44,-30,10,-2.2]]};
    makeTerrainWorld(def);start={x:0,z:-92,face:0};api.castle(0,98,Math.PI);
    for(let i=0;i<46;i++){const p=pathPoint(.02+i/46*.94);api.stone(p[0],p[1]);}
    api.spring(-30,-56);api.plat(-36,-50,8,8,6.5);api.ring(-36,-50,2,6);api.star(-33,9,-53,.8);
    api.spring(34,-40);api.plat(40,-34,8,8,6.5);api.ring(40,-34,2,6);
    api.spring(-40,60);api.plat(-46,66,8,8,6.5);api.ring(-46,66,2,6);api.star(-43,9,63,.8);
    for(const [x,z] of [[-70,10],[70,-70],[60,74],[-60,-84]])api.ring(x,z,2.4,6);
    api.ring(40,30,6,10);for(let i=0;i<5;i++)api.swan(40+Math.cos(i)*7,30+Math.sin(i)*7);
    gemsAlongPath(30);
    for(const t of [.2,.48,.76])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.3,.58,.86]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.5+t*3);}
    scatterTrees(LOWQ?80:140,'round',6);scatterTrees(LOWQ?60:100,'pine',6);
    for(let i=0;i<(LOWQ?50:80);i++){const s=freeSpot(3,20);if(s)api.mushroom(s[0],s[1],.8+rng()*1.4);}
    for(let i=0;i<40;i++){const s=freeSpot(3,20);if(s)api.glowflower(s[0],s[1]);}
    for(let i=0;i<(LOWQ?100:160);i++){const s=freeSpot(1,10);if(s)api.firefly(s[0],topAt(s[0],s[1])+1+rng()*5,s[1]);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Svijet Iskrice
    WD.waterY=-.6;WD.stones=[];WD.spin=[];
    const river=smoothPath([[-130,-26],[-70,-16],[-20,-30],[30,-18],[80,-30],[130,-22]],false,6);
    const def={R:126,base:0,amp:2.4,f:.035,river,path:[[0,-92],[-14,-68],[6,-46],[-2,-22],[-16,4],[2,30],[-8,58],[0,90]],
      flats:[[0,-92,10,0],[0,96,14,0],[42,40,15,-2.2],[-40,58,8,0]],
      paint:(x,z,h,c)=>{const v=vnoise(x*.05+3,z*.05);if(v>.72)c.lerp(new THREE.Color(0xff9ed8),(v-.72)*1.6);}};
    makeTerrainWorld(def);start={x:0,z:-92,face:0};api.castle(0,98,Math.PI);
    // little bridges where the path crosses the river, plus two more along it
    {let inW=false,ws=0;for(let t=0;t<=1;t+=.002){const p=pathPoint(t);const w=WD.H(p[0],p[1])<WD.waterY+.3;if(w&&!inW){inW=true;ws=t;}
      if(!w&&inW){inW=false;const a=pathPoint(Math.max(0,ws-.012)),b=pathPoint(Math.min(1,t+.012));api.mostic(a[0],a[1],b[0],b[1]);}}}
    for(const x of [-62,54]){let bz=0,bd=1e9;for(const q of river)if(Math.abs(q[0]-x)<bd){bd=Math.abs(q[0]-x);bz=q[1];}api.mostic(x,bz-9,x,bz+9);}
    // the big rainbow with the big heart, over the path
    {const p=pathPoint(.62);api.bigRainbowHeart(p[0],p[1],p[2]);}
    // a rainbow to climb up to the heart cloud
    {const top=12;api.rainbow(-22,40,-38,58,topAt(-22,40),3,3.6,top);api.plat(-40,62,11,11,top,'cloud');api.ring(-40,62,3.2,8);api.star(-40,top+3.2,62,.8);
      const hg=new THREE.Group();hg.position.set(-40,top+6.5,66);world.add(hg);const h=new THREE.Mesh(heartGeo,basic(0xff4f9a));h.scale.setScalar(2);hg.add(h);glow(hg,0,0,.2,12,0xff8fc8,true,.7);WD.spin.push({m:hg,s:.8,ph:0});}
    api.spring(30,-56);api.plat(36,-50,8,8,6.5);api.ring(36,-50,2,6);api.star(33,9,-53,.8);
    api.spring(-36,-50);api.plat(-42,-44,8,8,6.5);api.ring(-42,-44,2,6);
    for(const [x,z] of [[-72,0],[70,-72],[64,72],[-66,-84]])api.ring(x,z,2.4,6);
    api.ring(42,40,7,10);for(let i=0;i<6;i++)api.swan(42+Math.cos(i)*8,40+Math.sin(i)*8);
    for(let i=0;i<40;i++){const p=pathPoint(.02+i/40*.94);api.stone(p[0],p[1]);}
    for(let i=0;i<16;i++){const p=pathPoint(.04+i/16*.9),nx=Math.cos(p[2]),nz=-Math.sin(p[2]),sd=i%2?1:-1;api.heartLamp(p[0]+nx*3.6*sd,p[1]+nz*3.6*sd);}
    gemsAlongPath(30);
    for(const t of [.22,.45,.8])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.32,.7,.9]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.2+t*3);}
    scatterTrees(LOWQ?110:190,'round',6);
    for(let i=0;i<(LOWQ?14:24);i++){const s=freeSpot(6,20);if(s)api.crystal(s[0],s[1],.8+rng()*1);}
    for(let i=0;i<(LOWQ?40:70);i++){const s=freeSpot(3,20);if(s)api.mushroom(s[0],s[1],.8+rng()*1.3);}
    for(let i=0;i<50;i++){const s=freeSpot(3,20);if(s)api.glowflower(s[0],s[1]);}
    for(let i=0;i<20;i++){const s=freeSpot(5,20);if(s)api.flowerPatch(s[0],s[1],LOWQ?30:50,4);}
    for(let i=0;i<(LOWQ?45:80);i++){const s=freeSpot(2,10);if(s)api.floatHeart(s[0],topAt(s[0],s[1])+5.2+rng()*5,s[1]);}
    for(let i=0;i<(LOWQ?70:120);i++){const s=freeSpot(1,10);if(s)api.firefly(s[0],topAt(s[0],s[1])+1+rng()*5,s[1]);}
    for(let i=0;i<20;i++){const s=freeSpot(3,20);if(s)api.butterfly(s[0],s[1]);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Svijet slatkiša
    WD.waterY=-.6;
    const river=smoothPath([[-130,10],[-70,22],[-20,6],[30,20],[80,4],[130,14]],false,6);
    const def={R:126,base:0,amp:2.2,f:.035,river,path:[[0,-92],[14,-66],[-6,-40],[10,-14],[-8,12],[8,38],[-6,64],[0,90]],
      flats:[[0,-92,10,0],[0,96,14,0],[-50,-40,12,0],[46,-50,12,0]],
      paint:(x,z,h,c)=>{const v=vnoise(x*.04+7,z*.04);if(v>.68)c.lerp(new THREE.Color(0xffc2e0),(v-.68)*2);}};
    makeTerrainWorld(def);start={x:0,z:-92,face:0};api.castle(0,98,Math.PI);
    {let inW=false,ws=0;for(let t=0;t<=1;t+=.002){const p=pathPoint(t);const w=WD.H(p[0],p[1])<WD.waterY+.3;if(w&&!inW){inW=true;ws=t;}
      if(!w&&inW){inW=false;const a=pathPoint(Math.max(0,ws-.012)),b=pathPoint(Math.min(1,t+.012));api.mostic(a[0],a[1],b[0],b[1],1.8,3.6,[0xf2c27a,0xe3a95a,0xffffff,0xff3b5c,0xff8fc8]);}}}
    for(const x of [-64,58]){let bz=0,bd=1e9;for(const q of river)if(Math.abs(q[0]-x)<bd){bd=Math.abs(q[0]-x);bz=q[1];}api.mostic(x,bz-9,x,bz+9,1.8,3.6,[0xf2c27a,0xe3a95a,0xffffff,0xff3b5c,0xff8fc8]);}
    for(let i=0;i<10;i++){const p=river[Math.floor(rng()*river.length)];if(Math.abs(p[0])<115)api.marshmallow(p[0],p[1]);}
    for(const t of [.2,.5,.78]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.donut(p[0]+nx*7,p[1]+nz*7,p[2]+Math.PI/2,1.4);}
    {const p=pathPoint(.35);api.donut(p[0],p[1],p[2],3.6,true);}
    for(let i=0;i<22;i++){const p=pathPoint(.03+i/22*.92),nx=Math.cos(p[2]),nz=-Math.sin(p[2]),sd=i%2?1:-1;api.candyCane(p[0]+nx*4*sd,p[1]+nz*4*sd,.7);}
    for(const [x,z,r] of [[-50,-40,.8],[46,-50,-.6],[-36,50,2],[52,58,3.6],[-70,-74,.4]])api.cupcake(x,z,r);
    api.ginger(-30,-6,1.2);api.ginger(36,-20,-1.4);
    api.spring(24,-36);api.plat(30,-30,8,8,6.5,'cookie');api.ring(30,-30,2,6);api.star(27,9.5,-33,.8);
    api.spring(-24,30);api.plat(-30,36,8,8,6.5,'cookie');api.ring(-30,36,2,6);
    api.plat(-14,-62,5,5,1.6,'cookie');api.plat(-19,-56,5,5,2.8,'cookie');api.plat(-24,-50,5,5,4,'cookie');api.ring(-24,-50,1.4,4);
    for(const [x,z] of [[-72,40],[72,-70],[66,76],[-80,-10]])api.ring(x,z,2.4,6);
    gemsAlongPath(32);
    for(const t of [.15,.45,.7])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.28,.6,.88]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.3+t*3);}
    for(let i=0;i<(LOWQ?55:90);i++){const s=freeSpot(6,20);if(s)api.lollipop(s[0],s[1],.7+rng()*.7);}
    for(let i=0;i<(LOWQ?18:30);i++){const s=freeSpot(6,20);if(s)api.candyCane(s[0],s[1],.9+rng()*.6);}
    for(let i=0;i<(LOWQ?14:22);i++){const s=freeSpot(6,20);if(s)api.iceCream(s[0],s[1],.8+rng()*.6);}
    for(let i=0;i<(LOWQ?10:16);i++){const s=freeSpot(5,20);if(s)api.gummy(s[0],s[1]);}
    scatterTrees(LOWQ?40:70,'round',7);
    for(let i=0;i<24;i++){const s=freeSpot(5,20);if(s)api.flowerPatch(s[0],s[1],LOWQ?40:70,5);}
    for(let i=0;i<30;i++){const s=freeSpot(3,20);if(s)api.butterfly(s[0],s[1]);}
    placeFoals();fillGems(100);
  },
  ()=>{ // Svijet igračaka
    WD.waterY=-1.3;
    const def={R:126,base:0,amp:2,f:.035,path:[[0,-92],[-16,-64],[6,-38],[-10,-12],[12,14],[-6,40],[8,66],[0,90]],
      flats:[[0,-92,10,0],[0,96,14,0],[44,-6,15,-2.2],[-48,20,24,0],[-40,-60,12,0]]};
    makeTerrainWorld(def);start={x:0,z:-92,face:0};api.castle(0,98,Math.PI);
    WD.noTree=(x,z)=>Math.hypot(x+48,z-20)<23;api.train(-48,20,17);
    for(let i=0;i<8;i++)api.duck(44+Math.cos(i)*8,-6+Math.sin(i)*8);api.ring(44,-6,7,10);
    const BC=[0xff5a5a,0x5ec8ff,0xffd166,0x7ed957,0xc77dff,0xff9e3d];
    // block towers to climb
    for(const [x,z] of [[-40,-60],[34,40]]){for(let k=0;k<4;k++){const h=1.5+k*1.6;api.plat(x+k*2.2,z+k*2.2,4,4,h,'block');}api.ring(x+6.6,z+6.6,1.4,4);api.star(x+6.6,9.6,z+6.6,.8);}
    api.spring(20,-60);api.plat(26,-54,8,8,6.5,'block');api.ring(26,-54,2,6);
    api.spring(-24,60);api.plat(-30,66,8,8,6.5,'block');api.ring(-30,66,2,6);api.star(-27,9.5,63,.8);
    for(let i=0;i<14;i++){const p=pathPoint(.04+i/14*.9),nx=Math.cos(p[2]),nz=-Math.sin(p[2]),sd=i%2?1:-1;api.toyBlock(p[0]+nx*5*sd,p[1]+nz*5*sd,1.6,BC[i%6],p[2]);}
    for(let i=0;i<(LOWQ?20:34);i++){const s=freeSpot(6,20);if(!s)continue;const c=BC[i%6];api.toyBlock(s[0],s[1],2+rng()*1.5,c,rng()*3);}
    for(let i=0;i<(LOWQ?10:16);i++){const s=freeSpot(6,20);if(s)api.beachBall(s[0],s[1],1+rng()*.8);}
    for(let i=0;i<(LOWQ?6:9);i++){const s=freeSpot(8,20);if(s)api.teddy(s[0],s[1],rng()*6,1.4+rng()*.6);}
    for(let i=0;i<(LOWQ?8:12);i++){const s=freeSpot(6,20);if(s)api.top(s[0],s[1]);}
    api.rainbow(-12,-24,-12,0,0,3.6,3.6);
    gemsAlongPath(32);
    for(const t of [.2,.5,.78])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
    for(const t of [.3,.62,.86]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4.5+t*3);}
    scatterTrees(LOWQ?60:100,'round',7);
    for(let i=0;i<20;i++){const s=freeSpot(5,20);if(s)api.flowerPatch(s[0],s[1],LOWQ?40:60,5);}
    for(let i=0;i<30;i++){const s=freeSpot(3,20);if(s)api.butterfly(s[0],s[1]);}
    placeFoals();fillGems(100);
  }
];

/* race tracks (an option from the stable) */
const RACES=[
  {name:'Livadska utrka',theme:0,pts:[[0,-108],[22,-92],[40,-66],[24,-40],[-8,-30],[-38,-14],[-50,14],[-30,40],[6,48],[38,58],[46,86],[18,104],[0,112]],
   river:[[-140,0],[-80,-8],[-40,4],[0,-6],[50,10],[140,0]],theme2:'meadow'},
  {name:'Dugina utrka',theme:1,pts:[[0,-108],[-26,-90],[-44,-60],[-20,-36],[18,-34],[46,-14],[40,16],[8,26],[-30,30],[-48,58],[-22,84],[16,92],[0,112]],
   river:[[-140,-48],[-60,-52],[0,-44],[60,-54],[140,-46]],river2:[[-140,64],[-60,70],[0,62],[60,72],[140,66]]},
  {name:'Šumska utrka',theme:3,pts:[[0,-108],[30,-96],[48,-70],[30,-44],[0,-46],[-30,-30],[-46,0],[-24,22],[12,14],[42,30],[44,62],[16,82],[-10,96],[0,112]],
   river:[[-140,40],[-70,46],[0,38],[70,48],[140,42]]},
  {name:'Kružna livada (2 kruga)',theme:0,laps:2,pts:[[0,-70],[40,-60],[66,-28],[62,14],[40,48],[4,62],[-36,54],[-62,24],[-66,-18],[-40,-56]],
   river:[[-140,-10],[-80,-4],[0,-12],[80,-2],[140,-8]]},
  {name:'Snježna utrka',theme:4,pts:[[0,-108],[-30,-92],[-46,-62],[-18,-40],[22,-44],[48,-20],[30,10],[-10,8],[-42,30],[-30,62],[8,70],[40,88],[0,112]]},
  {name:'Slatki krug (2 kruga)',theme:8,laps:2,pts:[[0,-80],[50,-70],[72,-30],[44,0],[72,36],[46,70],[0,80],[-46,70],[-72,36],[-44,0],[-72,-30],[-50,-70]]},
  {name:'Utrka uz more',theme:5,pts:[[0,-108],[26,-86],[18,-56],[-14,-40],[-34,-10],[-20,22],[14,30],[34,58],[14,86],[0,112]],
   river:[[-140,-70],[-70,-74],[0,-66],[70,-76],[140,-68]]},
  {name:'Zvjezdani krug (2 kruga)',theme:6,laps:2,pts:[[0,-75],[55,-55],[75,0],[55,55],[0,75],[-55,55],[-75,0],[-55,-55]],
   river:[[-140,10],[-70,4],[0,14],[70,6],[140,12]]}
];
const raceOpen=i=>i===0||i>=3||save.maxWorld>=i*1+(i===2?1:0);
const RIVALS=[{n:'Munja',body:0xc4e6ff,mane:[0x3a86ff,0xcfd8e3],skill:.9,lane:-3.2},{n:'Ljubica',body:0xdcc8ff,mane:[0x9d4edd,0xc77dff],skill:.95,lane:1},{n:'Zlatica',body:0xffe7a6,mane:[0xffc93c,0xff9ec7],skill:.99,lane:-1.1}];
function buildRace(ri){
  const R=RACES[ri];WD.waterY=-.6;
  const rivs=[R.river,R.river2].filter(Boolean).map(r=>smoothPath(r,false,6));
  const LAPS=R.laps||1;const def={R:132,base:0,amp:3.2,f:.028,path:R.pts,loop:LAPS>1,flats:LAPS>1?[[R.pts[0][0],R.pts[0][1],12,0],[0,116,16,0]]:[[0,-108,12,0],[0,116,16,0]]};
  if(rivs.length){def.river=rivs[0];}
  makeTerrainWorld(def);
  if(LAPS>1){const lp=WD.path;let full=[];for(let k=0;k<LAPS;k++)full=full.concat(lp);full.push(lp[0]);WD.path=full;WD.loop=false;}
  WD.laps=LAPS;
  if(rivs[1]){const H0=WD.H;WD.H=(x,z)=>{const h=H0(x,z);const d=polyDist(x,z,rivs[1],false);return h+(-1.6-h)*(1-ss(3,7,d));};
    // rebuild terrain mesh heights for the second river
    world.children.forEach(m=>{if(m.isMesh&&m.geometry.type==='PlaneGeometry'&&m.material.vertexColors){const p=m.geometry.attributes.position,c=m.geometry.attributes.color;
      for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=WD.H(x,z);p.setY(i,h);if(h<WD.waterY+.35){const k=1-ss(WD.waterY-.2,WD.waterY+.35,h);c.setXYZ(i,c.getX(i)+(0.95-c.getX(i))*k,c.getY(i)+(0.89-c.getY(i))*k,c.getZ(i)+(0.71-c.getZ(i))*k);}}
      p.needsUpdate=true;c.needsUpdate=true;m.geometry.computeVertexNormals();}});}
  const P=WD.path,L=[0];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
  WD.trackLen=L[L.length-1];WD.cum=L;
  const at=s=>{s=Math.max(0,Math.min(WD.trackLen-.01,s));let i=0;while(i<P.length-2&&L[i+1]<s)i++;const a=P[i],b=P[i+1],seg=L[i+1]-L[i],k=seg?(s-L[i])/seg:0;
    return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,ry:Math.atan2(b[0]-a[0],b[1]-a[1])};};
  WD.at=at;const TL=WD.trackLen;const LL=TL/LAPS;WD.lapLen=LL;
  // rainbow bridges where the track crosses water
  WD.bridges=[];let inW=false,ws=0;
  for(let s=0;s<=LL;s+=1){const p=at(s);const w=WD.H(p.x,p.z)<WD.waterY+.15;
    if(w&&!inW){inW=true;ws=s;}if(!w&&inW){inW=false;const a=at(Math.max(0,ws-4)),b=at(Math.min(TL,s+4));api.rainbow(a.x,a.z,b.x,b.z,0,2.6,7);WD.bridges.push([ws-4,s+4]);}}
  // gates: the last one is the finish line
  if(LAPS>1){const nG=5;for(let i=1;i<=nG;i++){const sg=i===nG?LL-8:LL*i/(nG+.4);const p=at(sg);api.arch(p.x,p.z,p.ry,i-1);arches[arches.length-1].s=sg;}
    const first=arches.slice();for(let k=1;k<LAPS;k++)first.forEach(a=>arches.push(Object.assign({},a,{s:a.s+LL*k,dup:true})));WD.gpl=first.length;}
  else{const nG=7;for(let i=1;i<=nG;i++){const sg=i===nG?TL-8:TL*i/(nG+.6);const p=at(sg);api.arch(p.x,p.z,p.ry,i-1);arches[arches.length-1].s=sg;}}
  const fin=arches[arches.length-1];fin.g.scale.setScalar(1.25);
  {const p=at(TL-8);const bnr=new THREE.Group();bnr.position.set(p.x,topAt(p.x,p.z)+7.2,p.z);bnr.rotation.y=p.ry;world.add(bnr);
    for(let k=0;k<12;k++)box(-3.3+k*.6,0,0,.6,1,.12,k%2?0xffffff:0x4a2c6b,bnr);for(let k=0;k<12;k++)box(-3.3+k*.6,-1,0,.6,1,.12,k%2?0x4a2c6b:0xffffff,bnr);}
  // boosts, hurdles, crossing clouds, gems along the way
  const occupied=s=>WD.bridges.some(b=>s>b[0]-6&&s<b[1]+6)||arches.some(a=>Math.abs(a.s-s)<8);
  WD.hurdles=[];
  const feat=[];for(let s=30;s<LL-30;s+=LL/(LAPS>1?12:18))feat.push(s);
  feat.forEach((s,i)=>{if(occupied(s))return;const p=at(s),nx=Math.cos(p.ry),nz=-Math.sin(p.ry);
    const kind=['boost','hurdle','cloud','boost','hurdle','gems'][i%6];
    if(kind==='boost')api.boost(p.x,p.z,p.ry);
    else if(kind==='hurdle'){const y=topAt(p.x,p.z);WD.hurdles.push(s);
      for(let k=-4;k<=4;k++){const x=p.x+nx*k*1,z=p.z+nz*k*1;const yy=topAt(x,z);S.push({t:'cyl',x,z,r:.55,top:yy+1,bottom:yy-1});
        sph(x,yy+.55,z,.6,.55,.6,0x5fbf6a);sph(x,yy+.95,z,.13,.13,.13,[0xff6fa5,0xffe066,0xffffff][(k+4)%3]);}}
    else if(kind==='cloud')api.sweeper(p.x-nx*8,p.z-nz*8,p.x+nx*8,p.z+nz*8,4.5);
    else for(let k=0;k<6;k++){const q=at(s+k*1.6),x=q.x+Math.cos(q.ry)*Math.sin(k)*1.5,z=q.z-Math.sin(q.ry)*Math.sin(k)*1.5;api.gem(x,topAt(x,z)+1.2,z);}});
  for(let s=20;s<LL-20;s+=9){const p=at(s),x=p.x+Math.cos(p.ry)*(s%18<9?2:-2),z=p.z-Math.sin(p.ry)*(s%18<9?2:-2);if(!gems.some(g=>Math.hypot(g.x-x,g.z-z)<4))api.gem(x,topAt(x,z)+1.2,z);}
  WD.s0=LAPS>1?16:0;const s0=at(WD.s0);start={x:s0.x,z:s0.z,face:s0.ry};
  api.castle(0,124,Math.PI);
  // track edges and scenery
  const NIGHT=!!THEMES[R.theme].night,PINE=R.theme===3||R.theme===4;
  for(let s=4;s<LL;s+=6){const p=at(s),nx=Math.cos(p.ry),nz=-Math.sin(p.ry);if(WD.bridges.some(b=>s>b[0]&&s<b[1]))continue;for(const sd of [-1,1]){
    const x=p.x+nx*9*sd,z=p.z+nz*9*sd;if(NIGHT){if(s%12<6)api.lantern(x,z);}else if(R.theme===8){if(s%18<6)api.lollipop(x,z,.6);}else if(R.theme===4){if(s%18<6)api.snowman&&s%36<6?api.snowman(x,z,p.ry):0;}else if(s%12<6)api.flowerPatch(x,z,8,1);}}
  raceFence(LL);
  scatterTrees(LOWQ?90:150,PINE?'pine':'round',13);
  if(PINE)scatterTrees(LOWQ?20:30,R.theme===4?'pine':'round',9);else scatterTrees(LOWQ?15:25,'pine',9);
  if(R.theme===8)for(let i=0;i<(LOWQ?30:50);i++){const q=freeSpot(6,20);if(q)api.lollipop(q[0],q[1],.7+rng()*.6);}
  if(!NIGHT&&R.theme!==4)for(let i=0;i<16;i++){const s=freeSpot(7,20);if(s)api.flowerPatch(s[0],s[1],LOWQ?40:60,5);}
  else for(let i=0;i<60;i++){const s=freeSpot(3,10);if(s)api.firefly(s[0],topAt(s[0],s[1])+1+rng()*4,s[1]);}
  for(let i=0;i<24;i++){const s=freeSpot(4,20);if(s)api.butterfly(s[0],s[1]);}
  for(let i=0;i<6;i++){const s=freeSpot(12,30);if(s)api.cottage(s[0],s[1],rng()*6,0xfff1d6,0xff8fc8);}
  for(const rv of rivs)for(let i=0;i<4;i++){const p=rv[Math.floor(rng()*rv.length)];if(Math.abs(p[0])<110)api.swan(p[0],p[1]);}
  // cheering unicorns at the start and at the finish
  const cheer=(s,n)=>{const p=at(s);for(let i=0;i<n;i++){const nx=Math.cos(p.ry),nz=-Math.sin(p.ry),sd=i%2?1:-1,x=p.x+nx*(9+(i>>1)*2.5)*sd+Math.sin(p.ry)*((i>>1)-1)*3,z=p.z+nz*(9+(i>>1)*2.5)*sd+Math.cos(p.ry)*((i>>1)-1)*3;
    const fc=FOALC[i%FOALC.length];const rg=makeRig(fc[0],fc[1],{},.3);rg.wrap.position.set(x,topAt(x,z),z);rg.wrap.rotation.y=Math.atan2(p.x-x,p.z-z);world.add(rg.wrap);flies.push({rig:rg,spect:true});}};
  cheer(WD.s0+2,4);if(LAPS<2)cheer(TL-10,6);
}

function gardenDeco(){if(!glamOn()||!WD.H||!th||th.snow||th.sea||levelIdx===2)return;const r=mulberry(700+levelIdx*13);
  const bodies=[],balls=[],cyp=[];const nB=PERF<1?18:LOWQ?30:46;
  const FL=th.night?[0x7a8cff,0xc08cff,0xff8fd0]:[0x6f8cff,0x8fa8ff,0xff8fc8,0xd99cff,0xffb3d9,0xffffff];
  for(let i=0;i<nB;i++){const s=freeSpot(4.5,30);if(!s)continue;const y=topAt(s[0],s[1]),k=.9+r()*.7;bodies.push([s[0],y+.7*k,s[1],1.5*k,1.05*k,1.4*k,new THREE.Color(th.night?0x2f5a44:0x3f8a48).offsetHSL((r()-.5)*.03,0,(r()-.5)*.06)]);
    const fc=FL[Math.floor(r()*FL.length)];for(let j=0;j<12;j++){const a=j/12*Math.PI*2*2.3+r(),e=.1+r()*.95;balls.push([s[0]+Math.cos(a)*Math.cos(e)*1.3*k,y+.7*k+Math.sin(e)*1.0*k,s[1]+Math.sin(a)*Math.cos(e)*1.25*k,.5*k,new THREE.Color(fc).offsetHSL(0,0,(r()-.5)*.08)]);}}
  const nC=PERF<1?6:12;for(let i=0;i<nC;i++){const s=freeSpot(6,30);if(!s)continue;const y=topAt(s[0],s[1]),h=4+r()*3;cyp.push([s[0],y+h*.5,s[1],h]);}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),V=new THREE.Vector3(),Sv=new THREE.Vector3();const wm=()=>{const m=new THREE.MeshToonMaterial({color:0xffffff,gradientMap:TOON});if(GFXON)m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n#if defined(USE_FOG)&&!defined(NOVF)\nfloat cd=distance(vFW,vfCam),dth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(cd<9.5&&dth+.004>smoothstep(5.,9.5,cd))discard;\n#endif');};return m;};
  if(bodies.length){const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),wm(),bodies.length);bodies.forEach((b,i)=>{m4.compose(V.set(b[0],b[1],b[2]),q.identity(),Sv.set(b[3],b[4],b[5]));im.setMatrixAt(i,m4);im.setColorAt(i,b[6]);});im.castShadow=true;im.receiveShadow=true;world.add(im);}
  if(balls.length){const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),wm(),balls.length);balls.forEach((b,i)=>{m4.compose(V.set(b[0],b[1],b[2]),q.setFromEuler(new THREE.Euler(i,i*2,0)),Sv.setScalar(b[3]));im.setMatrixAt(i,m4);im.setColorAt(i,b[4]);});world.add(im);}
  if(cyp.length){const im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,12),wm(),cyp.length);const c=new THREE.Color(0x2f6b3a);cyp.forEach((b,i)=>{m4.compose(V.set(b[0],b[1],b[2]),q.identity(),Sv.set(1.1,b[3]*.55,1.1));im.setMatrixAt(i,m4);im.setColorAt(i,c);});im.castShadow=true;world.add(im);}}
function scenery(){
  fxTune(th.night?(th.sparkle?.3:th.dark?.5:.4):th.snow||levelIdx===2?.07:.16,th.night?(th.sparkle?.985:th.dark?.93:.955):.965,th.night?.35:.4);
  const sd=skyDome(th.sky);world.add(sd.mesh);scene.background=sd.horizon;scene.fog=new THREE.Fog(levelIdx===2?new THREE.Color(0xffe3f1):sd.horizon,th.fog[0],th.fog[1]);if(todNow()==='jutro'){scene.fog.near=th.fog[0]*.55;scene.fog.far=th.fog[1]*.8;scene.fog.color.set(0xfde8e4);}else if(todNow()==='zalazak')scene.fog.color.set(0xf7b9a6);
  rimL.intensity=GFXON?(th.night?.18:.26):0;hemi.intensity=th.sparkle?.62:th.dark?.3:th.night?.64:.62;sun.intensity=th.sparkle?.45:th.dark?.3:th.night?.4:.68;sun.color.setHex(th.sparkle?0xffc8f0:th.dark?0xb8c4ff:th.night?0xffffff:0xfff3dc);WD.shoot=null;
  {const td=todNow();const sp=SUNSPOT().normalize();if(td==='dan')SUNOFF.set(30,60,-22);else SUNOFF.copy(sp).multiplyScalar(70);
    hemi.color.setHex(0xffffff);hemi.groundColor.setHex(0xb48ad8);
    if(th.snow&&td==='dan'){hemi.intensity=.58;sun.intensity=.62;hemi.groundColor.setHex(0x8f9ad8);}
    if(td==='zalazak'){sun.color.setHex(0xffa66b);sun.intensity=.85;hemi.intensity=.55;hemi.color.setHex(0xffd2c0);hemi.groundColor.setHex(0x7a5aa8);rimL.color.setHex(0xff9ec8);rimL.intensity=.45;}
    else if(td==='jutro'){sun.color.setHex(0xffe2c4);sun.intensity=.92;hemi.intensity=.8;hemi.color.setHex(0xfff0ea);hemi.groundColor.setHex(0xa898d8);}
}
  if(levelIdx===2){const c=put(new THREE.PlaneGeometry(900,900),basic(0xffffff,{fog:true}),0,-14,40,1,1,1);c.rotation.x=-Math.PI/2;
    const r=mulberry(5);for(let i=0;i<50;i++)sph(-120+r()*240,-12,-80+r()*240,5+r()*6,1.8+r()*1.5,5+r()*6,0xffffff);}
  const r=mulberry(9);
  for(let i=0;i<22;i++){const a=i/22*Math.PI*2,d=250+r()*40,h=26+r()*30;const m=put(G.cone,th.mount,Math.cos(a)*d,h/2-8,(WD.cz||0)+Math.sin(a)*d,45+r()*25,h,45+r()*25);m.material=basic(th.mount,{fog:false});if(!th.night&&!th.sea)put(G.cone,basic(0xffffff,{fog:false}),Math.cos(a)*d,h-8-h*.12,(WD.cz||0)+Math.sin(a)*d,(45)*.3,h*.25,45*.3);}
  if(GFXON&&levelIdx!==2&&WD.H){const hm=new THREE.MeshLambertMaterial({color:new THREE.Color(th.grass).offsetHSL(.01,-.05,th.night?-.05:-.08)});const hm2=new THREE.MeshLambertMaterial({color:new THREE.Color(th.grass).offsetHSL(.02,-.08,th.night?-.02:-.02)});
    for(let i=0;i<34;i++){const a=i/34*Math.PI*2+r()*.1,d=(WD.R||128)+38+r()*40,s=24+r()*22;put(G.sph,i%2?hm:hm2,(WD.cx||0)+Math.cos(a)*d,-4-r()*4,(WD.cz||0)+Math.sin(a)*d,s*1.6,s*.45,s);}}
  const cm=basic(0xffffff,{fog:false});
  if(!th.night&&!th.sea)for(let i=0;i<14;i++){const a=r()*Math.PI*2,d=130+r()*90,x=Math.cos(a)*d,z=Math.sin(a)*d,y=50+r()*20;
    {const cc=th.candy?[0xffc2e0,0xd6e8ff,0xfff0f8][i%3]:0xffffff;if(GFXON){if(!WD.clouds){WD.clouds=new THREE.Group();world.add(WD.clouds);}const cg=new THREE.Group();cg.position.set(x,y,z);cg.lookAt(0,y,0);WD.clouds.add(cg);const m=new THREE.MeshToonMaterial({color:cc,gradientMap:TOON,emissive:new THREE.Color(cc).multiplyScalar(.55),fog:false});
      for(const [ox,oy,oz,s] of [[0,1.5,0,8],[7,0,1,6.5],[-7,-.2,1,6.2],[3.5,3.6,-1,5.5],[-3.5,3,0,5.2],[11,-1.5,0,4.2],[-11,-1.6,0,4]])put(G.sph,m,ox,oy,oz,s,s*.72,s*.75,cg);}
    else for(const [ox,oy,s] of [[0,0,8],[7,2,6],[-7,.5,6]])put(G.sph,th.candy?basic(cc,{fog:false}):cm,x+ox,y+oy,z,s,s*.55,s*.8);}}
  if(th.night){const NS=th.sparkle?1500:th.dark?700:200,sp=new Float32Array(NS*3);for(let i=0;i<NS;i++){const a=r()*Math.PI*2,e=.08+r()*1.4,d=420;sp[i*3]=Math.cos(a)*Math.cos(e)*d;sp[i*3+1]=Math.sin(e)*d;sp[i*3+2]=Math.sin(a)*Math.cos(e)*d;}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const stars=new THREE.Points(sg,new THREE.PointsMaterial({map:glowTex,color:0xffffff,size:th.dark?16:11,sizeAttenuation:true,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));stars.frustumCulled=false;world.add(stars);
    if(th.dark){put(G.sph,basic(0xfff8dc,{fog:false}),-40,110,320,15,15,15);glow(world,-40,110,318,120,0xc8c0ff,false,.7);
      const sps=[];for(let i=0;i<8;i++){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:i?0xd8e4ff:0xffffff,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));q.visible=false;world.add(q);sps.push(q);}WD.shoot={sps,t:-2};}
    if(!th.dark){put(G.sph,basic(0xfff6d0,{fog:false}),-90,140,300,14,14,14);glow(world,-90,140,299,90,0xd8d0ff,false,.7);}
    if(th.sparkle){const N2=600,p2=new Float32Array(N2*3);for(let i=0;i<N2;i++){const a=r()*Math.PI*2,e=.05+r()*1.3,d=400;p2[i*3]=Math.cos(a)*Math.cos(e)*d;p2[i*3+1]=Math.sin(e)*d;p2[i*3+2]=Math.sin(a)*Math.cos(e)*d;}
      const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(p2,3));const s2=new THREE.Points(g2,new THREE.PointsMaterial({map:glowTex,color:0xffa8e0,size:20,sizeAttenuation:true,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));s2.frustumCulled=false;world.add(s2);
      const rb=new THREE.Group();rb.position.set(-40,-8,-330);world.add(rb);RAIN.forEach((c,i)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(110-i*4,2.6,6,48,Math.PI),basic(c,{fog:false,transparent:true,opacity:.55}));rb.add(t);});
      for(let i=0;i<14;i++){const a=r()*6.283,d=200+r()*80;const h=new THREE.Mesh(heartGeo,basic(0xff8fc8,{fog:false,transparent:true,opacity:.6}));h.scale.setScalar(4+r()*5);h.position.set(Math.cos(a)*d,60+r()*90,Math.sin(a)*d);h.lookAt(0,h.position.y,0);world.add(h);}}}
  else if(!th.sea){const sp=SUNSPOT(),td=todNow();put(G.sph,basic(td==='zalazak'?0xffa060:td==='jutro'?0xfff0c8:0xffe066,{fog:false}),sp.x,sp.y,sp.z,td==='dan'?13:17,td==='dan'?13:17,td==='dan'?13:17);glow(world,sp.x,sp.y-1,sp.z-1,td==='dan'?90:150,td==='zalazak'?0xffb070:0xfff2b0,false);
    const rb=new THREE.Group();rb.position.set(60,-8,330);world.add(rb);RAIN.forEach((c,i)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(100-i*4,2.2,6,48,Math.PI),basic(c,{fog:false,transparent:true,opacity:.5}));rb.add(t);});}
  if(th.sea)seaScenery();
  xScene();
}

/* ---------- little animals: bunnies, birds, ducks ---------- */
function makeBunny(c){const g=new THREE.Group(),b=new THREE.Group();g.add(b);sph(0,.32,0,.3,.26,.36,c,b);sph(0,.58,.28,.2,.19,.2,c,b);
  for(const sx of [-1,1]){const e=sph(sx*.08,.88,.24,.055,.2,.04,c,b);e.rotation.z=sx*.18;sph(sx*.08,.88,.27,.03,.14,.02,0xffb3c6,b);sph(sx*.09,.62,.45,.035,.04,.02,0x2b1b3d,b);sph(sx*.14,.52,.4,.04,.025,.02,0xffb3c6,b);}
  sph(0,.56,.47,.03,.025,.025,0xff8fab,b);sph(0,.38,-.36,.1,.1,.1,0xffffff,b);for(const sx of [-1,1])sph(sx*.14,.08,.12,.07,.06,.12,c,b);castAll(g);addOutline(g);return {g,b};}
function makeBird(c){const g=new THREE.Group();sph(0,0,0,.14,.12,.26,c,g);sph(0,.06,.2,.1,.1,.1,c,g);const bk=cone(0,.05,.33,.035,.1,0xffb347,g);bk.rotation.x=Math.PI/2;
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.12,0,0,-.12,.5,0,-.05],3));wg.computeVertexNormals();const wm=new THREE.MeshLambertMaterial({color:new THREE.Color(c).offsetHSL(0,0,.08),side:THREE.DoubleSide});
  const l=new THREE.Mesh(wg,wm),r=new THREE.Mesh(wg,wm);r.scale.x=-1;g.add(l);g.add(r);return {g,l,r};}
function makeDuck(s,c){const g=new THREE.Group();sph(0,.12,0,.3,.22,.42,c,g);sph(0,.42,.26,.17,.17,.17,c,g);const bk=sph(0,.38,.44,.1,.04,.1,0xff9f43,g);sph(.07,.47,.38,.03,.03,.02,0x2b1b3d,g);sph(-.07,.47,.38,.03,.03,.02,0x2b1b3d,g);
  const tl=cone(0,.24,-.42,.1,.2,c,g);tl.rotation.x=-1.1;g.scale.setScalar(s);castAll(g);return g;}
function spawnCritters(){WD.crit=[];if(!GFXON||!th||th.night||th.sea||!WD.H)return;const C=WD.crit;
  const nb=th.snow?4:7;for(let i=0;i<nb;i++){const sp=freeSpot(5,30);if(!sp)continue;const k=makeBunny(th.snow?0xffffff:[0xffffff,0xe8d5c4,0xd9c2b0][i%3]);k.g.position.set(sp[0],topAt(sp[0],sp[1]),sp[1]);world.add(k.g);
    C.push({t:'bunny',k,x:sp[0],z:sp[1],hx:sp[0],hz:sp[1],tx:sp[0],tz:sp[1],h:0,wait:rng()*2,ry:rng()*6});}
  for(let f=0;f<2;f++){const cx=WD.cx+(rng()-.5)*120,cz=WD.cz+(rng()-.5)*120,col=[0x7ec8e3,0xff9fb2,0xffd166][f%3];for(let i=0;i<5;i++){const b=makeBird(col);world.add(b.g);C.push({t:'bird',b,cx,cz,r:18+f*6,y:16+f*4,off:i,ph:rng()*6});}}
  if(WD.waterY!==null){let n=0;for(let tries=0;tries<300&&n<3;tries++){const x=WD.cx+(rng()-.5)*2*(WD.R-20),z=WD.cz+(rng()-.5)*2*(WD.R-20);if(WD.H(x,z)>WD.waterY-.5)continue;
      if([[2,0],[-2,0],[0,2],[0,-2]].some(([a,b])=>WD.H(x+a,z+b)>WD.waterY-.25))continue;const fam=[];for(let i=0;i<4;i++){const d=makeDuck(i?.45:.85,i?0xffe066:0xffffff);world.add(d);fam.push(d);}
      C.push({t:'duck',fam,x,z,ph:rng()*6,r:1.2+rng()*.8});n++;}}}
function updateCritters(dt){if(!WD||!WD.crit)return;for(const c of WD.crit){
  if(c.t==='bunny'){const d=Math.hypot(P.x-c.x,P.z-c.z);if(c.h<=0){c.wait-=dt;if(d<6&&c.wait>.15)c.wait=.1;
      if(c.wait<=0){let a;if(d<7){a=Math.atan2(c.x-P.x,c.z-P.z)+(Math.random()-.5)*.6;}else{a=Math.atan2(c.hx-c.x,c.hz-c.z)+(Math.random()-.5)*2.4;if(Math.hypot(c.hx-c.x,c.hz-c.z)<4)a=Math.random()*6.28;}
        const L=d<7?1.6:.9;c.tx=c.x+Math.sin(a)*L;c.tz=c.z+Math.cos(a)*L;c.sx=c.x;c.sz=c.z;c.ry=a;c.h=1;c.hd=d<7?.32:.42;c.wait=d<7?.05:.4+Math.random()*1.8;}}
    else{c.h-=dt/c.hd;const k=1-Math.max(0,c.h);c.x=c.sx+(c.tx-c.sx)*k;c.z=c.sz+(c.tz-c.sz)*k;if(c.h<=0)c.h=0;}
    const y=topAt(c.x,c.z);c.k.g.position.set(c.x,y+Math.sin(Math.min(1,1-c.h)*Math.PI)*(c.h>0?.45:0),c.z);c.k.g.rotation.y+=(((c.ry-c.k.g.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*10);
    c.k.b.scale.set(1,c.h>0?1.08:1+Math.sin(time*3+c.hx)*.02,1);}
  else if(c.t==='bird'){const a=time*.35+c.ph*.0+c.off*.18,r=c.r+(c.off%2?1.2:-1.2)*Math.ceil(c.off/2)*.6;const x=c.cx+Math.cos(a)*r,z=c.cz+Math.sin(a)*r,y=c.y+Math.sin(time*1.3+c.off)*.6+c.off*.15;
    c.b.g.position.set(x,y,z);c.b.g.rotation.y=-a;const f=Math.sin(time*14+c.off*1.7)*.8;c.b.l.rotation.z=f;c.b.r.rotation.z=-f;}
  else if(c.t==='duck'){c.fam.forEach((d,i)=>{const a=time*.25+c.ph-i*.32,x=c.x+Math.cos(a)*c.r,z=c.z+Math.sin(a)*c.r;d.position.set(x,WD.waterY-.05+Math.sin(time*2.4+i)*.03,z);d.rotation.y=-a;d.rotation.z=Math.sin(time*2+i)*.06;});}}}
function finishWorld(){
  try{gardenDeco();}catch(e){console.warn(e);}
  world.traverse(o=>{if(o.isMesh&&!(o.material&&o.material.isMeshBasicMaterial))o.receiveShadow=true;});
  const R=WD.R||100,cx=WD.cx||0,cz=WD.cz||0;
  const gTop=(x,z)=>{let b=null;if(WD.H){const h=WD.H(x,z);if(WD.waterY!==null&&h<WD.waterY+.1)return null;if(WD.noTree&&WD.noTree(x+3,z))return null;if(Math.hypot(x-cx,z-cz)>R-8)return null;
      if(th.path&&polyDist(x,z,WD.path,WD.loop)<2.4)return null;b=h;}
    for(const s of S){if(s.one||s.tall||s.deco||s.spring||s.mover)continue;if(inside(s,x,z,-.4)&&(b===null||s.top>b))b=s.top;}
    if(b===null)return null;for(const s of S){if((s.deco||s.spring)&&inside(s,x,z,.3))return null;}return b;};
  world.add(grassField(LOWQ?8000:22000,th.grass,{x0:cx-R,x1:cx+R,z0:cz-R,z1:cz+R},gTop));
  lushInit(gTop,th.grass);spawnCritters();
}

/* ---------- actors ---------- */
let rig=null,rebuildRigSoon=false;let leona=makeLeona(lookOpts());const zara=makeZara();scene.add(leona);scene.add(zara);castAll(leona);castAll(zara);addOutline(leona);addOutline(zara);
function blob(){const m=new THREE.Mesh(G.circ,basic(0x4a2c6b,{transparent:true,opacity:.1,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);return m;}
let uShadow=blob();const dShadow=blob();
function makeArrow(col){const a=new THREE.Group();scene.add(a);const c=new THREE.Mesh(G.cone,basic(col,{transparent:true,opacity:.9}));c.scale.set(.5,1,.16);c.rotation.x=Math.PI/2;c.position.z=2.6;a.add(c);a.visible=false;return a;}
let arrow=makeArrow(0xffd166);
const hornLight=new THREE.PointLight(0xffe6c0,0,20,1.6);scene.add(hornLight);
const hornGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff3c4,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));hornGlow.visible=false;scene.add(hornGlow);
const _hv=new THREE.Vector3();
function updateHorn(rg){const on=!!(th&&th.night&&mode==='ride');hornGlow.visible=on;hornLight.intensity=on?(th.sparkle?.35:th.dark?1.2:.8):0;if(!on||!rg.horn)return;
  rg.horn.localToWorld(_hv.set(0,.9,0));hornLight.position.copy(_hv);hornLight.position.y+=.6;hornGlow.position.copy(_hv);const k=.9+Math.sin(time*5)*.15;hornGlow.scale.set(k,k,k);}
function rebuildRig(){if(rig){rig.wrap.parent&&rig.wrap.parent.remove(rig.wrap);}rig=makeRig(rigBody(),rigMane(),save.wear);scene.add(rig.wrap);if(mode==='ride')mountLeona();}
function mountLeona(){rig.seat.add(leona);leona.position.set(0,-.62/SC,-.1/SC);leona.rotation.set(0,0,0);leona.scale.setScalar(.95/SC);}
function dismountLeona(){scene.add(leona);leona.scale.setScalar(1);}

/* ---------- sound ---------- */
let ac=null,muted=false;
function audioInit(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();}catch(e){}}
function tone(f1,f2,dur,type,vol,delay=0){if(!ac||muted)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.03);}
const SFX={
  jump:()=>tone(330,700,.15,'triangle',.06),magic:()=>[880,1175,1568].forEach((f,i)=>tone(f,f*1.02,.12,'sine',.07,i*.05)),
  gem:()=>{tone(1320,1320,.07,'triangle',.08);tone(1760,1760,.12,'triangle',.08,.06);},
  ring:()=>[784,988,1175,1568,1976].forEach((f,i)=>tone(f,f,.14,'sine',.08,i*.06)),
  boing:()=>tone(180,900,.32,'sine',.13),bonk:()=>tone(260,170,.18,'triangle',.08),oops:()=>tone(700,250,.4,'sine',.08),
  neigh:()=>{for(let i=0;i<5;i++)tone(900-i*60,860-i*60,.07,'triangle',.06,i*.06);},
  crunch:()=>{for(let i=0;i<3;i++)tone(200,120,.06,'square',.03,i*.12);},
  brush:()=>tone(1500,2600,.25,'sine',.04),
  heart:()=>[659,784,988].forEach((f,i)=>tone(f,f,.16,'sine',.08,i*.08)),
  win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.22,'triangle',.1,i*.12)),
  click:()=>tone(660,880,.06,'triangle',.05)};
/* kratka, blaga vibracija; u pregledniku tek nakon prvog dodira */
const VIBK='leonin-jednorog-vibracija';let vibOn=true;try{vibOn=localStorage.getItem(VIBK)!=='0';}catch(e){}
const vibCan=()=>typeof navigator.vibrate==='function'&&matchMedia('(pointer:coarse)').matches;
function buzz(p){if(!vibOn||!vibCan()||document.hidden)return;const u=navigator.userActivation;if(u&&!u.hasBeenActive)return;try{navigator.vibrate(p);}catch(e){}}
function setVib(on){vibOn=on;try{localStorage.setItem(VIBK,on?'1':'0');}catch(e){}}
const BZ={bonk:28,boing:18,ring:[12,40,12],found:[14,40,18],boost:20,win:[18,60,18,60,28],oops:22};
const sfx=n=>{if(BZ[n]&&mode!=='title')buzz(BZ[n]);try{SFX[n]();}catch(e){}};

/* ---------- Croatian voice: reads the on-screen texts aloud ---------- */
const VOICE_KEY='leonin-jednorog-glas';let voiceOn=true;try{voiceOn=localStorage.getItem(VOICE_KEY)!=='0';}catch(e){}
const TTS=window.speechSynthesis||null;let hrVoice=null,voiceWarned=false;
function pickVoice(){if(!TTS)return;const vs=TTS.getVoices();if(!vs.length)return;
  const sc=v=>{const l=(v.lang||'').toLowerCase().replace('_','-'),n=v.name.toLowerCase();let s=0;
    if(l.startsWith('hr'))s=100;else if(l.startsWith('bs'))s=60;else if(l.startsWith('sr')&&(l.includes('latn')||n.includes('latin')))s=50;else return 0;
    if(n.includes('natural'))s+=20;if(n.includes('online'))s+=8;if(n.includes('google'))s+=10;if(/gabrijela|lana|female|žensk/.test(n))s+=5;return s;};
  let best=null,bs=0;for(const v of vs){const k=sc(v);if(k>bs){bs=k;best=v;}}hrVoice=best;}
if(TTS){pickVoice();try{TTS.addEventListener('voiceschanged',pickVoice);}catch(e){TTS.onvoiceschanged=pickVoice;}}
function speakText(t){return t.replace(/[\u{1F300}-\u{1FAFF}☀-➿️♥]/gu,'').replace(/(\d+)\s*\/\s*(\d+)/g,'$1 od $2').replace(/\+(\d+)/g,'plus $1').replace(/\bA:\s*/g,'Pritisni A, ').replace(/·/g,',').replace(/\s+/g,' ').trim();}
let lastSaid='',lastSaidT=0;
function say(t,interrupt){if(!voiceOn||!TTS||muted)return;t=speakText(String(t||''));if(!t)return;const now=performance.now();if(t===lastSaid&&now-lastSaidT<5000)return;lastSaid=t;lastSaidT=now;
  if(!hrVoice&&!voiceWarned){pickVoice();if(!hrVoice&&TTS.getVoices().length){voiceWarned=true;setTimeout(()=>toast('Nema hrvatskog glasa u ovom pregledniku. Otvori igru u Edgeu.'),300);}}
  try{const u=new SpeechSynthesisUtterance(t);u.lang=hrVoice?hrVoice.lang:'hr-HR';if(hrVoice)try{u.voice=hrVoice;}catch(e){}u.rate=.95;u.pitch=1.12;u.volume=1;
    clearTimeout(say.t);if(interrupt&&(TTS.speaking||TTS.pending)){TTS.cancel();say.t=setTimeout(()=>{try{TTS.resume();TTS.speak(u);}catch(e){}},120);}else{TTS.resume();TTS.speak(u);}}catch(e){}}
function sayLabel(el){const t=el.getAttribute('aria-label')||el.textContent;say(t,true);}
function toggleVoice(){voiceOn=!voiceOn;try{localStorage.setItem(VOICE_KEY,voiceOn?'1':'0');}catch(e){}if(!voiceOn&&TTS)TTS.cancel();updVoiceBtns();if(voiceOn)say('Glas je uključen.',true);}
function updVoiceBtns(){document.querySelectorAll('.voiceBtn').forEach(b=>{b.textContent=voiceOn?'🔊':'🔇';b.setAttribute('aria-label',voiceOn?'Glas uključen':'Glas isključen');});}
document.querySelectorAll('.voiceBtn').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();audioInit();toggleVoice();}));updVoiceBtns();
/* read out messages whenever their text changes */
for(const id of ['foalMsg','stMsg','feedMsg','brushMsg','decMsg','wMsg','resTitle','resMsg','toast','pickTitle']){const el=$(id);if(!el)continue;
  new MutationObserver(()=>{const t=el.textContent;if(t&&el.offsetParent!==null||id==='toast')say(t,id==='toast'||id==='resTitle');}).observe(el,{childList:true,characterData:true,subtree:true});}
/* mouse: read button labels on hover */
let hoverT=null;document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest&&e.target.closest('.btn');if(!b||b.classList.contains('voiceBtn'))return;clearTimeout(hoverT);hoverT=setTimeout(()=>sayLabel(b),250);});
document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse')clearTimeout(hoverT);});
SFX.whinny=()=>{for(let i=0;i<6;i++)tone(1000-i*70,950-i*70,.07,'triangle',.06,i*.055);};
SFX.found=()=>[523,784,1047,1319].forEach((f,i)=>tone(f,f,.16,'sine',.09,i*.08));
SFX.boost=()=>tone(300,1400,.4,'sawtooth',.05);
SFX.beep=()=>tone(660,660,.15,'square',.06);SFX.go=()=>tone(990,990,.35,'square',.07);
SFX.splash=()=>{tone(700,90,.3,'sine',.07);};
SFX.bark=()=>{tone(720,380,.08,'square',.045);tone(680,340,.1,'square',.045,.13);};
const barkBubble=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#4a2c6b';g.lineWidth=5;
  g.beginPath();g.roundRect?g.roundRect(6,6,116,44,20):g.rect(6,6,116,44);g.fill();g.stroke();g.beginPath();g.moveTo(40,48);g.lineTo(34,62);g.lineTo(56,48);g.fill();
  g.fillStyle='#4a2c6b';g.font='800 30px "Baloo 2",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Vau!',64,29);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));sp.scale.set(2.2,1.1,1);sp.position.set(.3,1.9,0);sp.renderOrder=5;sp.visible=false;zara.add(sp);return sp;})();
const carryBone=(()=>{const b=new THREE.Group();const c=cyl(0,0,0,.05,.42,0xfff6e6,b);c.rotation.z=Math.PI/2;for(const [sx,sz] of [[-.22,-.05],[-.22,.05],[.22,-.05],[.22,.05]])sph(sx,0,sz,.07,.07,.07,0xfff6e6,b);
  b.position.set(0,-.1,.3);b.visible=false;zara.userData.head.add(b);return b;})();

/* ---------- input ---------- */
const keys={};
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','NumpadEnter','ShiftRight','Numpad0'].includes(e.code)&&(mode==='ride'||mode==='fly'))e.preventDefault();
  keys[e.code]=true;audioInit();if(e.code==='KeyM')muted=!muted;if(e.code==='KeyV')toggleVoice();});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const touch={x:0,y:0,j:false};
const joy=$('joy'),knob=$('knob');let joyId=null;
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;let dx=(e.clientX-cx)/R,dy=(e.clientY-cy)/R;const d=Math.hypot(dx,dy);if(d>1){dx/=d;dy/=d;}
  touch.x=dx;touch.y=-dy;knob.style.transform=`translate(${dx*R*.6}px,${dy*R*.6}px)`;}
joy.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();joyId=e.pointerId;try{joy.setPointerCapture(e.pointerId);}catch(_){}joyMove(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
const joyEnd=e=>{if(e.pointerId!==joyId)return;joyId=null;touch.x=touch.y=0;knob.style.transform='';};
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joy.addEventListener(ev,joyEnd));
const bA=$('btnA');
bA.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();touch.j=true;bA.classList.add('on');try{bA.setPointerCapture(e.pointerId);}catch(_){}});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>bA.addEventListener(ev,()=>{touch.j=false;bA.classList.remove('on');}));
bA.addEventListener('contextmenu',e=>e.preventDefault());
let prev={j:false,a:false,ph:false,l:false,r:false,u:false,d:false,b:false},padOn=false,usedPad=false;
function readInput(){
  let ix=0,iy=0;
  if(keys.ArrowLeft||keys.KeyA)ix-=1;if(keys.ArrowRight||keys.KeyD)ix+=1;if(keys.ArrowUp||keys.KeyW)iy+=1;if(keys.ArrowDown||keys.KeyS)iy-=1;
  ix+=touch.x;iy+=touch.y;
  let j=!!(keys.Space||touch.j),a=!!(keys.Enter||keys.Space),b=!!keys.Escape,ph=!!keys.KeyP;
  let pads=[];try{pads=navigator.getGamepads?navigator.getGamepads():[];}catch(e){}
  padOn=false;
  for(const gp of pads){if(!gp)continue;padOn=true;const bt=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),ax=i=>{const v=gp.axes[i]||0;return Math.abs(v)<.3?0:Math.sign(v)*(Math.abs(v)-.3)/.7;};
    ix+=ax(0);iy-=ax(1);if(bt(14))ix-=1;if(bt(15))ix+=1;if(bt(12))iy+=1;if(bt(13))iy-=1;
    if(bt(7)&&iy<.5)iy=Math.max(iy,gp.buttons[7].value||1);
    if(bt(0)||bt(2)||bt(3))j=true;if(bt(0)||bt(9))a=true;if(bt(1))b=true;if(bt(4)||bt(5))ph=true;
    if(gp.buttons.some(x=>x&&x.pressed))usedPad=true;}
  const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;}
  const cur={j,a,b,ph,l:ix<-.55,r:ix>.55,u:iy>.55,d:iy<-.55};
  const e={};for(const k in cur)e[k]=cur[k]&&!prev[k];prev=cur;
  if(e.j||e.a)audioInit();
  return{ix,iy,j,jp:e.j,ap:e.a,bp:e.b,php:e.ph,nav:{l:e.l,r:e.r,u:e.u,d:e.d}};
}

/* ---------- menus & focus ---------- */
let mode='loading',focusEl=null;
function focusables(){return [...document.querySelectorAll('.screen.on .btn:not([disabled])')].filter(e=>e.offsetParent!==null&&!e.closest('.touch'));}
function setFocus(el){document.querySelectorAll('.btn.focus').forEach(e=>e.classList.remove('focus'));focusEl=el;if(el&&(usedPad||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight)){el.classList.add('focus');sayLabel(el);}}
function nav(dx,dy){const list=focusables();if(!list.length)return;if(!focusEl||!list.includes(focusEl)){setFocus(list[0]);return;}
  const r=focusEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
  for(const e of list){if(e===focusEl)continue;const q=e.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy;
    const pr=dx?x*dx:y*dy;if(pr<=4)continue;const sc=pr+(dx?Math.abs(y):Math.abs(x))*2.2;if(sc<bs){bs=sc;best=e;}}
  if(best){setFocus(best);sfx('click');}}
function showScreen(id){viewShift=['sCreate','sDecor','sWorlds','sDuo','sDress'].includes(id);applyView();
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));document.body.dataset.scr=id;focusEl=null;
  requestAnimationFrame(()=>{const l=focusables();const pref=l.find(e=>(e.classList.contains('go')||e.classList.contains('gold'))&&!e.disabled)||l[0];setFocus(pref);});}
function banner(t,s,h,show=true,up=false){if(show&&(t||s))say([t,s,h].filter(Boolean).join('. '),true);$('banner').classList.toggle('up',up);$('bnT').textContent=t;$('bnS').textContent=s;$('bnH').textContent=h||'';$('bnH').hidden=!h;$('banner').style.opacity=show?1:0;}

/* create */
function buildCreate(){
  const mk=(row,items,cls,get,set,label)=>{const el=$(row);el.innerHTML='';items.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.className='btn '+cls;
    if(cls==='sw'){b.style.background=label(it);b.setAttribute('aria-label',it.n);}else b.textContent=it;
    b.classList.toggle('sel',get()===i);b.onclick=()=>{set(i);sfx('click');[...el.children].forEach((x,k)=>x.classList.toggle('sel',k===i));rebuildRig();placeStableActors();if(row==='rowName')sfx('whinny');};el.appendChild(b);});};
  const hex=c=>'#'+c.toString(16).padStart(6,'0');
  mk('rowBody',BODY,'sw',()=>save.body,i=>save.body=i,it=>hex(it.c));
  mk('rowMane',MANE,'sw',()=>save.mane,i=>save.mane=i,it=>it.c.length>2?`conic-gradient(${it.c.map(hex).join(',')},${hex(it.c[0])})`:`linear-gradient(135deg,${hex(it.c[0])} 50%,${hex(it.c[1])} 50%)`);
  mk('rowName',NAMES,'namebtn',()=>save.name,i=>save.name=i);
}
$('bCreateDone').onclick=()=>{save.made=true;store();sfx('whinny');enterStable();};

/* stable */
let anim=null,trophyGroup=null;

let _plankT=null;function plankTex(){if(_plankT)return _plankT;const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,256,256);const r=mulberry(4);
  for(let i=0;i<8;i++){const v=236+Math.floor(r()*19);x.fillStyle=`rgb(${v},${v-2},${v-4})`;x.fillRect(i*32,0,32,256);x.fillStyle='rgba(120,80,90,.28)';x.fillRect(i*32,0,2,256);
    for(let k=0;k<6;k++){x.strokeStyle='rgba(150,110,110,.12)';x.lineWidth=1;x.beginPath();const ox=i*32+6+r()*20;x.moveTo(ox,0);x.bezierCurveTo(ox+4,90,ox-4,170,ox+2,256);x.stroke();}
    x.fillStyle='rgba(120,80,90,.35)';x.beginPath();x.arc(i*32+16,20+r()*10,1.6,0,6.3);x.fill();x.beginPath();x.arc(i*32+16,236-r()*10,1.6,0,6.3);x.fill();}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return _plankT=t;}
let STB=null;
function prettyStable(){if(!GFXON){STB=null;return;}const pt=plankTex();
  const wallM=(c,rx,ry)=>{const t=pt.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshLambertMaterial({color:c,map:t});};
  world.traverse(o=>{if(!o.isMesh||o.geometry!==G.box)return;const sx=o.scale.x,sy=o.scale.y,sz=o.scale.z;
    if(sy>8&&sx>20)o.material=wallM(0xffd6e8,5,1);else if(sy>8&&sz>13)o.material=wallM(0xffe3ef,3.5,1);else if(sx>20&&sz>15&&sy<.3){const t=pt.clone();t.needsUpdate=true;t.repeat.set(6,3);t.rotation=Math.PI/2;o.material=new THREE.MeshStandardMaterial({color:0xdcb28c,map:t,bumpMap:t,bumpScale:.02,roughness:.42,envMapIntensity:.2});}});
  // window with a sunbeam
  const wg=new THREE.Group();wg.position.set(-5.5,4.7,-6.82);world.children.forEach(o=>{if(o.geometry===heartGeo&&o.position.x<0&&Math.abs(o.position.z+6.82)<.05)o.visible=false;});world.add(wg);box(0,0,0,2.6,2.2,.12,0x8a5a3c,wg);box(0,0,.05,2.2,1.8,.05,0xcdeeff,wg);box(0,0,.1,.12,1.9,.06,0x8a5a3c,wg);box(0,0,.1,2.3,.12,.06,0x8a5a3c,wg);box(0,-1.2,.2,2.9,.18,.5,0x8a5a3c,wg);
  for(let i=0;i<3;i++){const f=new THREE.Group();f.position.set(-.8+i*.8,-1.05,.25);wg.add(f);sph(0,.12,0,.18,.15,.18,[0xff6fa5,0xffd166,0xc77dff][i],f);cyl(0,-.05,0,.14,.22,0xe07a5f,f);}
  glow(wg,0,0,.3,4,0xfff4cf,false,.5);
  const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:windU},
    vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float uT;varying vec2 vU;void main(){float e=smoothstep(0.,.25,vU.x)*smoothstep(1.,.75,vU.x);float l=mix(.1,1.,vU.y);float fl=.85+.15*sin(uT*.7+vU.x*6.);gl_FragColor=vec4(vec3(1.,.93,.75)*e*l*fl*.32,1.);}'});
  const bg=new THREE.CylinderGeometry(1.15,2.2,9,4,1,true);bg.rotateY(Math.PI/4);const beam=new THREE.Mesh(bg,beamM);beam.position.set(-3.7,2.6,-3.4);beam.rotation.set(-.55,0,.35);beam.renderOrder=3;world.add(beam);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({map:glowTex,color:0xffe9b0,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.scale.set(2.6,1.8,1);pool.position.set(-1.9,.03,-.6);world.add(pool);
  // floating dust motes in the beam
  const N=90,pp=new Float32Array(N*3),seed=[];for(let i=0;i<N;i++)seed.push([Math.random(),Math.random(),Math.random(),Math.random()*6]);
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pp,3));const dots=new THREE.Points(dg,new THREE.PointsMaterial({map:glowTex,color:0xfff3c4,size:.11,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}));dots.frustumCulled=false;world.add(dots);
  // lanterns
  const lan=[];for(const x of [-3,3]){const g=new THREE.Group();g.position.set(x,6.6,-2.5);world.add(g);cyl(0,.75,0,.02,1.2,0x6b4a3a,g);box(0,0,0,.5,.6,.5,0xffe7a3,g);cyl(0,.38,0,.32,.12,0x8a5a3c,g);cyl(0,-.36,0,.3,.1,0x8a5a3c,g);
    g.children.forEach(c=>{if(c.material&&c.material.color&&c.material.color.getHex()===0xffe7a3)c.material=new THREE.MeshBasicMaterial({color:0xfff0b8});});const gl=glow(g,0,0,0,2.4,0xffd98a,false,.7);lan.push({g,gl,ph:x});}
  const pl=new THREE.PointLight(0xffc98a,.45,14,2);pl.position.set(0,6,-2.5);world.add(pl);
  // bunting
  const bt=new THREE.Group();world.add(bt);const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-.28,0,0,.28,0,0,0,-.55,0],3));tri.computeVertexNormals();
  for(let i=0;i<21;i++){const t=i/20,x=-10+t*20,y=7.55-Math.sin(t*Math.PI)*.7;const m=new THREE.Mesh(tri,new THREE.MeshLambertMaterial({color:RAIN[i%6],side:THREE.DoubleSide}));m.position.set(x,y,-6.55);m.rotation.z=Math.cos(t*Math.PI)*.25;bt.add(m);}
  STB={dots,seed,pp,dg,lan};}
function animateStableFx(t){if(!STB||mode==='ride')return;const {seed,pp,dg}=STB;for(let i=0;i<seed.length;i++){const s=seed[i];const k=(s[1]+t*.03*(.5+s[2]))%1;
    const y=6.2-k*6,x=-5.8+k*2.6+(s[0]-.5)*2.2+Math.sin(t*.5+s[3])*.25,z=-6+k*3.2+(s[2]-.5)*1.6;pp[i*3]=x;pp[i*3+1]=y+Math.sin(t*.8+s[3])*.15;pp[i*3+2]=z;}dg.attributes.position.needsUpdate=true;
  for(const l of STB.lan){l.g.rotation.z=Math.sin(t*1.2+l.ph)*.05;l.gl.material.opacity=.6+Math.sin(t*3+l.ph)*.08;}}
let STBTW=null;
function buildStable(){STBTW=null;if(glamOn())fxTune(.1,.975,.5);else fxTune(0,.985,.25);
  clearWorld();th=null;WD={H:null,waterY:null};
  scene.background=new THREE.Color(0xffe9f3);scene.fog=null;hemi.intensity=.76;hemi.color.setHex(0xfff6fa);hemi.groundColor.setHex(0xb08cc8);sun.intensity=.5;sun.color.setHex(0xfff0d8);rimL.color.setHex(0xffd6f0);rimL.intensity=GFXON?.2:0;
  box(0,-.1,0,22,.2,16,0xdcb28c);for(let i=0;i<11;i++)box(-10+i*2,.005,0,.06,.01,16,0xc49a74);
  box(0,4,-7,22,8.2,.3,0xffd6e8);box(-11,4,0,.3,8.2,14,0xffe3ef);box(11,4,0,.3,8.2,14,0xffe3ef);
  for(const x of [-8,-3,3,8])box(x,4,-6.8,.4,8,.3,0xc99a6e);box(0,7.9,-6.8,22,.4,.4,0xc99a6e);
  const win=new THREE.Mesh(starGeo,basic(0xbfe6ff));win.scale.setScalar(1.4);win.position.set(0,5,-6.84);world.add(win);
  for(const [x,y] of [[-5.5,6],[5.5,6],[-5.5,3.2],[5.5,3.2]]){const h=new THREE.Mesh(heartGeo,mat(x>0?0xffb3d1:0xff6fa5));h.scale.setScalar(.45);h.position.set(x,y,-6.82);world.add(h);}
  for(let i=0;i<9;i++)sph(-8.4+(i%3)*.9,.45+Math.floor(i/3)*.38,-5+(i%2)*.5,1,.65,.9,0xf2d16b);
  box(6.4,.55,-4.8,3.4,1.1,1.3,0xc99a6e);box(6.4,1.08,-4.8,3,.05,1,0x8ecae6);
  for(let i=0;i<5;i++)put(G.sph,0xe63946,5.2+i*.55,.35,-3.8,.24,.24,.24);
  box(-5,.5,3.2,2,1,1.5,0xffb3d1);sph(-5,1.05,3.2,.95,.25,.7,0xffd6e8);
  if(glamOn()){
    for(let i=0;i<26;i++){const m=new THREE.Sprite(glowMat([0xfff3b0,0xffc6e6,0xcfeaff][i%3],false,.7));m.position.set(-9+Math.random()*18,.6+Math.random()*6,-6+Math.random()*9);m.scale.setScalar(.14+Math.random()*.16);m.userData.tw=Math.random()*6;m.userData.y0=m.position.y;world.add(m);(STBTW=STBTW||[]).push(m);}}
  // trophy shelf
  box(-9.5,2.6,-5,2.6,.15,1,0xc99a6e);box(-9.5,1.3,-5,.15,2.6,.8,0xc99a6e);
  trophyGroup=new THREE.Group();world.add(trophyGroup);
  box(-9.5,3.6,-5,2.6,.15,1,0xc99a6e);box(-9.5,4.6,-5,2.6,.15,1,0xc99a6e);
  RACES.forEach((r,i)=>{const p=save.trophies[i];if(!p)return;const c=p===1?0xffd166:p===2?0xdfe6ee:0xe3a46b;const g=new THREE.Group();g.position.set(-10.4+(i%3)*.9,2.68+Math.floor(i/3)*1,-5);trophyGroup.add(g);
    cyl(0,.05,0,.18,.1,c,g);cyl(0,.2,0,.05,.25,c,g);const cup=put(new THREE.CylinderGeometry(.24,.12,.32,16),c,0,.48,0,1,1,1,g);glow(g,0,.5,0,1.2,0xfff0b8,false,.5);});
  prettyStable();
  world.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});castAll(world);
  rebuildRig();placeStableActors();
}
function placeStableActors(){
  if(!rig)return;rig.wrap.position.set(0,0,0);rig.wrap.rotation.y=-.6;
  if(leona.parent!==scene)dismountLeona();leona.position.set(3.2,0,1.6);leona.rotation.y=-1.8;
  zara.position.set(-5,1.1,3.2);zara.rotation.y=.9;
}
function heartsCount(){const h=save.hearts;return (h.feed?1:0)+(h.brush?1:0)+(h.pet?1:0);}
function updateHearts(){const n=heartsCount();
  $('hearts').innerHTML=[0,1,2].map(i=>HEART(i<n)).join('');
  $('bFeed').classList.toggle('done',save.hearts.feed);$('bBrush').classList.toggle('done',save.hearts.brush);$('bPet').classList.toggle('done',save.hearts.pet);
  const ok=n>=3;$('bRide').disabled=!ok;$('bRaces').disabled=false;
  const wi=rideNext();$('bRide').querySelector('.ti').textContent=lvlIcon(wi);$('bRide').querySelector('.tn').textContent=`Jaši! Svijet ${wi+1}`;updateStable();return ok;}
function rideNext(){return Math.min(save.maxWorld,LASTW);}
function enterStable(){endDuo();mode='stable';CST=null;buildStable();setTimeout(()=>{if(mode==='stable')stickerCheck(true);},1200);$('stName').textContent=uname();$('stGems').textContent=save.gems;updateHearts();showScreen('sStable');banner('','','',false);}
function care(kind){
  if(anim)return;sfx('click');
  const headW=()=>{const p=new THREE.Vector3();rig.bones.Head.getWorldPosition(p);return p;};
  if(kind==='feed'){play(rig,'Eating',1);const ap=new THREE.Group();scene.add(ap);sph(0,0,0,.22,.21,.22,0xe63946,ap);cyl(0,.22,0,.025,.12,0x6d4c41,ap);
    const from=new THREE.Vector3(2.8,1.2,1.4);anim={t:0,dur:3,kind,update(t){const k=Math.min(1,t/.9);const h=headW();ap.position.lerpVectors(from,h.clone().add(new THREE.Vector3(0,-.2,0)),k);ap.position.y+=Math.sin(k*Math.PI)*.6;
      if(k>=1){ap.visible=false;if(!this.c){this.c=1;sfx('crunch');}}},end(){scene.remove(ap);}};}
  else if(kind==='brush'){play(rig,'Idle_2',1);const br=new THREE.Group();scene.add(br);box(0,0,0,.14,.07,.6,0xff6fa5,br);box(0,-.07,.1,.16,.09,.34,0xfff0b8,br);
    anim={t:0,dur:2.6,kind,update(t){const nb=['Neck3','Neck2','Neck1','Torso3','Torso2'];const i=Math.floor(((Math.sin(t*4)+1)/2)*(nb.length-1));const p=new THREE.Vector3();rig.bones[nb[i]].getWorldPosition(p);
      br.position.copy(p).add(new THREE.Vector3(.5,.35,.2));br.rotation.z=Math.sin(t*10)*.3;if(Math.random()<.35)burst(p.x+.3,p.y+.4,p.z,[0xfff3b0,0xffffff,0xffb3d1],2,1.6);if(Math.random()<.04)sfx('brush');},end(){scene.remove(br);}};}
  else{play(rig,'Idle_Headlow',1);anim={t:0,dur:2.6,kind,update(t){const L=leona.userData;L.arms[1].sh.rotation.x=-1.9+Math.sin(t*8)*.2;L.arms[1].el.rotation.x=-.3;
      if(Math.random()<.08){const h=headW();floatHeart(h.x+(Math.random()-.5),h.y+.4,h.z);}},end(){}};sfx('whinny');}
}
function floatHeart(x,y,z){const h=new THREE.Mesh(heartGeo,mat(0xff6fa5));h.scale.setScalar(.18);h.position.set(x,y,z);scene.add(h);parts.push({m:h,vx:0,vy:1.2,vz:0,life:1.4,float:true});}
function finishCare(kind){play(rig,'Idle');
  if(!save.hearts[kind]){save.hearts[kind]=true;save.careN=(save.careN||0)+1;store();sfx('heart');const p=new THREE.Vector3();rig.bones.Head.getWorldPosition(p);for(let i=0;i<5;i++)floatHeart(p.x+(Math.random()-.5),p.y+.3,p.z);}
  updateHearts();if(heartsCount()>=3&&stGrp==='njega')setTimeout(()=>{if(mode==='stable'&&stGrp==='njega')stShow(null,true);},900);}
function tire(){const k=['feed','brush','pet'];save.hearts[k[Math.floor(Math.random()*3)]]=false;store();}
$('bFeed').onclick=()=>openFeed();$('bBrush').onclick=()=>openBrush();$('bPet').onclick=()=>care('pet');
/* photo album */
const PHOTO_KEY='leonin-jednorog-foto';let photos=[];try{photos=JSON.parse(localStorage.getItem(PHOTO_KEY)||'[]');}catch(e){photos=[];}
function storePhotos(){for(let k=0;k<40;k++){try{localStorage.setItem(PHOTO_KEY,JSON.stringify(photos));return true;}catch(e){if(photos.length<=1)return false;photos.shift();}}return false;}
let photoReq=false;
function photoLabel(){const d=new Date(),ds=`${d.getDate()}.${d.getMonth()+1}.${d.getFullYear()}.`;
  if(mode==='ride'&&isRace)return `${RACES[race.ri].name} · ${ds}`;if(mode==='ride')return `Svijet ${levelIdx+1}: ${th.name} · ${ds}`;return `U štali · ${ds}`;}
function capturePhoto(){const src=renderer.domElement,W=src.width,H=src.height,ow=Math.min(720,W),oh=Math.round(ow*H/W),pad=16,strip=54;
  const c=document.createElement('canvas');c.width=ow+pad*2;c.height=oh+pad+strip;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,pad,pad,ow,oh);
  g.fillStyle='#ffd6e8';g.fillRect(0,oh+pad,c.width,strip);g.fillStyle='#4a2c6b';g.font='800 22px "Baloo 2","Trebuchet MS",sans-serif';g.textBaseline='middle';
  const who=`Leona i ${uname()}`;g.fillText(who,pad+30,oh+pad+strip/2);g.font='600 17px "Baloo 2","Trebuchet MS",sans-serif';g.textAlign='right';g.fillText(photoLabel(),c.width-pad,oh+pad+strip/2);
  g.textAlign='left';g.fillStyle='#ff6fa5';g.font='22px sans-serif';g.fillText('♥',pad+4,oh+pad+strip/2);
  let url;try{url=c.toDataURL('image/jpeg',.8);}catch(e){return;}
  photos.push({d:url,t:photoLabel()});const ok=storePhotos();
  const f=$('flash');f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>{f.style.transition='opacity .6s';f.style.opacity=0;});
  tone(1900,700,.05,'square',.05);tone(1300,500,.08,'square',.04,.07);
  toast(ok?`Slikano! (${photos.length} u albumu)`:'Album je pun.');}
let toastT=null;function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,1600);}
$('bPhoto').onclick=()=>{audioInit();photoReq=true;};$('bPhotoS').onclick=()=>{audioInit();photoReq=true;};
function openAlbum(){sfx('click');mode='album';const el=$('thumbs');el.innerHTML='';
  if(!photos.length)el.innerHTML='<div class="msg" style="grid-column:1/-1">Album je prazan. Pritisni 📷 dok jašeš ili u štali!</div>';
  photos.slice().reverse().forEach((p,ri)=>{const i=photos.length-1-ri;const b=document.createElement('button');b.type='button';b.className='btn thumb';b.innerHTML=`<img alt="" src="${p.d}">`;b.onclick=()=>openPhoto(i);el.appendChild(b);});
  showScreen('sAlbum');}
let photoIdx=0;
function openPhoto(i){sfx('click');mode='photo';photoIdx=i;$('bigPhoto').src=photos[i].d;$('photoCap').textContent=photos[i].t;const a=$('bSavePhoto');let framed=true;try{framed=window.top!==window;}catch(e){}a.hidden=framed;a.href=photos[i].d;a.download=`leona-jednorog-${i+1}.jpg`;showScreen('sPhoto');}
$('bAlbum').onclick=openAlbum;$('bAlbumBack').onclick=()=>{sfx('click');mode='stable';showScreen('sStable');};
$('bPhotoBack').onclick=openAlbum;$('bDelPhoto').onclick=()=>{photos.splice(photoIdx,1);storePhotos();sfx('bonk');openAlbum();};
/* feeding mini game */
const FOODS=[{id:'apple',n:'Jabuka',e:'🍎'},{id:'carrot',n:'Mrkva',e:'🥕'},{id:'straw',n:'Jagoda',e:'🍓'},{id:'melon',n:'Lubenica',e:'🍉'},{id:'candy',n:'Bombon',e:'🍬'},{id:'clover',n:'Djetelina',e:'🍀'}];
function foodModel(id){const g=new THREE.Group();
  if(id==='apple'){sph(0,0,0,.22,.21,.22,0xe63946,g);cyl(0,.22,0,.025,.12,0x6d4c41,g);sph(.07,.27,0,.07,.025,.04,0x4caf50,g);}
  else if(id==='carrot'){const c=cone(0,0,0,.09,.5,0xff8a3d,g);c.rotation.x=Math.PI;for(const a of [-.4,0,.4]){const l=cone(Math.sin(a)*.05,.3,0,.03,.2,0x4caf50,g);l.rotation.z=a;}}
  else if(id==='straw'){const c=put(new THREE.SphereGeometry(1,14,10),0xff3b5c,0,0,0,.16,.2,.16,g);for(let i=0;i<5;i++){const l=cone(Math.cos(i*1.26)*.07,.18,Math.sin(i*1.26)*.07,.04,.09,0x4caf50,g);l.rotation.z=Math.cos(i*1.26)*1.2;}}
  else if(id==='melon'){const w=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.12,16,1,false,0,Math.PI*.6),mat(0xff4d6d));w.rotation.x=Math.PI/2;g.add(w);const r=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.125,16,1,true,0,Math.PI*.6),mat(0x3fa535));r.rotation.x=Math.PI/2;g.add(r);
    for(let i=0;i<3;i++)sph(Math.cos(.35+i*.5)*.17,0,Math.sin(.35+i*.5)*.17,.02,.03,.02,0x2b1b3d,w);}
  else if(id==='candy'){sph(0,0,0,.14,.14,.14,0xff6fa5,g);for(const sx of [-1,1]){const c=cone(sx*.2,0,0,.09,.14,0xffd6e8,g);c.rotation.z=sx*Math.PI/2;}}
  else{for(let i=0;i<3;i++)sph(Math.cos(i*2.1)*.09,0,Math.sin(i*2.1)*.09,.1,.04,.1,0x4caf50,g);cyl(0,-.12,0,.02,.22,0x2e7d32,g);}
  castAll(g);return g;}
let feedN=0,favFood='apple';
function openFeed(){if(anim)return;sfx('click');mode='feed';feedN=0;favFood=FOODS[Math.floor(Math.random()*FOODS.length)].id;
  const el=$('foodBtns');el.innerHTML='';FOODS.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='btn food';b.innerHTML=`<span class="emo">${f.e}</span>${f.n}`;b.onclick=()=>giveFood(f.id);el.appendChild(b);});
  $('feedMsg').textContent=`Što će ${uname()} jesti? (0 / 3)`;showScreen('sFeed');}
function giveFood(id){if(anim)return;sfx('click');play(rig,'Eating',1);const ap=foodModel(id);scene.add(ap);const fav=id===favFood;
  const headW=()=>{const p=new THREE.Vector3();rig.bones.Head.getWorldPosition(p);return p;};const from=new THREE.Vector3(2.6,1.3,1.4);
  anim={t:0,dur:2.4,kind:'feedOne',update(t){const k=Math.min(1,t/.8);const h=headW();ap.position.lerpVectors(from,h.clone().add(new THREE.Vector3(0,-.25,.1)),k);ap.position.y+=Math.sin(k*Math.PI)*.7;ap.rotation.y=t*5;
      if(k>=1&&!this.c){this.c=1;ap.visible=false;sfx('crunch');burst(h.x,h.y-.2,h.z,fav?[0xff6fa5,0xffd166,0xffffff]:[0xffffff,0xfff3b0],fav?16:6,2.5);if(fav){setTimeout(()=>sfx('whinny'),300);for(let i=0;i<4;i++)floatHeart(h.x+(Math.random()-.5),h.y+.3,h.z);}}},
    end(){scene.remove(ap);feedN++;const done=feedN>=3;
      $('feedMsg').textContent=fav?`Mmm! ${FOODS.find(f=>f.id===id).n} joj je najdraža hrana! (${Math.min(feedN,3)} / 3)`:`Njam! (${Math.min(feedN,3)} / 3)`+(done?'':' Daj joj još nešto.');
      if(done&&!save.hearts.feed){finishCare('feed');$('feedMsg').textContent=`${uname()} je sita i sretna! Dobila si srce.`;}}};}
$('bFeedDone').onclick=()=>{sfx('click');enterStableUI();};
function enterStableUI(){mode='stable';anim&&anim.end&&anim.end();anim=null;brushTool.visible=false;play(rig,'Idle');showScreen('sStable');updateHearts();}
/* brushing mini game */
const brushTool=new THREE.Group();{box(.32,.02,0,.62,.1,.12,0xff6fa5,brushTool);sph(.64,.02,0,.08,.08,.08,0xff6fa5,brushTool);box(-.12,0,0,.42,.14,.24,0xfff0b8,brushTool);for(let i=0;i<6;i++)for(let k=0;k<3;k++)box(-.3+i*.07,-.12,-.07+k*.07,.03,.12,.03,0xffffff,brushTool);brushTool.visible=false;scene.add(brushTool);}
const BRUSH_BONES=['Head','Neck3','Neck2','Neck1','Torso3','Torso2','Torso','Back','Tail1','Tail2','Tail3','Tail4'];
const brush={x:0,y:0,px:null,py:null,prog:0,done:false,pad:false};
function openBrush(){if(anim)return;sfx('click');mode='brush';brush.prog=0;brush.done=false;brush.x=innerWidth*.5;brush.y=innerHeight*.45;brush.px=null;play(rig,'Idle_2',.6);
  $('brushBar').style.width='0%';$('brushMsg').textContent=padOn?'Pomiči palicu i drži A za češljanje! (B: natrag)':'Prstom ili mišem češljaj grivu i leđa!';showScreen('sBrush');}
renderer.domElement.addEventListener('pointermove',e=>{if(mode!=='brush')return;brush.x=e.clientX;brush.y=e.clientY;brush.pad=false;});
renderer.domElement.addEventListener('pointerdown',e=>{if(mode!=='brush')return;brush.x=e.clientX;brush.y=e.clientY;brush.px=null;brush.pad=false;});
const _ray=new THREE.Raycaster(),_v2=new THREE.Vector2(),_bp=new THREE.Vector3(),_cp=new THREE.Vector3();
function updateBrush(dt,inp){
  if(Math.abs(inp.ix)>.05||Math.abs(inp.iy)>.05){brush.x=Math.max(0,Math.min(innerWidth,brush.x+inp.ix*520*dt));brush.y=Math.max(0,Math.min(innerHeight,brush.y-inp.iy*520*dt));brush.pad=true;}
  const moved=brush.px===null?0:Math.hypot(brush.x-brush.px,brush.y-brush.py);brush.px=brush.x;brush.py=brush.y;
  _v2.set(brush.x/innerWidth*2-1,-(brush.y/innerHeight)*2+1);_ray.setFromCamera(_v2,camera);
  const pts=[];for(let i=0;i<BRUSH_BONES.length;i++){const b=rig.bones[BRUSH_BONES[i]];if(!b)continue;b.getWorldPosition(_bp);pts.push(_bp.clone());if(i>0&&i<8){const q=pts[pts.length-2];if(q)pts.push(q.clone().lerp(_bp,.5));}}
  let best=null,bd=1e9;for(const q of pts){const d=_ray.ray.distanceSqToPoint(q);if(d<bd){bd=d;best=q;}}
  const on=best&&Math.sqrt(bd)<.75;
  if(best){_ray.ray.closestPointToPoint(best,_cp);brushTool.position.copy(_cp).addScaledVector(_ray.ray.direction,-.35);}
  brushTool.visible=true;brushTool.quaternion.copy(camera.quaternion);brushTool.rotateZ(-.35+Math.sin(time*14)*(moved>2?.2:0));
  const rub=(moved>2||(brush.pad&&inp.j&&(Math.abs(inp.ix)+Math.abs(inp.iy)>.05||true)))&&on;
  if(rub&&!brush.done){brush.prog=Math.min(1,brush.prog+(brush.pad?dt*.15:Math.min(moved,30)*.00028));$('brushBar').style.width=(brush.prog*100).toFixed(0)+'%';
    if(Math.random()<.5)trail(brushTool.position.x,brushTool.position.y,brushTool.position.z,[0xfff3b0,0xffffff,0xffb3d1,0xc9b3ff]);if(Math.random()<.05)sfx('brush');
    if(brush.prog>=1){brush.done=true;sfx('heart');const h=new THREE.Vector3();rig.bones.Neck2.getWorldPosition(h);burst(h.x,h.y+.4,h.z,RAIN,40,4);play(rig,'Idle_Headlow',1);setTimeout(()=>{if(mode==='brush')play(rig,'Idle_2',.6);},1800);
      $('brushMsg').textContent=`${uname()} se sjaji kao duga! Dobila si srce.`;if(!save.hearts.brush){save.hearts.brush=true;store();}updateHearts();}}}
$('bBrushDone').onclick=()=>{sfx('click');enterStableUI();};
$('bRecolor').onclick=()=>{mode='create';buildCreate();showScreen('sCreate');};
$('bRide').onclick=()=>startRide(rideNext());
function buildCards(){const el=$('cards');el.innerHTML='';
  DECOR.forEach(d=>{const b=document.createElement('button');b.type='button';b.className='btn card';const own=save.owned.includes(d.id),wear=!!save.wear[d.id];
    b.classList.toggle('wear',wear);b.innerHTML=`<span>${d.n}</span><small>${own?(wear?'Nosi ✓':'Imaš'):d.gift?'🎁 Božićni poklon':GEM_SVG+' '+d.cost}</small>`;
    b.onclick=()=>{if(own){save.wear[d.id]=!wear;$('decMsg').textContent='';sfx('click');}
      else if(d.gift){$('decMsg').textContent='To dobiješ u božićnom poklonu u prosincu!';sfx('bonk');return;}
      else if(save.gems>=d.cost){save.gems-=d.cost;save.owned.push(d.id);save.wear[d.id]=true;$('decMsg').textContent=`Kupljeno: ${d.n}!`;sfx('heart');}
      else{$('decMsg').textContent=`Treba još ${d.cost-save.gems} dragulja. Idi jahati ili na utrku!`;sfx('bonk');return;}
      store();rebuildRig();placeStableActors();$('stGems').textContent=save.gems;const keep=d.id;buildCards();
      const nb=[...$('cards').children][DECOR.findIndex(x=>x.id===keep)];setFocus(nb);};
    el.appendChild(b);});}
$('bDecor').onclick=()=>{sfx('click');mode='decor';buildCards();$('decMsg').textContent=`Imaš ${save.gems} dragulja.`;showScreen('sDecor');};
$('bDecorDone').onclick=()=>{mode='stable';showScreen('sStable');$('stGems').textContent=save.gems;};
/* Leonin ormar */
function rebuildLeona(){const old=C1.leona;const par=old.parent;const nl=makeLeonaAny(lookOpts());castAll(nl);addOutline(nl);nl.position.copy(old.position);nl.rotation.copy(old.rotation);nl.scale.copy(old.scale);nl.visible=old.visible;
  if(par){par.remove(old);par.add(nl);}C1.leona=nl;if(leona===old)leona=nl;}
function buildDress(){const L=save.look;const hex=c=>'#'+c.toString(16).padStart(6,'0');
  const mk=(row,items,key,sw)=>{const el=$(row);el.innerHTML='';items.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.className='btn '+(sw?'sw':'namebtn');
    if(sw){const c=Array.isArray(it.c)?it.c:[it.c];b.style.background=c.length>1?`linear-gradient(135deg,${hex(c[0])} 55%,${hex(c[1])} 55%)`:hex(c[0]);b.setAttribute('aria-label',it.n);if(c[0]===0xffffff)b.style.borderColor='#e4d6f0';}else b.textContent=it.n;
    b.classList.toggle('sel',(L[key]||0)===i);b.onclick=()=>{L[key]=i;store();sfx('click');say(it.n,true);[...el.children].forEach((x,k)=>x.classList.toggle('sel',k===i));rebuildLeona();sparkLeona();};el.appendChild(b);});};
  mk('rowHs',HSTYLES,'hs');mk('rowHc',HCOLS,'hc',true);mk('rowOut',OUTFITS,'out');mk('rowOc',OCOLS,'oc',true);mk('rowHat',HATS,'hat');$('rowHat').lastChild.hidden=!save.xhat;
  $('bGlasses').classList.toggle('sel',!!L.gl);}
function sparkLeona(){const p=leona.position;burst(p.x,p.y+1.9,p.z,[0xffb3d1,0xfff3b0,0xc9b3ff],5,1.6);}
$('bGlasses').onclick=()=>{save.look.gl=save.look.gl?0:1;store();sfx('click');say(save.look.gl?'Naočale':'Bez naočala',true);rebuildLeona();buildDress();};
$('bLuck').onclick=()=>{const L=save.look,R=n=>Math.floor(Math.random()*n);L.hs=R(HSTYLES.length);L.hc=R(HCOLS.length);L.out=R(OUTFITS.length);L.oc=R(OCOLS.length);L.hat=R(HATS.length-(save.xhat?0:1));
  store();sfx('heart');say(`${OUTFITS[L.out].n} i ${HSTYLES[L.hs].n.toLowerCase()}!`,true);rebuildLeona();sparkLeona();buildDress();};
$('bDress').onclick=()=>{sfx('click');mode='dress';if(!save.look)save.look={hs:0,hc:0,out:0,oc:0,hat:0,gl:0};buildDress();placeStableActors();say('Leonin ormar. Odaberi frizuru i odjeću!',true);showScreen('sDress');};
$('bDressDone').onclick=()=>{sfx('click');mode='stable';placeStableActors();showScreen('sStable');say('Baš si lijepa, Leona!',true);};
function openPicker(kind){mode='worlds';const el=$('worldBtns');el.innerHTML='';$('pickTitle').textContent=kind==='race'?'Koja utrka?':'Kamo jašemo?';
  const list=kind==='race'?RACES:THEMES;
  el.className='cards wgrid';const hx=c=>'#'+c.toString(16).padStart(6,'0');
  const order=list.map((t,i)=>i);if(kind!=='race'&&xSeason())order.unshift(order.pop());
  order.forEach(i=>{const t=list[i];const b=document.createElement('button');b.type='button';
    const open=kind==='race'?raceOpen(i):(i<=save.maxWorld||!!t.special),T=kind==='race'?THEMES[t.theme]:t,cur=kind==='race'?i===0:i===rideNext();
    b.className='btn wcard'+(open?cur?' go':'':' lock');b.style.setProperty('--w1',hx(T.sky));b.style.setProperty('--w2',hx(T.grass));
    const fr=kind==='race'?'':`🦄 ${save.friends[i]||0}/3${save.done[i]?' ✔':''}`,tr=save.trophies[i],rs=kind==='race'?(tr?['','🥇','🥈','🥉'][tr]||`${tr}. mjesto`:RACE_PRIZE[i]&&!save.owned.includes(RACE_PRIZE[i])?'🎁':''):fr;
    b.innerHTML=`<span class="we">${open?kind==='race'?'🏁'+lvlIcon(t.theme):lvlIcon(i):'🔒'}</span><span class="wn">${t.name}</span><small>${open?rs:'zaključano'}</small>`;b.setAttribute('aria-label',t.name+(open?'':', zaključano'));
    b.onclick=()=>{if(!open){sfx('bonk');say('Još je zaključano. Prvo prođi prethodne svjetove.',true);return;}if(kind!=='race'&&!updateHearts()){$('wMsg').textContent='Prvo skupi 3 srca u štali.';sfx('bonk');return;}kind==='race'?startRace(i):startRide(i);};el.appendChild(b);});
  $('wMsg').textContent=kind==='race'?'Novu utrku otključaš kad prođeš novi svijet.':'';showScreen('sWorlds');}
$('bWorlds').onclick=()=>openPicker('world');
$('bRaces').onclick=()=>openPicker('race');
$('bWorldsBack').onclick=()=>{mode='stable';showScreen('sStable');};
function todLabel(){const t=TODS.find(q=>q[0]===(save.tod||'dan'))||TODS[0];$('bTod').textContent=t[1];$('bTod').hidden=!GFXON;}
$('bTod').onclick=()=>{const i=TODS.findIndex(q=>q[0]===(save.tod||'dan'));save.tod=TODS[(i+1)%TODS.length][0];store();todLabel();sfx('click');};todLabel();

/* ---------- riding & racing ---------- */
let P={x:0,y:0,z:0,vx:0,vz:0,vy:0,on:true,face:0,coy:0,buf:0,bonk:0,blink:0,dbl:false,land:0,safe:{x:0,y:0,z:0},ground:null,boost:0,inWater:false};
const dog={x:0,y:0,z:0,face:0,anim:0};const P1=P;
let camYaw=0,camPos=new THREE.Vector3(0,3,-8),camLook=new THREE.Vector3(),parts=[],rideState='play',stateT=0,time=0,ridesGems=0,isRace=false,race=null;
function clearWorld(){LUSH=null;STB=null;FTCARDS=[];LUSHU.on.value=0;scene.remove(world);world=new THREE.Group();scene.add(world);skyMesh=null;
  S=[];bones=[];gems=[];rings=[];springs=[];sweepers=[];movers=[];flies=[];foals=[];boosts=[];arches=[];castle=null;powers=[];for(const p of parts)scene.remove(p.m);parts=[];}
function setupPlayer(){
  rebuildRig();mountLeona();
  P.x=start.x;P.z=start.z;P.y=topAt(start.x,start.z);P.vx=P.vz=P.vy=0;P.face=start.face||0;P.on=true;P.safe={x:P.x,y:P.y,z:P.z};P.blink=0;P.bonk=0;P.boost=0;
  dog.x=P.x-2;dog.z=P.z-2;dog.y=P.y;camYaw=P.face;camPos.set(P.x-Math.sin(P.face)*12,P.y+6,P.z-Math.cos(P.face)*12);camLook.set(P.x,P.y+1.5,P.z);
}
function startRide(i){
  endDuo();P1.done=false;mode='ride';isRace=false;race=null;levelIdx=i;th=THEMES[i];clearWorld();rng=mulberry(500+i*41);WD={waterY:null,H:null};
  LEVELS[i]();placeBones(5);placePowers();scenery();finishWorld();setupPlayer();P.mag=0;P.sj=0;dog.dig=null;dog.carry=0;
  ridesGems=0;rideState='play';stateT=0;
  $('pGems').hidden=false;$('pFoals').hidden=false;$('pBones').hidden=false;$('pRace').hidden=true;$('rPlace').hidden=true;
  $('rWorld').textContent=`Svijet ${i+1}: ${th.name}`;updRideHud();showScreen('ride');
  banner(`Svijet ${i+1}`,th.name,save.wear.wings?'Drži A u zraku i leti!':th.msg);sfx('whinny');
}
function startRace(ri,duoRace){
  endDuo();P1.done=false;const R=RACES[ri];mode='ride';isRace=true;levelIdx=R.theme;th=THEMES[R.theme];clearWorld();rng=mulberry(900+ri*17);WD={waterY:null,H:null};
  buildRace(ri);scenery();finishWorld();setupPlayer();
  const s0=WD.at(WD.s0||0),nx=Math.cos(s0.ry),nz=-Math.sin(s0.ry);
  P.x=s0.x+nx*3.2;P.z=s0.z+nz*3.2;P.y=topAt(P.x,P.z);
  const rivals=duoRace?[]:RIVALS.map((r,k)=>{const rg=makeRig(r.body,r.mane,{bow:true});world.add(rg.wrap);return Object.assign({rig:rg,s:WD.s0||0,v:0,lap:0,done:false,time:0,y:0,x:0,z:0,face:s0.ry},r);});
  race={ri,rivals,cp:0,t:0,count:3.5,finished:false,order:[],progress:WD.s0||0,pS:WD.s0||0};
  ridesGems=0;rideState='count';stateT=0;
  $('pGems').hidden=true;$('pFoals').hidden=true;$('pBones').hidden=true;$('pRace').hidden=false;$('rPlace').hidden=false;
  $('rWorld').textContent=R.name;$('rLap').textContent=`Vrata 0 / ${arches.length}`;showScreen('ride');banner('3','Pripremi se!','');sfx('beep');
}
/* ---------- two players, split screen ---------- */
const P2STYLE=[{n:'Tata',rider:{hair:0x5a3a22,hair2:0x7a5232,shirt:0x3a86ff,hood:0x2f6fd6,zip:0xdbe8ff,legs:0x2b3a67,shoe:0x8ecae6,short:true},body:0xc4e6ff,mane:[0x3a86ff,0x8ecae6]},
  {n:'Mama',rider:{hair:0x3b2416,hair2:0x5a3a22,shirt:0xb08cff,hood:0x9d6ef0,zip:0xf0e6ff,legs:0x4a2c6b,shoe:0xc9b3ff},body:0xdcc8ff,mane:[0x9d4edd,0xffffff]},
  {n:'Prijateljica',rider:{hair:0x8a4b2a,hair2:0xb06a3a,shirt:0x7ed957,hood:0x5fbf3a,zip:0xeaffdf,legs:0x2f7a5a,shoe:0xffe066},body:0xc8f2dd,mane:[0x7ed957,0xffe066]}];
let p2style=0,CTX=null;const KEYS_TXT=$('keysTxt').textContent;const DUOKEY='leonin-jednorog-p2';try{p2style=+(localStorage.getItem(DUOKEY)||0)||0;}catch(e){}
const leona2Cache={};
function newP(){return {x:0,y:0,z:0,vx:0,vz:0,vy:0,on:true,face:0,coy:0,buf:0,bonk:0,blink:0,dbl:false,land:0,safe:{x:0,y:0,z:0},ground:null,boost:0,inWater:false};}
const C1={P:P1,camera:camera1,camPos,camLook,camYaw:0,uShadow,arrow,leona,rig:null,name:'Leona'};
const C2={P:newP(),camera:camera2,camPos:new THREE.Vector3(),camLook:new THREE.Vector3(),camYaw:0,uShadow:blob(),arrow:makeArrow(0x8ecae6),leona:null,rig:null,name:'Tata'};
C2.uShadow.visible=false;
function useCtx(c){P=c.P;camera=c.camera;camPos=c.camPos;camLook=c.camLook;camYaw=c.camYaw;uShadow=c.uShadow;arrow=c.arrow;leona=c.leona;rig=c.rig;CTX=c;}
function keepCtx(){if(!CTX)return;CTX.camYaw=camYaw;CTX.rig=rig;}
function duoView(){const W=innerWidth,H=innerHeight,land=W>=H*.9;
  for(const c of [camera1,camera2]){c.clearViewOffset();c.aspect=land?(W/2)/H:W/(H/2);c.fov=land?62:52;c.updateProjectionMatrix();}
  const h=$('duoHud');h.className=land?'land':'port';}
function setupDuo(){duo=true;keepCtx();
  const st=P2STYLE[p2style];C2.name=st.n;C1.rig=rig;
  if(!leona2Cache[p2style]){const L=makeLeonaAny(st.rider);castAll(L);addOutline(L);leona2Cache[p2style]=L;}
  if(C2.leona&&C2.leona.parent)C2.leona.parent.remove(C2.leona);C2.leona=leona2Cache[p2style];
  const r2=makeRig(st.body,st.mane,{bow:true,wings:save.wear.wings,flowers:true});scene.add(r2.wrap);C2.rig=r2;C2.P=newP();C2.P.wear={wings:save.wear.wings};
  P1.done=false;P1.wear=null;
  useCtx(C2);mountLeona();useCtx(C1);
  C2.uShadow.visible=true;$('keysTxt').textContent='Leona: W A S D + razmak · '+st.n+': strelice + Enter · ili dva kontrolera';$('duoN1').textContent='Leona';$('duoN2').textContent=st.n;$('duoHud').hidden=false;
  $('pFoals').hidden=true;$('pBones').hidden=true;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Math.min(1.25,PRMAX())));renderer.setSize(innerWidth,innerHeight);duoView();}
function placeP2(x,z,face){const Q=C2.P;Object.assign(Q,newP());Q.wear={wings:save.wear.wings};Q.x=x;Q.z=z;Q.y=topAt(x,z);Q.face=face;Q.safe={x:Q.x,y:Q.y,z:Q.z};
  C2.camYaw=face;C2.camPos.set(x-Math.sin(face)*12,Q.y+6,z-Math.cos(face)*12);C2.camLook.set(x,Q.y+1.5,z);}
function endDuo(){if(!duo)return;duo=false;keepCtx();useCtx(C1);
  if(C2.rig){C2.rig.wrap.parent&&C2.rig.wrap.parent.remove(C2.rig.wrap);C2.rig=null;}C2.uShadow.visible=false;C2.arrow.visible=false;$('duoHud').hidden=true;$('keysTxt').textContent=KEYS_TXT;
  renderer.setScissorTest(false);renderer.setPixelRatio(PRX());renderer.setSize(innerWidth,innerHeight);applyView();}
function startDuoRide(i){startRide(i);setupDuo();const f=P1.face,nx=Math.cos(f),nz=-Math.sin(f);placeP2(P1.x+nx*3,P1.z+nz*3,f);P1.x-=nx*1;P1.z-=nz*1;
  $('rWorld').textContent=`${th.name} · za dvoje`;banner(`Svijet ${i+1}`,th.name,'Jašite zajedno do dvorca!');duoHud();}
function startDuoRace(ri){startRace(ri,true);setupDuo();const s0=WD.at(WD.s0||0),nx=Math.cos(s0.ry),nz=-Math.sin(s0.ry);
  P1.x=s0.x+nx*2.6;P1.z=s0.z+nz*2.6;P1.y=topAt(P1.x,P1.z);placeP2(s0.x-nx*2.6,s0.z-nz*2.6,s0.ry);
  for(const c of [C1,C2]){c.P.cp=0;c.P.progress=WD.s0||0;c.P.done=false;}race.duo=true;$('rPlace').hidden=true;$('pRace').hidden=true;duoHud();}
function duoHud(){const nA=arches.length;
  for(const [k,c] of [[1,C1],[2,C2]]){const el=$('duoS'+k);if(isRace)el.textContent=c.P.done?`${c.P.place}. mjesto!`:`Vrata ${c.P.cp||0} / ${nA}`;else el.textContent='';}}
/* separate controls for each player */
const dprev=[{},{}];
function readDuo(){let pads=[];try{pads=[...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean);}catch(e){}
  const out=[];
  for(let k=0;k<2;k++){let ix=0,iy=0,j=false;
    if(k===0){if(keys.KeyA)ix-=1;if(keys.KeyD)ix+=1;if(keys.KeyW)iy+=1;if(keys.KeyS)iy-=1;j=!!(keys.Space||keys.ShiftLeft);ix+=touch.x;iy+=touch.y;j=j||touch.j;}
    else{if(keys.ArrowLeft)ix-=1;if(keys.ArrowRight)ix+=1;if(keys.ArrowUp)iy+=1;if(keys.ArrowDown)iy-=1;j=!!(keys.Enter||keys.ShiftRight||keys.Numpad0||keys.ControlRight);}
    const gp=pads[k];if(gp){const bt=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),ax=i=>{const v=gp.axes[i]||0;return Math.abs(v)<.3?0:Math.sign(v)*(Math.abs(v)-.3)/.7;};
      ix+=ax(0);iy-=ax(1);if(bt(14))ix-=1;if(bt(15))ix+=1;if(bt(12))iy+=1;if(bt(13))iy-=1;if(bt(7)&&iy<.5)iy=Math.max(iy,gp.buttons[7].value||1);if(bt(0)||bt(2)||bt(3))j=true;}
    const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;}
    const jp=j&&!dprev[k].j;dprev[k]={j};out.push({ix,iy,j,jp,ap:jp,bp:false,nav:{}});}
  return out;}
function updateDuoRace(dt){const nA=arches.length;
  P.fprog=trackProgress(P.x,P.z,P.fprog||0);fenceClamp(P,P.fprog);
  if(!P.done&&P.cp<nA){const na=arches[P.cp];const ax=Math.sin(na.ry),az=Math.cos(na.ry),dx=P.x-na.x,dz=P.z-na.z;
    if(Math.hypot(dx,dz)<7&&dx*ax+dz*az>-4.5){P.cp++;sfx('gem');burst(na.x,topAt(na.x,na.z)+4,na.z,RAIN,12,4);
      if(P.cp>=nA){P.done=true;race.order.push(CTX);P.place=race.order.length;sfx(P.place===1?'win':'found');burst(P.x,P.y+3,P.z,RAIN,50,7);
        banner(P.place===1?`${CTX.name} pobjeđuje!`:`${CTX.name} je u cilju!`,P.place===1?'Prvo mjesto!':'Bravo!','',true,true);setTimeout(()=>{if(rideState==='play')banner('','','',false);},1600);
        if(race.order.length>=2){rideState='finish';stateT=0;}else race.firstT=race.t;}}}
  if(!P.done&&P.cp<nA){const nxt=arches[P.cp];arrow.visible=true;arrow.position.set(P.x,P.y+.15,P.z);arrow.rotation.y=Math.atan2(nxt.x-P.x,nxt.z-P.z);}else arrow.visible=false;}
function showDuoResults(){mode='results';const ord=race.order.slice();for(const c of [C1,C2])if(!ord.includes(c))ord.push(c);
  const col=c=>c===C1?BODY[save.body].c:P2STYLE[p2style].body;const hex=c=>'#'+c.toString(16).padStart(6,'0');
  const w=ord[0];$('resTitle').textContent=`${w.name} pobjeđuje!`;save.gems+=30;store();
  $('resList').innerHTML=ord.map((c,i)=>`<div class="res${c===C1?' me':''}"><b>${i+1}.</b><span class="dot" style="background:${hex(col(c))}"></span>${c===C1?`Leona i ${uname()}`:c.name}</div>`).join('');
  $('resMsg').innerHTML='Nagrada za utrku: 30 dragulja';endDuo();showScreen('sResults');banner('','','',false);}
function updateDuo(dt,inps){
  const counting=isRace&&rideState==='count';
  if(counting){const c=Math.min(3,Math.ceil(3.5-stateT));if(c!==race.lastC){race.lastC=c;if(c>0){banner(String(c),'Pripremi se!','');sfx('beep');}else{banner('KRENI!','','');sfx('go');}}
    if(stateT>=3.5){rideState='play';stateT=0;setTimeout(()=>{if(rideState==='play')banner('','','',false);},700);}}
  if(rideState==='play'&&!isRace&&stateT>2.8&&$('bnT').textContent.startsWith('Svijet'))banner('','','',false);
  if(rideState==='play'&&isRace){race.t+=dt;if(race.firstT!==undefined&&race.t-race.firstT>25&&race.order.length<2){rideState='finish';stateT=0;}}
  [C1,C2].forEach((c,k)=>{useCtx(c);const inp=inps[k];
    if(counting)updateRide(dt,inp,false);
    else if(rideState==='play'){updateRide(dt,P.done?NOINP:inp,!P.done);if(isRace)updateDuoRace(dt);
      else if(castle&&Math.hypot(P.x-castle.door.x,P.z-castle.door.z)<3.4){rideState='win';stateT=0;sfx('win');burst(P.x,P.y+3,P.z,RAIN,70,8);save.gems+=ridesGems;tire();store();
        const got=gems.filter(g=>g.got).length;banner(`Bravo, ${c===C1?'Leona':c.name}!`,`Skupili ste ${got} od ${gems.length} dragulja`,'',true,true);ridesGems=0;}}
    else updateRide(dt,NOINP,false);
    animateRide(dt);camRide(dt);keepCtx();});
  useCtx(C1);updateFoals(dt);animateWorld(dt);duoHud();
  if(rideState==='win'){if(stateT>1.2){$('bnH').hidden=false;$('bnH').textContent='A: natrag u štalu';if(inps[0].jp||inps[1].jp)enterStable();}}
  if(rideState==='finish'&&stateT>2.6)showDuoResults();
  followSun(P.x,P.y,P.z);updateSparks(time,P.x,P.y,P.z,th?th.spark:0xffffff);}
function renderDuo(){moodTick();syncLeonas();fxUpdate();lushCenters.length=0;[C1,C2].forEach(c=>{useCtx(c);lushCenters.push([P.x,P.z]);});useCtx(C1);lushUpdate();const W=innerWidth,H=innerHeight,land=W>=H*.9;renderer.setScissorTest(true);
  [C1,C2].forEach((c,k)=>{useCtx(c);const v=land?[k*W/2,0,W/2,H]:[0,k?0:H/2,W,H/2];renderer.setViewport(...v);renderer.setScissor(...v);
    followSun(P.x,P.y,P.z);if(skyMesh)skyMesh.position.copy(camera.position);updateHorn(rig);renderer.render(scene,camera);});
  useCtx(C1);renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);}
function openDuo(){sfx('click');mode='duo';
  const sr=$('p2Row');sr.innerHTML='';P2STYLE.forEach((st,i)=>{const b=document.createElement('button');b.type='button';b.className='btn namebtn'+(i===p2style?' sel':'');b.textContent=st.n;
    b.onclick=()=>{p2style=i;try{localStorage.setItem(DUOKEY,String(i));}catch(e){}sfx('click');[...sr.children].forEach((x,k)=>x.classList.toggle('sel',k===i));};sr.appendChild(b);});
  const el=$('duoBtns');el.innerHTML='';
  RACES.forEach((r,i)=>{const open=raceOpen(i);if(!open)return;const b=document.createElement('button');b.type='button';b.className='btn gold';b.textContent=`Utrka: ${r.name}`;b.onclick=()=>startDuoRace(i);el.appendChild(b);});
  THEMES.forEach((t,i)=>{if(i>Math.min(save.maxWorld,THEMES.length-1)&&!t.special)return;const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=`${i+1}. ${t.name}`;b.onclick=()=>startDuoRide(i);el.appendChild(b);});
  $('duoMsg').innerHTML=padOn?'Igrač 1: prvi kontroler · Igrač 2: drugi kontroler (ili strelice i Enter)':'Igrač 1: W A S D i razmak · Igrač 2: strelice i Enter<br>(ili dva kontrolera)';
  showScreen('sDuo');}
$('bDuo').onclick=openDuo;$('bDuoBack').onclick=()=>{sfx('click');mode='stable';showScreen('sStable');};
function updRideHud(){$('rGems').textContent=`${gems.filter(g=>g.got).length} / ${gems.length}`;$('rFoals').textContent=`${foals.filter(f=>f.found).length} / ${foals.length}`;$('rBones').textContent=`${bones.filter(b=>b.got).length} / ${bones.length}`;}
$('bHome').onclick=()=>{if(!isRace){save.gems+=ridesGems;ridesGems=0;}tire();store();enterStable();};
const R=.8;
function pushOut(p){for(const s of S){if(s.one)continue;if(p.y>=s.top-.45||p.y+2.2<=s.bottom)continue;
  if(s.t==='box'){const cx=Math.max(s.x0,Math.min(p.x,s.x1)),cz=Math.max(s.z0,Math.min(p.z,s.z1)),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
    if(d<R&&d>1e-5){const k=(R-d)/d;p.x+=dx*k;p.z+=dz*k;}else if(d<=1e-5){const l=p.x-s.x0,r=s.x1-p.x,f=p.z-s.z0,b=s.z1-p.z,m=Math.min(l,r,f,b);
      if(m===l)p.x=s.x0-R;else if(m===r)p.x=s.x1+R;else if(m===f)p.z=s.z0-R;else p.z=s.z1+R;}}
  else{const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz),rr=s.r+R;if(d<rr){if(d<1e-5)p.x+=rr;else{const k=(rr-d)/d;p.x+=dx*k;p.z+=dz*k;}}}}}
const SPKM={};function spkMat(c){return SPKM[c]||(SPKM[c]=new THREE.SpriteMaterial({map:glowTex,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));}
function burst(x,y,z,cols,n,spd=5){for(let i=0;i<n;i++){if(parts.length>260)break;const m=new THREE.Sprite(spkMat(cols[i%cols.length]));const sz=.35+Math.random()*.35;m.scale.set(sz,sz,sz);m.position.set(x,y,z);scene.add(m);
  const a=Math.random()*Math.PI*2,e=Math.random()*1.2;parts.push({m,sz,vx:Math.cos(a)*spd*Math.cos(e),vy:1.5+Math.random()*spd,vz:Math.sin(a)*spd*Math.cos(e),life:.8+Math.random()*.5,max:1.3});}}
function trail(x,y,z,cols,spd=1){if(parts.length>260)return;const m=new THREE.Sprite(spkMat(cols[Math.floor(Math.random()*cols.length)]));const sz=.25+Math.random()*.25;m.scale.set(sz,sz,sz);
  m.position.set(x+(Math.random()-.5)*.8,y+(Math.random()-.5)*.4,z+(Math.random()-.5)*.8);scene.add(m);parts.push({m,sz,vx:0,vy:-.3*spd,vz:0,life:.7,max:.7,float:true,sprite:true});}
/* ---------- magic effects: rainbow trail, dust, jump/landing rings, gem pops ---------- */
const FXT=(()=>{const mk=(f)=>{const c=document.createElement('canvas');c.width=c.height=64;f(c.getContext('2d'));return new THREE.CanvasTexture(c);};
  return {star:mk(x=>{const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
      x.fillStyle='#fff';x.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,r=i%2?7:24;x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}x.fill();}),
    ring:mk(x=>{x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=5;x.beginPath();x.arc(32,32,26,0,6.283);x.stroke();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=10;x.beginPath();x.arc(32,32,24,0,6.283);x.stroke();}),
    heart:mk(x=>{x.fillStyle='#fff';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(4,34,10,8,32,22);x.bezierCurveTo(54,8,60,34,32,54);x.fill();}),
    dust:mk(x=>{const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);})};})();
let FXL=[];const FXM={};
function fxMat(tex,c,add){const k=tex+'|'+c+'|'+add;return FXM[k]||(FXM[k]=new THREE.SpriteMaterial({map:FXT[tex],color:c,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));}
function fxSpawn(tex,c,add,x,y,z,o){if(!GFXON||FXL.length>320)return;const m=new THREE.Sprite(fxMat(tex,c,add).clone());m.position.set(x,y,z);scene.add(m);
  FXL.push(Object.assign({m,t:0,life:.8,s0:.3,s1:.3,vx:0,vy:0,vz:0,g:0,a0:1,rot:0},o));}
function fxFlat(x,y,z,c,s1,life){if(!GFXON)return;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:FXT.ring,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);FXL.push({m,t:0,life,s0:.4,s1,vx:0,vy:0,vz:0,g:0,a0:.55,flat:true});}
function fxGem(x,y,z,c){fxSpawn('ring',0xffffff,true,x,y,z,{s0:.3,s1:2.4,life:.4,a0:.55});fxSpawn('ring',c,true,x,y,z,{s0:.2,s1:1.8,life:.5,a0:.7});
  for(let i=0;i<10;i++){const a=i/10*6.283;fxSpawn('star',i%2?0xffffff:c,true,x,y,z,{s0:.55,s1:.1,life:.7+Math.random()*.3,vx:Math.cos(a)*3.2,vy:2+Math.random()*2.5,vz:Math.sin(a)*3.2,g:6});}}
function fxJump(x,y,z,big){fxFlat(x,y+.08,z,big?0xffd6f0:0xfff3d0,big?3.4:2.2,.45);const n=big?14:8;for(let i=0;i<n;i++){const a=Math.random()*6.283;fxSpawn('star',RAIN[i%6],true,x+Math.cos(a)*.5,y+.3,z+Math.sin(a)*.5,{s0:.45,s1:.05,life:.6,vx:Math.cos(a)*2.5,vy:1.5+Math.random()*2,vz:Math.sin(a)*2.5,g:5});}}
function fxSplash(x,y,z,big){for(let i=0;i<(big?16:5);i++){const a=Math.random()*6.283,sp=big?3:1.6;fxSpawn('dust',i%3?0xe8f8ff:0xffffff,false,x+Math.cos(a)*.4,y+.2,z+Math.sin(a)*.4,{s0:.22,s1:.08,life:.6+Math.random()*.3,vx:Math.cos(a)*sp,vy:3+Math.random()*(big?4:2.5),vz:Math.sin(a)*sp,g:14,a0:.9});}}
function fxDust(x,y,z,c,big){for(let i=0;i<(big?7:1);i++){const a=Math.random()*6.283,sp=big?2.2:.5;fxSpawn('dust',c,false,x+(Math.random()-.5)*.5,y+.2,z+(Math.random()-.5)*.5,{s0:big?.5:.35,s1:big?1.8:1.3,life:big?.7:.6,vx:Math.cos(a)*sp,vy:.5+Math.random()*.4,vz:Math.sin(a)*sp,a0:big?.55:.45});}}
let fxLast=0;function fxUpdate(){const now=performance.now(),dt=Math.min(.05,(now-(fxLast||now))/1000);fxLast=now;
  for(const f of FXL){f.t+=dt;const k=Math.min(1,f.t/f.life);f.vy-=f.g*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;f.vx*=1-dt*1.5;f.vz*=1-dt*1.5;
    const s=f.s0+(f.s1-f.s0)*(1-Math.pow(1-k,2));f.m.scale.set(s,s,s);f.m.material.opacity=f.a0*(1-k*k);if(f.m.material.rotation!==undefined&&!f.flat)f.m.material.rotation+=dt*2;if(k>=1){scene.remove(f.m);f.m.material.dispose();if(f.flat)f.m.geometry.dispose();}}
  FXL=FXL.filter(f=>f.t<f.life);
  for(const r of RIBBONS)if(!r.used)r.mesh.visible=false;for(const r of RIBBONS)r.used=false;}
/* rainbow ribbon trail behind the unicorn */
const RIBBONS=[];const RB_N=40;
function ribbonFor(p){if(p._rb)return p._rb;const bands=6,vpc=bands*2,pos=new Float32Array(RB_N*vpc*3),col=new Float32Array(RB_N*vpc*4),idx=[];const C=new THREE.Color();
  for(let i=0;i<RB_N;i++)for(let b=0;b<bands;b++){C.setHex(RAIN[b]);for(let e=0;e<2;e++){const v=i*vpc+b*2+e;col[v*4]=C.r;col[v*4+1]=C.g;col[v*4+2]=C.b;col[v*4+3]=1;}}
  for(let i=0;i<RB_N-1;i++)for(let b=0;b<bands;b++){const a=i*vpc+b*2,c=(i+1)*vpc+b*2;idx.push(a,c,a+1,a+1,c,c+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('col',new THREE.BufferAttribute(col,4));g.setIndex(idx);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{op:{value:0}},vertexShader:'attribute vec4 col;varying vec4 vC;void main(){vC=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float op;varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb*1.05+.05,vC.a*op*.8);}'});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh);const r={mesh,hist:[],op:0,used:false};RIBBONS.push(r);return p._rb=r;}
function updateRibbon(p,dt,on){if(!GFXON)return;const r=ribbonFor(p);r.used=true;r.mesh.visible=true;r.op+=((on?1:0)-r.op)*Math.min(1,dt*(on?3:2));
  const bx=p.x-Math.sin(p.face)*1.2,bz=p.z-Math.cos(p.face)*1.2,by=p.y+.85;const h=r.hist;h.unshift([bx,by,bz]);if(h.length>RB_N)h.length=RB_N;while(h.length<RB_N)h.push(h[h.length-1]);
  const pos=r.mesh.geometry.attributes.position,col=r.mesh.geometry.attributes.col,bw=.11;
  for(let i=0;i<RB_N;i++){const q=h[i],q2=h[Math.min(RB_N-1,i+1)],q0=h[Math.max(0,i-1)];let dx=q0[0]-q2[0],dz=q0[2]-q2[2];const l=Math.hypot(dx,dz);if(l<1e-4){dx=Math.sin(p.face);dz=Math.cos(p.face);}else{dx/=l;dz/=l;}
    const nx=dz,nz=-dx,fade=1-i/(RB_N-1),w=bw*(.6+.4*fade),wob=Math.sin(i*.35-time*6)*.06*(1-fade);
    for(let b=0;b<6;b++)for(let e=0;e<2;e++){const v=i*12+b*2+e,o=(2.5-b-e+.5)*w;pos.setXYZ(v,q[0]+nx*o,q[1]+wob+Math.abs(o)*.25,q[2]+nz*o);col.setW(v,fade*fade*(i<2?i/2:1));}}
  pos.needsUpdate=true;col.needsUpdate=true;r.mesh.material.uniforms.op.value=r.op;}
function updateSweepers(dt){for(const s of sweepers){const o=s.amp*Math.sin(time*s.w+s.ph),nx=s.mx+s.dx*o,nz=s.mz+s.dz*o;s.vx=(nx-s.x)/Math.max(dt,1e-4);s.vz=(nz-s.z)/Math.max(dt,1e-4);
  s.x=nx;s.z=nz;s.g.position.set(nx,topAt(nx,nz)+s.r+Math.sin(time*2+s.ph)*.15,nz);s.roll.rotation.y=Math.atan2(s.vx,s.vz);}}
function updateRide(dt,inp,canMove){
  if(P.bonk>0)P.bonk-=dt;if(P.blink>0)P.blink-=dt;if(P.boost>0)P.boost-=dt;
  let turn=inp.ix,fwd=inp.iy;if(P.bonk>0||!canMove){turn=0;fwd=0;}
  turn=Math.sign(turn)*Math.pow(Math.abs(turn),1.7);
  P.turnV=(P.turnV||0)+(turn*1.65-(P.turnV||0))*Math.min(1,dt*7);P.face-=P.turnV*dt;
  if(P.on&&P.ground&&P.ground.bridge){const b=P.ground.bridge;let a=b.ang,d=a-P.face;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>Math.PI/2){a+=Math.PI;d=Math.atan2(Math.sin(a-P.face),Math.cos(a-P.face));}
    if(Math.abs(turn)<.5)P.face+=d*Math.min(1,dt*3);
    const ux=Math.sin(b.ang),uz=Math.cos(b.ang),rx=P.x-b.x1,rz=P.z-b.z1,along=rx*ux+rz*uz,cx=b.x1+ux*along,cz=b.z1+uz*along;P.x+=(cx-P.x)*Math.min(1,dt*2.5);P.z+=(cz-P.z)*Math.min(1,dt*2.5);}
  const sp=(isRace?12.5:11.5)*(P.boost>0?1.45:1)*(P.inWater?.7:1);let v=fwd>=0?Math.max(fwd,Math.abs(turn)*.45)*sp:fwd*4;
  if(P.boost>0)v=Math.max(v,sp*.85);
  P.onIce=!!(WD.ice&&P.on&&!P.ground&&Math.hypot(P.x-WD.ice[0],P.z-WD.ice[1])<WD.ice[2]-3);
  if(P.onIce&&Math.hypot(P.vx,P.vz)>4&&Math.random()<.3)trail(P.x,P.y+.2,P.z,[0xffffff,0xd8f0ff]);
  if(GFXON&&P.on&&Math.hypot(P.vx,P.vz)>6&&Math.random()<.22)trail(P.x-Math.sin(P.face)*.9,P.y+.2,P.z-Math.cos(P.face)*.9,[0xfff3b0,0xffffff,0xffb3d1,0xc9b3ff]);
  const k=Math.min(1,dt*(P.onIce?1.3:P.on?6:5));
  if(P.bonk<=0&&!(P.aim&&!P.on)){P.vx+=(Math.sin(P.face)*v-P.vx)*k;P.vz+=(Math.cos(P.face)*v-P.vz)*k;}
  P.x+=P.vx*dt;P.z+=P.vz*dt;pushOut(P);
  if(WD.H){const r=Math.hypot(P.x-WD.cx,P.z-WD.cz),lim=WD.R-10;if(r>lim){P.x=WD.cx+(P.x-WD.cx)/r*lim;P.z=WD.cz+(P.z-WD.cz)/r*lim;}}
  else{const r=Math.hypot(P.x,P.z-15);if(r>WD.R){P.x*=WD.R/r;}}
  P.coy=P.on?.12:P.coy-dt;P.buf=inp.jp?.15:P.buf-dt;
  if(canMove&&P.buf>0&&P.coy>0){P.vy=14.5*(P.sj>0?1.4:1);P.on=false;P.coy=0;P.buf=0;P.dbl=true;P.air=3;sfx('jump');dayHit('jump');fxJump(P.x,P.y,P.z,false);fxDust(P.x,P.y,P.z,0xf3e3c8,true);play(rig,'Gallop_Jump',1.3,.15,true);}
  else if(canMove&&inp.jp&&!P.on&&P.coy<=0&&(P.air==null?P.dbl:P.air>0)){P.vy=14*(P.sj>0?1.3:1);P.air=(P.air==null?1:P.air)-1;P.dbl=P.air>0;P.buf=0;sfx('magic');fxJump(P.x,P.y+.4,P.z,true);burst(P.x,P.y+.6,P.z,RAIN,16,3);}
  if(P.on)P.aim=null;
  let g=26;if(P.vy>0&&!inp.j&&!P.aim&&!P.flying)g=46;
  const wings=!!(P.wear||save.wear).wings&&canMove;
  P.flying=wings&&inp.j&&!P.on&&!P.aim&&!(P.dbl&&P.vy>8);
  if(P.flying){const above=P.y-Math.max(terrainAt(P.x,P.z),WD.waterY!==null?WD.waterY:-1e9);const tv=above<18?6.5:0;P.vy+=(tv-P.vy)*Math.min(1,dt*3)+g*dt;if(Math.random()<.5)trail(P.x-Math.sin(P.face)*1.2,P.y+1.4,P.z-Math.cos(P.face)*1.2,[0xffffff,0xffe7f3,0xfff3b0]);}
  const glide=canMove&&inp.j&&P.vy<0&&!P.on&&!P.flying;P.glide=glide||(wings&&!P.on&&!inp.j&&P.vy<0);
  const prevY=P.y;P.vy=Math.max(P.glide?(glide?-3.2:-5):-30,P.vy-g*dt);if(glide&&Math.random()<.4)trail(P.x,P.y+1,P.z,RAIN);P.y+=P.vy*dt;
  const gr=groundAt(P.x,P.z,Math.max(prevY,P.y)),gs=gSolid,wasOn=P.on,fall=P.vy;
  P.on=false;if(P.vy<=0&&P.y<=gr){P.y=gr;P.vy=0;P.on=true;P.ground=gs;P.dbl=false;P.air=3;if(!wasOn&&fall<-7){if(fall<-13)buzz(12);P.land=Math.min(1,-fall/22);fxDust(P.x,P.y,P.z,0xf3e3c8,true);fxFlat(P.x,P.y+.08,P.z,0xfff3d0,2,.35);}}
  else if(P.on===false&&wasOn&&P.vy<=0&&P.y-gr<.6&&P.y>gr){P.y=gr;P.vy=0;P.on=true;}
  const wasWater=P.inWater;P.inWater=WD.waterY!==null&&WD.H&&P.on&&WD.H(P.x,P.z)<WD.waterY-.1&&!gs;
  if(P.inWater&&Math.hypot(P.vx,P.vz)>2&&Math.random()<.35)burst(P.x+(Math.random()-.5),WD.waterY+.1,P.z+(Math.random()-.5),[0xbfe9ff,0x8fd3ff],1,1.6);
  if(P.inWater&&!wasWater){sfx('splash');fxSplash(P.x,WD.waterY,P.z,true);}
  if(P.inWater){P._rip=(P._rip||0)-dt;const mv=Math.hypot(P.vx,P.vz);if(P._rip<=0){P._rip=mv>3?.16:.6;fxFlat(P.x-Math.sin(P.face)*.6,WD.waterY+.06,P.z-Math.cos(P.face)*.6,0xdff4ff,mv>3?3.2:2.2,1.1);if(mv>3)fxSplash(P.x+Math.sin(P.face)*.9,WD.waterY,P.z+Math.cos(P.face)*.9,false);}}
  if(P.on){for(const s of springs)if(Math.hypot(P.x-s.x,P.z-s.z)<1.9&&Math.abs(P.y-s.y)<.35){P.vy=24;P.on=false;P.dbl=true;P.air=3;s.t=.35;sfx('boing');P.aim=S.filter(q=>q.one&&q.t==='box'&&!q.mover&&Math.hypot((q.x0+q.x1)/2-s.x,(q.z0+q.z1)/2-s.z)<16).sort((a,b)=>Math.hypot((a.x0+a.x1)/2-s.x,(a.z0+a.z1)/2-s.z)-Math.hypot((b.x0+b.x1)/2-s.x,(b.z0+b.z1)/2-s.z))[0]||null;if(P.aim){const tx=(P.aim.x0+P.aim.x1)/2,tz=(P.aim.z0+P.aim.z1)/2,h=P.aim.top-P.y,gg=26,disc=24*24-2*gg*h;const t=disc>0?(24+Math.sqrt(disc))/gg:1.6;P.vx=(tx-P.x)/t;P.vz=(tz-P.z)/t;P.face=Math.atan2(tx-P.x,tz-P.z);}play(rig,'Gallop_Jump',1,.15,true);}
    let ok=!gs||!gs.one;for(const [ox,oz] of [[1,0],[-1,0],[0,1],[0,-1]])if(Math.abs(groundAt(P.x+ox,P.z+oz,P.y)-P.y)>.4)ok=false;
    if(ok)P.safe={x:P.x,y:P.y,z:P.z};}
  if(P.y<-12){sfx('oops');P.x=P.safe.x;P.y=P.safe.y+.05;P.z=P.safe.z;P.vx=P.vz=P.vy=0;P.blink=1.2;if(P===P1){dog.x=P.x-1;dog.z=P.z-1;dog.y=P.y;}}
  for(const w of sweepers){const d=Math.hypot(P.x-w.x,P.z-w.z);
    if(d<w.r+R&&P.y<w.g.position.y+w.r-.3&&P.bonk<=0&&!(P.ground&&P.ground.bridge)){const n=d>.01?1/d:1;P.vx=(P.x-w.x)*n*8;P.vz=(P.z-w.z)*n*8;P.vy=7;P.on=false;P.bonk=.45;P.blink=.6;sfx('bonk');}}
  for(const it of gems){if(it.got)continue;if(Math.hypot(it.x-P.x,it.z-P.z)<1.5&&Math.abs(it.y-(P.y+1.4))<1.7){it.got=true;world.remove(it.m);ridesGems++;sfx('gem');dayHit('gem');P.cheer=1;fxGem(it.x,it.y,it.z,it.c||0xff8fc8);burst(it.x,it.y,it.z,[0xffffff,GEMC[0],GEMC[1]],6,3);updRideHud();}}
  const cy=P.y+1.8;
  for(const r of rings){if(r.got)continue;const dx=P.x-r.x,dz=P.z-r.z,ax=Math.sin(r.ry),az=Math.cos(r.ry);const along=dx*ax+dz*az,side=dx*az-dz*ax;
    if(Math.abs(along)<1.2&&Math.hypot(side,cy-r.y)<1.7){r.got=true;ridesGems+=5;sfx('ring');P.cheer=1.6;fxGem(r.x,r.y,r.z,0xffd166);fxGem(r.x,r.y,r.z,0xff8fc8);burst(r.x,r.y,r.z,[0xffd166,0xfff3b0,0xffffff],24,5);world.remove(r.g);
      banner('+5','Zvjezdani prsten!','',true,true);setTimeout(()=>{if(rideState==='play')banner('','','',false);},900);}}
  if(!isRace)powerTick(dt);
  for(const b of boosts){if(Math.hypot(P.x-b.x,P.z-b.z)<2.2&&P.boost<=0.3){P.boost=1.6;sfx('boost');burst(P.x,P.y+.5,P.z,RAIN,14,4);}}
  for(const f of foals){if(f.found)continue;if(Math.hypot(P.x-f.x,P.z-f.z)<3){f.found=true;noteFriend();dayHit('foal');world.remove(f.beacon);sfx('found');burst(f.x,f.y+1.5,f.z,[0xff6fa5,0xffd166,0xffffff],30,5);
    const n=foals.filter(q=>q.found).length;banner(`${n} / ${foals.length}`,n<foals.length?'Pronašla si malog jednoroga!':'Svi mali jednorozi su s tobom!','',true,true);
    setTimeout(()=>{if(rideState==='play')banner('','','',false);},1500);updRideHud();}}
}
function updateFoals(dt){
  let k=0;
  for(const f of foals){const R2=f.rig;R2.mixer.update(dt);
    if(!f.found){f.heart.rotation.y+=dt*2;f.heart.position.y=2.4+Math.sin(time*2+f.ph)*.2;
      if(f.rig.cur!=='Idle'&&f.rig.cur!=='Eating')play(R2,'Idle');if(Math.random()<.003)play(R2,R2.cur==='Idle'?'Eating':'Idle');continue;}
    k++;const back=[0,.6,3.2,3.4][k]||4,side=[0,3,4.6,-4.4][k]||3;const tx=P.x-Math.sin(P.face)*back+Math.cos(P.face)*side,tz=P.z-Math.cos(P.face)*back-Math.sin(P.face)*side;
    const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);if(d>25){f.x=tx;f.z=tz;}
    const v=Math.min(d*3,16);if(d>.1){f.x+=dx/d*v*dt;f.z+=dz/d*v*dt;}
    const ty=groundAt(f.x,f.z,f.y+1.2);f.y+=((ty>-8?ty:(P.on?P.y:f.y))-f.y)*Math.min(1,dt*8);
    if(d>.6){const a=Math.atan2(dx,dz);let df=a-f.face;df=Math.atan2(Math.sin(df),Math.cos(df));f.face+=df*Math.min(1,dt*7);}
    f.rig.wrap.position.set(f.x,f.y,f.z);f.rig.wrap.rotation.y=f.face;
    play(R2,v>5?'Gallop':v>.8?'Walk':'Idle',v>5?v/11:Math.max(.6,v/3));}
}

/* race logic */
function trackProgress(x,z,hint){const P2=WD.path,L=WD.cum,n=P2.length;let best=hint,bd=1e9;
  for(let i=0;i<n-1;i++){const a=P2[i],b=P2[i+1];const vx=b[0]-a[0],vz=b[1]-a[1],l=vx*vx+vz*vz;let t=l?((x-a[0])*vx+(z-a[1])*vz)/l:0;t=Math.max(0,Math.min(1,t));
    const d=Math.hypot(x-(a[0]+vx*t),z-(a[1]+vz*t));const s=L[i]+(L[i+1]-L[i])*t;const pen=Math.abs(s-hint)>45?60:0;
    if(d+pen<bd){bd=d+pen;best=s;}}return best;}
const FENCE_W=6.8;
function raceFence(LL){const posts=[],rails=[];const step=2.6;
  for(const sd of [-1,1]){let prev=null;
    for(let s=0;s<=LL+.01;s+=step){const p=WD.at(Math.min(s,LL-.01)),nx=Math.cos(p.ry),nz=-Math.sin(p.ry);const onB=WD.bridges.some(b=>s>b[0]-2&&s<b[1]+2);
      if(onB){prev=null;continue;}const x=p.x+nx*FENCE_W*sd,z=p.z+nz*FENCE_W*sd,y=topAt(x,z);posts.push([x,y,z]);
      if(prev){const dx=x-prev[0],dz=z-prev[2],len=Math.hypot(dx,dz);if(len<step*2.2)rails.push([(x+prev[0])/2,(y+prev[1])/2,(z+prev[2])/2,len,Math.atan2(dx,dz),y-prev[1]]);}prev=[x,y,z];}}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const pm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.11,.13,1.25,8),mat(0xffffff),posts.length);posts.forEach((p,i)=>{m4.compose(new THREE.Vector3(p[0],p[1]+.6,p[2]),q.identity(),new THREE.Vector3(1,1,1));pm.setMatrixAt(i,m4);});
  pm.castShadow=true;world.add(pm);
  for(const [hy,c] of [[.55,0xffd6e8],[1.0,0xff9ec7]]){const rm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(c),rails.length);
    rails.forEach((r,i)=>{e.set(-Math.atan2(r[5],r[3]),r[4],0,'YXZ');q.setFromEuler(e);m4.compose(new THREE.Vector3(r[0],r[1]+hy,r[2]),q,new THREE.Vector3(.09,.11,r[3]+.15));rm.setMatrixAt(i,m4);});rm.castShadow=true;world.add(rm);}
  for(const p of posts)if(Math.random()<.12){sph(p[0],p[1]+1.3,p[2],.2,.2,.2,[0xff6fa5,0xffe066,0x9ef0ff][Math.floor(Math.random()*3)]);}}
function fenceClamp(Q,prog){const p=WD.at(prog),nx=Math.cos(p.ry),nz=-Math.sin(p.ry),d=(Q.x-p.x)*nx+(Q.z-p.z)*nz,lim=FENCE_W-.9;
  if(Math.abs(d)>lim){const over=d-Math.sign(d)*lim;Q.x-=nx*over;Q.z-=nz*over;const vn=Q.vx*nx+Q.vz*nz;if(Math.sign(vn)===Math.sign(d)){Q.vx-=nx*vn;Q.vz-=nz*vn;}}}
function updateRace(dt){
  const rc=race,TL=WD.trackLen;
  rc.progress=trackProgress(P.x,P.z,rc.progress);fenceClamp(P,rc.progress);
  const nA=arches.length;
  if(rc.cp<nA){const na=arches[rc.cp];const ax=Math.sin(na.ry),az=Math.cos(na.ry),dx=P.x-na.x,dz=P.z-na.z;
    if(Math.hypot(dx,dz)<7&&dx*ax+dz*az>-4.5){rc.cp++;sfx('gem');burst(na.x,topAt(na.x,na.z)+4,na.z,RAIN,12,4);$('rLap').textContent=`Vrata ${rc.cp} / ${nA}`;
      if(rc.cp>=nA&&!rc.finished){finishPlayer();}
      else if(WD.laps>1&&rc.cp===WD.gpl){banner('2. krug!','Još jedan krug do cilja!','',true,true);sfx('ring');setTimeout(()=>{if(rideState==='play')banner('','','',false);},1400);}
      else if(rc.cp===nA-1){banner('Još malo!','Cilj je ispred tebe!','',true,true);setTimeout(()=>{if(rideState==='play')banner('','','',false);},1300);}}}
  const pS=Math.min(rc.progress,rc.cp<nA?arches[rc.cp].s+2:TL);rc.pS=pS;
  for(const r of rc.rivals){
    if(!r.done){const diff=pS-r.s;let target=12.3*r.skill+Math.max(-2.4,Math.min(3,diff*.06));if(diff<-16)target-=1.8;
      if(WD.bridges.some(b=>r.s>b[0]&&r.s<b[1]))target*=.92;
      r.v+=(target-r.v)*Math.min(1,dt*1.5);r.s+=r.v*dt;if(r.s>=TL-8){r.done=true;r.finishT=rc.t;if(!rc.order.includes(r.n))rc.order.push(r.n);}}
    else{r.v=Math.max(0,r.v-dt*7);r.s=Math.min(TL-.1,r.s+r.v*dt);}
    const p=WD.at(r.s),q=WD.at(r.s+2),nx=Math.cos(p.ry),nz=-Math.sin(p.ry),lane=r.lane+Math.sin(rc.t*.5+r.skill*10)*.8;
    r.x=p.x+nx*lane;r.z=p.z+nz*lane;
    let hop=0;for(const h of WD.hurdles){const d=r.s-h;if(d>-4&&d<4)hop=Math.max(hop,Math.cos(d/4*Math.PI/2)*2.2);}
    r.y=topAt(r.x,r.z)+hop;r.face=Math.atan2(q.x-p.x,q.z-p.z);
    const dx=P.x-r.x,dz=P.z-r.z,d=Math.hypot(dx,dz);if(d<1.6&&d>.01&&Math.abs(P.y-r.y)<1.5){P.x+=dx/d*(1.6-d)*.6;P.z+=dz/d*(1.6-d)*.6;}
    r.rig.wrap.position.set(r.x,r.y,r.z);r.rig.wrap.rotation.y=r.face;play(r.rig,r.done&&r.v<1?'Idle_2':hop>.3?'Gallop_Jump':'Gallop',hop>.3?1.4:Math.max(.5,r.v/11));r.rig.mixer.update(dt);}
  if(!rc.finished){const ahead=rc.rivals.filter(r=>r.done||r.s>pS).length;$('rPlace').textContent=`${ahead+1}.`;}
  if(rc.cp<nA){const nxt=arches[rc.cp];arrow.visible=true;arrow.position.set(P.x,P.y+.15,P.z);arrow.rotation.y=Math.atan2(nxt.x-P.x,nxt.z-P.z);}else arrow.visible=false;
}
function finishPlayer(){const rc=race;rc.order.push('ME');rc.finished=true;rideState='finish';stateT=0;
  rc.order=rc.order.filter(n=>n!=='ME');const ahead=rc.rivals.filter(r=>r.done).length;rc.order.splice(ahead,0,'ME');const place=ahead+1;const reward=[50,30,20,10][place-1];save.gems+=reward;
  rc.prize=null;if(place===1){const pid=RACE_PRIZE[rc.ri];if(pid&&!save.owned.includes(pid)){save.owned.push(pid);save.wear[pid]=true;rc.prize=DECOR.find(d=>d.id===pid);rebuildRigSoon=true;}}
  if(!save.trophies[rc.ri]||place<save.trophies[rc.ri])save.trophies[rc.ri]=place;tire();store();
  sfx(place===1?'win':'found');burst(P.x,P.y+3,P.z,RAIN,70,8);rc.place=place;rc.reward=reward;
  banner(place===1?'Pobjeda!':`${place}. mjesto`,place===1?`${uname()} je najbrži jednorog!`:'Bravo, Leona!','',true,true);}
function showResults(){const rc=race;mode='results';
  const rest=rc.rivals.filter(r=>!rc.order.includes(r.n)).sort((a,b)=>b.s-a.s).map(r=>r.n);const order=rc.order.concat(rest);
  const col=n=>n==='ME'?BODY[save.body].c:RIVALS.find(r=>r.n===n).body;const hex=c=>'#'+c.toString(16).padStart(6,'0');
  $('resTitle').textContent=rc.place===1?'Pobjeda!':`${rc.place}. mjesto!`;
  $('resList').innerHTML=order.map((n,i)=>`<div class="res${n==='ME'?' me':''}"><b>${i+1}.</b><span class="dot" style="background:${hex(col(n))}"></span>${n==='ME'?`Leona i ${uname()}`:n}</div>`).join('');
  $('resMsg').innerHTML=`Nagrada: ${rc.reward} dragulja`+(rc.place<=3?' i pehar na polici u štali!':'')+(rc.prize?`<br>🎁 Posebna nagrada: <b>${rc.prize.n}</b>! Jednorog ju već nosi.`:(rc.place===1&&RACE_PRIZE[rc.ri]?'':(RACE_PRIZE[rc.ri]&&!save.owned.includes(RACE_PRIZE[rc.ri])?`<br>Pobijedi za posebnu nagradu: ${DECOR.find(d=>d.id===RACE_PRIZE[rc.ri]).n}!`:'')));if(rc.prize)say(`Bravo! Osvojila si nagradu: ${rc.prize.n}!`,true);showScreen('sResults');banner('','','',false);}
$('bRaceAgain').onclick=()=>race.duo?startDuoRace(race.ri):startRace(race.ri);
$('bResDone').onclick=()=>enterStable();

/* ---------- animation ---------- */
let blinkT=2;
function poseLeonaRiding(run,air){const U=leona.userData;
  U.legs.forEach((l,i)=>{const s=i?1:-1;l.hip.rotation.set(-1.35,0,s*.85);l.knee.rotation.x=1.45;});
  U.arms.forEach((a,i)=>{a.sh.rotation.x=-1.0+(air?-.6:0)+Math.sin(time*3+i)*.05;a.sh.rotation.z=(i?-1:1)*.15;a.el.rotation.x=-.6;});
  U.torso.rotation.x=.18+.14*run;U.torso.rotation.y=0;U.hips.position.y=.56;U.head.rotation.x=-.25*run-.05;U.head.rotation.y=0;
  U.pony.rotation.x=.3+Math.sin(time*12)*.3*run+(air?.5:0);if(U.skirt){U.skirt.scale.set(1.15,.55,1.15);U.skirt.position.y=.06;}}
function poseLeonaStanding(){const U=leona.userData;
  U.legs.forEach(l=>{l.hip.rotation.set(0,0,0);l.knee.rotation.x=.05;});
  if(!(anim&&anim.kind==='pet'))U.arms.forEach((a,i)=>{a.sh.rotation.x=Math.sin(time*1.6+i)*.06;a.sh.rotation.z=(i?1:-1)*.1;a.el.rotation.x=-.2;});
  U.torso.rotation.set(0,0,0);U.torso.scale.y=1+Math.sin(time*2.2)*.015;U.hips.position.y=.56;U.head.rotation.set(Math.sin(time*.9)*.05,0,Math.sin(time*1.3)*.06);
  U.pony.rotation.x=.15+Math.sin(time*3)*.06;if(U.skirt){U.skirt.scale.set(1,1,1);U.skirt.position.y=0;U.skirt.rotation.y=Math.sin(time*1.7)*.08;}}
function dogBones(dt,tx,tz){let x=tx,z=tz,sniff=false;dog.dig=null;
  if(!isRace&&rideState==='play'&&bones.length){let best=null,bd=24;for(const b of bones){if(b.got)continue;const d=Math.hypot(b.x-P.x,b.z-P.z);if(d<bd&&Math.abs(b.y-P.y)<7){bd=d;best=b;}}
    if(best){sniff=true;const ang=Math.atan2(P.x-best.x,P.z-best.z);x=best.x+Math.sin(ang)*.9;z=best.z+Math.cos(ang)*.9;
      if(!best.hinted){best.hinted=true;banner('Vau vau!','Zara je nešto nanjušila. Dojaši do nje!','',true,true);setTimeout(()=>{if(rideState==='play'&&$('bnT').textContent==='Vau vau!')banner('','','',false);},1800);}
      if(Math.hypot(dog.x-x,dog.z-z)<1.3){dog.dig=best;best.gl.visible=Math.sin(time*8)>-.3;dog.barkT=(dog.barkT||0)-dt;if(dog.barkT<=0){dog.barkT=1.3;sfx('bark');barkBubble.visible=true;dog.bubT=.6;}}}
    for(const b of bones){if(b.got||Math.hypot(P.x-b.x,P.z-b.z)>2.8||Math.abs(P.y-b.y)>3)continue;b.got=true;b.g.remove(b.b);b.gl.visible=false;ridesGems+=3;sfx('found');setTimeout(()=>sfx('bark'),250);
      burst(b.x,b.y+.6,b.z,[0xfff3b0,0xffffff,0xff6fa5],18,4);carryBone.visible=true;dog.carry=3.5;const n=bones.filter(q=>q.got).length;
      banner(`Kost ${n} / ${bones.length}`,n<bones.length?'Zara je presretna! +3 dragulja':'Sve kosti! Zara je najsretnija psica!','',true,true);setTimeout(()=>{if(rideState==='play')banner('','','',false);},1600);updRideHud();}}
  if(dog.bubT>0){dog.bubT-=dt;if(dog.bubT<=0)barkBubble.visible=false;}
  if(dog.carry>0){dog.carry-=dt;if(dog.carry<=0)carryBone.visible=false;}
  return {x,z,sniff};}
function animateDog(dt,tx,tz,ty,happy,sniff){
  const dx=tx-dog.x,dz=tz-dog.z,dd=Math.hypot(dx,dz);if(dd>(sniff?40:18)&&P.on){dog.x=tx;dog.z=tz;dog.y=ty;}
  const dsp=Math.min(dd*4,15);if(dd>.05){dog.x+=dx/dd*dsp*dt;dog.z+=dz/dd*dsp*dt;}
  const dgr=groundAt(dog.x,dog.z,dog.y+1.2);const yy=dgr>-1e8&&dgr>-8?dgr:(P.on?ty:dog.y);dog.y+=(yy-dog.y)*Math.min(1,dt*8);
  const a=dd>.3?Math.atan2(dx,dz):Math.atan2(P.x-dog.x,P.z-dog.z);let df=a-dog.face;df=Math.atan2(Math.sin(df),Math.cos(df));dog.face+=df*Math.min(1,dt*(dd>.3?8:3));
  const drun=Math.min(1,dsp/6);dog.anim+=dt*Math.max(drun,.05);
  zara.position.set(dog.x,dog.y+(happy?Math.abs(Math.sin(time*6+1))*.35:0),dog.z);zara.rotation.y=dog.face;
  const Z=zara.userData,dph=dog.anim*15;Z.legs.forEach((l,i)=>{l.rotation.x=Math.sin(dph+[0,.5,Math.PI,Math.PI+.5][i])*.85*drun;});
  Z.body.position.y=.48+Math.abs(Math.sin(dph))*.07*drun;Z.body.rotation.x=Math.sin(dph)*.12*drun;
  Z.head.rotation.z=Math.sin(time*.7)*.25*(1-drun);Z.ears.forEach((e,i)=>{e.rotation.x=Math.sin(dph+i)*.45*drun-.1;});
  Z.tail.rotation.z=Math.sin(time*(happy||dog.dig?24:16))*.6;Z.tongue.visible=drun>.3||happy;
  if(dog.dig&&drun<.3){Z.body.rotation.x=.35;Z.head.rotation.z=0;Z.legs[0].rotation.x=Math.sin(time*28)*.9-.4;Z.legs[1].rotation.x=Math.sin(time*28+Math.PI)*.9-.4;if(Math.random()<.25)burst(dog.x+Math.sin(dog.face)*.6,dog.y+.2,dog.z+Math.cos(dog.face)*.6,[0xc9a27a,0xe6c9a0],1,1.5);}
  dShadow.position.set(dog.x,dog.y+.03,dog.z);dShadow.scale.setScalar(.42);
}
function animateRide(dt){
  const happy=rideState==='win'||(rideState==='finish')||!!P.done;const sp=Math.hypot(P.vx,P.vz),run=Math.min(1,sp/11),air=!P.on;
  P.land=Math.max(0,P.land-dt*4);
  rig.wrap.position.set(P.x,P.y-P.land*.1,P.z);rig.wrap.rotation.y=P.face;rig.wrap.visible=!(P.blink>0&&Math.floor(P.blink*12)%2);
  if(!(rig.once&&rig.acts[rig.once].isRunning())){
    if(happy&&sp<1)play(rig,'Idle_2',1);else if(air)play(rig,'Gallop',.6);else if(sp>5)play(rig,'Gallop',Math.max(.7,sp/10));else if(sp>.6)play(rig,'Walk',Math.max(.6,sp/2.6));else play(rig,'Idle');}
  {const W=P.wear||save.wear;if(GFXON&&sp>3&&(W.startrail||W.hearttrail||W.snowtrail)&&Math.random()<.5){const hx=P.x-Math.sin(P.face)*1.3+(Math.random()-.5)*.6,hz=P.z-Math.cos(P.face)*1.3+(Math.random()-.5)*.6;
    if(W.startrail)fxSpawn('star',[0xfff3b0,0xffffff,0xffd166][Math.floor(Math.random()*3)],true,hx,P.y+.8+Math.random()*.8,hz,{s0:.45,s1:.05,life:.9,vy:.4,g:-.3});
    if(W.snowtrail)fxSpawn('star',Math.random()<.5?0xffffff:0xbfe6ff,true,hx,P.y+.6+Math.random()*1.1,hz,{s0:.4,s1:.12,life:1.3,vy:-.1,g:.5});
    if(W.hearttrail)fxSpawn('heart',[0xff6fa5,0xff9ec7,0xffc2dc][Math.floor(Math.random()*3)],false,hx,P.y+.9+Math.random()*.8,hz,{s0:.38,s1:.08,life:1,vy:.7,g:-.4,a0:.95});}}
  updateRibbon(P,dt,mode==='ride'&&(sp>9.5||P.boost>0||P.flying||(air&&P.vy>4)));
  if(GFXON&&!air&&sp>6&&Math.random()<sp*.03){const onPath=WD&&WD.path&&th.path&&polyDist(P.x,P.z,WD.path,WD.loop)<2.6;const sand=WD&&WD.H&&WD.waterY!==null&&WD.H(P.x,P.z)<WD.waterY+.35;
    if(onPath||sand||!WD.H)fxDust(P.x-Math.sin(P.face)*.8+(Math.random()-.5)*.6,P.y,P.z-Math.cos(P.face)*.8,onPath?new THREE.Color(th.path).lerp(new THREE.Color(0xffffff),.3).getHex():sand?0xfff0cf:0xffffff,false);}
  rig.mixer.update(dt);updateHorn(rig);
  rig.wings.forEach(w=>{w.g.rotation.z=w.s*(P.flying?Math.sin(time*11)*.7+.2:air?Math.sin(time*6)*.25+.35:Math.sin(time*2)*.08-.15);});
  poseLeonaRiding(run,air);
  blinkT-=dt;const bl=blinkT<0?.12:1;if(blinkT<-.13)blinkT=2+Math.random()*3;leona.userData.eyes.forEach(e=>e.scale.y=happy?.35:bl);
  if(happy)leona.userData.arms.forEach((a,i)=>{a.sh.rotation.x=-2.7+Math.sin(time*9+i*2)*.3;a.el.rotation.x=-.2;});
  else if(P.cheer>0){P.cheer-=dt;const a=leona.userData.arms[1]||leona.userData.arms[0];const k=Math.min(1,P.cheer*3);a.sh.rotation.x=-2.6*k;a.sh.rotation.z=(Math.sin(time*16)*.35-.2)*k;a.el.rotation.x=-.3*k;leona.userData.eyes.forEach(e=>e.scale.y=.35);}
  const pg=groundAt(P.x,P.z,P.y+.1);uShadow.visible=pg>-1e8;uShadow.position.set(P.x,(pg>-1e8?pg:0)+.04,P.z);uShadow.scale.set(.9,1.5,1);uShadow.rotation.z=-P.face;
  uShadow.scale.multiplyScalar(Math.max(.3,1-(P.y-pg)*.06));
  const tx=P.x-Math.sin(P.face)*2.4-Math.cos(P.face)*1.8,tz=P.z-Math.cos(P.face)*2.4+Math.sin(P.face)*1.8;
  if(P===P1){const sn=dogBones(dt,tx,tz);
  animateDog(dt,sn.x,sn.z,P.y,happy||dog.carry>0,sn.sniff);zara.visible=rig.wrap.visible;dShadow.visible=zara.visible;}
  if(!isRace){if(castle&&!happy){const hx=castle.door.x-P.x,hz=castle.door.z-P.z;arrow.visible=Math.hypot(hx,hz)>12;arrow.position.set(P.x,P.y+.15,P.z);arrow.rotation.y=Math.atan2(hx,hz);}else arrow.visible=false;}
  else if(rideState!=='play')arrow.visible=false;
}
function animateWorld(dt){updateCritters(dt);animSea(dt);
  for(const it of gems)if(!it.got){it.m.rotation.y+=dt*2;it.m.position.y=it.y+Math.sin(time*2.5+it.ph)*.15;}
  for(const r of rings)if(!r.got){r.g.children.forEach((c,i)=>{if(i&&c.isMesh)c.rotation.z+=dt*2;});r.g.rotation.z+=dt*.5;}
  for(const s of springs){if(s.t>0)s.t-=dt;const c=s.t>0?Math.sin((.35-s.t)/.35*Math.PI)*.15:0;s.top.position.y=.36-c;s.coil.scale.y=.24*(1-c*2);}
  for(const f of flies){
    if(f.hop){f.g.position.y=f.y+Math.abs(Math.sin(time*2.4+f.ph))*.6;f.g.rotation.z=Math.sin(time*2.4+f.ph)*.08;continue;}
    if(f.ball){f.g.position.y=f.y+Math.abs(Math.sin(time*2+f.ph))*1.5;f.g.rotation.x+=dt;continue;}
    if(f.spinTop){f.g.rotation.y+=dt*9;f.g.rotation.z=Math.sin(time*1.5+f.ph)*.12;continue;}
    if(f.train){f.cars.forEach((c,k)=>{const a=time*.18-k*.105;c.position.set(f.cx+Math.cos(a)*f.R,f.y,f.cz+Math.sin(a)*f.R);c.rotation.y=-a+Math.PI;if(!f.col)f.col=[];let q=f.col[k];if(!q){q=f.col[k]={t:'cyl',x:0,z:0,r:1.25,top:f.y+2.1,bottom:f.y-2,deco:true};S.push(q);}q.x=c.position.x;q.z=c.position.z;});continue;}
    if(f.spect){f.rig.mixer.update(dt);if(Math.random()<.004)play(f.rig,f.rig.cur==='Idle'?'Idle_2':'Idle');continue;}
    if(f.fish){const a=time*.32*f.dir+f.ph,x=f.x+Math.cos(a)*f.r,z=f.z+Math.sin(a)*f.r;f.g.position.set(x,f.y+Math.sin(time*1.3+f.ph)*.3,z);f.g.rotation.y=Math.atan2(-Math.sin(a)*f.dir,Math.cos(a)*f.dir);f.tail.rotation.y=Math.sin(time*10+f.ph)*.45;continue;}
    if(f.swan){const a=time*.2+f.ph;const x=f.x+Math.cos(a)*f.r,z=f.z+Math.sin(a)*f.r;f.g.position.set(x,(WD.waterY!==null?WD.waterY:0)+Math.sin(time*2+f.ph)*.03,z);f.g.rotation.y=-a;}
    else if(f.bf){const a=time*.6+f.ph;const x=f.x+Math.cos(a)*f.r,z=f.z+Math.sin(a*1.3)*f.r;f.g.position.set(x,f.y+Math.sin(time*2+f.ph)*.5,z);f.g.rotation.y=a+Math.PI/2;
      const fl=Math.sin(time*18+f.ph)*.9;f.l.rotation.z=fl;f.r2.rotation.z=-fl;}
    else{f.g.position.set(f.x+Math.sin(time*.8+f.ph)*f.r,f.y+Math.sin(time*1.3+f.ph*2)*.4,f.z+Math.cos(time*.7+f.ph)*f.r);if(f.spin)f.g.rotation.y=time*1.2+f.ph;}}
  if(WD&&WD.spin)for(const q of WD.spin){if(q.pulse){const k=1+Math.sin(time*3)*.06;q.m.scale.setScalar(k);q.m.rotation.z=Math.sin(time*.8)*.05;q.m.children.forEach((c,i)=>{if(i>2)c.rotation.z+=dt*1.5;});q.m.rotation.y=Math.sin(time*.5)*.25;}else q.m.rotation.y+=dt*q.s;}
  if(castle)castle.star.rotation.y+=dt;if(WD&&WD.clouds)WD.clouds.rotation.y+=dt*.006;
  if(mode==='ride'&&WD&&WD.stones){let lit=0;for(const st of WD.stones){if(st.lit){lit++;st.gl.material.opacity=.75+Math.sin(time*3+st.x)*.25;continue;}
      if(Math.hypot(P.x-st.x,P.z-st.z)<3.2&&Math.abs(P.y-st.y)<3){st.lit=true;lit++;st.m.color.setHex(0xfff3b0);st.gl.visible=true;st.gl.material=st.gl.material.clone();
        const n=WD.stones.filter(q=>q.lit).length;const f=520*Math.pow(2,(n%12)/12);tone(f,f,.18,'sine',.06);tone(f*1.5,f*1.5,.2,'sine',.04,.06);burst(st.x,st.y+.4,st.z,[0xfff3b0,0xffffff],5,2);
        if(n===WD.stones.length){ridesGems+=20;sfx('win');banner('+20','Upalila si sve zvjezdane kamenčiće!','',true,true);setTimeout(()=>{if(rideState==='play')banner('','','',false);},1800);}}}}
  if(WD&&WD.shoot){const sh=WD.shoot;sh.t+=dt;if(sh.t>0&&sh.t<1.3){if(!sh.on){sh.on=true;const a=Math.random()*6.3;sh.a=[Math.cos(a)*300,150+Math.random()*80,Math.sin(a)*300];sh.d=[-Math.sin(a)*240,-60,Math.cos(a)*240];}
      const k0=sh.t/1.3;sh.sps.forEach((q,i)=>{const k=Math.max(0,k0-i*.025);q.visible=true;q.position.set(sh.a[0]+sh.d[0]*k,sh.a[1]+sh.d[1]*k,sh.a[2]+sh.d[2]*k);const z=12-i*1.2;q.scale.set(z,z,z);q.material.opacity=Math.sin(k0*Math.PI)*(1-i/9);});}
    else if(sh.t>=1.3){sh.sps.forEach(q=>q.visible=false);sh.on=false;sh.t=-(3+Math.random()*5);}}
  for(const p of parts){p.life-=dt;if(!p.float)p.vy-=9*dt;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;if(p.m.isSprite){const k=Math.max(0,p.life/(p.max||1));p.m.scale.setScalar(p.sz*(.4+.6*k));p.m.material.opacity=1;}else p.m.rotation.y+=dt*3;if(p.life<=0)scene.remove(p.m);}
  parts=parts.filter(p=>p.life>0);
}
function camRide(dt){
  let tp,tl;
  if(rideState==='play'||rideState==='count'){let d=P.face-camYaw;d=Math.atan2(Math.sin(d),Math.cos(d));camYaw+=d*Math.min(1,dt*2.6);
    const fx=Math.sin(camYaw),fz=Math.cos(camYaw);tp=new THREE.Vector3(P.x-fx*(camera.aspect<1?11.5:9.5),P.y+(camera.aspect<1?6:5),P.z-fz*(camera.aspect<1?11.5:9.5));tl=new THREE.Vector3(P.x+fx*4,P.y+2,P.z+fz*4);}
  else{tp=new THREE.Vector3(P.x+Math.sin(P.face)*8.5,P.y+3.4,P.z+Math.cos(P.face)*8.5);tl=new THREE.Vector3(P.x,P.y+2,P.z);}
  const k=Math.min(1,dt*5);camPos.lerp(tp,k);camLook.lerp(tl,k);
  const gh=WD.H?WD.H(camPos.x,camPos.z):-1e9;if(camPos.y<gh+1.2)camPos.y=gh+1.2;
  camera.position.copy(camPos);camera.lookAt(camLook);
}
function camStable(dt,orbit){
  if(mode==='foals'||mode==='room'){modeCam(dt);return;}
  if(mode==='castle'){const port=camera.aspect<1;const ox=port?0:7;const tp=new THREE.Vector3(ox+Math.sin(time*.12)*6,port?11:8.5,port?34:25),tl=new THREE.Vector3(ox,port?3.5:4.2,-6);const k=Math.min(1,dt*2);camPos.lerp(tp,k);camLook.lerp(tl,k);camera.position.copy(camPos);camera.lookAt(camLook);return;}
  if(mode==='dress'){const port=camera.aspect<1,a=-.23,lx=leona.position.x,lz=leona.position.z,d=port?4.6:3.4;const tp=new THREE.Vector3(lx+Math.sin(a)*d,port?1.7:1.45,lz+Math.cos(a)*d),tl=new THREE.Vector3(lx,port?.7:.85,lz);
    const k=Math.min(1,dt*3);camPos.lerp(tp,k);camLook.lerp(tl,k);camera.position.copy(camPos);camera.lookAt(camLook);return;}
  const close=mode==='create'||mode==='decor'||mode==='worlds';const port=camera.aspect<1;
  const tp=orbit?new THREE.Vector3(Math.sin(time*.2)*9,3.6,Math.cos(time*.2)*9):mode==='brush'?new THREE.Vector3(-.3,2.4,port?7.4:5.2):mode==='feed'?new THREE.Vector3(-.6,2.7,port?8:6.4):close?new THREE.Vector3(3.4,3,6.8):new THREE.Vector3(1.4,3.4,9.2);
  const tl=mode==='brush'?new THREE.Vector3(-.3,port?1.3:1.6,0):mode==='feed'?new THREE.Vector3(.5,port?.3:.7,.6):close?new THREE.Vector3(0,1.8,0):new THREE.Vector3(.3,1.8,0);
  if(window.__stOv){const o=window.__stOv;camera.position.set(o[0],o[1],o[2]);camera.lookAt(o[3],o[4],o[5]);return;}
  const k=Math.min(1,dt*3);camPos.lerp(tp,k);camLook.lerp(tl,k);camera.position.copy(camPos);camera.lookAt(camLook);
}

/* ---------- boot ---------- */
$('bStart').onclick=()=>{if(mode==='loading')return;audioInit();sfx('whinny');say(save.made?`Bok Leona! ${uname()} te čeka u štali.`:'Bok Leona! Napravi svog jednoroga.',true);if(save.made)enterStable();else{mode='create';buildCreate();buildStable();mode='create';showScreen('sCreate');}};
function boot(){
  const bin=Uint8Array.from(atob(window.HORSE_B64),c=>c.charCodeAt(0)).buffer;
  const go=()=>new THREE.GLTFLoader().parse(bin,'',g=>{HORSE=g;try{smoothHorse(glamOn());}catch(e){}buildStable();mode='title';camPos.set(9,4,9);$('loading').style.opacity=0;setTimeout(()=>$('loading').remove(),500);requestAnimationFrame(frame);},
    e=>{$('loading').textContent='Igra se nije učitala. Pokušaj ponovno otvoriti stranicu.';});
  if(window.LEONA_B64){const lb=Uint8Array.from(atob(window.LEONA_B64),c=>c.charCodeAt(0)).buffer;
    new THREE.GLTFLoader().parse(lb,'',g=>{LEONA_G=g;try{rebuildLeona();}catch(e){console.warn(e);}
      const goEnv=()=>{if(window.ENV_B64){const eb=Uint8Array.from(atob(window.ENV_B64),c=>c.charCodeAt(0)).buffer;new THREE.GLTFLoader().parse(eb,'',e=>{ENV_G=e;go();},e=>{console.warn(e);go();});}else go();};
      if(window.ZARA_B64){const zb=Uint8Array.from(atob(window.ZARA_B64),c=>c.charCodeAt(0)).buffer;new THREE.GLTFLoader().parse(zb,'',z=>{ZARA_G=z;try{swapZaraModel();}catch(e){console.warn(e);}goEnv();},e=>{console.warn(e);goEnv();});}else goEnv();},e=>{console.warn(e);go();});}else go();
}
let last=performance.now();
function frame(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;
  const inp=readInput();if(inp.php&&(mode==='ride'||mode==='stable'))photoReq=true;
  if(duo&&mode==='ride'){time+=dt;stateT+=dt;windU.value=time;updateSweepers(dt);updateDuo(dt,readDuo());if(duo)renderDuo();else draw();}
  else{update(dt,inp);draw();}if(photoReq){photoReq=false;capturePhoto();}requestAnimationFrame(frame);
}
const NOINP={ix:0,iy:0,j:false,jp:false,ap:false,bp:false,nav:{}};
function update(dt,inp){time+=dt;stateT+=dt;windU.value=time;
  if(mode==='fly'){updateFly(dt,inp);return;}
  if(mode==='cave'){updateCave(dt,inp);return;}
  if(mode!=='ride'){
    if(mode!=='brush'){if(inp.nav.l)nav(-1,0);if(inp.nav.r)nav(1,0);if(inp.nav.u)nav(0,-1);if(inp.nav.d)nav(0,1);}
    if((inp.ap&&mode!=='brush')||(inp.jp&&mode==='title')){if(mode==='title')$('bStart').click();else if(focusEl&&!focusEl.disabled)focusEl.click();}
    if(inp.bp){if(mode==='duo')$('bDuoBack').click();else if(mode==='album')$('bAlbumBack').click();else if(mode==='photo')$('bPhotoBack').click();else if(mode==='decor')$('bDecorDone').click();else if(mode==='dress')$('bDressDone').click();else if(mode==='worlds')$('bWorldsBack').click();else if(mode==='castle')$('bCastleBack').click();else if(mode==='stickers')$('bStickBack').click();else if(mode==='foals')$('bFoalsBack').click();else if(mode==='room')$('bRoomBack').click();else if(mode==='gift')$('bGiftOk').hidden?$('giftBox').click():$('bGiftOk').click();else if(mode==='stable'&&stGrp)$('bStUp').click();else if(mode==='feed')$('bFeedDone').click();else if(mode==='brush')$('bBrushDone').click();}
    if(mode==='brush')updateBrush(dt,inp);
    if(mode==='castle')castleTick(dt);
    modeTick(dt);
    $('titleHint').textContent=padOn?'Pritisni A za početak':matchMedia('(pointer:coarse)').matches?'Dodirni „Kreni!”':'Pritisni A ili Enter za početak';
    if(anim){anim.t+=dt;anim.update(anim.t);if(anim.t>=anim.dur){const a=anim;anim=null;a.end&&a.end();if(a.kind!=='feedOne'){finishCare(a.kind);}else play(rig,'Idle');}}
    if(rig){if(mode==='create'||mode==='decor')rig.wrap.rotation.y+=dt*.5;else{const ty=mode==='brush'?-1.45:mode==='feed'?.5:-.6;rig.wrap.rotation.y+=(ty-rig.wrap.rotation.y)*Math.min(1,dt*3);}rig.mixer.update(dt);}
    if(mode==='results')poseLeonaRiding(0,false);else poseLeonaStanding();
    if(mode==='dress')leona.rotation.y=-.23+Math.sin(time*.7)*.55;
    blinkT-=dt;const bl=blinkT<0?.12:1;if(blinkT<-.13)blinkT=2+Math.random()*3;leona.userData.eyes.forEach(e=>e.scale.y=bl);
    leona.visible=!(mode==='create'||mode==='decor'||mode==='brush');if(mode!=='brush')brushTool.visible=false;zara.visible=mode!=='results';
    const Z=zara.userData;Z.tail.rotation.z=Math.sin(time*9)*.5;Z.head.rotation.z=Math.sin(time*.7)*.25;Z.tongue.visible=false;Z.legs.forEach(l=>l.rotation.x=0);
    uShadow.visible=false;dShadow.visible=false;arrow.visible=false;
    if(mode==='results'&&race){for(const r of race.rivals){r.rig.mixer.update(dt);}camRide(dt);}else camStable(dt,mode==='title');
    if(mode==='foals'||mode==='room')rig.wrap.visible=false;
    animateWorld(dt);followSun(0,0,0);updateSparks(time,0,0,0,0xffe6f3);
  }else{
    updateSweepers(dt);
    if(isRace&&rideState==='count'){const c=Math.min(3,Math.ceil(3.5-stateT));if(c!==race.lastC){race.lastC=c;if(c>0){banner(String(c),'Pripremi se!','');sfx('beep');}else{banner('KRENI!','','');sfx('go');}}
      if(stateT>=3.5){rideState='play';stateT=0;setTimeout(()=>{if(rideState==='play')banner('','','',false);},700);}
      updateRide(dt,inp,false);updateRaceIdle(dt);}
    else if(rideState==='play'){if(!isRace&&stateT>2.8&&$('bnT').textContent.startsWith('Svijet'))banner('','','',false);
      updateRide(dt,inp,true);if(isRace){race.t+=dt;updateRace(dt);}
      if(glamOn()&&Math.hypot(P.vx,P.vz)>5&&Math.random()<dt*16){const mc=rigMane();burst(P.x-Math.sin(P.face)*1.7+(Math.random()-.5)*.6,P.y+1.2+Math.random()*.8,P.z-Math.cos(P.face)*1.7+(Math.random()-.5)*.6,[mc[Math.floor(Math.random()*mc.length)],0xffffff],1,.8);}
      if(!isRace&&castle&&Math.hypot(P.x-castle.door.x,P.z-castle.door.z)<3.4){
        rideState='win';stateT=0;sfx('win');P.vx=P.vz=0;P.face=Math.atan2(P.x-castle.x,P.z-castle.z);burst(P.x,P.y+3,P.z,RAIN,70,8);
        onWorldWin();if(levelIdx===save.maxWorld&&save.maxWorld<LASTW)save.maxWorld++;save.gems+=ridesGems;tire();store();
        const got=gems.filter(g=>g.got).length,nf=foals.filter(f=>f.found).length;
        banner('Bravo, Leona!',`${got} od ${gems.length} dragulja · ${nf} od ${foals.length} malih jednoroga`+(ridesGems>got?` · +${ridesGems-got} iz prstenova`:''),'',true,true);ridesGems=0;}}
    else if(rideState==='win'){if(stateT>1.2)$('bnH').hidden=false,$('bnH').textContent='A: natrag u štalu';updateRide(dt,{ix:0,iy:0,j:false,jp:false},false);
      if(stateT>1.2&&(inp.ap||inp.jp))enterStable();}
    else if(rideState==='finish'){updateRide(dt,{ix:0,iy:0,j:false,jp:false},false);updateRace(dt);if(stateT>2.6)showResults();}
    if(mode==='ride'){updateFoals(dt);animateRide(dt);sleighTick(dt);questTick(dt);xTick();animateWorld(dt);camRide(dt);}
    followSun(P.x,P.y,P.z);if(skyMesh)skyMesh.position.copy(camera.position);updateSparks(time,P.x,P.y,P.z,th?th.spark:0xffffff);
  }
}
function updateRaceIdle(dt){for(const r of race.rivals){const p=WD.at(Math.max(0,r.s)),nx=Math.cos(p.ry),nz=-Math.sin(p.ry);r.x=p.x+nx*r.lane;r.z=p.z+nz*r.lane;r.y=topAt(r.x,r.z);r.face=p.ry;
  r.rig.wrap.position.set(r.x,r.y,r.z);r.rig.wrap.rotation.y=r.face;play(r.rig,'Idle');r.rig.mixer.update(dt);}}
/* ================= STRAŠKO – zmaj i zmajevi svjetovi ================= */
const DSKINS=[
  {id:'lava',n:'Lava',body:0x3b2433,belly:0xe9d9b5,ridge:[0xc0283a],wing:0xe8620c,edge:0x2b1a22,spike:0x161014,eye:0xff8a00,club:0xd62f3f},
  {id:'suma',n:'Šumski',body:0x2f5a3a,belly:0xeee6b8,ridge:[0x9ad94a],wing:0xffd23a,edge:0x1f3a25,spike:0x3a2a18,eye:0xffc400,club:0x7cc23a},
  {id:'led',n:'Ledeni',body:0x2f4f7a,belly:0xe6f4ff,ridge:[0x6fd3ff],wing:0x9fe6ff,edge:0x1d2f4f,spike:0xeaf7ff,eye:0x2fa8ff,club:0x6fd3ff},
  {id:'duga',n:'Dugin',body:0x5b3a8a,belly:0xfff1f8,ridge:[0xff5a5a,0xffa94d,0xffe066,0x7ed957,0x5ec8ff,0xb08cff],wing:0xff9ed2,edge:0x3a2460,spike:0xffffff,eye:0xff4fa0,club:0xffe066}];
const RIVAL_SKIN={body:0x4a4f5e,belly:0xd8dce6,ridge:[0x8a93a8],wing:0xa9b4c8,edge:0x2a2e38,spike:0x1c1f26,eye:0xffd23a,club:0x8a93a8};
const BABYC=[0,1,2,3,0];
function dSave(){if(!save.dragon)save.dragon={skin:0,unl:[0],island:false,race:false,babies:0,best:0};return save.dragon;}
function dmat(c,side){const k='d'+c+(side?'s':'');return MATS[k]||(MATS[k]=new THREE.MeshToonMaterial({color:c,gradientMap:TOON,side:side?THREE.DoubleSide:THREE.FrontSide}));}

/* ---------- model ---------- */
function mergeKids(grp){const by=new Map();grp.children.slice().forEach(o=>{if(!o.isMesh||o.isInstancedMesh)return;const k=o.material.uuid;if(!by.has(k))by.set(k,[]);by.get(k).push(o);});
  by.forEach(list=>{if(list.length<2)return;const P=[],N=[],I=[];let off=0;const nm=new THREE.Matrix3();
    list.forEach(o=>{o.updateMatrix();const g=o.geometry,p=g.attributes.position,n=g.attributes.normal;nm.getNormalMatrix(o.matrix);const v=new THREE.Vector3();
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);}
      if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)I.push(ix[i]+off);}else for(let i=0;i<p.count;i++)I.push(i+off);off+=p.count;grp.remove(o);});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
    const m=new THREE.Mesh(g,list[0].material);m.castShadow=true;grp.add(m);});}
function makeDragon(sk,acc){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);
  const S=(x,y,z,rx,ry,rz,c,p)=>put(G.sph,dmat(c),x,y,z,rx,ry,rz,p||b);
  const Cn=(x,y,z,r,h,c,p,rx=0,rz=0,ry=0)=>{const m=put(G.cone,dmat(c),x,y,z,r,h,r,p||b);m.rotation.set(rx,ry,rz);return m;};
  const R=i=>sk.ridge[i%sk.ridge.length];
  // tijelo
  S(0,0,0,.78,.72,1.4,sk.body);const bd=new THREE.Color(sk.belly).multiplyScalar(.86).getHex();for(let i=0;i<8;i++){const z=1.02-i*.3,w=.6-Math.abs(i-2.5)*.045;S(0,-.3-Math.sin(i/7*Math.PI)*.06,z,w,.42,.2,i%2?sk.belly:bd);}S(0,-.02,.95,.56,.6,.5,sk.belly);
  for(let i=0;i<9;i++){const z=1.05-i*.27;S(0,.62-Math.abs(i-3)*.02,z,.2,.13,.16,R(i));Cn(0,.86,z,.08,.34-i*.012,sk.spike,b,-.35);}
  // vrat i glava
  for(let i=0;i<3;i++){S(0,.32+i*.24,1.2+i*.3,.46-i*.04,.44-i*.04,.42,sk.body);S(0,.12+i*.24,1.28+i*.3,.34,.3,.24,i%2?bd:sk.belly);Cn(0,.7+i*.25,1.18+i*.3,.07,.3,sk.spike,b,-.4);}
  const h=new THREE.Group();h.position.set(0,1.12,2.2);b.add(h);
  S(0,0,0,.5,.44,.56,sk.body,h);S(0,-.08,.52,.36,.27,.44,sk.body,h);S(0,.33,.12,.17,.1,.15,R(0),h);S(0,.3,-.1,.2,.11,.15,R(1),h);S(0,.2,-.3,.18,.1,.13,R(2),h);S(0,.15,.62,.18,.08,.22,R(0),h);
  const jaw=new THREE.Group();jaw.position.set(0,-.2,.12);h.add(jaw);S(0,-.06,.4,.3,.11,.4,sk.body,jaw);S(0,.02,.42,.25,.06,.34,0xb02035,jaw);
  for(let i=0;i<4;i++){const s=i<2?-1:1,k=i%2;Cn(s*(.12+k*.08),-.2,.78-k*.16,.035,.12,0xfffaf0,h,Math.PI);Cn(s*(.12+k*.08),.08,.72-k*.16,.03,.1,0xfffaf0,jaw);}
  for(const s of [-1,1]){S(s*.28,.12,.3,.2,.2,.15,0xffffff,h);S(s*.38,.11,.38,.13,.14,.07,sk.eye,h);S(s*.43,.11,.42,.07,.09,.03,0x14100f,h);S(s*.45,.17,.43,.035,.035,.015,0xffffff,h);S(s*.44,.06,.44,.018,.018,.01,0xffffff,h);
    {const br=S(s*.29,.36,.3,.16,.045,.12,sk.body,h);br.rotation.z=s*.3;}
    for(let k=0;k<3;k++){const fr=Cn(s*(.4+k*.03),-.04-k*.1,-.2-k*.03,.06,.24,R(k),h,-1.9,s*(-1.2-k*.15));fr.scale.z=.4;}
    S(s*.13,.0,.92,.04,.03,.03,0x14100f,h);
    {const hb=Cn(s*.22,.36,-.2,.11,.5,sk.spike,h,-2.25,s*-.22);const ht=Cn(s*.26,.52,-.62,.06,.42,sk.spike,h,-2.75,s*-.28);}Cn(s*.4,.2,-.15,.07,.55,sk.spike,h,-1.9,s*-.7);}
  Cn(0,.44,-.1,.08,.5,sk.spike,h,-1.9);
  // rep
  const tail=[];let par=b,z0=-1.3;
  for(let i=0;i<9;i++){const t=new THREE.Group();t.position.set(0,i===0?.05:0,i===0?z0:-.42);par.add(t);const r=.44-i*.035;S(0,0,0,r,r*.95,.32,sk.body,t);S(0,r*.75,0,r*.4,r*.3,.18,R(i+9),t);Cn(0,r+.1,0,.06,.26-i*.01,sk.spike,t,-.4);tail.push(t);par=t;}
  const club=new THREE.Group();club.position.set(0,0,-.42);par.add(club);S(0,0,0,.21,.21,.26,sk.club,club);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.5;Cn(Math.cos(a)*.21,Math.sin(a)*.21,-.04,.05,.3,sk.spike,club,0,a-Math.PI/2);}Cn(0,0,-.32,.06,.34,sk.spike,club,-Math.PI/2);
  // krila
  const wings=[];
  const shp=new THREE.Shape();const W=[[0,.45],[1.2,.95],[2.6,1.05],[3.5,.45],[2.9,-.45],[2.55,-.15],[2.1,-.95],[1.6,-.55],[1.05,-1.15],[.55,-.7],[0,-.6]];
  shp.moveTo(W[0][0],W[0][1]);W.slice(1).forEach(p=>shp.lineTo(p[0],p[1]));const wg=new THREE.ShapeGeometry(shp);
  const wgc=wg;const cw=new THREE.Color(sk.wing),cl=cw.clone().lerp(new THREE.Color(0xfff1a8),.4),ce=cw.clone().lerp(new THREE.Color(sk.edge),.6);
  const wmat=new THREE.MeshToonMaterial({color:0xffffff,gradientMap:TOON,side:THREE.DoubleSide});
  wmat.onBeforeCompile=sh=>{sh.uniforms.wL={value:cl};sh.uniforms.wM={value:cw};sh.uniforms.wE={value:ce};
    sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec2 vWp;\nvoid main() {vWp=position.xy;');
    sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying vec2 vWp;uniform vec3 wL,wM,wE;\nvoid main() {').replace('#include <color_fragment>','float wt=clamp(length(vec2(vWp.x/3.3,(vWp.y-.05)/1.15)),0.,1.);vec3 wc=mix(wL,wM,smoothstep(.0,.55,wt));wc=mix(wc,wE,smoothstep(.6,1.,wt)*.85);diffuseColor.rgb*=wc;');};
  for(const s of [-1,1]){const pv=new THREE.Group();pv.position.set(s*.55,.5,.35);b.add(pv);const wi=new THREE.Group();wi.scale.x=s;pv.add(wi);
    const rim=new THREE.Mesh(wg,dmat(sk.edge,true));rim.rotation.x=Math.PI/2;rim.scale.set(1.04,1.08,1);rim.position.y=-.015;wi.add(rim);
    const mem=new THREE.Mesh(wgc,wmat);mem.rotation.x=Math.PI/2;mem.scale.set(.96,.92,1);mem.position.set(.05,.01,0);wi.add(mem);
    const bone=(x1,z1,x2,z2,r)=>{const m=put(G.cyl,dmat(sk.edge),(x1+x2)/2,.03,(z1+z2)/2,r,Math.hypot(x2-x1,z2-z1),r,wi);m.rotation.set(0,-Math.atan2(z2-z1,x2-x1),Math.PI/2);return m;};
    bone(0,.45,2.6,1.05,.09);bone(2.6,1.05,3.5,.45,.06);for(const p of [[2.9,-.45],[2.1,-.95],[1.05,-1.15]])bone(2.6,1.05,p[0],p[1],.045);for(const p of [[2.55,-.15],[1.6,-.55],[.55,-.7]])bone(2.6,1.05,p[0],p[1],.018);
    for(let k=0;k<3;k++)Cn(2.6+k*.1,.05,1.1+k*.06,.04,.22,sk.spike,wi,0,0,0).rotation.set(-1.2,0,-.4);
    wings.push(pv);}
  // noge
  const legs=[];
  for(const s of [-1,1])for(const f of [1,0]){const L=new THREE.Group();L.position.set(s*(f?.45:.55),-.3,f?.75:-.65);b.add(L);
    S(0,-.15,0,f?.2:.3,f?.32:.42,f?.2:.32,sk.body,L);const sh=new THREE.Group();sh.position.set(0,f?-.42:-.55,.05);L.add(sh);S(0,-.12,0,.13,.25,.13,sk.body,sh);
    for(let k=-1;k<=1;k++)Cn(k*.08,-.38,.12,.035,.16,sk.spike,sh,Math.PI/2+.4);legs.push(L);}
  const seat=new THREE.Group();seat.position.set(0,.66,.55);b.add(seat);
  dragonAcc({b,head:h},sk,acc,club);
  const grps=[];g.traverse(o=>{if(o.isGroup)grps.push(o);});grps.forEach(mergeKids);g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
  return {g,b,head:h,jaw,wings,tail,legs,seat,flap:0};
}
function animDragon(D,t,dt,beat=1,bank=0,glide=0){D.flap+=dt*(4.2+beat*2.2);const f=Math.sin(D.flap);
  const amp=.55*(1-glide*.7);D.wings.forEach((w,i)=>{const s=i?1:-1;w.rotation.z=s*(f*amp+.12);w.rotation.x=Math.cos(D.flap)*.12;});
  D.b.position.y=-f*.12;D.b.rotation.z+=(bank-D.b.rotation.z)*Math.min(1,dt*4);
  D.tail.forEach((s,i)=>{s.rotation.y=Math.sin(t*2.2-i*.55)*.13;s.rotation.x=Math.sin(t*1.6-i*.4)*.05+.02;});
  D.head.rotation.x=Math.sin(t*1.3)*.06;D.jaw.rotation.x=.12+Math.max(0,Math.sin(t*.9))*.12;D.legs.forEach(l=>l.rotation.x=.9);}

/* ---------- stanje ---------- */
let FLY=null;
const FX_SPK=[0xffd23a,0xff8a1f,0xff5a2a,0xfff3b0];
function flyHud(items){const pills=document.querySelector('#ride .pills');pills.querySelectorAll('.dpill').forEach(e=>e.remove());['pGems','pFoals','pBones','pRace'].forEach(id=>$(id).hidden=true);$('rPlace').hidden=true;
  const out={};items.forEach(([k,ic])=>{const d=document.createElement('div');d.className='pill dpill';d.innerHTML=`<span style="font-size:20px">${ic}</span><span></span>`;pills.appendChild(d);out[k]=d.lastChild;});return out;}
function flyCommon(name){endDuo();clearWorld();mode='fly';isRace=false;race=null;rideState='play';stateT=0;
  if(rig)rig.wrap.visible=false;zara.visible=false;uShadow.visible=false;dShadow.visible=false;arrow.visible=false;
  const d=dSave();const D=makeDragon(DSKINS[d.skin]||DSKINS[0],wornAcc());world.add(D.g);CAVE=null;$('bHome').textContent='Špilja';
  D.seat.add(leona);leona.position.set(0,-.5,0);leona.rotation.set(0,0,0);leona.scale.setScalar(.82);leona.visible=true;
  $('rWorld').textContent=name;$('btnA').textContent='🔥';$('btnA').setAttribute('aria-label','Iskrice');
  $('keysTxt').textContent='Strelice: leti naprijed i okreći se · E ili Shift: gore · Q: dolje · Space: iskrice · M: zvuk · V: glas';document.querySelectorAll('.btnUD').forEach(b=>b.hidden=false);
  showScreen('ride');return D;}
function flyExit(){if(FLY){FLY.babies&&FLY.babies.forEach(b=>world.remove(b.D.g));if(FLY.arrow)scene.remove(FLY.arrow);}FLY=null;scene.add(leona);leona.scale.setScalar(1);leona.rotation.set(0,0,0);
  $('btnA').textContent='A';$('btnA').setAttribute('aria-label','Skoči');document.querySelectorAll('.btnUD').forEach(b=>b.hidden=true);UD.u=UD.d=false;document.querySelectorAll('#ride .dpill').forEach(e=>e.remove());if(BAKA&&BAKA.parent)BAKA.parent.remove(BAKA);if(rig)rig.wrap.visible=true;scene.fog=null;store();$('bHome').textContent='Štala';enterCave();}
function flyParts(dt){const L=(FLY||CAVE).sp;for(let i=L.length-1;i>=0;i--){const p=L[i];p.life-=dt;if(p.life<=0){world.remove(p.m);p.m.material.dispose();L.splice(i,1);continue;}
  p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.vy+=p.g*dt;const k=p.life/p.max;p.m.scale.setScalar(p.sz*(.4+k*.8));p.m.material.opacity=Math.min(1,k*1.6);}}
function flySpark(x,y,z,vx,vy,vz,c,sz=.6,life=.7,g=0){const SP=(FLY||CAVE).sp;if(SP.length>220)return;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.position.set(x,y,z);m.scale.setScalar(sz);world.add(m);SP.push({m,vx,vy,vz,g,sz,life,max:life});}
function flyBurst(x,y,z,cols,n,spd=8){for(let i=0;i<n;i++){const a=Math.random()*6.28,e=(Math.random()-.3)*1.6;flySpark(x,y,z,Math.cos(a)*Math.cos(e)*spd,Math.sin(e)*spd,Math.sin(a)*Math.cos(e)*spd,cols[i%cols.length],.7+Math.random()*.6,.8+Math.random()*.6,-4);}}
function mouthPos(D){const v=new THREE.Vector3(0,-.1,1.0);D.head.localToWorld(v);return v;}
function flySky(base,fogN,fogF,horizon){th={name:'',sky:base,fog:[fogN,fogF],night:false,spark:0xffd23a};const sd=skyDome(base);world.add(sd.mesh);const hz=horizon?new THREE.Color(horizon):sd.horizon;scene.background=hz;scene.fog=new THREE.Fog(hz,fogN,fogF);
  hemi.intensity=.78;hemi.color.setHex(0xfff0e6);hemi.groundColor.setHex(0x8a5a7a);sun.intensity=.85;sun.color.setHex(0xffc89a);rimL.intensity=GFXON?.3:0;fxTune(.32,.9,.45);}
function babyFollow(dt){if(!FLY.babies)return;const H=FLY.hist;FLY.babies.forEach((bb,i)=>{const h=H[Math.min(H.length-1,8+i*7)];if(!h)return;const g=bb.D.g;g.position.x+=(h.x+Math.sin(time*2+i)*1.2-g.position.x)*Math.min(1,dt*4);
  g.position.y+=(h.y+Math.cos(time*1.7+i)*.8-g.position.y)*Math.min(1,dt*4);g.position.z+=(h.z-g.position.z)*Math.min(1,dt*4);g.rotation.y=h.yaw;animDragon(bb.D,time+i,dt,1.6,0,0);});}
function addBabies(n,center){FLY.babies=[];for(let i=0;i<n;i++){const D=makeDragon(DSKINS[BABYC[i]]);D.g.scale.setScalar(.36);D.g.position.copy(center||FLY.D.g.position);world.add(D.g);FLY.babies.push({D});}}

/* ---------- zajedničko letenje (slobodno) ---------- */
const UD={u:false,d:false};
(()=>{const mk=(id,k)=>{const b=$(id);if(!b)return;const on=e=>{e.preventDefault();audioInit();UD[k]=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId);}catch(_){}};
  const off=()=>{UD[k]=false;b.classList.remove('on');};b.addEventListener('pointerdown',on);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,off));b.addEventListener('contextmenu',e=>e.preventDefault());};
  mk('btnUp','u');mk('btnDn','d');})();
function flyUD(){let u=UD.u||keys.KeyE||keys.ShiftLeft||keys.ShiftRight||keys.PageUp,d=UD.d||keys.KeyQ||keys.ControlLeft||keys.PageDown;
  try{for(const gp of (navigator.getGamepads?navigator.getGamepads():[])){if(!gp)continue;if(gp.buttons[5]&&gp.buttons[5].pressed)u=true;if(gp.buttons[4]&&gp.buttons[4].pressed)d=true;}}catch(e){}
  return (u?1:0)-(d?1:0);}
function flySteer(dt,inp,F,maxUp=.7){F.turn+=(-inp.ix*1.35-F.turn)*Math.min(1,dt*5);F.yaw+=F.turn*dt;
  F.pitch+=(inp.iy*maxUp-F.pitch)*Math.min(1,dt*3);F.bank=F.turn*.55;}

/* ================= SVIJET A: ZMAJEV OTOK ================= */
function islandH(x,z){const d=Math.hypot(x,z);let h=-1;if(d<100)h=Math.max(h,7*Math.cos(Math.min(1,d/100)*Math.PI/2)**.6+(1-d/100)*3);
  if(d<52)h=Math.max(h,62*(1-d/52)**1.15-(d<9?(9-d)*1.6:0));return h;}
function startIsland(seek){const D=flyCommon(seek?'Izgubljeni zmajići':'Zmajev otok');const d=dSave();
  flySky(0xff9a7a,170,430,0xffb08a);WD={waterY:0,H:(x,z)=>islandH(x,z)};
  const F={x:0,y:34,z:-175,yaw:0,pitch:0,turn:0,bank:0,spd:16,v:0,vy:0,boost:0,bonk:0};
  FLY={kind:'island',D,F,sp:[],hist:[],rings:[],lant:[],eggs:[],isl:[],smoke:[],nextRing:0,breathT:0,eggsGot:0,done:d.island,hatched:false,dg:[],gemN:0};FLY.baka=bakaSetup(D);
  // more
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400,1,1),new THREE.MeshLambertMaterial({color:0x2f7f9a}));sea.rotation.x=-Math.PI/2;world.add(sea);
  const sea2=new THREE.Mesh(new THREE.RingGeometry(96,104,64),basic(0xbfe9f2,{transparent:true,opacity:.5}));sea2.rotation.x=-Math.PI/2;sea2.position.y=.05;world.add(sea2);
  // glavni otok i vulkan
  {const geo=new THREE.PlaneGeometry(220,220,110,110);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,col=[];
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);let h=islandH(x,z)+vnoise(x*.08,z*.08)*1.6-.8;const dd=Math.hypot(x,z);if(dd>99)h=-3;p.setY(i,h);
      const c=new THREE.Color(h<1.2?0xe8cf98:dd<52&&h>9?(h>40?0x4a3230:0x5e3f38):0x5f9a48);if(dd<52&&h>9&&vnoise(x*.3,z*.3)>.62)c.setHex(0x6a4a40);col.push(c.r,c.g,c.b);}
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,new THREE.MeshToonMaterial({vertexColors:true,gradientMap:TOON}));m.receiveShadow=true;world.add(m);}
  // krater i lava
  const crater=new THREE.Mesh(new THREE.CircleGeometry(9,32),basic(0xff7a1a));crater.rotation.x=-Math.PI/2;crater.position.y=48;world.add(crater);
  glow(world,0,52,0,26,0xff8a3a,true,.8);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.3;const pts=[];for(let k=0;k<=14;k++){const r=9+k*3,w=Math.sin(k*.7+i)*2;const x=Math.cos(a)*r-Math.sin(a)*w,z=Math.sin(a)*r+Math.cos(a)*w;pts.push(new THREE.Vector3(x,islandH(x,z)+.35,z));}
    const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.9,6,false),basic(0xff6a10));tube.scale.y=.5;tube.position.y=pts[0].y*.5;world.add(tube);
    for(let k=2;k<pts.length;k+=4)glow(world,pts[k].x,pts[k].y+.5,pts[k].z,6,0xff7a2a,true,.55);}
  // gnijezdo
  const nest={x:30,z:30};nest.y=islandH(30,30);const ng=new THREE.Group();ng.position.set(nest.x,nest.y,nest.z);world.add(ng);
  const tor=new THREE.Mesh(new THREE.TorusGeometry(3.2,1.1,10,24),dmat(0x8a5a32));tor.rotation.x=Math.PI/2;tor.position.y=.6;ng.add(tor);
  for(let i=0;i<14;i++){const s=put(G.cyl,dmat(0x6a4426),Math.cos(i)*3,1,Math.sin(i)*3,.12,4,.12,ng);s.rotation.set(Math.random(),i,Math.PI/2+Math.random()*.4);}
  sph(0,.3,0,2.6,.4,2.6,0xa8784a,ng);FLY.nest=nest;FLY.nestG=ng;
  // dekor: kristali i palme
  for(let i=0;i<26;i++){const a=Math.random()*6.28,r=55+Math.random()*40,x=Math.cos(a)*r,z=Math.sin(a)*r;const y=islandH(x,z);if(y<1.5)continue;
    if(i%2){const c=put(G.gem,dmat(0xb08cff),x,y+1.2,z,.7,1.6,.7);c.rotation.y=a;glow(world,x,y+1.4,z,3,0xd2a8ff,true,.5);}
    else{cyl(x,y+2.5,z,.25,5,0x8a6a4a);for(let k=0;k<5;k++){const l=sph(x+Math.cos(k*1.26)*1.2,y+5.1,z+Math.sin(k*1.26)*1.2,1.5,.2,.6,0x3f9a4a);l.rotation.y=-k*1.26;}}}
  // lebdeći otoci
  const N=12;for(let i=0;i<N;i++){const a=i/N*Math.PI*2+.2,r=i%2?78:130,x=Math.cos(a)*r,z=Math.sin(a)*r,y=22+((i*7)%5)*7,R=6+(i%3)*2;
    const gg=new THREE.Group();gg.position.set(x,y,z);world.add(gg);
    sph(0,0,0,R,R*.3,R,0x6fae4a,gg);sph(0,-.5,0,R*1.02,R*.25,R*1.02,0x8a6a54,gg);const cn=put(G.cone,dmat(0x6a4a44),0,-R*.75,0,R*.95,R*1.5,R*.95,gg);cn.rotation.x=Math.PI;
    for(let k=0;k<3;k++){const c=put(G.gem,dmat(0xff9ed2),Math.cos(k*2.1)*R*.6,-R*.9-k,Math.sin(k*2.1)*R*.6,.4,1,.4,gg);}
    if(i%3===0){cyl(R*.4,R*.3+1.5,-R*.3,.18,3,0x8a6a4a,gg);sph(R*.4,R*.3+3.6,-R*.3,1.4,1.6,1.4,0x4aa058,gg);}
    FLY.isl.push({x,y,z,R,g:gg});}
  // lampioni (8) na otocima
  [0,1,3,4,6,7,9,10].forEach(k=>{const I=FLY.isl[k];const gg=new THREE.Group();gg.position.set(I.x,I.y+I.R*.3,I.z);world.add(gg);cyl(0,1.4,0,.15,2.8,0x3a2a2a,gg);
    const lamp=box(0,3.2,0,1.1,1.3,1.1,0x553a3a,gg);const top=cone(0,4.1,0,.8,.6,0x2a1a1a,gg);
    const gl=glow(gg,0,3.2,0,8,0xffb347,true,.95);gl.visible=false;FLY.lant.push({x:I.x,y:I.y+I.R*.3+3.2,z:I.z,lamp,gl,on:false});});
  // jaja (5)
  const EC=[0xff6fa5,0x7ed957,0x5ec8ff,0xffd23a,0xb08cff];
  const eggSpots=[[2,FLY.isl[2]],[5,FLY.isl[5]],[8,FLY.isl[8]],[11,FLY.isl[11]],[-1,null]];
  eggSpots.forEach(([k,I],i)=>{let x,y,z;if(I){x=I.x+I.R*.3;z=I.z+I.R*.3;y=I.y+I.R*.3+.9;}else{x=-20;z=-30;y=islandH(-20,-30)+1;}
    const e=new THREE.Group();e.position.set(x,y,z);world.add(e);sph(0,0,0,.75,1,.75,EC[i],e);for(let s=0;s<5;s++)sph(Math.cos(s*1.3)*.6,Math.sin(s*2)*.5,Math.sin(s*1.3)*.6,.15,.15,.15,0xffffff,e);
    glow(e,0,0,0,4,EC[i],true,.6);FLY.eggs.push({x,y,z,g:e,c:EC[i],got:false});});
  // vatreni prstenovi (10)
  for(let i=0;i<10;i++){const a=-Math.PI/2+i/10*Math.PI*2*1.0,r=i%2?92:112,x=Math.cos(a)*r,z=Math.sin(a)*r,y=26+Math.sin(i*1.3)*12;
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=-a;world.add(g);
    const t=new THREE.Mesh(new THREE.TorusGeometry(7,.75,10,40),basic(0xff7a1a));g.add(t);const t2=new THREE.Mesh(new THREE.TorusGeometry(7,.32,8,40),basic(0xfff0a0));g.add(t2);
    const gl=glow(g,0,0,0,20,0xff9a3a,true,.5);FLY.rings.push({x,y,z,a,g,t,gl,got:false});}
  if(d.island){FLY.rings.forEach(r=>r.got=true);}
  // zmajići iz gnijezda
  if(d.babies>0)addBabies(d.babies,new THREE.Vector3(nest.x,nest.y+4,nest.z));
  FLY.arrow=makeArrow(0xffd23a);
  for(let i=0;i<10;i++){const a=FLY.rings[i],b=FLY.rings[(i+1)%10];dGem((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);dGem(a.x*.75+b.x*.25,a.y*.75+b.y*.25,a.z*.75+b.z*.25);}
  FLY.isl.forEach(I=>dGem(I.x-I.R*.4,I.y+I.R*.3+4,I.z-I.R*.4));
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;dGem(Math.cos(a)*62,34+Math.sin(i*2)*5,Math.sin(a)*62);}
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.3;dGem(Math.cos(a)*97,7,Math.sin(a)*97);}
  FLY.gemT=FLY.dg.length;
  FLY.hud=flyHud([['ring','🔥'],['lant','🏮'],['egg','🥚'],['gem','💎']]);flyIslandHud();flyGemHud();
  D.g.position.set(F.x,F.y,F.z);camPos.set(F.x,F.y+6,F.z-14);camLook.set(F.x,F.y,F.z);
  banner('Zmajev otok','Joystickom leti naprijed i okreći se, a tipkama ⬆ i ⬇ gore i dolje. Leti kroz prstenove, upali lampione i pronađi zmajeva jaja!',d.island?'Otok je već riješen – leti slobodno!':'');sfx('magic');if(seek)setupSeek();}
function flyIslandHud(){if(FLY.seek)return;const H=FLY.hud;H.ring.textContent=`${FLY.rings.filter(r=>r.got).length} / 10`;H.lant.textContent=`${FLY.lant.filter(l=>l.on).length} / 8`;H.egg.textContent=`${FLY.eggs.filter(e=>e.got).length} / 5`;}
function islandCollide(F){const gh=islandH(F.x,F.z);const lim=Math.max(gh,0)+2.2;if(F.y<lim){F.y=lim;F.pitch=Math.max(F.pitch,.35);if(gh>2&&F.bonk<=0){F.bonk=.5;sfx('bonk');}}
  for(const I of FLY.isl){const dx=F.x-I.x,dz=F.z-I.z,d=Math.hypot(dx,dz);if(d<I.R+2.2&&F.y<I.y+I.R*.3+2.4&&F.y>I.y-I.R*1.5){const up=F.y>I.y-1;
      if(up&&d<I.R*.9){F.y=I.y+I.R*.3+2.4;}else{const k=(I.R+2.2)/Math.max(d,.01);F.x=I.x+dx*k;F.z=I.z+dz*k;F.yaw+=(F.turn>=0?1:-1)*.05;if(F.bonk<=0){F.bonk=.5;sfx('bonk');}}}}
  const r=Math.hypot(F.x,F.z);if(r>230){const a=Math.atan2(F.x,F.z)+Math.PI;let dd=a-F.yaw;dd=Math.atan2(Math.sin(dd),Math.cos(dd));F.yaw+=dd*.03;}
  if(F.y>95){F.y=95;F.pitch=Math.min(F.pitch,0);}}
function updateIsland(dt,inp){const {D,F}=FLY;F.bonk-=dt;
  const ud=flyUD();F.turn+=(-inp.ix*1.5-F.turn)*Math.min(1,dt*5);F.yaw+=F.turn*dt;F.bank=F.turn*.55;
  const tv=inp.iy>0?inp.iy*18:inp.iy*7;F.v=(F.v||0)+(tv-(F.v||0))*Math.min(1,dt*2.5);F.vy=(F.vy||0)+(ud*9-(F.vy||0))*Math.min(1,dt*4);
  const fx=Math.sin(F.yaw),fz=Math.cos(F.yaw);F.x+=fx*F.v*dt;F.z+=fz*F.v*dt;F.y+=F.vy*dt;F.pitch=F.vy/9*.45;islandCollide(F);if(F.y<=Math.max(islandH(F.x,F.z),0)+2.25&&F.vy<0)F.vy=0;
  D.g.position.set(F.x,F.y,F.z);D.g.rotation.set(0,F.yaw,0);D.b.rotation.x=-F.pitch*.8+(F.v>1?-.05:.12);animDragon(D,time,dt,ud>0?1.6:Math.abs(F.v)>2?.9:.35,-F.bank,ud<0?.6:0);
  poseLeonaRiding(.4,true);
  FLY.hist.unshift({x:F.x,y:F.y,z:F.z,yaw:F.yaw});if(FLY.hist.length>60)FLY.hist.pop();babyFollow(dt);
  // iskrice
  const breathing=inp.j;FLY.breathT-=dt;
  if(breathing&&FLY.breathT<=0){FLY.breathT=.035;const m=mouthPos(D);for(let k=0;k<2;k++)flySpark(m.x,m.y,m.z,fx*26+(Math.random()-.5)*5,(Math.random()-.4)*4,fz*26+(Math.random()-.5)*5,FX_SPK[Math.floor(Math.random()*4)],.9,.55,0);
    if(Math.random()<.08)sfx('magic');}
  if(breathing){for(const L of FLY.lant){if(L.on)continue;const dx=L.x-F.x,dy=L.y-F.y,dz=L.z-F.z,d=Math.hypot(dx,dy,dz);if(d<16&&(dx*fx+dz*fz)/Math.max(d,.01)>.45){L.on=true;L.lamp.material=dmat(0xffc04a);L.gl.visible=true;sfx('found');flyBurst(L.x,L.y,L.z,FX_SPK,26);
      const n=FLY.lant.filter(l=>l.on).length;say(n<8?`Lampion upaljen! Još ${8-n}.`:'Svi lampioni svijetle!');flyIslandHud();}}}
  // prstenovi
  const nr=FLY.rings.find(r=>!r.got);
  FLY.rings.forEach(r=>{r.t.rotation.z+=dt*.6;const on=r===nr;r.gl.material.opacity=on?.55+Math.sin(time*6)*.2:.25;r.g.scale.setScalar(on?1+Math.sin(time*4)*.04:1);r.g.visible=!r.got;
    if(!r.got&&Math.hypot(F.x-r.x,F.y-r.y,F.z-r.z)<7.6){r.got=true;sfx('ring');flyBurst(r.x,r.y,r.z,FX_SPK,30,10);const n=FLY.rings.filter(q=>q.got).length;say(n<10?String(n):'Svih deset prstenova!');flyIslandHud();}});
  // jaja
  FLY.eggs.forEach((e,i)=>{if(e.got)return;e.g.rotation.y+=dt;e.g.position.y=e.y+Math.sin(time*2+i)*.25;
    if(Math.hypot(F.x-e.x,F.y-e.y,F.z-e.z)<4.5){e.got=true;sfx('gem');flyBurst(e.x,e.y,e.z,[e.c,0xffffff],24);
      const n=FLY.eggs.filter(q=>q.got).length;const N=FLY.nest;e.g.position.set(N.x+Math.cos(n*1.25)*1.4,N.y+1.4,N.z+Math.sin(n*1.25)*1.4);e.g.scale.setScalar(.8);
      say(n<5?`Zmajevo jaje! Odletjelo je u gnijezdo. Još ${5-n}.`:'Svih pet jaja je u gnijezdu! Leti do gnijezda!');flyIslandHud();}});
  if(!FLY.hatched&&FLY.eggs.every(e=>e.got)){const N=FLY.nest;if(Math.hypot(F.x-N.x,F.z-N.z)<16&&F.y<N.y+20){FLY.hatched=true;sfx('win');
      FLY.eggs.forEach(e=>{flyBurst(e.g.position.x,e.g.position.y,e.g.position.z,[e.c,0xffffff],30);world.remove(e.g);});
      const d=dSave();d.babies=5;store();if(FLY.babies)FLY.babies.forEach(b=>world.remove(b.D.g));addBabies(5,new THREE.Vector3(N.x,N.y+3,N.z));
      banner('Izlegli su se zmajići!','Pet malih zmajića sada leti s tobom!','');}}
  // strelica do sljedećeg cilja
  let tg=nr;if(!tg)tg=FLY.lant.find(l=>!l.on);if(!tg)tg=FLY.eggs.find(e=>!e.got);if(!tg&&!FLY.hatched&&FLY.eggs.every(e=>e.got))tg={x:FLY.nest.x,y:FLY.nest.y+3,z:FLY.nest.z};
  const A=FLY.arrow;A.visible=!!tg;if(tg){A.position.set(F.x,F.y+3.4,F.z);A.lookAt(tg.x,tg.y,tg.z);}
  // kraj
  if(!FLY.won&&FLY.rings.every(r=>r.got)&&FLY.lant.every(l=>l.on)&&FLY.hatched){FLY.won=true;const d=dSave();const first=!d.island;d.island=true;
    let msg='';if(!d.unl.includes(1)){d.unl.push(1);msg='Straško je dobio novu boju: Šumski!';}if(d.race&&!d.unl.includes(3)){d.unl.push(3);msg+=' I Dugin!';}
    save.gems+=first?60:15;store();sfx('win');flyBurst(F.x,F.y+3,F.z,RAIN,60,12);banner('Bravo, Leona!','Zmajev otok je riješen! '+msg,'Leti dalje ili se vrati u špilju.',true,true);}
  // smoke iz vulkana
  if(Math.random()<dt*6)flySpark((Math.random()-.5)*6,50,(Math.random()-.5)*6,(Math.random()-.5)*2,5+Math.random()*3,(Math.random()-.5)*2,[0xff9ed2,0xb08cff,0xffd23a,0x9ef0ff][Math.floor(Math.random()*4)],5,3.5,.4);
  flyParts(dt);flyCam(dt,F,13,4.2);}
function flyCam(dt,F,back,up){if(window.__camOv){const o=window.__camOv,fx=Math.sin(F.yaw),fz=Math.cos(F.yaw);camera.position.set(F.x+o[0]*fz+o[2]*fx,F.y+o[1],F.z-o[0]*fx+o[2]*fz);camera.lookAt(F.x,F.y+.6,F.z);if(skyMesh)skyMesh.position.copy(camera.position);return;}const fx=Math.sin(F.yaw),fz=Math.cos(F.yaw);const a=camera.aspect<1?1.25:1;
  const tp=new THREE.Vector3(F.x-fx*back*a,F.y+up*a-Math.sin(F.pitch)*3,F.z-fz*back*a),tl=new THREE.Vector3(F.x+fx*6,F.y+1+Math.sin(F.pitch)*4,F.z+fz*6);
  const k=Math.min(1,dt*4);camPos.lerp(tp,k);camLook.lerp(tl,k);const gh=WD.H?Math.max(WD.H(camPos.x,camPos.z),WD.waterY!=null?WD.waterY:-1e9):-1e9;if(camPos.y<gh+1.5)camPos.y=gh+1.5;
  camera.position.copy(camPos);camera.lookAt(camLook);if(skyMesh)skyMesh.position.copy(camera.position);followSun(F.x,F.y,F.z);}

/* ================= SVIJET B: VATRENI KANJON (utrka) ================= */
function startCanyon(){const D=flyCommon('Vatreni kanjon');const d=dSave();
  flySky(0xff8a5a,90,300,0xe8866a);WD={waterY:null,H:null};
  const pts=[];for(let i=0;i<=16;i++)pts.push(new THREE.Vector3(Math.sin(i*.8)*55+Math.sin(i*.31)*35,24+Math.sin(i*.55)*7,i*72));
  const curve=new THREE.CatmullRomCurve3(pts);const L=curve.getLength();const NS=700;const fr=[];
  for(let i=0;i<=NS;i++){const u=i/NS,p=curve.getPointAt(u),t=curve.getTangentAt(u);const side=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),t).normalize();const up=new THREE.Vector3().crossVectors(t,side).normalize();fr.push({p,t,side,up});}
  const at=s=>{const f=Math.max(0,Math.min(NS,s/L*NS)),i=Math.floor(f),k=f-i,a=fr[i],b=fr[Math.min(NS,i+1)];return{p:a.p.clone().lerp(b.p,k),t:a.t.clone().lerp(b.t,k).normalize(),side:a.side.clone().lerp(b.side,k).normalize(),up:a.up.clone().lerp(b.up,k).normalize()};};
  // zidovi kanjona
  const rock=[],rock2=[];const r=mulberry(77);
  for(let i=0;i<NS;i+=2){const f=fr[i];for(const s of [-1,1]){const off=19+r()*5,h=26+r()*22;const x=f.p.x+f.side.x*off*s,z=f.p.z+f.side.z*off*s;(r()<.5?rock:rock2).push([x,f.p.y-18+h*.35,z,4+r()*3,h*.5,4+r()*3]);}}
  const bg=blobGeo(1,1,5,1);for(const [list,c] of [[rock,0xa0452a],[rock2,0x7a3322]]){const im=new THREE.InstancedMesh(bg,dmat(c),list.length);const m4=new THREE.Matrix4(),q=new THREE.Quaternion();
    list.forEach((o,k)=>{q.setFromEuler(new THREE.Euler(0,k,0));m4.compose(new THREE.Vector3(o[0],o[1],o[2]),q,new THREE.Vector3(o[3],o[4],o[5]));im.setMatrixAt(k,m4);});world.add(im);}
  // dno: rijeka lave + obale
  {const P=[],I=[],C=[];for(let i=0;i<=NS;i++){const f=fr[i];for(const [w,c] of [[-26,0x5a2a1e],[-9,0xff7a1a],[9,0xff7a1a],[26,0x5a2a1e]]){P.push(f.p.x+f.side.x*w,f.p.y-17,f.p.z+f.side.z*w);const cc=new THREE.Color(c);C.push(cc.r,cc.g,cc.b);}
      if(i<NS){const a=i*4,b=(i+1)*4;for(let k=0;k<3;k++)I.push(a+k,b+k,a+k+1,a+k+1,b+k,b+k+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    world.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
    for(let i=0;i<NS;i+=25){const f=fr[i];glow(world,f.p.x,f.p.y-15,f.p.z,16,0xff7a2a,true,.5);}}
  // prepreke, prstenovi, žeravice
  const obs=[],rings=[],embers=[];const rr=mulberry(99);
  for(let s=120;s<L-80;s+=55){const f=at(s);const lx=(rr()-.5)*16;const vert=rr()<.6;const o={s,lx,ly:vert?0:(rr()-.5)*8,vert,r:vert?2.2:1.6};
    const c=f.p.clone().addScaledVector(f.side,lx);if(vert){const m=put(G.cyl,dmat(0x6a2a1e),c.x,f.p.y-2,c.z,o.r,34,o.r);m.castShadow=true;sph(c.x,f.p.y+15,c.z,o.r*1.3,1.6,o.r*1.3,0x8a3a26);}
    else{c.addScaledVector(f.up,o.ly);const m=put(G.cyl,dmat(0x6a2a1e),c.x,c.y,c.z,o.r,44,o.r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),f.side);}
    obs.push(o);}
  for(let s=80;s<L-60;s+=95){const f=at(s);const lx=(rr()-.5)*12,ly=(rr()-.4)*7;const c=f.p.clone().addScaledVector(f.side,lx).addScaledVector(f.up,ly);
    const g=new THREE.Group();g.position.copy(c);g.lookAt(c.clone().add(f.t));world.add(g);g.add(new THREE.Mesh(new THREE.TorusGeometry(5.6,.6,10,36),basic(0xffd23a)));glow(g,0,0,0,15,0xffb347,true,.45);rings.push({s,lx,ly,g,got:false});}
  for(let s=60;s<L-40;s+=22){if(rings.some(q=>Math.abs(q.s-s)<10)||obs.some(q=>Math.abs(q.s-s)<8))continue;const f=at(s);const lx=Math.sin(s*.05)*8,ly=Math.cos(s*.037)*4;const c=f.p.clone().addScaledVector(f.side,lx).addScaledVector(f.up,ly);
    const m=put(G.gem,dmat(0xff8a1f),c.x,c.y,c.z,.6,1,.6);glow(world,c.x,c.y,c.z,3.2,0xffa040,true,.6);embers.push({s,lx,ly,m,got:false});}
  // cilj
  {const f=at(L-30);const g=new THREE.Group();g.position.copy(f.p);g.lookAt(f.p.clone().add(f.t));world.add(g);
    for(const s of [-1,1]){put(G.cyl,dmat(0xfff3e0),s*13,0,0,.7,30,.7,g);}const ban=put(G.box,dmat(0xffffff),0,14,0,26,3,.4,g);
    for(let k=0;k<13;k++)put(G.box,dmat(0x222222),-12+k*2,14+((k%2)?.75:-.75),.25,1,1.5,.1,g);}
  // suparnik
  const RV=makeDragon(RIVAL_SKIN);world.add(RV.g);
  const F={s:10,lx:-4,ly:0,vx:0,vy:0,spd:0,base:26,boost:0,ch:1,bonk:0,yaw:0,pitch:0,bank:0};
  FLY={kind:'canyon',D,F,RV,rv:{s:10,lx:4,ly:0,spd:0},at,L,obs,rings,embers,sp:[],hist:[],state:'count',T:0,lastC:4,dg:[],gemN:0};FLY.baka=bakaSetup(D);
  for(let s=71;s<L-50;s+=22){if(obs.some(o=>Math.abs(o.s-s)<6))continue;const f=at(s);const c=f.p.clone().addScaledVector(f.side,-Math.sin(s*.05)*7).addScaledVector(f.up,Math.cos(s*.04+1)*3.5);dGem(c.x,c.y,c.z);}FLY.gemT=FLY.dg.length;
  if(d.babies>0)addBabies(d.babies);
  FLY.hud=flyHud([['place','🏁'],['ch','🔥'],['gem','💎']]);canyonHud();flyGemHud();
  const f0=at(10);camPos.copy(f0.p).addScaledVector(f0.t,-14).add(new THREE.Vector3(0,5,0));camLook.copy(f0.p);
  banner('Vatreni kanjon','Utrka sa zmajem Sivkom! Joystick naprijed za let, ⬆ i ⬇ za gore i dolje, 🔥 za ubrzanje.','');sfx('magic');}
function canyonHud(){const H=FLY.hud,F=FLY.F;H.place.textContent=F.s>=FLY.rv.s?'1. mjesto':'2. mjesto';H.ch.textContent=`× ${F.ch}`;}
function updateCanyon(dt,inp){const {D,F,RV,rv,at,L}=FLY;FLY.T+=dt;F.bonk-=dt;
  if(FLY.state==='count'){const c=Math.min(3,Math.ceil(3.5-FLY.T));if(c!==FLY.lastC){FLY.lastC=c;if(c>0){banner(String(c),'Pripremi se!','');sfx('beep');}else{banner('KRENI!','','');sfx('go');}}
    if(FLY.T>=3.5){FLY.state='race';FLY.T=0;setTimeout(()=>{if(FLY&&FLY.state==='race')banner('','','',false);},700);}}
  const racing=FLY.state==='race',fin=FLY.state==='end';
  // igrač
  if(racing){if(inp.jp&&F.ch>0&&F.boost<=0){F.ch--;F.boost=1.8;sfx('boost');canyonHud();}
    const go=Math.max(0,inp.iy);F.spd+=((F.base*go+(F.boost>0?16:0))*(F.bonk>0?.45:1)-F.spd)*Math.min(1,dt*2);F.boost-=dt;}
  else F.spd+=((fin?14:0)-F.spd)*Math.min(1,dt*2);
  F.s=Math.min(L-5,F.s+F.spd*dt);
  F.vx+=(-inp.ix*14-F.vx)*Math.min(1,dt*5);F.vy+=(flyUD()*10-F.vy)*Math.min(1,dt*5);if(!racing){F.vx*=.9;F.vy*=.9;}
  F.lx=Math.max(-12,Math.min(12,F.lx+F.vx*dt));F.ly=Math.max(-7,Math.min(9,F.ly+F.vy*dt));
  const f=at(F.s);const P=f.p.clone().addScaledVector(f.side,F.lx).addScaledVector(f.up,F.ly);
  D.g.position.copy(P);D.g.lookAt(P.clone().add(f.t));D.g.rotateY(0);D.b.rotation.x=-F.vy*.03;animDragon(D,time,dt,F.boost>0?2:1,F.vx*.04,0);poseLeonaRiding(.5,true);
  if(F.boost>0&&Math.random()<.7){const m=mouthPos(D);flySpark(P.x,P.y,P.z,-f.t.x*8,(Math.random()-.5)*2,-f.t.z*8,FX_SPK[Math.floor(Math.random()*4)],1.2,.5);}
  // sudari
  for(const o of FLY.obs){if(Math.abs(o.s-F.s)>2.2)continue;const hit=o.vert?Math.abs(F.lx-o.lx)<o.r+1.4:Math.abs(F.ly-o.ly)<o.r+1.1;
    if(hit&&F.bonk<=0){F.bonk=.9;sfx('bonk');say('Joj! Pazi na stijene.');F.vx+=F.lx>o.lx?10:-10;}}
  for(const q of FLY.rings){if(!q.got&&Math.abs(q.s-F.s)<2.5&&Math.hypot(F.lx-q.lx,F.ly-q.ly)<5.8){q.got=true;q.g.visible=false;F.boost=Math.max(F.boost,1);sfx('ring');flyBurst(P.x,P.y,P.z,[0xffd23a,0xffffff],20);}}
  for(const e of FLY.embers){if(!e.got&&Math.abs(e.s-F.s)<2&&Math.hypot(F.lx-e.lx,F.ly-e.ly)<2.6){e.got=true;e.m.visible=false;F.ch=Math.min(5,F.ch+1);sfx('gem');canyonHud();}
    if(!e.got)e.m.rotation.y+=dt*2;}
  // suparnik
  if(racing||fin){const tgt=24.5+Math.sin(FLY.T*.4)*2.2+(rv.s<F.s-40?3:0)-(rv.s>F.s+60?4:0);rv.spd+=(tgt-rv.spd)*Math.min(1,dt*1.5);}rv.s=Math.min(L-5,rv.s+rv.spd*dt);
  {let ob=FLY.obs.find(o=>o.s>rv.s&&o.s<rv.s+30);let want=Math.sin(rv.s*.03)*6;if(ob){want=ob.vert?(ob.lx>0?ob.lx-6:ob.lx+6):want;}rv.lx+=(want-rv.lx)*Math.min(1,dt*1.5);
    const wy=ob&&!ob.vert?(ob.ly>0?ob.ly-4:ob.ly+4):Math.sin(rv.s*.02)*3;rv.ly+=(wy-rv.ly)*Math.min(1,dt*1.5);
    const g=at(rv.s);const Q=g.p.clone().addScaledVector(g.side,rv.lx).addScaledVector(g.up,rv.ly);RV.g.position.copy(Q);RV.g.lookAt(Q.clone().add(g.t));animDragon(RV,time+1,dt,1,0,0);}
  FLY.hist.unshift({x:P.x,y:P.y,z:P.z,yaw:D.g.rotation.y});if(FLY.hist.length>60)FLY.hist.pop();babyFollow(dt);
  if(racing&&Math.floor(FLY.T*4)!==FLY.hT){FLY.hT=Math.floor(FLY.T*4);canyonHud();}
  // cilj
  if(racing&&(F.s>=L-30||rv.s>=L-30)){FLY.state='end';FLY.T=0;const win=F.s>=rv.s;const d=dSave();sfx(win?'win':'oops');
    let msg='';if(win){d.race=true;if(!d.unl.includes(2)){d.unl.push(2);msg='Straško je dobio novu boju: Ledeni!';}if(d.island&&!d.unl.includes(3)){d.unl.push(3);msg+=' I Dugin!';}save.gems+=40;flyBurst(P.x,P.y+2,P.z,RAIN,60,12);}
    else save.gems+=10;store();
    banner(win?'Pobjeda!':'Sivko je bio brži!',win?'Bravo, Leona! Straško je prvi! '+msg:'Pokušaj opet – skupljaj žeravice i pritisni 🔥.','Pritisni 🔥 za povratak u špilju.',true,true);}
  if(fin&&FLY.T>1.5&&(inp.ap||inp.jp))flyExit();
  flyParts(dt);
  // kamera
  const back=camera.aspect<1?15:12;const tp=P.clone().addScaledVector(f.t,-back).addScaledVector(f.up,camera.aspect<1?5.5:4.5);const tl=P.clone().addScaledVector(f.t,8);
  const k=Math.min(1,dt*4.5);camPos.lerp(tp,k);camLook.lerp(tl,k);camera.position.copy(camPos);camera.lookAt(camLook);if(skyMesh)skyMesh.position.copy(camera.position);followSun(P.x,P.y,P.z);}

/* ---------- glavna petlja i izbornik ---------- */
function updateFly(dt,inp){if(!FLY)return;FLY.age=(FLY.age||0)+dt;if(FLY.kind!=='canyon'&&!FLY.bh&&FLY.age>(FLY.seek?7:5)){FLY.bh=1;banner('','','',false);}if(inp.bp){flyExit();return;}if(FLY.kind==='island')updateIsland(dt,inp);else if(FLY.kind==='world')updateWorldFly(dt,inp);else updateCanyon(dt,inp);
  if(!FLY)return;const h0=FLY.hist[0];if(h0){flyGemsUpd(h0,dt);bakaUpd(h0,dt);}if(FLY.seek)updateSeek(dt);if(FLY.kind!=='canyon'){FLY.sv=(FLY.sv||0)+dt;if(FLY.sv>20){FLY.sv=0;store();}}
  if(inp.php)photoReq=true;}
function openDragon(){sfx('click');mode='worlds';const d=dSave();const el=$('worldBtns');el.className='row';el.innerHTML='';$('pickTitle').textContent='Straško – kamo letimo?';
  const mk=(t,cls,fn,dis)=>{const b=document.createElement('button');b.type='button';b.className='btn'+(cls?' '+cls:'');b.textContent=t;b.disabled=!!dis;b.onclick=fn;el.appendChild(b);return b;};
  mk('🌋 Zmajev otok'+(d.island?' ✔':''),'go',()=>startIsland());mk('🏁 Vatreni kanjon'+(d.race?' 🏆':''),'gold',()=>startCanyon());
  const br=document.createElement('div');br.style.cssText='flex-basis:100%;height:0';el.appendChild(br);
  DSKINS.forEach((s,i)=>{const own=d.unl.includes(i);mk((d.skin===i?'● ':'')+s.n+(own?'':' 🔒'),'',()=>{if(!own)return;d.skin=i;store();sfx('click');openDragon();},!own);});
  $('wMsg').textContent=`Boje: Šumski – riješi Zmajev otok · Ledeni – pobijedi u kanjonu · Dugin – oboje.`+(d.babies?` · Zmajića: ${d.babies}`:'');showScreen('sWorlds');}


/* ================= STRAŠKO 2: baka, dragulji, špilja, oprema, let iznad svjetova, izgubljeni zmajići ================= */
const BAKA_SKIN={body:0x6b4fa0,belly:0xf3e6ff,ridge:[0xff8fc8],wing:0xffb3d9,edge:0x4a3570,spike:0xfff0fa,eye:0x7ed957,club:0xff8fc8};
const DACC=[{id:'sedlo',n:'Sedlo',ic:'🪑',p:20},{id:'kruna',n:'Kruna',ic:'👑',p:40},{id:'sal',n:'Šal',ic:'🧣',p:25},{id:'masna',n:'Mašna na repu',ic:'🎀',p:15}];
const BAKA_SAYS=['Drži se, Leona!','Joj, kako je visoko!','Bravo, Leona!','Baš lijepo letimo!','Pazi na stijene, zlato moje!','Vidi koliko dragulja!','Straško je dobar zmaj.','Juhu!'];
function dAcc(){const d=dSave();if(!d.acc)d.acc={own:[],wear:[]};return d.acc;}
function wornAcc(){const a=dAcc(),o={};a.wear.forEach(k=>o[k]=1);return o;}
let BAKA=null;
function getBaka(){if(BAKA)return BAKA;BAKA=makeLeonaAny({hair:0x3f3f45,hair2:0x9c9ca6,style:'kratka',short:true,shirt:0x25232b,hood:0x1c1a21,zip:0x3a3842,legs:0x34343f,shoe:0x24242b,outfit:'trenirka',iris:0x4a2e1a});
  const nk=new THREE.Mesh(new THREE.TorusGeometry(.115,.012,6,20),new THREE.MeshToonMaterial({color:0xdfe3ea,gradientMap:TOON}));nk.rotation.x=Math.PI/2-.35;nk.position.set(0,.86,.03);nk.name='ogrlica';BAKA.add(nk);
  try{castAll(BAKA);addOutline(BAKA);}catch(e){}return BAKA;}
function poseAs(ch,fn){const L=leona;leona=ch;try{fn();if(ch.userData.sync)ch.userData.sync();}finally{leona=L;}}
function bakaSetup(D){const m=dSave().baka||0;const B={m,g:null,BD:null};if(!m)return B;const g=getBaka();B.g=g;g.visible=true;g.rotation.set(0,0,0);
  if(m===1){D.seat.add(g);g.position.set(0,-.48,-.74);g.scale.setScalar(.98);}
  else{B.BD=makeDragon(BAKA_SKIN);world.add(B.BD.g);B.BD.seat.add(g);g.position.set(0,-.5,0);g.scale.setScalar(.98);B.BD.g.position.copy(D.g.position);}
  B.t=8+Math.random()*8;return B;}
function bakaUpd(h,dt){const B=FLY.baka;if(!B||!B.m)return;poseAs(B.g,()=>{poseLeonaRiding(.3,true);if(B.m===1){const U=leona.userData;U.arms.forEach((a,i)=>{a.sh.rotation.x=-1.25;a.sh.rotation.z=(i?-1:1)*-.1;a.el.rotation.x=-.3;});}});
  if(B.BD){const H=FLY.hist[Math.min(FLY.hist.length-1,5)]||h;const g=B.BD.g;const tx=H.x+Math.cos(H.yaw)*5.5,tz=H.z-Math.sin(H.yaw)*5.5,ty=H.y+1+Math.sin(time*1.1)*.5;const k=Math.min(1,dt*3.5);
    g.position.x+=(tx-g.position.x)*k;g.position.y+=(ty-g.position.y)*k;g.position.z+=(tz-g.position.z)*k;g.rotation.set(0,H.yaw,0);animDragon(B.BD,time+.7,dt,.9,0,0);}
  B.t-=dt;if(B.t<=0){B.t=22+Math.random()*16;say(BAKA_SAYS[Math.floor(Math.random()*BAKA_SAYS.length)]);}}

/* ---------- dragulji u zmajevim svjetovima ---------- */
function dGem(x,y,z){const c=GEMC[FLY.dg.length%GEMC.length];const m=put(G.gem,dmat(c),x,y,z,.9,1.25,.9);glow(m,0,0,0,4.5,c,true,.6);FLY.dg.push({x,y,z,m,c,got:false,ph:Math.random()*6});}
function flyGemHud(){if(FLY&&FLY.hud&&FLY.hud.gem)FLY.hud.gem.textContent=FLY.gemT?`${FLY.gemN} / ${FLY.gemT}`:String(FLY.gemN);}
function flyGemsUpd(h,dt){const R=FLY.kind==='canyon'?3.6:4.4;
  for(const it of FLY.dg){if(it.got)continue;it.m.rotation.y+=dt*2;it.m.position.y=it.y+Math.sin(time*2.5+it.ph)*.25;
    if(Math.hypot(it.x-h.x,it.y-h.y,it.z-h.z)<R){it.got=true;world.remove(it.m);FLY.gemN++;save.gems++;sfx('gem');dayHit('gem');flyBurst(it.x,it.y,it.z,[0xffffff,it.c],8,5);flyGemHud();}}
  if(FLY.kind==='world'){for(const it of gems){if(it.got)continue;if(Math.hypot(it.x-h.x,it.y-h.y,it.z-h.z)<4.2){it.got=true;world.remove(it.m);FLY.gemN++;save.gems++;sfx('gem');dayHit('gem');flyBurst(it.x,it.y,it.z,[0xffffff,it.c||0xff8fc8],8,5);flyGemHud();}}}}

/* ---------- oprema na zmaju ---------- */
function dragonAcc(D,sk,acc,club){if(!acc)return;const b=D.b,h=D.head;const S=(x,y,z,rx,ry,rz,c,p)=>put(G.sph,dmat(c),x,y,z,rx,ry,rz,p||b);
  if(acc.sedlo){S(0,.62,.5,.52,.17,.62,0xff6fa5);S(0,.7,1.02,.3,.16,.1,0xffd166);S(0,.74,-.02,.36,.22,.1,0xffd166);for(const s of [-1,1]){S(s*.6,.2,.5,.06,.42,.3,0xff6fa5);S(s*.64,-.12,.5,.1,.1,.1,0xffd166);}}
  if(acc.kruna){put(G.cyl,dmat(0xffd166),0,.5,.14,.25,.14,.25,h);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const c=put(G.cone,dmat(0xffd166),Math.cos(a)*.2,.66,.14+Math.sin(a)*.2,.07,.2,.07,h);S(Math.cos(a)*.2,.78,.14+Math.sin(a)*.2,.04,.04,.04,[0xff4f6a,0x5ec8ff,0x7ed957][i%3],h);}}
  if(acc.sal){const t=new THREE.Mesh(new THREE.TorusGeometry(.44,.13,8,20),dmat(0xff4f6a));t.position.set(0,.5,1.46);t.rotation.x=Math.PI/2-.75;b.add(t);const t2=new THREE.Mesh(new THREE.TorusGeometry(.44,.135,8,20,Math.PI/3),dmat(0xffffff));t2.position.copy(t.position);t2.rotation.copy(t.rotation);b.add(t2);
    S(.4,.12,1.5,.12,.36,.08,0xff4f6a);S(.4,-.2,1.5,.13,.06,.09,0xffffff);}
  if(acc.masna&&club){for(const s of [-1,1]){const c=put(G.cone,dmat(0xff6fa5),s*.3,.5,0,.24,.5,.12,club);c.rotation.z=s*Math.PI/2;}S(0,.5,0,.13,.13,.13,0xffd6e8,club);}}

/* ---------- Straškova špilja ---------- */
let CAVE=null;
function dragonIdle(D,t,dt,act){const br=Math.sin(t*1.6);D.wings.forEach((w,i)=>{const s=i?1:-1;w.rotation.set(.1,s*1.25,s*(.7+br*.03));});D.legs.forEach(l=>l.rotation.x=0);
  D.b.position.y=br*.03;D.b.rotation.z=0;D.b.rotation.x=.06;D.tail.forEach((s,i)=>{s.rotation.y=Math.sin(t*1.3-i*.5)*.12+.16;s.rotation.x=.03;});
  const nz=act==='pet'?Math.sin(t*7)*.12:0;D.head.rotation.set(Math.sin(t*.9)*.05+(act==='pet'?.25:0),Math.sin(t*.5)*.25+.3,nz);D.jaw.rotation.x=act==='feed'?.55:.1+Math.max(0,Math.sin(t*.8))*.06;}
function caveHud(){$('cvGems').textContent=save.gems;const d=dSave();$('bCvBaka').textContent='👵 '+['Bez bake','Baka sa mnom','Baka na svom zmaju'][d.baka||0];}
function caveDragon(){if(CAVE.D)world.remove(CAVE.D.g);const d=dSave();const D=makeDragon(DSKINS[d.skin]||DSKINS[0],wornAcc());D.g.position.set(0,1.22,0);D.g.rotation.y=.5;world.add(D.g);CAVE.D=D;}
function cavePeople(){const d=dSave();scene.add(leona);leona.visible=true;leona.scale.setScalar(1);leona.position.set(3.1,0,2.6);leona.rotation.set(0,-2.3,0);
  if(CAVE.bk){CAVE.bk.parent&&CAVE.bk.parent.remove(CAVE.bk);CAVE.bk=null;}
  if(d.baka){const g=getBaka();world.add(g);g.visible=true;g.scale.setScalar(1.2);g.position.set(4.5,0,1.7);g.rotation.set(0,-2.1,0);CAVE.bk=g;}}
function enterCave(){endDuo();if(FLY){FLY=null;}clearWorld();mode='cave';th=null;WD={H:null,waterY:null};const d=dSave();
  if(rig)rig.wrap.visible=false;zara.visible=false;uShadow.visible=false;dShadow.visible=false;arrow.visible=false;
  scene.background=new THREE.Color(0x231634);scene.fog=new THREE.Fog(0x231634,18,46);hemi.intensity=.62;hemi.color.setHex(0xe8d8ff);hemi.groundColor.setHex(0x6a3a5a);sun.intensity=.7;sun.color.setHex(0xffc89a);fxTune(.35,.88,.5);
  CAVE={D:null,sp:[],act:null,bk:null,babies:[]};
  // pod i zidovi
  const fl=new THREE.Mesh(new THREE.CircleGeometry(24,40),dmat(0x5a4468));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;world.add(fl);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(23,24,14,0,Math.PI*2,0,Math.PI/2),new THREE.MeshToonMaterial({color:0x3a2850,gradientMap:TOON,side:THREE.BackSide}));world.add(dome);
  const rg=new THREE.Group();world.add(rg);const r=mulberry(31);
  for(let i=0;i<34;i++){const a=i/34*Math.PI*2,R=15+r()*5;if(Math.cos(a)>.2&&Math.sin(a)>.2)continue;const h=2+r()*5;const c=put(G.cone,dmat(i%3?0x4a3660:0x5b4474),Math.cos(a)*R,h/2,Math.sin(a)*R,.9+r(),h,.9+r(),rg);}
  for(let i=0;i<14;i++){const a=r()*6.28,R=4+r()*14;const c=put(G.cone,dmat(0x4a3660),Math.cos(a)*R,14-r()*2,Math.sin(a)*R-4,.5+r()*.5,3+r()*4,.5+r()*.5,rg);c.rotation.x=Math.PI;}
  mergeKids(rg);
  for(let i=0;i<9;i++){const a=2+i*.5,R=11+(i%3)*2,x=Math.cos(a)*R,z=Math.sin(a)*R;const c=[0xb08cff,0x5ec8ff,0xff9ed2][i%3];const m=put(G.gem,dmat(c),x,1.3,z,.7,1.8+(i%2),.7);m.rotation.z=(i%3-1)*.3;glow(world,x,1.6,z,5,c,true,.55);}
  // lava jezerce
  const lv=new THREE.Mesh(new THREE.CircleGeometry(3.2,24),basic(0xff7a1a));lv.rotation.x=-Math.PI/2;lv.position.set(7.5,.03,-6);world.add(lv);glow(world,7.5,1,-6,11,0xff8a3a,true,.6);
  // blago
  const tg=new THREE.Group();tg.position.set(-5.6,0,-1.2);world.add(tg);const n=Math.min(150,Math.floor(save.gems/3)+4);const ph=.8+Math.min(1.9,n/60);
  put(G.sph,dmat(0xffc83a),0,0,0,1.6+ph*.9,ph,1.6+ph*.9,tg);
  for(let i=0;i<n;i++){const a=r()*6.28,k=Math.sqrt(r()),R=k*(1.5+ph*.9),y=ph*Math.cos(k*Math.PI/2)*.95+.1;const c=GEMC[i%GEMC.length];const m=put(G.gem,dmat(c),Math.cos(a)*R,y,Math.sin(a)*R,.26,.36,.26,tg);m.rotation.set(r()*3,r()*3,r()*3);}
  for(let i=0;i<Math.min(40,n);i++){const a=r()*6.28,R=1+r()*(2.2+ph);const m=put(G.cyl,dmat(0xffe066),Math.cos(a)*R,.06+r()*.2,Math.sin(a)*R,.16,.05,.16,tg);m.rotation.set(r()*.6,0,r()*.6);}
  mergeKids(tg);glow(world,-5.6,ph+.6,-1.2,7,0xffd166,true,.5);CAVE.tre=tg;
  // gnijezdo i zmajići
  const ng=new THREE.Group();ng.position.set(4.6,0,-3.4);world.add(ng);const tor=new THREE.Mesh(new THREE.TorusGeometry(2,.6,8,20),dmat(0x8a5a32));tor.rotation.x=Math.PI/2;tor.position.y=.4;ng.add(tor);put(G.sph,dmat(0xa8784a),0,.2,0,1.7,.3,1.7,ng);
  for(let i=0;i<(d.babies||0);i++){const B=makeDragon(DSKINS[BABYC[i]]);B.g.scale.setScalar(.3);const a=i/5*Math.PI*2;B.g.position.set(4.6+Math.cos(a)*1.05,.75,-3.4+Math.sin(a)*1.05);B.g.rotation.y=a+2;world.add(B.g);CAVE.babies.push(B);}
  if(!(d.babies>0)){const EC=[0xff6fa5,0x7ed957,0x5ec8ff];}
  caveDragon();cavePeople();camPos.set(7,4,12);camLook.set(0,1.6,0);
  $('cvMsg').textContent='';caveHud();banner('','','',false);showScreen('sCave');say(d.baka?'Straškova špilja. Baka je spremna za let!':'Straškova špilja.');}
function exitCave(){if(CAVE&&CAVE.bk&&CAVE.bk.parent)CAVE.bk.parent.remove(CAVE.bk);CAVE=null;scene.fog=null;if(rig)rig.wrap.visible=true;todLabel();store();enterStable();}
function updateCave(dt,inp){if(!CAVE)return;const C=CAVE,D=C.D;
  if(inp.nav.l)nav(-1,0);if(inp.nav.r)nav(1,0);if(inp.nav.u)nav(0,-1);if(inp.nav.d)nav(0,1);if(inp.ap&&focusEl&&!focusEl.disabled)focusEl.click();
  if(inp.bp){if($('sWorlds').classList.contains('on'))$('bWorldsBack').click();else exitCave();if(!CAVE)return;}
  let act=null;if(C.act){const A=C.act;A.t+=dt;act=A.k;
    if(A.k==='feed'){const m=mouthPos(D);if(A.it){const k=Math.min(1,A.t/.8);A.it.position.set(leona.position.x+(m.x-leona.position.x)*k,1.2+(m.y-1.2)*k+Math.sin(k*Math.PI)*1.2,leona.position.z+(m.z-leona.position.z)*k);A.it.rotation.z+=dt*6;
        if(k>=1){world.remove(A.it);A.it=null;sfx('found');}}
      else if(A.t<2&&Math.random()<.6){const fy=D.g.rotation.y+D.head.rotation.y;flySpark(m.x,m.y,m.z,Math.sin(fy)*7+(Math.random()-.5)*3,1+Math.random()*2,Math.cos(fy)*7+(Math.random()-.5)*3,FX_SPK[Math.floor(Math.random()*4)],.8,.6,0);}
      if(A.t>2.2){C.act=null;$('cvMsg').textContent='Mljac! Straško voli ljute papričice.';}}
    else if(A.k==='pet'){if(Math.random()<.35){const hp=new THREE.Vector3(0,.6,0);D.head.localToWorld(hp);flySpark(hp.x+(Math.random()-.5)*1.4,hp.y,hp.z+(Math.random()-.5)*1.4,0,1.6+Math.random(),0,[0xff6fa5,0xff9ed2,0xffffff][Math.floor(Math.random()*3)],.7,1.1,0);}
      if(Math.floor(A.t*5)!==A.p){A.p=Math.floor(A.t*5);tone(140,150,.18,'sine',.05);}if(A.t>2.4){C.act=null;$('cvMsg').textContent='Straško prede od sreće!';}}}
  dragonIdle(D,time,dt,act);C.babies.forEach((B,i)=>{dragonIdle(B,time+i,dt,null);B.head.rotation.set(.5,.2,0);B.g.position.y=.75+Math.sin(time*1.4+i)*.03;});
  poseLeonaStanding();if(act==='pet'||act==='feed'){const U=leona.userData;U.arms[1].sh.rotation.x=-2.2+Math.sin(time*8)*.25;}
  if(C.bk)poseAs(C.bk,()=>{poseLeonaStanding();const U=leona.userData;U.arms[0].sh.rotation.x=-2.4+Math.sin(time*5)*.2;});
  flyParts(dt);
  const port=camera.aspect<1;const o=window.__cvOv;const tp=o?new THREE.Vector3(o[0],o[1],o[2]):new THREE.Vector3(4.2+Math.sin(time*.25)*.6,2.9,port?13.5:8.6),tl=o?new THREE.Vector3(o[3],o[4],o[5]):new THREE.Vector3(.6,port?.9:.5,0);const k=Math.min(1,dt*3);camPos.lerp(tp,k);camLook.lerp(tl,k);camera.position.copy(camPos);camera.lookAt(camLook);followSun(0,0,0);}
function cavePick(title,msg,fill){const el=$('worldBtns');el.className='row';el.innerHTML='';$('pickTitle').textContent=title;$('bTod').hidden=true;
  const mk=(t,cls,fn,dis)=>{const b=document.createElement('button');b.type='button';b.className='btn'+(cls?' '+cls:'');b.textContent=t;b.disabled=!!dis;b.onclick=fn;el.appendChild(b);return b;};
  const br=()=>{const q=document.createElement('div');q.style.cssText='flex-basis:100%;height:0';el.appendChild(q);};fill(mk,br);$('wMsg').textContent=msg||'';showScreen('sWorlds');}
function pickFly(){sfx('click');const d=dSave();cavePick('Straško – kamo letimo?','Leti iznad svjetova koje si otključala s jednorogom i skupljaj dragulje.',(mk,br)=>{
  mk('🌋 Zmajev otok'+(d.island?' ✔':''),'go',()=>startIsland());mk('🏁 Vatreni kanjon'+(d.race?' 🏆':''),'gold',()=>startCanyon());
  mk('🔍 Izgubljeni zmajići'+(d.seek?' ✔':'')+(d.babies>0?'':' 🔒'),'pinkb',()=>startIsland(true),!(d.babies>0));br();
  THEMES.forEach((t,i)=>{const ok=i<=save.maxWorld;mk(`${i+1}. ${t.name}`+(ok?'':' 🔒'),'',()=>startWorldFly(i),!ok);});});
  if(!(d.babies>0))$('wMsg').textContent='Izgubljeni zmajići: prvo izlegni zmajiće na Zmajevom otoku. '+$('wMsg').textContent;}
function pickSkin(){sfx('click');const d=dSave();cavePick('Straškova boja','Šumski – riješi Zmajev otok · Ledeni – pobijedi u kanjonu · Dugin – oboje.',(mk)=>{
  DSKINS.forEach((s,i)=>{const own=d.unl.includes(i);mk((d.skin===i?'● ':'')+s.n+(own?'':' 🔒'),d.skin===i?'go':'',()=>{d.skin=i;store();sfx('click');caveDragon();pickSkin();},!own);});});}
function pickAcc(){const d=dSave(),a=dAcc();cavePick('Oprema za Straška',`Imaš ${save.gems} dragulja.`,(mk)=>{
  DACC.forEach(it=>{const own=a.own.includes(it.id),on=a.wear.includes(it.id);mk(`${it.ic} ${it.n}`+(own?(on?' ✔':''):` – ${it.p} 💎`),on?'go':own?'':'gold',()=>{
    if(!own){if(save.gems<it.p){sfx('oops');$('wMsg').textContent=`Treba ti još ${it.p-save.gems} dragulja. Skupljaj ih u letu!`;say($('wMsg').textContent);return;}save.gems-=it.p;a.own.push(it.id);a.wear.push(it.id);sfx('win');say(`${it.n}! Straško je sretan.`);}
    else{if(on)a.wear=a.wear.filter(x=>x!==it.id);else a.wear.push(it.id);sfx('click');}
    store();caveDragon();caveHud();pickAcc();});});});}
function pickBaka(){sfx('click');const d=dSave();cavePick('Leti li baka s nama?','',(mk)=>{
  [['Bez bake','Leona leti sama.'],['👵 Baka sa mnom','Baka sjedi iza Leone na Strašku.'],['👵🐉 Baka na svom zmaju','Baka leti pokraj Leone na svom ljubičastom zmaju.']].forEach((o,i)=>mk(((d.baka||0)===i?'● ':'')+o[0],(d.baka||0)===i?'go':'',()=>{d.baka=i;store();sfx('click');cavePeople();caveHud();say(o[1]);pickBaka();$('wMsg').textContent=o[1];}));});}

/* ---------- let iznad jednorogovih svjetova ---------- */
function startWorldFly(i){const D=flyCommon('Let: '+THEMES[i].name);levelIdx=i;th=THEMES[i];rng=mulberry(500+i*41);WD={waterY:null,H:null};
  LEVELS[i]();scenery();finishWorld();
  const R=(WD.R||100),cx=WD.cx||0,cz=WD.cz||0;const floor=(x,z)=>Math.max(topAt(x,z),WD.waterY!=null?WD.waterY:-1e9,-6);
  for(let k=0;k<34;k++){const a=k/34*Math.PI*2+Math.sin(k)*.2,rr=R*(.2+.62*((k*37)%100)/100),x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;api.gem(x,floor(x,z)+7+((k*53)%17),z);}
  gems.forEach(it=>{it.m.scale.multiplyScalar(2.3);});
  const sx=start?start.x:0,sz=start?start.z:0;
  const F={x:sx,y:floor(sx,sz)+9,z:sz,yaw:(start&&start.face)||0,pitch:0,turn:0,bank:0,v:0,vy:0,bonk:0};
  FLY={kind:'world',wi:i,D,F,sp:[],hist:[],dg:[],gemN:0,gemT:Math.min(60,gems.length),R,cx,cz,floor};FLY.baka=bakaSetup(D);
  const d=dSave();if(d.babies>0)addBabies(d.babies);FLY.arrow=makeArrow(0xffd23a);FLY.hud=flyHud([['gem','💎']]);flyGemHud();
  D.g.position.set(F.x,F.y,F.z);camPos.set(F.x-Math.sin(F.yaw)*14,F.y+6,F.z-Math.cos(F.yaw)*14);camLook.set(F.x,F.y,F.z);
  banner(THEMES[i].name,`Leti iznad svijeta i skupi ${Math.min(60,gems.length)} dragulja!`,'');sfx('magic');}
function updateWorldFly(dt,inp){const {D,F}=FLY;F.bonk-=dt;
  const ud=flyUD();F.turn+=(-inp.ix*1.5-F.turn)*Math.min(1,dt*5);F.yaw+=F.turn*dt;F.bank=F.turn*.55;
  const tv=inp.iy>0?inp.iy*18:inp.iy*7;F.v+=(tv-F.v)*Math.min(1,dt*2.5);F.vy+=(ud*9-F.vy)*Math.min(1,dt*4);
  const fx=Math.sin(F.yaw),fz=Math.cos(F.yaw);F.x+=fx*F.v*dt;F.z+=fz*F.v*dt;F.y+=F.vy*dt;F.pitch=F.vy/9*.45;
  const lim=FLY.floor(F.x,F.z)+2.3;if(F.y<lim){F.y=lim;if(F.vy<0)F.vy=0;}if(F.y>70){F.y=70;if(F.vy>0)F.vy=0;}
  const dx=F.x-FLY.cx,dz=F.z-FLY.cz,dd=Math.hypot(dx,dz),mx=FLY.R+18;if(dd>mx){F.x=FLY.cx+dx/dd*mx;F.z=FLY.cz+dz/dd*mx;}
  D.g.position.set(F.x,F.y,F.z);D.g.rotation.set(0,F.yaw,0);D.b.rotation.x=-F.pitch*.8+(F.v>1?-.05:.12);animDragon(D,time,dt,ud>0?1.6:Math.abs(F.v)>2?.9:.35,-F.bank,ud<0?.6:0);poseLeonaRiding(.4,true);
  FLY.hist.unshift({x:F.x,y:F.y,z:F.z,yaw:F.yaw});if(FLY.hist.length>60)FLY.hist.pop();babyFollow(dt);
  FLY.breathT=(FLY.breathT||0)-dt;if(inp.j&&FLY.breathT<=0){FLY.breathT=.035;const m=mouthPos(D);for(let k=0;k<2;k++)flySpark(m.x,m.y,m.z,fx*26+(Math.random()-.5)*5,(Math.random()-.4)*4,fz*26+(Math.random()-.5)*5,FX_SPK[Math.floor(Math.random()*4)],.9,.55,0);}
  try{animateWorld(dt);}catch(e){}
  let best=null,bd=1e9;for(const it of gems){if(it.got)continue;const q=Math.hypot(it.x-F.x,it.y-F.y,it.z-F.z);if(q<bd){bd=q;best=it;}}
  const A=FLY.arrow;A.visible=!!best&&bd>8;if(best){A.position.set(F.x,F.y+3.4,F.z);A.lookAt(best.x,best.y,best.z);}
  if((!best||FLY.gemN>=FLY.gemT)&&!FLY.won){FLY.won=true;save.gems+=20;store();sfx('win');flyBurst(F.x,F.y+3,F.z,RAIN,60,12);banner('Bravo, Leona!',`Skupila si ${FLY.gemT} dragulja! Još 20 za nagradu.`,'Leti dalje ili se vrati u špilju.',true,true);}
  flyParts(dt);flyCam(dt,F,13,4.2);updateSparks(time,F.x,F.y,F.z,th?th.spark:0xffffff);}

/* ---------- izgubljeni zmajići ---------- */
function setupSeek(){const F=FLY;F.seek={found:0,ct:0,list:[],done:false};F.won=true;F.hatched=true;
  F.rings.forEach(r=>{r.got=true;r.g.visible=false;});F.lant.forEach(L=>{L.on=true;L.lamp.material=dmat(0xffc04a);L.gl.visible=true;});F.eggs.forEach(e=>world.remove(e.g));F.eggs=[];
  if(F.babies)F.babies.forEach(b=>world.remove(b.D.g));F.babies=[];
  const I=F.isl,top=k=>[I[k].x-I[k].R*.3,I[k].y+I[k].R*.3+.6,I[k].z-I[k].R*.2];const gr=(x,z)=>[x,islandH(x,z)+.5,z];
  const cand=[top(1),top(4),top(7),top(10),top(3),top(8),gr(-62,40),gr(80,-30),gr(-20,-84),gr(55,70),gr(-88,-12),[8,49.5,6]];
  for(let i=cand.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cand[i],cand[j]]=[cand[j],cand[i]];}
  cand.slice(0,5).forEach((p,i)=>{const D=makeDragon(DSKINS[BABYC[i]]);D.g.scale.setScalar(.36);D.g.position.set(p[0],p[1],p[2]);D.g.rotation.y=Math.random()*6;world.add(D.g);F.seek.list.push({D,x:p[0],y:p[1],z:p[2],found:false});});
  F.hud=flyHud([['baby','🐲'],['warm','📡'],['gem','💎']]);F.hud.baby.textContent='0 / 5';flyGemHud();
  banner('Izgubljeni zmajići','Zmajići su se sakrili po otoku! Slušaj cvrkut: što je brži, to si bliže.','');}
function updateSeek(dt){const F=FLY,K=F.seek,P=F.F;let near=null,nd=1e9;
  for(const b of K.list){if(b.found)continue;dragonIdle(b.D,time,dt,null);b.D.g.position.y=b.y+.45+Math.abs(Math.sin(time*3+b.x))*.25;const q=Math.hypot(b.x-P.x,b.y-P.y,b.z-P.z);if(q<nd){nd=q;near=b;}}
  if(near){F.hud.warm.textContent=nd>110?'Hladno':nd>65?'Toplije':nd>32?'Toplo!':'Vruće!';
    K.ct-=dt;if(K.ct<=0){K.ct=Math.max(.22,Math.min(2.4,nd/45));const v=Math.max(0,Math.min(.1,.11-nd/1500));if(v>0){tone(1500,1900,.07,'triangle',v);tone(1900,1500,.07,'triangle',v,.08);}}
    if(nd<7.5){near.found=true;K.found++;sfx('found');flyBurst(near.x,near.y+1,near.z,[0xff6fa5,0xffffff,0xffd23a],26);F.babies.push({D:near.D});F.hud.baby.textContent=`${K.found} / 5`;
      say(K.found<5?`Pronašla si zmajića! Još ${5-K.found}.`:'Svi zmajići su pronađeni! Odvedi ih kući u gnijezdo.');}}
  else if(!K.done){F.hud.warm.textContent='U gnijezdo!';const N=F.nest,A=F.arrow;A.visible=true;A.position.set(P.x,P.y+3.4,P.z);A.lookAt(N.x,N.y+3,N.z);
    if(Math.hypot(P.x-N.x,P.z-N.z)<16&&P.y<N.y+22){K.done=true;A.visible=false;const d=dSave();const first=!d.seek;d.seek=true;save.gems+=first?40:15;store();sfx('win');flyBurst(P.x,P.y+3,P.z,RAIN,60,12);
      banner('Bravo, Leona!','Svi zmajići su opet kod kuće!','Leti dalje ili se vrati u špilju.',true,true);}}}

{const ob=$('bWorldsBack').onclick;$('bWorldsBack').onclick=()=>{if(mode==='cave'){todLabel();caveHud();showScreen('sCave');return;}ob();};}
$('bCvFeed').onclick=()=>{if(!CAVE||CAVE.act)return;sfx('click');const it=new THREE.Group();put(G.cone,dmat(0xe5262f),0,0,0,.12,.5,.12,it).rotation.x=Math.PI;put(G.cyl,dmat(0x3f9a4a),0,.3,0,.03,.14,.03,it);world.add(it);CAVE.act={k:'feed',t:0,it};$('cvMsg').textContent='';say('Evo ti ljuta papričica, Straško!');};
$('bCvPet').onclick=()=>{if(!CAVE||CAVE.act)return;sfx('click');CAVE.act={k:'pet',t:0};$('cvMsg').textContent='';say('Dobar zmaj!');};
$('bCvAcc').onclick=()=>{sfx('click');pickAcc();};$('bCvSkin').onclick=()=>pickSkin();$('bCvBaka').onclick=()=>pickBaka();$('bCvFly').onclick=()=>pickFly();$('bCvBack').onclick=()=>{sfx('click');exitCave();};
window.__drag={get FLY(){return FLY;},get CAVE(){return CAVE;},makeDragon,get cam(){return camera;},enterCave,startIsland,startCanyon,startWorldFly,dSave,getBaka};

$('bDragon').onclick=()=>{sfx('click');enterCave();};
function glamLabel(){$('bGlam').textContent=glamOn()?'✨':'💤';$('bGlam').setAttribute('aria-label',glamOn()?'Sjaj uključen':'Sjaj isključen');}
$('bGlam').onclick=()=>{save.glam=!glamOn();store();applyGlam();glamLabel();rebuildRig();sfx('magic');say(glamOn()?'Čarobni sjaj je uključen.':'Čarobni sjaj je isključen.');enterStable();};
applyGlam();glamLabel();
{const oh=$('bHome').onclick;$('bHome').onclick=()=>{if(mode==='fly'){flyExit();return;}oh();};}

/* ================= NOVO: Podmorje, čarobne moći, naljepnice, Leonin dvorac ================= */
if(!save.friends)save.friends={};if(!save.done)save.done={};if(!save.castle)save.castle=[];if(!save.stk)save.stk=[];
var _lg=null;function gemTrack(){if(_lg===null){_lg=save.gems;return;}if(save.gems>_lg)save.gemsTotal=(save.gemsTotal||0)+(save.gems-_lg);_lg=save.gems;}
gemTrack();
/* --- Podmorje --- */
THEMES.push({name:'Podmorje',sky:0x2a8fc4,fog:[55,200],grass:0xcdb984,path:0xeadcae,dirt:0xc9b07a,rock:0x6f9fbf,mount:0x1d6d96,water:null,plat:'rock',leaf:[0x3fbf9f,0x56d6b0],
  msg:'Podmorje! Jaši po dnu mora među koraljima i ribicama. Mjehurići te bacaju u vis!',spark:0xbff3ff,sea:true,special:true});
api.coral=(x,z,s=1)=>{const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rng()*6;g.scale.setScalar(s);world.add(g);
  const c=[0xff7aa8,0xff9e5e,0xc77dff,0xffd166,0x6fe0d0,0xff5f7e][Math.floor(rng()*6)],k=rng();
  if(k<.45){for(let i=0;i<6;i++){const br=new THREE.Group();g.add(br);const a=i/6*6.28+rng(),t=.25+rng()*.55,L=1.2+rng()*1.4;br.rotation.set(Math.sin(a)*t,0,Math.cos(a)*t);cyl(0,L/2,0,.16,L,c,br);sph(0,L,0,.26,.26,.26,c,br);}}
  else if(k<.75){sph(0,.55,0,1.1,.8,1.1,c,g);for(let i=0;i<5;i++)sph(Math.cos(i*1.3)*.8,.95,Math.sin(i*1.3)*.8,.22,.18,.22,new THREE.Color(c).offsetHSL(0,0,.12).getHex(),g);}
  else{cyl(0,.5,0,.12,1,c,g);sph(0,1.7,0,1.4,1.3,.12,c,g);}};
api.seaweed=(x,z)=>{const y=topAt(x,z);let par=new THREE.Group();par.position.set(x,y,z);world.add(par);const segs=[];const c=[0x2fae6e,0x45c486,0x6bd39a][Math.floor(rng()*3)],n=4+Math.floor(rng()*4);
  for(let i=0;i<n;i++){const s=new THREE.Group();s.position.y=i?.9:0;par.add(s);const m=cyl(0,.45,0,.13,.95,c,s);sph(.14,.5,0,.22,.32,.06,c,s);segs.push(s);par=s;}
  (WD.weed=WD.weed||[]).push({segs,ph:rng()*6});};
api.fish=(x,z)=>{const n=3+Math.floor(rng()*4),cy=topAt(x,z)+2.5+rng()*5,c=[0xffa53d,0xff6fa5,0x5ec8ff,0xffd166,0xb08cff][Math.floor(rng()*5)],r=4+rng()*6,dir=rng()<.5?1:-1;
  for(let i=0;i<n;i++){const g=new THREE.Group();world.add(g);sph(0,0,0,.22,.3,.45,c,g);const tl=new THREE.Group();tl.position.z=-.42;g.add(tl);const t=cone(0,0,-.18,.24,.36,c,tl);t.rotation.x=-Math.PI/2;
    sph(.13,.08,.28,.06,.06,.06,0x2d2a3e,g);sph(-.13,.08,.28,.06,.06,.06,0x2d2a3e,g);const fin=sph(0,.24,0,.04,.16,.2,0xffffff,g);
    flies.push({g,x,z,y:cy+(rng()-.5)*1.4,r:r+(rng()-.5)*1.5,ph:i*.35+rng()*.2,dir,fish:true,tail:tl});}};
api.chest=(x,z)=>{const y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rng()*6;world.add(g);box(0,.45,0,1.6,.9,1,0x9a6238,g);const lid=box(0,1.05,-.1,1.6,.25,1,0xb8743a,g);lid.rotation.x=-.5;
  box(0,.45,.51,.3,.36,.04,0xffd166,g);for(let i=0;i<5;i++)sph(-.5+i*.25,.95,0,.13,.13,.13,GEMC[i%GEMC.length],g);glow(g,0,1.2,0,3,0xfff0a0);
  for(let i=0;i<6;i++){const a=i/6*6.28;api.gem(x+Math.cos(a)*2.6,y+1.1,z+Math.sin(a)*2.6);}};
LEVELS.push(()=>{ // Podmorje
  WD.waterY=null;
  const def={R:126,base:0,amp:2.6,f:.032,path:[[0,-92],[14,-66],[-8,-40],[12,-14],[-10,12],[8,38],[-6,64],[0,90]],flats:[[0,-92,10,0],[0,96,14,0],[-46,-20,13,-1.6],[46,30,12,-1.6]]};
  makeTerrainWorld(def);start={x:0,z:-92,face:0};api.castle(0,98,Math.PI);
  for(const [x,z] of [[-60,-40],[62,-10],[-40,50],[40,70],[20,-50]]){api.spring(x,z);const px=x+6,pz=z+6;api.plat(px,pz,8,8,6.5,'rock');api.ring(px,pz,2,6);(WD.vents=WD.vents||[]).push([x,z]);}
  api.star(-51,9,-31,.8);api.star(49,9,79,.8);
  for(const [x,z] of [[-34,-70],[44,-34],[-46,24],[30,52]])api.chest(x,z);
  gemsAlongPath(32);
  for(const t of [.18,.5,.8])api.star(...(()=>{const p=pathPoint(t);return [p[0],topAt(p[0],p[1])+2.6,p[1],p[2]];})());
  for(const t of [.3,.62,.88]){const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);api.sweeper(p[0]-nx*9,p[1]-nz*9,p[0]+nx*9,p[1]+nz*9,4+t*3);}
  for(let i=0;i<(LOWQ?34:56);i++){const s=freeSpot(5,30);if(s)api.coral(s[0],s[1],.8+rng()*.9);}
  for(let i=0;i<(LOWQ?50:90);i++){const s=freeSpot(3,30);if(s)api.seaweed(s[0],s[1]);}
  for(let i=0;i<(LOWQ?10:16);i++){const s=freeSpot(4,30);if(s)api.fish(s[0],s[1]);}
  for(let i=0;i<70;i++){const s=freeSpot(2,30);if(s){if(rng()<.5)api.shell(s[0],s[1]);else api.starfish(s[0],s[1]);}}
  placeFoals();fillGems(100);
});
function seaScenery(){hemi.color.setHex(0xb8ecff);hemi.groundColor.setHex(0x1f5f8a);hemi.intensity=.62;sun.color.setHex(0xcff2ff);sun.intensity=.5;
  const rm=new THREE.MeshBasicMaterial({color:0xe8fbff,transparent:true,opacity:.07,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const r=mulberry(31);for(let i=0;i<26;i++){const x=-110+r()*220,z=-110+r()*220;const m=new THREE.Mesh(new THREE.CylinderGeometry(1.5,6+r()*4,70,10,1,true),rm);m.position.set(x,30,z);m.rotation.z=.18;world.add(m);}
  const N=LOWQ?260:520,pos=new Float32Array(N*3),sp=new Float32Array(N);for(let i=0;i<N;i++){pos[i*3]=(r()-.5)*90;pos[i*3+1]=r()*40;pos[i*3+2]=(r()-.5)*90;sp[i]=1.2+r()*2.4;}
  const gq=new THREE.BufferGeometry();gq.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(gq,new THREE.PointsMaterial({map:glowTex,color:0xeafcff,size:.55,transparent:true,depthWrite:false,opacity:.85}));pts.frustumCulled=false;world.add(pts);WD.bub={pts,sp,N};
  WD.vbub=[];for(const [x,z] of (WD.vents||[])){const y=topAt(x,z);for(let k=0;k<10;k++){const b=sph(x,y+k*1.2,z,.25,.25,.25,new THREE.MeshBasicMaterial({color:0xeafcff,transparent:true,opacity:.6}));WD.vbub.push({m:b,x,z,y0:y,o:k*1.2});}}}
function animSea(dt){
  if(typeof powers!=='undefined')for(const w of powers)if(!w.got){w.g.rotation.y+=dt*2;w.g.position.y=w.y+Math.sin(time*2.5+w.ph)*.25;}
  if(!WD)return;
  if(WD.weed)for(const w of WD.weed)w.segs.forEach((s,i)=>{s.rotation.z=Math.sin(time*1.4+w.ph+i*.6)*.14;s.rotation.x=Math.cos(time*1.1+w.ph+i*.5)*.08;});
  if(WD.bub){const b=WD.bub,p=b.pts.geometry.attributes.position;const cx=(typeof P!=='undefined'&&mode==='ride')?P.x:camera.position.x,cz=(typeof P!=='undefined'&&mode==='ride')?P.z:camera.position.z;
    b.pts.position.set(cx,(mode==='ride'?topAt(cx,cz):0),cz);for(let i=0;i<b.N;i++){let y=p.array[i*3+1]+b.sp[i]*dt;if(y>40)y=0;p.array[i*3+1]=y;p.array[i*3]+=Math.sin(time*2+i)*dt*.3;}p.needsUpdate=true;}
  if(WD.vbub)for(const q of WD.vbub){const y=(q.o+time*3)%12;q.m.position.set(q.x+Math.sin(time*3+q.o)*.25,q.y0+y,q.z);q.m.scale.setScalar(.2+y*.03);}}
/* --- čarobne moći --- */
var powers=[];
function placePowers(){powers=[];if(!WD||!WD.path)return;const kinds=['magnet','skok','magnet','skok'];
  [.22,.42,.62,.82].forEach((t,i)=>{const p=pathPoint(t),nx=Math.cos(p[2]),nz=-Math.sin(p[2]),sd=i%2?1:-1;const x=p[0]+nx*3*sd,z=p[1]+nz*3*sd,y=topAt(x,z)+1.7,k=kinds[i];
    const g=new THREE.Group();g.position.set(x,y,z);world.add(g);const c=k==='magnet'?0xff5a7a:0x5ec8ff;
    sph(0,0,0,.85,.85,.85,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.28,depthWrite:false}),g);
    if(k==='magnet'){const t2=put(new THREE.TorusGeometry(.38,.13,10,20,Math.PI),0xff3b5c,0,-.05,0,1,1,1,g);t2.rotation.z=Math.PI;box(-.38,.12,0,.27,.24,.27,0xeef2f6,g);box(.38,.12,0,.27,.24,.27,0xeef2f6,g);}
    else{const a=cone(0,.25,0,.36,.5,0x2f8bff,g);cyl(0,-.2,0,.14,.5,0x2f8bff,g);}
    glow(g,0,0,0,3.4,c,true,.75);powers.push({g,x,y,z,k,got:false,ph:rng()*6});});}
function updPowerHud(){const e=document.getElementById('pPow');if(!e)return;const t=[];if(P.mag>0)t.push('🧲 '+Math.ceil(P.mag));if(P.sj>0)t.push('🦘 '+Math.ceil(P.sj));e.hidden=!t.length;if(t.length)$('rPow').textContent=t.join('  ');}
function powerTick(dt){if(P.mag>0)P.mag-=dt;if(P.sj>0)P.sj-=dt;
  for(const w of powers){if(w.got)continue;if(Math.hypot(P.x-w.x,P.z-w.z)<2.4&&Math.abs(P.y+1.2-w.y)<2.8){w.got=true;world.remove(w.g);sfx('ring');burst(w.x,w.y,w.z,RAIN,30,5);
      if(w.k==='magnet'){P.mag=12;banner('🧲 Magnet!','Dragulji sami lete k tebi!','',true,true);}else{P.sj=12;banner('🦘 Super skok!','Sada skačeš puno više!','',true,true);}
      save.powerUsed=(save.powerUsed||0)+1;setTimeout(()=>{if(rideState==='play')banner('','','',false);},1500);}}
  if(P.mag>0){for(const it of gems){if(it.got)continue;const dx=P.x-it.x,dz=P.z-it.z,dy=P.y+1.4-it.y,d=Math.hypot(dx,dz,dy);if(d<16&&d>.01){const s=Math.min(1,dt*(3+(16-d)*.6));it.x+=dx*s;it.z+=dz*s;it.y+=dy*s;it.m.position.x=it.x;it.m.position.z=it.z;}}
    if(Math.random()<dt*16)burst(P.x,P.y+1.5,P.z,[0xff5a7a,0xffffff],1,1.5);}
  if(P.sj>0&&Math.random()<dt*14)burst(P.x,P.y+.3,P.z,[0x5ec8ff,0xffffff],1,1.2);
  updPowerHud();}
/* --- prijatelji (mali jednorozi) --- */
function friendsN(){return Object.values(save.friends||{}).reduce((a,b)=>a+b,0);}
function noteFriend(){if(isRace)return;const n=foals.filter(q=>q.found).length;if(n>(save.friends[levelIdx]||0)){save.friends[levelIdx]=n;store();}}
function onWorldWin(){save.done[levelIdx]=1;noteFriend();setTimeout(()=>stickerCheck(true),3200);}
/* --- naljepnice --- */
const WEMO=['🌸','🌈','☁️','🧚','❄️','🏖️','🌙','✨','🍭','🧸','🐠'];
const STICKERS=THEMES.map((t,i)=>({id:'w'+i,e:WEMO[i]||'🌍',n:t.name,h:`Prođi svijet ${t.name}`,ok:()=>!!save.done[i]})).concat([
  {id:'foals',e:'🦄',n:'Svi mali jednorozi',h:'Pronađi sva 3 mala jednoroga u jednom svijetu',ok:()=>Object.values(save.friends).some(v=>v>=3)},
  {id:'fr10',e:'👭',n:'10 prijatelja',h:'Spasi 10 malih jednoroga',ok:()=>friendsN()>=10},
  {id:'fr25',e:'🎠',n:'25 prijatelja',h:'Spasi 25 malih jednoroga',ok:()=>friendsN()>=25},
  {id:'care',e:'💖',n:'Najbolja prijateljica',h:'Nahrani, počešljaj i pomazi jednoroga 10 puta',ok:()=>(save.careN||0)>=10},
  {id:'race',e:'🏆',n:'Pobjednica utrke',h:'Pobijedi u utrci',ok:()=>Object.values(save.trophies||{}).some(p=>p===1)},
  {id:'decor',e:'🎀',n:'Ukrašeni jednorog',h:'Kupi ukras za jednoroga',ok:()=>save.owned.length>1},
  {id:'photo',e:'📷',n:'Fotografkinja',h:'Slikaj nešto',ok:()=>photos.length>0},
  {id:'g100',e:'💎',n:'100 dragulja',h:'Skupi ukupno 100 dragulja',ok:()=>(save.gemsTotal||0)>=100},
  {id:'g1000',e:'👑',n:'1000 dragulja',h:'Skupi ukupno 1000 dragulja',ok:()=>(save.gemsTotal||0)>=1000},
  {id:'power',e:'🧲',n:'Čarobne moći',h:'Uzmi magnet ili super skok dok jašeš',ok:()=>(save.powerUsed||0)>0},
  {id:'castle1',e:'🧱',n:'Graditeljica',h:'Sagradi prvi dio dvorca',ok:()=>save.castle.length>0},
  {id:'castle',e:'🏰',n:'Leonin dvorac',h:'Sagradi cijeli dvorac',ok:()=>CASTLE.every(c=>save.castle.includes(c.id))}]);
function stickerCheck(announce){const nw=STICKERS.filter(s=>!save.stk.includes(s.id)&&s.ok());if(!nw.length)return;nw.forEach(s=>save.stk.push(s.id));store();
  if(announce){const s=nw[0];toast(`Nova naljepnica: ${s.e} ${s.n}!`);say(`Nova naljepnica! ${s.n}.`,true);sfx('heart');}}
function openStickers(){sfx('click');stickerCheck(false);mode='stickers';const el=$('stickGrid');el.innerHTML='';const got=STICKERS.filter(s=>save.stk.includes(s.id)).length;
  $('stickH').textContent=`Naljepnice ${got} / ${STICKERS.length}`;
  STICKERS.forEach(s=>{const on=save.stk.includes(s.id);const b=document.createElement('button');b.type='button';b.className='btn stk'+(on?' on':'');b.innerHTML=`<span class="se">${on?s.e:'🔒'}</span><span>${on?s.n:s.h}</span>`;
    b.onclick=()=>{sfx('click');say(on?s.n:s.h,true);};el.appendChild(b);});showScreen('sStickers');say(`Imaš ${got} naljepnica.`,true);}
/* --- Leonin dvorac --- */
const CASTLE=[{id:'zid',n:'Zidine',e:'🧱',cost:40},{id:'vrata',n:'Vrata',e:'🚪',cost:40},{id:'kulaL',n:'Lijeva kula',e:'🗼',cost:60},{id:'kulaD',n:'Desna kula',e:'🗼',cost:60},
  {id:'velika',n:'Velika kula',e:'🏯',cost:120},{id:'zastave',n:'Zastavice',e:'🚩',cost:30},{id:'srca',n:'Srca',e:'💗',cost:50},{id:'vrt',n:'Cvjetni vrt',e:'🌷',cost:40},
  {id:'fontana',n:'Fontana',e:'⛲',cost:80},{id:'duga',n:'Duga',e:'🌈',cost:120},{id:'zvijezda',n:'Zvijezda',e:'⭐',cost:150}];
let CST=null;
function buildCastleScene(){clearWorld();STBTW=null;th=null;WD={H:null,waterY:null};fxTune(glamOn()?.12:0,.975,.4);
  scene.background=new THREE.Color(0xbfe6ff);scene.fog=new THREE.Fog(0xbfe6ff,70,170);hemi.intensity=.66;hemi.color.setHex(0xffffff);hemi.groundColor.setHex(0x9f86cc);sun.intensity=.62;sun.color.setHex(0xffffff);followSun(0,0,0);
  const has=id=>save.castle.includes(id);CST={foals:[],spin:[],water:[]};
  const gr=put(new THREE.CircleGeometry(90,48),0x86d46e,0,0,0,1,1,1);gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;
  const pathM=put(new THREE.PlaneGeometry(4,22),0xf2d8a8,0,.02,0,1,1,1);pathM.rotation.x=-Math.PI/2;
  const r=mulberry(77);for(let i=0;i<26;i++){const a=r()*6.28,d=30+r()*30,x=Math.cos(a)*d,z=Math.sin(a)*d-6;cyl(x,1.2,z,.35,2.4,0x9c6b4f);sph(x,3.6,z,2+r(),1.8+r()*.6,2+r(),[0x7fd46a,0x8edb7a,0xffb3d1][i%3]);}
  for(let i=0;i<14;i++){const a=r()*6.28,d=150+r()*20;sph(Math.cos(a)*d,40+r()*20,Math.sin(a)*d,10,5,8,basic(0xffffff,{fog:false}));}
  const CZ=-16,W=0xfff1f7,W2=0xffe3ef;
  if(has('zid')){box(0,2.2,CZ-6,18,4.4,1.2,W);box(-9,2.2,CZ,1.2,4.4,12,W);box(9,2.2,CZ,1.2,4.4,12,W);box(-5.5,2.2,CZ+6,7,4.4,1.2,W);box(5.5,2.2,CZ+6,7,4.4,1.2,W);
    for(let i=0;i<9;i++){box(-8+i*2,4.7,CZ+6,.9,.7,1.3,W2);box(-8+i*2,4.7,CZ-6,.9,.7,1.3,W2);}for(let i=0;i<6;i++){box(-9,4.7,CZ-5+i*2,1.3,.7,.9,W2);box(9,4.7,CZ-5+i*2,1.3,.7,.9,W2);}}
  if(has('vrata')){box(0,1.4,CZ+6.05,3.6,2.8,1,0x9a6238);const ar=put(new THREE.TorusGeometry(1.8,.3,8,20,Math.PI),0xff8fc8,0,2.8,CZ+6.6,1,1,1);box(0,1.4,CZ+6.6,.12,2.8,.1,0x6d4c41);sph(.6,1.4,CZ+6.62,.12,.12,.12,0xffd166);}
  const tower=(x,z,rad,h,roof)=>{cyl(x,h/2,z,rad,h,W2);for(let i=0;i<8;i++){const a=i/8*6.28;box(x+Math.cos(a)*rad,h+.35,z+Math.sin(a)*rad,.7,.7,.7,W);}cone(x,h+2.3,z,rad*1.15,3.6,roof);box(x,h*.6,z+rad*.98,.7,1.1,.1,0x8ecae6);return [x,h+4.1,z,rad];};
  const tops=[];if(has('kulaL'))tops.push(tower(-9,CZ+6,2,8,0xff8fc8));if(has('kulaD'))tops.push(tower(9,CZ+6,2,8,0xff8fc8));if(has('velika'))tops.push(tower(0,CZ-3,3,13,0xb08cff));
  if(has('zastave')){const fl=tops.length?tops:[[-9,4.6,CZ+6,1],[9,4.6,CZ+6,1],[0,4.6,CZ-6,1]];fl.forEach(([x,y,z],i)=>{cyl(x,y+1,z,.06,2,0xffffff);const f=box(x+.5,y+1.6,z,1,.6,.05,[0xff6fa5,0xffd166,0x5ec8ff][i%3]);CST.spin.push({m:f,flag:true,ph:i});});}
  if(has('srca')){const hs=tops.length?tops:[[-5,3.5,CZ+5.2,1],[5,3.5,CZ+5.2,1]];hs.forEach(([x,y,z,rad])=>{const h=new THREE.Mesh(heartGeo,mat(0xff6fa5));h.scale.setScalar(.6);h.position.set(x,tops.length?y-5:y,z+(tops.length?rad+.1:.7));world.add(h);});}
  if(has('vrt')){for(let i=0;i<60;i++){const side=i%2?1:-1,x=side*(3+r()*9),z=CZ+8+r()*10;cyl(x,.25,z,.04,.5,0x3fae5a);sph(x,.55,z,.18,.14,.18,[0xff6fa5,0xffd166,0xffffff,0xb08cff,0xff8a5c][i%5]);}}
  if(has('fontana')){const fx=0,fz=CZ+14;cyl(fx,.35,fz,2.6,.7,0xe6e0f0);cyl(fx,.72,fz,2.3,.06,0x6cc5f0);cyl(fx,1.3,fz,.35,1.8,0xe6e0f0);cyl(fx,2.2,fz,1.1,.3,0xe6e0f0);const wt=sph(fx,2.6,fz,.5,.7,.5,new THREE.MeshBasicMaterial({color:0xbfe9ff,transparent:true,opacity:.75}));CST.water.push(wt);}
  if(has('duga')){const rb=new THREE.Group();rb.position.set(0,0,CZ-10);world.add(rb);RAIN.forEach((c,i)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(20-i*1.1,.55,8,48,Math.PI),mat(c));rb.add(t);});}
  if(has('zvijezda')){const top=tops.length?tops.reduce((a,b)=>b[1]>a[1]?b:a):[0,6,CZ,1];const s=new THREE.Mesh(starGeo,mat(0xffd166));s.scale.setScalar(1.1);s.position.set(top[0],top[1]+1.4,top[2]);world.add(s);glow(world,top[0],top[1]+1.4,top[2],6,0xfff2b0,true,.8);CST.spin.push({m:s,star:true});}
  if(!save.castle.length){const sign=new THREE.Group();sign.position.set(0,0,CZ+2);world.add(sign);cyl(0,1,0,.12,2,0x9c6b4f,sign);box(0,2,0,2.6,1,.15,0xffe9b8,sign);}
  const nf=Math.min(8,friendsN());const keys=Object.keys(save.friends).filter(k=>save.friends[k]>0);let k=0;
  for(const lk of keys)for(let j=0;j<save.friends[lk]&&k<nf;j++,k++){const fc=FOALC[(+lk+j)%FOALC.length];const rg=makeRig(fc[0],fc[1],{},.3);const a=k/nf*Math.PI*1.4-Math.PI*.2,d=7+(k%3)*2.2;
    const x=Math.cos(a)*d*1.3,z=6+Math.sin(a)*d*.6;rg.wrap.position.set(x,0,z);rg.wrap.rotation.y=r()*6;world.add(rg.wrap);play(rg,k%2?'Eating':'Idle');CST.foals.push({rig:rg,x,z,tx:x,tz:z,t:r()*4});}
  world.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});castAll(world);
  rebuildRig();if(leona.parent!==scene)dismountLeona();rig.wrap.position.set(0,0,5);rig.wrap.rotation.y=.4;leona.position.set(2.8,0,6.2);leona.rotation.y=-.6;zara.position.set(-3,1.1,6.5);zara.rotation.y=.6;}
function castleTick(dt){if(!CST)return;for(const s of CST.spin){if(s.star)s.m.rotation.y+=dt*1.2;if(s.flag)s.m.rotation.y=Math.sin(time*3+s.ph)*.25;}
  for(const w of CST.water){const k=1+Math.sin(time*6)*.12;w.scale.set(.5*k,.7/k,.5*k);}
  for(const f of CST.foals){f.rig.mixer.update(dt);f.t-=dt;if(f.t<=0){f.t=3+Math.random()*4;if(Math.random()<.5){f.tx=Math.max(-14,Math.min(14,f.x+(Math.random()-.5)*6));f.tz=Math.max(2,Math.min(14,f.z+(Math.random()-.5)*5));}else play(f.rig,Math.random()<.5?'Eating':'Idle');}
    const dx=f.tx-f.x,dz=f.tz-f.z,d=Math.hypot(dx,dz);if(d>.15){const sp=Math.min(d,dt*1.6);f.x+=dx/d*sp;f.z+=dz/d*sp;f.rig.wrap.rotation.y=Math.atan2(dx,dz);if(f.rig.cur!=='Walk')play(f.rig,'Walk');}else if(f.rig.cur==='Walk')play(f.rig,'Idle');
    f.rig.wrap.position.set(f.x,0,f.z);}}
function castleCards(){const el=$('castCards');el.innerHTML='';
  CASTLE.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='btn card';const own=save.castle.includes(c.id);b.classList.toggle('wear',own);
    b.innerHTML=`<span>${c.e} ${c.n}</span><small>${own?'Sagrađeno ✓':GEM_SVG+' '+c.cost}</small>`;
    b.onclick=()=>{if(own){sfx('click');say(c.n,true);return;}
      if(save.gems>=c.cost){save.gems-=c.cost;save.castle.push(c.id);store();sfx('heart');$('castMsg').textContent=`Sagrađeno: ${c.n}!`;say(`Sagradila si: ${c.n}!`,true);buildCastleScene();stickerCheck(true);}
      else{sfx('bonk');$('castMsg').textContent=`Treba još ${c.cost-save.gems} dragulja. Idi jahati!`;say(`Treba još ${c.cost-save.gems} dragulja.`,true);return;}
      castleCards();$('castGems').textContent=save.gems;};el.appendChild(b);});}
function openCastle(){sfx('click');mode='castle';buildCastleScene();castleCards();$('castGems').textContent=save.gems;const n=friendsN();
  $('castMsg').textContent=n?`Na livadi živi ${n} ${n===1?'mali jednorog':n<5?'mala jednoroga':'malih jednoroga'} koje si spasila.`:'Spasi male jednoroge u svjetovima i oni će doći živjeti ovdje!';showScreen('sCastle');
  say(save.castle.length?'Leonin dvorac! Sagradi još dijelova.':'Ovdje gradiš svoj dvorac. Odaberi prvi dio.',true);}
$('bCastle').onclick=openCastle;$('bCastleBack').onclick=()=>{sfx('click');CST=null;enterStable();};
$('bStick').onclick=openStickers;$('bStickBack').onclick=()=>{sfx('click');mode='stable';showScreen('sStable');};

/* ================= NOVO 2: sređena štala, ždrebad, zadaci, soba, božić ================= */
if(!save.foal)save.foal={};if(!save.q)save.q={};if(!save.room)save.room={it:{},wall:0,floor:0};
function pad2(n){return String(n).padStart(2,'0');}
let xNow=()=>new Date();
function dkey(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());}
/* božićno razdoblje: 1. prosinca – 6. siječnja */
function xSeason(){const d=xNow(),m=d.getMonth();return m===11?d.getFullYear():m===0&&d.getDate()<=6?d.getFullYear()-1:0;}

/* ---------- štala: 4 velike sličice ---------- */
const STG={njega:['bFeed','bBrush','bPet','bFoals'],jahanje:['bRide','bWorlds','bRaces','bDragon','bDuo'],ukrasi:['bDecor','bDress','bRecolor'],dvorac:['bCastle','bRoom','bStick','bAlbum']};
const STGN={njega:'Njega',jahanje:'Jahanje',ukrasi:'Ukrasi',dvorac:'Dvorac'};
let stGrp=null;
function stShow(g,quiet){stGrp=g;$('stMain').hidden=!!g;for(const k in STG)$('stG_'+k).hidden=k!==g;$('bStUp').hidden=!g;updateStable();if(!quiet&&g)say(STGN[g],true);
  requestAnimationFrame(()=>{const l=focusables();setFocus(l.find(e=>e.classList.contains('stile')&&!e.disabled)||l[0]);});}
for(const k in STG){$('bG_'+k).onclick=()=>{sfx('click');stShow(k);};}
$('bStUp').onclick=()=>{sfx('click');stShow(null);};
function updateStable(){const h=heartsCount();$('bG_njega').classList.toggle('need',h<3);
  $('bGift').hidden=!giftReady();$('bFoals').classList.toggle('need',foalList().some(f=>foalNeeds(f)>0&&foalG(f)<100&&save.foal[f.id]));
  $('stMsg').textContent=h>=3?`${uname()} se veseli! Idemo jahati?`:`${uname()} treba njegu. Skupi 3 srca!`;}
function lvlIcon(i){return WEMO[i]||'🌍';}

/* ---------- ždrebad ---------- */
const FN=['Bobica','Pahuljica','Medena','Zvončica','Točkica','Mrvica','Jagodica','Biserka','Višnjica','Sunčica','Kikica','Lila','Trešnjica','Perlica','Rosica','Maza'];
function foalList(){const o=[];Object.keys(save.friends).map(Number).sort((a,b)=>a-b).forEach(l=>{for(let j=0;j<save.friends[l];j++)o.push({id:l+'-'+j,l,j,c:(l+j)%FOALC.length});});return o;}
function foalG(f){const s=save.foal[f.id];return s?s.g:0;}
function foalNeeds(f){const s=save.foal[f.id];return s?['f','b','p'].filter(k=>!s.d[k]).length:3;}
function foalStage(g){return g>=100?3:g>=65?2:g>=30?1:0;}
const FSTAGE=['beba','malo ždrijebe','veliko ždrijebe','odrasla'];
const foalScale=g=>.22+Math.min(100,g)/100*.33;
const FHEX=['#ffc2dc','#c4e6ff','#ffe7a6','#dcc8ff','#c8f2dd'];
function mountF(){if(!save.mount)return null;const f=foalList().find(x=>x.id===save.mount);return f&&save.foal[f.id]&&foalG(f)>=100?f:null;}
function uname(){const f=mountF();return f?save.foal[f.id].n:NAMES[save.name];}
function rigBody(){const f=mountF();return f?FOALC[f.c][0]:BODY[save.body].c;}
function rigMane(){const f=mountF();return f?FOALC[f.c][1]:MANE[save.mane].c;}
let FO=null;
function foalsRefill(){for(const k in save.foal)save.foal[k].d={};}
function openFoals(){sfx('click');const L=foalList();mode='foals';buildStable();rig.wrap.visible=false;leona.position.set(2.1,0,.9);leona.rotation.y=-1.3;
  const ball=new THREE.Group();world.add(ball);sph(0,0,0,.32,.32,.32,0xff6fa5,ball);const s1=sph(0,0,0,.325,.12,.325,0xffffff,ball);ball.visible=false;castAll(ball);
  const tub=new THREE.Group();world.add(tub);cyl(0,.2,0,1.25,.4,0x8ecae6,tub);cyl(0,.4,0,1.12,.04,0xe8fbff,tub);tub.visible=false;
  FO={rig:null,sel:null,act:null,t:0,ball,tub};
  const last=L.find(f=>f.id===save.foalSel)||L.find(f=>save.foal[f.id]&&foalG(f)<100)||L[0];if(last)foalSelect(last,true);else foalUI();showScreen('sFoals');
  if(!L.length)say('Još nemaš ždrebadi. Pronađi male jednoroge u svjetovima!',true);}
function foalSelect(f,first){FO.act=null;FO.ball.visible=false;FO.tub.visible=false;FO.sel=f;save.foalSel=f.id;if(FO.rig){world.remove(FO.rig.wrap);}
  const fc=FOALC[f.c];FO.rig=makeRig(fc[0],fc[1],{},foalScale(foalG(f)));FO.rig.wrap.position.set(0,0,0);FO.rig.wrap.rotation.y=.5;world.add(FO.rig.wrap);castAll(FO.rig.wrap);
  foalUI();if(!save.foal[f.id])say('Kako će se zvati? Odaberi ime.',true);else if(!first)say(save.foal[f.id].n,true);}
function foalUI(){const L=foalList(),f=FO.sel,st=f&&save.foal[f.id];const row=$('foalRow');row.innerHTML='';
  L.forEach(x=>{const s=save.foal[x.id];const b=document.createElement('button');b.type='button';b.className='btn fchip'+(f&&x.id===f.id?' sel':'')+(s&&foalG(x)<100&&foalNeeds(x)?' need':'');b.style.setProperty('--fc',FHEX[x.c]);
    b.innerHTML=`<span class="fe">${s&&foalG(x)>=100?'👑':'🦄'}</span><small></small>`;b.querySelector('small').textContent=s?s.n:'?';b.setAttribute('aria-label',s?s.n:'Novo ždrijebe');b.onclick=()=>{if(FO.act)return;sfx('click');foalSelect(x);};row.appendChild(b);});
  $('foalEmpty').hidden=!!L.length;$('foalName').hidden=!(f&&!st);$('foalCare').hidden=!st;
  if(f&&!st){const nr=$('foalNames');nr.innerHTML='';const used=new Set(Object.values(save.foal).map(s=>s.n));const off=(f.l*3+f.j)%FN.length;FN.slice(off).concat(FN.slice(0,off)).filter(n=>!used.has(n)).concat(FN).slice(0,6).forEach(n=>{const b=document.createElement('button');b.type='button';b.className='btn namebtn';b.textContent=n;
      b.onclick=()=>{save.foal[f.id]={n,g:0,d:{}};store();sfx('heart');play(FO.rig,'Idle_2');foalUI();say(`Bok, ${n}!`,true);stickerCheck(true);};nr.appendChild(b);});}
  if(st){const g=st.g,ad=g>=100;$('foalTitle').textContent=st.n;$('foalStage').textContent=FSTAGE[foalStage(g)];$('foalBar').style.width=g+'%';
    [['bFoFeed','f'],['bFoBath','b'],['bFoPlay','p']].forEach(([id,k])=>{$(id).classList.toggle('done',!!st.d[k]);$(id).hidden=ad;});$('bFoRide').hidden=!ad;$('bFoRide').querySelector('.tn').textContent=save.mount===f.id?`Vrati ${uname()}`:'Jaši na njoj!';
    $('foalMsg').textContent=ad?(save.mount===f.id?`Sada jašeš na jednorogu ${st.n}!`:`${st.n} je odrasla! Možeš jahati na njoj.`):foalNeeds(f)?'Nahrani je, okupaj i igraj se s njom da naraste!':'Sretna je i sita! Nakon sljedećeg jahanja opet će te trebati.';}
}
function foalAct(k){const f=FO&&FO.sel;if(!f||FO.act||!save.foal[f.id])return;const st=save.foal[f.id];if(st.d[k]){sfx('click');say({f:'Sada je sita.',b:'Već je čista.',p:'Malo se odmara.'}[k],true);$('foalMsg').textContent={f:'Sada je sita.',b:'Već je čista.',p:'Malo se odmara.'}[k];return;}
  sfx('click');FO.act={k,t:0,dur:k==='p'?3.6:2.8};const m=k==='f'?foodModel(['carrot','apple','straw'][Math.floor(Math.random()*3)]):null;if(m){m.scale.setScalar(1.2);scene.add(m);FO.act.m=m;play(FO.rig,'Eating',1);}
  if(k==='b'){FO.tub.visible=true;play(FO.rig,'Idle_2',1);sfx('splash');}if(k==='p'){FO.ball.visible=true;play(FO.rig,'Gallop',.8);sfx('whinny');}}
function foalEnd(){const A=FO.act,f=FO.sel,st=save.foal[f.id];FO.act=null;if(A.m)scene.remove(A.m);FO.ball.visible=false;FO.tub.visible=false;play(FO.rig,'Idle');FO.rig.wrap.position.set(0,0,0);
  const s0=foalStage(st.g);st.d[A.k]=1;st.g=Math.min(100,st.g+7);store();sfx('heart');const y=foalScale(st.g)*4.6;for(let i=0;i<5;i++)floatHeart((Math.random()-.5)*1.2,y,.4);
  const s1=foalStage(st.g);FO.grow={from:FO.rig.scale,to:foalScale(st.g),t:0};
  if(s1>s0){sfx('win');burst(0,1.6,0,RAIN,50,5);foalUI();const tx=s1===3?`${st.n} je odrasla! Sada možeš jahati na njoj.`:`${st.n} je narasla!`;toast(tx);}else foalUI();stickerCheck(s1<=s0);}
function foalTick(dt){if(!FO||!FO.rig)return;const w=FO.rig.wrap;FO.rig.mixer.update(dt);
  if(FO.grow){const G2=FO.grow;G2.t+=dt*1.6;const k=Math.min(1,G2.t),s=G2.from+(G2.to-G2.from)*k+Math.sin(k*Math.PI)*.02;const u=w.children[0];u.scale.setScalar(s);if(k>=1){FO.rig.scale=G2.to;FO.grow=null;}}
  const A=FO.act;if(!A){w.rotation.y+=(.5-w.rotation.y)*Math.min(1,dt*3);return;}A.t+=dt;const p=new THREE.Vector3();FO.rig.bones.Head.getWorldPosition(p);
  if(A.k==='f'){const k=Math.min(1,A.t/.9);A.m.position.lerpVectors(new THREE.Vector3(2,1.3,.9),p.clone().add(new THREE.Vector3(0,-.15,.1)),k);A.m.position.y+=Math.sin(k*Math.PI)*.6;if(k>=1&&!A.c){A.c=1;A.m.visible=false;sfx('crunch');burst(p.x,p.y,p.z,[0xffd166,0xffffff,0xff6fa5],10,2);}}
  else if(A.k==='b'){if(Math.random()<dt*26)burst((Math.random()-.5)*1.6,.5+Math.random()*1.1,(Math.random()-.5)*1.2,[0xffffff,0xbfe9ff,0xffd6ec],1,1.2);w.position.y=Math.abs(Math.sin(A.t*6))*.08;if(Math.random()<dt*2)sfx('splash');}
  else{const a=A.t*1.75,x=Math.sin(a)*1.7,z=Math.cos(a)*1.1-.6;w.position.set(x,Math.abs(Math.sin(A.t*5))*.22,z);w.rotation.y=Math.atan2(Math.cos(a)*1.7,-Math.sin(a)*1.1);const b=a+.75;FO.ball.position.set(Math.sin(b)*1.9,.34+Math.abs(Math.sin(A.t*6))*.7,Math.cos(b)*1.25-.6);FO.ball.rotation.x+=dt*5;}
  if(A.t>=A.dur)foalEnd();}
$('bFoals').onclick=openFoals;$('bFoFeed').onclick=()=>foalAct('f');$('bFoBath').onclick=()=>foalAct('b');$('bFoPlay').onclick=()=>foalAct('p');
$('bFoRide').onclick=()=>{const f=FO.sel,st=save.foal[f.id];if(save.mount===f.id){save.mount=null;say(`Vratila se ${uname()}.`,true);}else{save.mount=f.id;say(`Sada jašeš na jednorogu ${st.n}!`,true);}store();sfx('whinny');foalUI();};
$('bFoalsBack').onclick=()=>{sfx('click');if(FO&&FO.act&&FO.act.m)scene.remove(FO.act.m);FO=null;enterStable();stShow('njega',true);};
/* ---------- zadaci u svjetovima ---------- */
const QIT={skoljka:['🐚',g=>{for(let i=0;i<5;i++){const s=sph((i-2)*.13,.3+(2-Math.abs(i-2))*.06,0,.1,.32,.12,i%2?0xffe3ef:0xffb3d1,g);s.rotation.z=-(i-2)*.28;}}],
  mrkva:['🥕',g=>{const c=cone(0,.45,0,.18,.9,0xff8a3d,g);c.rotation.x=Math.PI;for(const a of [-.4,0,.4])cone(a*.3,1.05,0,.06,.4,0x4caf50,g).rotation.z=-a;}],
  cvijet:['🌸',g=>{cyl(0,.35,0,.04,.7,0x3fae5a,g);for(let i=0;i<6;i++){const a=i/6*6.283;sph(Math.cos(a)*.24,.85+Math.sin(a)*.24,0,.17,.17,.07,0xff8fc8,g);}sph(0,.85,.04,.14,.14,.08,0xffd166,g);}],
  zvjezdica:['⭐',g=>{const s=new THREE.Mesh(starGeo,mat(0xffd166));s.scale.setScalar(.55);s.position.set(0,.8,-.1);g.add(s);}],
  pero:['🪶',g=>{const f=sph(0,.8,0,.16,.62,.05,0xffffff,g);f.rotation.z=.4;const q=cyl(.18,.35,0,.025,.7,0xd6c8e8,g);q.rotation.z=.4;}],
  med:['🍯',g=>{cyl(0,.35,0,.36,.6,0xffa726,g);cyl(0,.7,0,.4,.12,0xfff0c8,g);sph(0,.35,.3,.18,.18,.1,0xfff0c8,g);}],
  kristal:['💜',g=>{for(const [x,h,r] of [[0,1.1,.24],[-.28,.7,.17],[.28,.8,.18]]){const m=put(G.gem,0xb08cff,x,h*.5,0,r,h*.6,r,g);}}],
  bombon:['🍬',g=>{sph(0,.55,0,.32,.32,.32,0xff6fa5,g);for(const s of [-1,1]){const c=cone(s*.46,.55,0,.2,.32,0xffd6e8,g);c.rotation.z=s*Math.PI/2;}}],
  jagoda:['🍓',g=>{const c=cone(0,.5,0,.36,.8,0xff3b5c,g);c.rotation.x=Math.PI;for(let i=0;i<5;i++)sph(Math.cos(i*1.26)*.18,.95,Math.sin(i*1.26)*.18,.14,.05,.1,0x4caf50,g);}],
  lopta:['🏀',g=>{sph(0,.45,0,.45,.45,.45,0xff8a3d,g);const t=new THREE.Mesh(new THREE.TorusGeometry(.455,.025,6,24),mat(0x5a2d1a));t.position.y=.45;g.add(t);const t2=t.clone();t2.rotation.y=Math.PI/2;g.add(t2);}],
  kocka:['🧊',g=>{const b=box(0,.42,0,.75,.75,.75,0x5ec8ff,g);b.rotation.y=.5;const c=box(0,1.02,0,.48,.48,.48,0xffd166,g);c.rotation.y=1;}],
  poklon:['🎁',g=>xGift(g,0,0,0,.8,QC++)]};
let QC=0;
/* likovi */
function qNpc(k){const g=new THREE.Group();const eye=(x,y,z,s=.07)=>{for(const q of [-1,1])sph(q*x,y,z,s,s*1.2,s*.6,0x2b1b3d,g);};
  if(k==='patka'){const d=makeDuck(3.2,0xffffff);g.add(d);}
  else if(k==='zeko'){const b=makeBunny(0xe8d5c4);b.g.scale.setScalar(2.4);g.add(b.g);}
  else if(k==='medo'){sph(0,.9,0,.75,.85,.65,0x9a6238,g);sph(0,.85,.42,.48,.55,.3,0xe6c39a,g);sph(0,2,0,.58,.54,.52,0x9a6238,g);for(const s of [-1,1]){sph(s*.42,2.42,0,.2,.2,.12,0x9a6238,g);sph(s*.42,2.42,.08,.11,.11,.08,0xe6c39a,g);sph(s*.72,1.1,.2,.2,.42,.2,0x9a6238,g);sph(s*.36,.2,.25,.26,.24,.34,0x7a4a2a,g);}sph(0,1.86,.45,.24,.18,.16,0xe6c39a,g);sph(0,1.95,.6,.09,.07,.06,0x2b1b3d,g);eye(.2,2.12,.47);}
  else if(k==='snjegovic'){sph(0,.8,0,.85,.8,.85,0xffffff,g);sph(0,1.95,0,.6,.58,.6,0xffffff,g);sph(0,2.85,0,.42,.42,.42,0xffffff,g);eye(.14,2.98,.36,.05);cyl(0,3.25,0,.4,.08,0x2f8bff,g);cyl(0,3.5,0,.28,.45,0x2f8bff,g);for(let i=0;i<3;i++)sph(0,1.75+i*.2,.58,.05,.05,.04,0x2b1b3d,g);g.userData.nose=cone(0,2.85,.55,.09,.5,0xff8a3d,g);g.userData.nose.rotation.x=Math.PI/2;g.userData.nose.visible=false;}
  else if(k==='rak'){sph(0,.5,0,.85,.42,.6,0xff5a5a,g);for(const s of [-1,1]){cyl(s*.25,1,.3,.05,.4,0xff5a5a,g);sph(s*.25,1.25,.3,.15,.15,.15,0xffffff,g);sph(s*.25,1.25,.42,.07,.07,.05,0x2b1b3d,g);sph(s*1.05,.75,.45,.32,.28,.2,0xff7a6a,g);for(let i=0;i<3;i++)cyl(s*(.7+i*.05),.2,-.3+i*.25,.05,.4,0xe04545,g).rotation.z=s*.6;}}
  else if(k==='pingvin'){qPing(g,1);}
  else if(k==='riba'){qFish(g,1.5,0xffa53d);g.children.forEach(c=>c.position.y+=1.4);}
  else if(k==='djed'){cone(0,1.15,0,1,2.3,0xe03131,g);cyl(0,.12,0,1,.22,0xffffff,g);sph(0,2.35,0,.48,.46,.44,0xf7d4ba,g);sph(0,2.08,.24,.42,.5,.26,0xffffff,g);sph(0,2.36,.45,.09,.08,.08,0xff9e8a,g);eye(.17,2.5,.4,.055);cone(0,2.98,0,.42,.8,0xe03131,g);cyl(0,2.66,0,.46,.16,0xffffff,g);sph(0,3.4,0,.14,.14,.14,0xffffff,g);for(const s of [-1,1]){const a=cyl(s*.75,1.55,.2,.16,.9,0xe03131,g);a.rotation.z=s*.9;sph(s*1.08,1.3,.2,.18,.18,.18,0xffffff,g);}box(0,.95,.72,.34,.24,.1,0xffd166,g);}
  else{/* vila ili sirena */const sea=k==='sirena',C1x=sea?0x3fbfae:0xff8fc8;if(sea){const t=cone(0,.75,0,.42,1.5,C1x,g);t.rotation.x=Math.PI;for(const s of [-1,1])sph(s*.28,.08,0,.32,.1,.18,0x2f9e8f,g);}else{cone(0,.75,0,.7,1.5,C1x,g);}
    sph(0,1.5,0,.3,.4,.24,sea?0xb08cff:C1x,g);sph(0,2.15,0,.38,.38,.36,0xf7d4ba,g);const H=sea?0xff7a4a:0xffe08a;sph(0,2.3,-.1,.44,.38,.38,H,g);for(const s of [-1,1]){sph(s*.36,1.85,-.12,.14,.5,.14,H,g);const a=cyl(s*.42,1.5,.1,.08,.6,0xf7d4ba,g);a.rotation.z=s*.7;}eye(.14,2.15,.34,.055);sph(0,2.02,.36,.07,.03,.03,0xe0567a,g);
    if(!sea){for(const s of [-1,1]){const w=sph(s*.55,1.75,-.28,.5,.62,.05,new THREE.MeshBasicMaterial({color:0xe6f7ff,transparent:true,opacity:.75}),g);w.rotation.z=-s*.5;}const st=new THREE.Mesh(starGeo,mat(0xffd166));st.scale.setScalar(.16);st.position.set(.78,1.75,.12);g.add(st);}else{const st=new THREE.Mesh(starGeo,mat(0xffd166));st.scale.setScalar(.13);st.position.set(.25,2.5,.2);g.add(st);}}
  castAll(g);return g;}
function qPing(g,s){sph(0,.7*s,0,.5*s,.7*s,.42*s,0x2f3a56,g);sph(0,.62*s,.16*s,.36*s,.55*s,.32*s,0xffffff,g);sph(0,1.45*s,0,.36*s,.34*s,.34*s,0x2f3a56,g);const b=cone(0,1.4*s,.42*s,.09*s,.26*s,0xffa53d,g);b.rotation.x=Math.PI/2;for(const q of [-1,1]){sph(q*.13*s,1.52*s,.3*s,.07*s,.08*s,.04*s,0xffffff,g);sph(q*.13*s,1.52*s,.33*s,.04*s,.05*s,.03*s,0x2b1b3d,g);sph(q*.2*s,.05*s,.12*s,.18*s,.06*s,.24*s,0xffa53d,g);sph(q*.5*s,.8*s,0,.08*s,.4*s,.2*s,0x2f3a56,g);}}
function qFish(g,s,c){sph(0,0,0,.3*s,.42*s,.6*s,c,g);const t=cone(0,0,-.75*s,.34*s,.5*s,c,g);t.rotation.x=Math.PI/2;for(const q of [-1,1]){sph(q*.2*s,.1*s,.36*s,.09*s,.09*s,.07*s,0xffffff,g);sph(q*.25*s,.1*s,.39*s,.05*s,.05*s,.04*s,0x2b1b3d,g);}sph(0,.34*s,0,.05*s,.22*s,.26*s,0xffffff,g);}
function qBaby(k){const g=new THREE.Group();if(k==='patka')g.add(makeDuck(1.7,0xffe066));else if(k==='zeko'){const b=makeBunny(0xffffff);b.g.scale.setScalar(1.25);g.add(b.g);}else if(k==='pingvin')qPing(g,.6);else{const q=new THREE.Group();q.position.y=.8;g.add(q);qFish(q,.8,0xffd166);}castAll(g);return g;}
/* t: c = skupi, e = dovedi mladunče */
const QUESTS=[
 [{w:'patka',n:'Patka Pata',t:'e',a:'Moje pače se izgubilo. Pronađi ga i dovedi mi ga!',k:'Hvala, Leona! Pače je opet s mamom.'},{w:'zeko',n:'Zeko Skočko',t:'c',i:'mrkva',c:3,a:'Izgubio sam 3 mrkve. Hoćeš li ih pronaći?',k:'Njam! Hvala, Leona!'}],
 [{w:'vila',n:'Vila Iris',t:'c',i:'zvjezdica',c:4,a:'S duge su pale 4 zvjezdice. Donesi mi ih!',k:'Hvala, Leona! Duga opet sjaji.'},{w:'zeko',n:'Zeko Skočko',t:'e',a:'Moj mali zečić se izgubio. Dovedi ga!',k:'Hvala, Leona! Zečić je opet doma.'}],
 [{w:'vila',n:'Vila Oblačica',t:'c',i:'pero',c:3,a:'Vjetar mi je odnio 3 pera. Hoćeš li ih pronaći?',k:'Hvala, Leona! Opet mogu letjeti.'},{w:'vila',n:'Vila Oblačica',t:'c',i:'zvjezdica',c:3,a:'Na otocima su ostale 3 zvjezdice. Donesi mi ih!',k:'Prekrasno! Hvala, Leona!'}],
 [{w:'vila',n:'Vila Cvjetana',t:'c',i:'cvijet',c:4,a:'Trebam 4 čarobna cvijeta za vjenčić.',k:'Kako miriše! Hvala, Leona!'},{w:'medo',n:'Medo Brundo',t:'c',i:'med',c:3,a:'Izgubio sam 3 lonca meda. Hoćeš li mi pomoći?',k:'Mmm, med! Hvala, Leona!'}],
 [{w:'snjegovic',n:'Snjegović Srećko',t:'c',i:'mrkva',c:1,a:'Izgubio sam nos! To je mrkva. Pronađi je!',k:'Apćiha! Opet imam nos. Hvala, Leona!'},{w:'pingvin',n:'Mama pingvinica',t:'e',a:'Moj pingvinčić se izgubio. Dovedi ga!',k:'Hvala, Leona! Pingvinčić je na toplom.'}],
 [{w:'rak',n:'Rak Klješo',t:'c',i:'skoljka',c:4,a:'Val mi je odnio 4 školjke. Pronađi ih!',k:'Klik, klik! Hvala, Leona!'},{w:'patka',n:'Patka Pata',t:'e',a:'Moje pače se izgubilo na plaži. Dovedi ga!',k:'Hvala, Leona! Pače je opet s mamom.'}],
 [{w:'vila',n:'Vila Luna',t:'c',i:'zvjezdica',c:4,a:'S neba su pale 4 zvjezdice. Donesi mi ih!',k:'Noć opet svijetli! Hvala, Leona!'},{w:'zeko',n:'Zeko Skočko',t:'e',a:'Moj mali zečić se boji mraka. Dovedi ga!',k:'Hvala, Leona! Sada može spavati.'}],
 [{w:'vila',n:'Vila Sjajka',t:'c',i:'kristal',c:3,a:'Trebam 3 ljubičasta kristala za čaroliju.',k:'Abrakadabra! Hvala, Leona!'},{w:'zeko',n:'Zeko Skočko',t:'c',i:'jagoda',c:3,a:'Pojeo bih 3 jagode. Hoćeš li ih pronaći?',k:'Njam! Hvala, Leona!'}],
 [{w:'medo',n:'Medo Slatko',t:'c',i:'bombon',c:4,a:'Rasuli su mi se bomboni. Pronađi 4!',k:'Slatko! Hvala, Leona!'},{w:'vila',n:'Vila Šećerka',t:'c',i:'jagoda',c:3,a:'Trebam 3 jagode za tortu.',k:'Torta je gotova! Hvala, Leona!'}],
 [{w:'medo',n:'Medo Plišo',t:'c',i:'lopta',c:3,a:'Otkotrljale su mi se 3 lopte. Pronađi ih!',k:'Idemo se igrati! Hvala, Leona!'},{w:'zeko',n:'Zeko na baterije',t:'c',i:'kocka',c:3,a:'Trebam 3 kocke za svoj toranj.',k:'Toranj je gotov! Hvala, Leona!'}],
 [{w:'sirena',n:'Sirena Mira',t:'c',i:'skoljka',c:3,a:'Izgubila sam 3 školjke iz ogrlice. Pronađi ih!',k:'Ogrlica je opet cijela! Hvala, Leona!'},{w:'riba',n:'Mama riba',t:'e',a:'Moja ribica se izgubila među koraljima. Dovedi je!',k:'Hvala, Leona! Ribica je opet s mamom.'}],
 [{w:'djed',n:'Djed Božićnjak',t:'c',i:'poklon',c:6,x:1,a:'Pokloni su mi ispali sa saonica! Skupi 6 poklona i dovezi ih pod veliki bor.',k:'Ho ho ho! Hvala, Leona! Sretan Božić!'}]];
let Q=null;
function qBeam(x,y,z,c){const b=new THREE.Mesh(new THREE.CylinderGeometry(.45,.8,26,14,1,true),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide}));b.position.set(x,y+13,z);world.add(b);return b;}
function qSpot(near,min,max,avoid,sep){const ok=(x,z)=>{const d=Math.hypot(x-near.x,z-near.z);return d>=min&&d<=max&&avoid.every(a=>Math.hypot(a.x-x,a.z-z)>=sep);};
  if(WD.H){for(let i=0;i<260;i++){const s=freeSpot(3.4,20);if(!s)continue;if(ok(s[0],s[1])&&topAt(s[0],s[1])-WD.H(s[0],s[1])<.4)return{x:s[0],z:s[1],y:topAt(s[0],s[1])};}}
  else{for(let i=0;i<500;i++){const I=WD.isl[Math.floor(rng()*WD.isl.length)],a=rng()*6.3,d=rng()*.6*I[2],x=I[0]+Math.cos(a)*d,z=I[1]+Math.sin(a)*d;if(!ok(x,z))continue;if(S.some(s=>s.tall&&inside(s,x,z,.8)))continue;const y=topAt(x,z);if(Math.abs(y-I[3])>1.2)continue;return{x,z,y};}}
  return null;}
function questStart(){Q=null;const L=QUESTS[levelIdx];$('pQuest').hidden=true;if(!L||duo||isRace)return;const q=L[(save.q[levelIdx]||0)%L.length];let np;
  if(q.x&&WD.xtree)np={x:WD.xtree.x-5.5,z:WD.xtree.z-6.5};else if(WD.H&&WD.path){const p=pathPoint(.3),nx=Math.cos(p[2]),nz=-Math.sin(p[2]);np=null;for(const cl of [4,1.6])for(const sd of [5.5,-5.5,7.5,-7.5,6.5,-6.5]){const x=p[0]+nx*sd,z=p[1]+nz*sd;if(!np&&(WD.waterY===null||WD.H(x,z)>WD.waterY+.4)&&!S.some(s=>inside(s,x,z,cl)))np={x,z};}if(!np)np={x:p[0]+nx*5.5,z:p[1]+nz*5.5};}
  else{const I=WD.isl[2];for(let i=0;i<40&&(!np||S.some(s=>(s.tall||s.deco||s.spring)&&inside(s,np.x,np.z,1.2))||Math.abs(topAt(np.x,np.z)-I[3])>.8);i++){const a=i*2.4;np={x:I[0]+Math.cos(a)*I[2]*(.3+(i%5)*.08),z:I[1]+Math.sin(a)*I[2]*(.3+(i%5)*.08)};}}
  np.y=topAt(np.x,np.z);const g=qNpc(q.w);g.position.set(np.x,np.y,np.z);world.add(g);const ex=document.createElement('canvas');ex.width=ex.height=64;const c=ex.getContext('2d');c.fillStyle='#fff';c.beginPath();c.arc(32,32,29,0,7);c.fill();c.fillStyle='#ff4f9a';c.font='800 46px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',32,35);
  const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(ex),transparent:true}));mk.scale.setScalar(1.3);mk.position.set(np.x,np.y+4.3,np.z);world.add(mk);
  Q={q,g,x:np.x,y:np.y,z:np.z,mk,it:[],got:0,st:'go',shown:false,b:null};S.push({t:'cyl',x:np.x,z:np.z,r:.9,top:np.y+2.2,bottom:np.y-2,deco:true,quest:true});
  if(q.t==='c'){const av=[{x:start.x,z:start.z}];for(let i=0;i<q.c;i++){let s=null;if(q.x){const p=pathPoint(.1+i*.13),sd=i%2?5:-5;s={x:p[0]+Math.cos(p[2])*sd,z:p[1]-Math.sin(p[2])*sd};s.y=topAt(s.x,s.z);}else s=qSpot(np,9,46,av,10)||qSpot(np,5,90,av,5);if(!s)continue;av.push(s);
      const m=new THREE.Group();QIT[q.i][1](m);m.position.set(s.x,s.y+.25,s.z);m.scale.setScalar(1.25);castAll(m);world.add(m);Q.it.push({m,x:s.x,y:s.y,z:s.z,beam:qBeam(s.x,s.y,s.z,0xfff0a0),got:false,ph:i});}
    Q.n=Q.it.length;}
  else{const s=qSpot(np,24,60,[{x:start.x,z:start.z}],16)||qSpot(np,12,90,[],0);const m=qBaby(q.w);m.position.set(s.x,s.y,s.z);world.add(m);Q.b={m,x:s.x,y:s.y,z:s.z,beam:qBeam(s.x,s.y,s.z,0xfff0a0),on:false,face:0};Q.n=1;}
  if(!Q.n){Q=null;return;}questHud();}
const QBABY={patka:'🐥',zeko:'🐰',pingvin:'🐧',riba:'🐠'};
function questHud(){const e=$('pQuest');if(!Q){e.hidden=true;return;}e.hidden=false;$('rQuest').textContent=Q.st==='done'?'✔':Q.q.t==='c'?`${QIT[Q.q.i][0]} ${Q.got} / ${Q.n}`:`${QBABY[Q.q.w]} ${Q.b.on?'➜ 💗':'?'}`;}
let qBanT=null;function qBanner(a,b,ms){banner(a,b,'',true,true);const mine=a;clearTimeout(qBanT);qBanT=setTimeout(()=>{if(mode==='ride'&&rideState==='play'&&$('bnT').textContent===mine)banner('','','',false);},ms);}
function questTick(dt){if(!Q||mode!=='ride'||duo)return;const near=(o,r,h=4)=>Math.hypot(P.x-o.x,P.z-o.z)<r&&Math.abs(P.y-o.y)<h;const pl=rideState==='play';
  Q.g.rotation.y+=(Math.atan2(P.x-Q.x,P.z-Q.z)-Q.g.rotation.y)*Math.min(1,dt*3);Q.g.position.y=Q.y+(Q.st==='done'?Math.abs(Math.sin(time*5))*.35:Math.abs(Math.sin(time*2.2))*.06)+(Q.q.w==='riba'?Math.sin(time*2)*.2:0);
  Q.mk.position.y=Q.y+4.3+Math.sin(time*3)*.18;
  if(!Q.shown&&pl&&stateT>3){Q.shown=true;qBanner(Q.q.n,Q.q.a,5200);}
  let tgt=null,bd=1e9;
  for(const it of Q.it){if(it.got)continue;it.m.rotation.y+=dt*1.6;it.m.position.y=it.y+.25+Math.sin(time*2.4+it.ph)*.15;const d=Math.hypot(P.x-it.x,P.z-it.z);if(d<bd){bd=d;tgt=it;}
    if(pl&&near(it,2.6)){it.got=true;Q.got++;world.remove(it.m);world.remove(it.beam);sfx('found');burst(it.x,it.y+1,it.z,RAIN,24,4);if(Q.sleigh)sleighLoad(Q.got-1);if(Q.got>=Q.n){Q.st='back';qBanner('Bravo!',`Imaš sve! Sada idi do: ${Q.q.n}.`,3200);}else say(`${Q.got} od ${Q.n}`,true);questHud();}}
  const B=Q.b;if(B&&Q.st!=='done'){if(!B.on){B.m.rotation.y=Math.atan2(P.x-B.x,P.z-B.z);B.m.position.y=B.y+Math.abs(Math.sin(time*4))*.18;tgt=B;if(pl&&near(B,3)){B.on=true;Q.st='back';world.remove(B.beam);sfx('found');burst(B.x,B.y+1,B.z,RAIN,24,4);qBanner('Pronašla si!',`Sada idi polako do: ${Q.q.n}.`,3200);questHud();}}
    else{const tx=P.x-Math.sin(P.face)*2.6,tz=P.z-Math.cos(P.face)*2.6,dx=tx-B.x,dz=tz-B.z,d=Math.hypot(dx,dz);if(d>25){B.x=tx;B.z=tz;}const v=Math.min(d*3.2,17);if(d>.15){B.x+=dx/d*v*dt;B.z+=dz/d*v*dt;B.face=Math.atan2(dx,dz);}const gy=groundAt(B.x,B.z,B.y+1.2);B.y+=((gy>-8?gy:P.y)-B.y)*Math.min(1,dt*8);B.m.position.set(B.x,B.y+(d>.6?Math.abs(Math.sin(time*10))*.25:0),B.z);B.m.rotation.y=B.face;}}
  if(Q.st==='back'){tgt=Q;if(pl&&near(Q,5)){Q.st='done';Q.mk.visible=false;tgt=null;save.q[levelIdx]=(save.q[levelIdx]||0)+1;save.qn=(save.qn||0)+1;dayHit('quest');ridesGems+=30;if(Q.g.userData.nose)Q.g.userData.nose.visible=true;if(B){B.m.position.set(Q.x+1.6,Q.y,Q.z+.6);}
      if(Q.sleigh)sleighDrop();store();sfx('win');burst(Q.x,Q.y+3,Q.z,RAIN,60,6);qBanner(Q.q.n,`${Q.q.k} +30 dragulja`,4600);questHud();}}
  if(pl&&tgt){arrow.visible=true;arrow.position.set(P.x,P.y+.15,P.z);arrow.rotation.y=Math.atan2(tgt.x-P.x,tgt.z-P.z);}}

/* ---------- soba u dvorcu ---------- */
const RCOL=[[0xff8fc8,0xffd6e8],[0xb08cff,0xe6dcff],[0x5ec8ff,0xd6f0ff],[0x6fd6a0,0xdcf7e6],[0xffd166,0xfff3cf]];
const RWALL=[0xffe3ef,0xe9e0ff,0xdff1ff,0xe2f7e8,0xfff4d6],RFLOOR=[0xdcb28c,0xc99a6e,0xf0d9c0,0xd9c8e8,0xbfd8e6];
const FURN=[
 {id:'krevet',n:'Krevet',e:'🛏️',cost:60,r:1.6,p:[-4,-2.4],b(g,a,b){box(0,.35,0,2,.5,3,0xffffff,g);box(0,.7,.25,1.9,.3,2.5,a,g);sph(0,.95,-1.05,.65,.2,.35,0xffffff,g);box(0,1.1,-1.5,2.1,1.7,.15,b,g);const h=new THREE.Mesh(heartGeo,mat(a));h.scale.setScalar(.4);h.position.set(0,1.4,-1.42);g.add(h);for(const s of [-1,1])for(const z of [-1.5,1.45])cyl(s*1,1.3,z,.06,2.6,0xffffff,g);box(0,2.6,0,2.2,.12,3.1,a,g);}},
 {id:'tepih',n:'Tepih',e:'🟣',cost:20,r:1.4,flat:1,p:[0,.6],b(g,a,b){cyl(0,.015,0,1.9,.03,a,g);cyl(0,.03,0,1.5,.03,b,g);const h=new THREE.Mesh(heartGeo,mat(a));h.scale.setScalar(.7);h.rotation.x=-Math.PI/2;h.position.y=-.12;g.add(h);}},
 {id:'lampa',n:'Lampa',e:'💡',cost:25,r:.5,p:[-2.2,-3.6],b(g,a){cyl(0,.05,0,.35,.1,0x8a5a3c,g);cyl(0,.9,0,.05,1.7,0x8a5a3c,g);const s=new THREE.Mesh(new THREE.CylinderGeometry(.28,.5,.6,20,1,true),new THREE.MeshBasicMaterial({color:a,side:THREE.DoubleSide}));s.position.y=1.9;g.add(s);sph(0,1.85,0,.16,.16,.16,basic(0xfff6d0),g);glow(g,0,1.8,0,3,0xffe2a0,false,.7);}},
 {id:'medo',n:'Medo',e:'🧸',cost:30,r:.6,p:[-1.6,1.8],b(g,a){const C=0xb8794a,L=0xe6c39a;sph(0,.5,0,.45,.5,.4,C,g);sph(0,1.15,0,.38,.36,.34,C,g);sph(0,1.05,.28,.17,.13,.1,L,g);for(const s of [-1,1]){sph(s*.28,1.42,0,.14,.14,.08,C,g);sph(s*.3,.14,.3,.17,.17,.26,C,g);sph(s*.45,.6,.15,.14,.26,.14,C,g);sph(s*.13,1.22,.3,.04,.05,.03,0x2b1b3d,g);}sph(0,1.1,.38,.05,.04,.03,0x2b1b3d,g);for(const s of [-1,1])sph(s*.14,.86,.33,.13,.09,.05,a,g);}},
 {id:'stol',n:'Stol za čaj',e:'🫖',cost:40,r:1.1,p:[3.2,.8],b(g,a,b){cyl(0,.75,0,.85,.1,b,g);cyl(0,.38,0,.1,.7,a,g);sph(0,.98,0,.2,.18,.2,a,g);cone(.24,1,0,.05,.2,a,g).rotation.z=-1.1;for(const s of [-1,1]){cyl(s*.5,.86,.15,.09,.12,0xffffff,g);cyl(s*1.05,.22,0,.32,.44,a,g);}}},
 {id:'ormar',n:'Ormar',e:'🚪',cost:50,r:1,p:[4.6,-3.7],b(g,a,b){box(0,1.4,0,1.8,2.8,.8,a,g);for(const s of [-1,1]){box(s*.44,1.4,.41,.8,2.5,.04,b,g);sph(s*.12,1.4,.46,.06,.06,.05,0xffd166,g);}box(0,2.88,0,2,.14,.9,0xffffff,g);}},
 {id:'polica',n:'Knjige',e:'📚',cost:35,r:.9,p:[2.2,-3.9],b(g,a,b){box(0,1,0,1.6,2,.12,b,g);for(let k=0;k<4;k++)box(0,.08+k*.62,.2,1.6,.08,.5,a,g);for(const s of [-1,1])box(s*.8,1,.2,.08,2,.5,a,g);for(let k=0;k<3;k++)for(let i=0;i<6;i++)box(-.6+i*.2,.36+k*.62,.2,.14,.42-(i%3)*.05,.34,[0xff6fa5,0x5ec8ff,0xffd166,0x7ed957,0xb08cff,0xffa94d][(i+k*2)%6],g);}},
 {id:'kauc',n:'Kauč',e:'🛋️',cost:50,r:1.3,p:[4.2,2.4],b(g,a,b){box(0,.4,0,2.4,.5,1,a,g);box(0,.95,-.45,2.4,.9,.25,a,g);for(const s of [-1,1]){sph(s*1.2,.65,0,.22,.35,.5,a,g);sph(s*.55,.75,-.05,.45,.16,.4,b,g);}}},
 {id:'biljka',n:'Cvijeće',e:'🌷',cost:20,r:.5,p:[-5,1.2],b(g,a){cyl(0,.3,0,.32,.6,0xe07a5f,g);for(let i=0;i<7;i++){const t=i/7*6.283,x=Math.cos(t)*.22,z=Math.sin(t)*.22;cyl(x,.85,z,.03,.6,0x3fae5a,g);sph(x*1.2,1.2,z*1.2,.13,.18,.13,i%2?a:0xffffff,g);}}},
 {id:'kucica',n:'Zarina kućica',e:'🐶',cost:45,r:1.1,p:[-4.4,3],b(g,a,b){box(0,.6,0,1.6,1.2,1.5,b,g);const r=put(G.cone4,a,0,1.6,0,1.45,.9,1.4,g);r.rotation.y=Math.PI/4;cyl(0,.42,.77,.36,.02,0x4a2c3b,g).rotation.x=Math.PI/2;box(0,.2,.77,.72,.42,.03,0x4a2c3b,g);sph(0,1.05,.8,.12,.08,.04,0xffffff,g);}},
 {id:'klavir',n:'Klavir',e:'🎹',cost:90,r:1.2,p:[0,-3.7],b(g,a,b){box(0,.8,-.1,2,1.6,.6,a,g);box(0,.85,.4,2,.12,.5,a,g);for(let i=0;i<14;i++)box(-.85+i*.13,.93,.42,.115,.04,.42,0xffffff,g);for(let i=0;i<13;i++)if(![2,6,9].includes(i))box(-.785+i*.13,.97,.33,.06,.05,.24,0x2b1b3d,g);cyl(0,.3,1.25,.4,.6,b,g);}},
 {id:'sator',n:'Šator',e:'⛺',cost:70,r:1.4,p:[2.4,3],b(g,a,b){for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(1.4,2.8,6,1,true,i*Math.PI/3+(i===0?.35:0),Math.PI/3-(i===0?.35:0)-(i===5?.35:0)),new THREE.MeshToonMaterial({color:i%2?a:b,gradientMap:TOON,side:THREE.DoubleSide}));m.position.y=1.4;g.add(m);}cyl(0,.03,0,1.2,.06,b,g);const s=new THREE.Mesh(starGeo,mat(0xffd166));s.scale.setScalar(.22);s.position.set(0,2.95,0);g.add(s);}},
 {id:'lampice',n:'Lampice',e:'✨',cost:30,wall:1,b(g){const N=22;for(let i=0;i<N;i++){const t=i/(N-1);const m=glow(g,-5.6+t*11.2,4.7-Math.sin(t*Math.PI*3%Math.PI)*.45,-4.3,.75,RAIN[i%6],false,1);m.userData.tw=i;}}},
 {id:'slika',n:'Naša slika',e:'🖼️',cost:25,wall:1,b(g){box(0,2.9,-4.42,2.7,1.9,.1,0xffd166,g);const m=new THREE.MeshBasicMaterial({color:0xffffff});const p=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.6),m);p.position.set(0,2.9,-4.36);g.add(p);
   if(photos.length){const im=new Image();im.onload=()=>{const t=new THREE.Texture(im);t.needsUpdate=true;const ar=im.width/Math.max(1,im.height-54),w=ar>1.5?1.5/ar:1,h=ar>1.5?1:ar/1.5;t.repeat.set(ar>1.5?w:1,(ar>1.5?1:h)*(1-54/im.height));t.offset.set(ar>1.5?(1-w)/2:0,54/im.height+(ar>1.5?0:(1-h)/2*(1-54/im.height)));m.map=t;m.needsUpdate=true;};im.src=photos[photos.length-1].d;}
   else{const h=new THREE.Mesh(heartGeo,mat(0xff6fa5));h.scale.setScalar(.5);h.position.set(0,2.9,-4.36);g.add(h);}}}];
let RM=null;
function roomBuild(){clearWorld();STBTW=null;th=null;WD={H:null,waterY:null};fxTune(glamOn()?.08:0,.98,.4);scene.background=new THREE.Color(0xffe9f3);scene.fog=null;hemi.intensity=.7;hemi.color.setHex(0xffffff);hemi.groundColor.setHex(0xc09abf);sun.intensity=.48;sun.color.setHex(0xffffff);
  const R0=save.room,wc=RWALL[R0.wall%5],fc=RFLOOR[R0.floor%5];box(0,-.1,0,12.4,.2,10,fc);for(let i=0;i<12;i++)box(-5.7+i*1.04,.004,0,.04,.01,10,new THREE.Color(fc).multiplyScalar(.88).getHex());
  box(0,2.7,-4.6,12.4,5.6,.25,wc);box(-6.2,2.7,0,.25,5.6,10,wc);box(6.2,2.7,0,.25,5.6,10,wc);const w2=new THREE.Color(wc).offsetHSL(0,.05,-.08).getHex();box(0,.25,-4.45,12.3,.5,.08,w2);box(-6.05,.25,0,.08,.5,9.8,w2);box(6.05,.25,0,.08,.5,9.8,w2);
  for(const x of [-3.6,3.6]){box(x,3.2,-4.46,1.9,2.1,.08,0xffffff);box(x,3.2,-4.42,1.6,1.8,.06,basic(xSeason()?0x3a4a8a:0xbfe6ff));box(x,3.2,-4.38,.08,1.8,.05,0xffffff);box(x,3.2,-4.38,1.6,.08,.05,0xffffff);if(xSeason())for(let i=0;i<9;i++)sph(x-.7+(i*.37)%1.4,2.45+(i*.53)%1.6,-4.37,.04,.04,.02,basic(0xffffff));}
  RM={g:{},sel:null,drag:null,ring:null};FURN.forEach(f=>{if(R0.it[f.id]&&R0.it[f.id].on)roomPut(f);});
  const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.12,40),new THREE.MeshBasicMaterial({color:0xff4f9a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;ring.visible=false;ring.renderOrder=6;world.add(ring);RM.ring=ring;
  if(xSeason())xTree(world,5,0,-2.6,.62);
  world.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});castAll(world);
  rebuildRig();rig.wrap.visible=false;if(leona.parent!==scene)dismountLeona();leona.position.set(.6,0,2.2);leona.rotation.y=-.2;zara.position.set(-.8,0,3);zara.rotation.y=.4;}
function roomPut(f){const s=save.room.it[f.id];if(RM.g[f.id])world.remove(RM.g[f.id]);const g=new THREE.Group();const c=RCOL[(s.c||0)%5];f.b(g,c[0],c[1]);if(!f.wall){g.position.set(s.x,0,s.z);g.rotation.y=(s.r||0)*Math.PI/4;}g.userData.f=f;world.add(g);castAll(g);g.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});RM.g[f.id]=g;return g;}
const rClamp=(f,s)=>{s.x=Math.max(-5.9+f.r,Math.min(5.9-f.r,s.x));s.z=Math.max(-4.3+Math.min(f.r,.9),Math.min(4.7-f.r*.7,s.z));};
function roomSel(id){RM.sel=id;const f=id&&FURN.find(x=>x.id===id);RM.ring.visible=!!(f&&!f.wall);if(f&&!f.wall){const s=save.room.it[id];RM.ring.scale.setScalar(f.r*1.05);RM.ring.position.set(s.x,.05,s.z);}$('roomTools').hidden=!id;$('roomFree').hidden=!!id;if(id){$('bRoTurn').hidden=!!f.wall;$('bRoCol').hidden=!!f.wall;}roomCards();}
function roomCards(){const el=$('roomCards');const sc=el.scrollLeft;el.innerHTML='';FURN.forEach(f=>{const s=save.room.it[f.id];const b=document.createElement('button');b.type='button';b.className='btn rcard'+(s&&s.on?' wear':'')+(RM.sel===f.id?' sel':'');b.innerHTML=`<span class="fe">${f.e}</span><span>${f.n}</span><small>${s?(s.on?'U sobi ✓':'Spremljeno'):GEM_SVG+' '+f.cost}</small>`;
    b.onclick=()=>{if(s&&s.on){sfx('click');say(f.n,true);roomSel(RM.sel===f.id?null:f.id);return;}
      if(!s){if(save.gems<f.cost){sfx('bonk');const t=`Treba još ${f.cost-save.gems} dragulja. Idi jahati!`;$('roomMsg').textContent=t;say(t,true);return;}save.gems-=f.cost;save.room.it[f.id]={on:1,x:f.p?f.p[0]:0,z:f.p?f.p[1]:0,r:0,c:0};}else s.on=1;
      store();sfx('heart');const g=roomPut(f);const o=save.room.it[f.id];burst(o.x,1.2,o.z,RAIN,22,3);$('roomGems').textContent=save.gems;$('roomMsg').textContent=f.wall?`${f.n}: prekrasno!`:'Povuci prstom da pomakneš.';say(f.n,true);roomSel(f.id);stickerCheck(true);};el.appendChild(b);});el.scrollLeft=sc;}
function openRoom(){sfx('click');if(!save.castle.includes('vrata')){toast('Prvo sagradi vrata na dvorcu!');sfx('bonk');return;}
  mode='room';roomBuild();$('roomGems').textContent=save.gems;const n=Object.values(save.room.it).filter(s=>s.on).length;$('roomMsg').textContent=n?'Dodirni stvar pa je pomakni prstom.':'Odaberi što ćeš prvo staviti u sobu!';roomSel(null);showScreen('sRoom');say(n?'Tvoja soba u dvorcu!':'Ovo je tvoja soba. Odaberi što ćeš prvo staviti!',true);}
$('bRoom').onclick=openRoom;$('bRoomBack').onclick=()=>{sfx('click');RM=null;enterStable();stShow('dvorac',true);};
$('bRoTurn').onclick=()=>{const s=RM.sel&&save.room.it[RM.sel];if(!s)return;s.r=((s.r||0)+1)%8;RM.g[RM.sel].rotation.y=s.r*Math.PI/4;store();sfx('click');};
$('bRoCol').onclick=()=>{const s=RM.sel&&save.room.it[RM.sel];if(!s)return;s.c=((s.c||0)+1)%5;roomPut(FURN.find(f=>f.id===RM.sel));store();sfx('magic');};
$('bRoOff').onclick=()=>{const s=RM.sel&&save.room.it[RM.sel];if(!s)return;s.on=0;world.remove(RM.g[RM.sel]);delete RM.g[RM.sel];store();sfx('click');roomSel(null);};
$('bRoOk').onclick=()=>{sfx('click');roomSel(null);};
$('bRoWall').onclick=()=>{save.room.wall=(save.room.wall+1)%5;store();sfx('magic');roomBuild();roomSel(null);};$('bRoFloor').onclick=()=>{save.room.floor=(save.room.floor+1)%5;store();sfx('magic');roomBuild();roomSel(null);};
const _rray=(()=>{const r=new THREE.Raycaster();r.layers.enableAll();return r;})(),_rv=new THREE.Vector2(),_rp=new THREE.Plane(new THREE.Vector3(0,1,0),0),_rh=new THREE.Vector3();
function roomRay(e){_rv.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);_rray.setFromCamera(_rv,camera);return _rray.ray.intersectPlane(_rp,_rh)?_rh:null;}
renderer.domElement.addEventListener('pointerdown',e=>{if(mode!=='room'||!RM)return;const h=roomRay(e);let id=null,bd=1e9;
  for(const k in RM.g){const g=RM.g[k];if(g.userData.f.wall)continue;const r=_rray.intersectObject(g,true)[0];if(r&&r.distance+(g.userData.f.flat?50:0)<bd){bd=r.distance+(g.userData.f.flat?50:0);id=k;}}
  if(!id){if(RM.sel)roomSel(null);return;}const s=save.room.it[id];if(RM.sel!==id){roomSel(id);say(FURN.find(f=>f.id===id).n,true);}RM.drag={id,ox:h?s.x-h.x:0,oz:h?s.z-h.z:0,p:e.pointerId};try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}});
renderer.domElement.addEventListener('pointermove',e=>{if(mode!=='room'||!RM||!RM.drag||RM.drag.p!==e.pointerId)return;const h=roomRay(e);if(!h)return;const D=RM.drag,s=save.room.it[D.id],f=FURN.find(x=>x.id===D.id);s.x=h.x+D.ox;s.z=h.z+D.oz;rClamp(f,s);RM.g[D.id].position.set(s.x,0,s.z);RM.ring.position.set(s.x,.05,s.z);});
['pointerup','pointercancel'].forEach(ev=>renderer.domElement.addEventListener(ev,()=>{if(RM&&RM.drag){RM.drag=null;store();}}));
function roomTick(){if(!RM)return;if(RM.ring.visible)RM.ring.material.opacity=.55+Math.sin(time*5)*.3;const L=RM.g.lampice;if(L)L.children.forEach(m=>{if(m.userData.tw!==undefined)m.scale.setScalar(.55+Math.abs(Math.sin(time*1.6+m.userData.tw*1.1))*.45);});}

/* ---------- Božić ---------- */
const XC=[0xff4d5e,0xffd166,0x5ec8ff,0xff8fc8,0x7ed957];
function xGift(p,x,y,z,s,i){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=i*.9;g.scale.setScalar(s);p.add(g);const c=[0xff5a7a,0x5ec8ff,0xb08cff,0x6fd6a0,0xffd166][i%5],r=i%5===4?0xff4d5e:0xfff3b0;box(0,.45,0,.95,.9,.95,c,g);box(0,.45,0,.99,.92,.2,r,g);box(0,.45,0,.2,.92,.99,r,g);for(const q of [-1,1]){const l=sph(q*.18,1,0,.2,.13,.09,r,g);l.rotation.z=q*.5;}return g;}
let XLT=[];
function xTree(p,x,y,z,s){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);cyl(0,.4,0,.35,.8,0x7a4a2a,g);for(let i=0;i<4;i++)cone(0,1.6+i*1.15,0,2.1-i*.45,1.9,i%2?0x2f8a55:0x2a7a4c,g);
  for(let i=0;i<34;i++){const t=i/34,a=i*2.4,h=.95+t*4.1,r=(2.05-t*1.72);sph(Math.cos(a)*r,h,Math.sin(a)*r,.14,.14,.14,XC[i%5],g);if(i%2){const l=glow(g,Math.cos(a+.7)*r,h+.18,Math.sin(a+.7)*r,.7,XC[(i+2)%5],true,1);l.material=l.material;XLT.push({l,i});}}
  const st=new THREE.Mesh(starGeo,mat(0xffd166));st.scale.setScalar(.45);st.position.set(0,6.2,-.08);g.add(st);const gl=glow(g,0,6.2,0,2.6,0xfff2b0,true,.8);castAll(g);g.userData.star=st;XLT.push({st});return g;}
function xStable(){XLT=[];if(!xSeason())return;const n=XLT.length;xTree(world,3.9,0,-4.4,.86);for(let i=0;i<5;i++)xGift(world,2.5+i*.72,0,-2.35+(i%2)*.4,.62,i);
  for(let i=0;i<26;i++){const t=i/25,l=glow(world,-10+t*20,6.75-Math.abs(Math.sin(t*Math.PI*5))*.5,-6.4,.8,XC[i%5],false,1);XLT.push({l,i});}
  for(const x of [-8,8]){const w=new THREE.Group();w.position.set(x,5.2,-6.5);world.add(w);const t=new THREE.Mesh(new THREE.TorusGeometry(.7,.2,10,28),mat(0x2f8a55));w.add(t);for(let i=0;i<8;i++){const a=i/8*6.283;sph(Math.cos(a)*.7,Math.sin(a)*.7,.18,.09,.09,.09,0xff4d5e,w);}for(const q of [-1,1])sph(q*.2,-.72,.2,.22,.14,.08,0xff4d5e,w);}}
function xTick(){for(const o of XLT){if(o.l)o.l.scale.setScalar(.35+Math.abs(Math.sin(time*1.7+o.i*1.3))*.55);if(o.st)o.st.rotation.y=time*1.1;}}
{const _cw=clearWorld;clearWorld=function(){XLT=[];Q=null;$('pQuest').hidden=true;SLE=null;_cw();};}
/* Božićna šuma – svijet sa saonicama */
let SLE=null;
WEMO[THEMES.length]='🎄';
THEMES.push({name:'Božićna šuma',sky:0x6f86c9,fog:[80,260],grass:0xdfe8f8,path:0xb9cbe6,dirt:0xb8c6d8,rock:0xa9b8cc,mount:0xcfdcf5,water:null,plat:'cloud',leaf:[0x2f6b55,0x3b7d63],
  msg:'Vozi saonice i skupi poklone za Djeda Božićnjaka!',spark:0xffffff,snow:true,special:true,xmas:true});
STICKERS.splice(THEMES.length-1,0,{id:'w'+(THEMES.length-1),e:'🎄',n:'Božićna šuma',h:'Prođi svijet Božićna šuma',ok:()=>!!save.done[THEMES.length-1]});
STICKERS.push({id:'q1',e:'🤝',n:'Pomagačica',h:'Pomozi nekome u svijetu koji jašeš',ok:()=>(save.qn||0)>=1},{id:'q12',e:'🦸‍♀️',n:'Velika pomagačica',h:'Riješi 12 zadataka',ok:()=>(save.qn||0)>=12},
  {id:'foal1',e:'🍼',n:'Prvo ždrijebe',h:'Daj ime svom prvom ždrebetu',ok:()=>Object.keys(save.foal).length>0},{id:'foalA',e:'🐴',n:'Odrasla je!',h:'Odgoji ždrijebe dok ne odraste',ok:()=>Object.values(save.foal).some(f=>f.g>=100)},
  {id:'room5',e:'🛋️',n:'Lijepa soba',h:'Stavi 5 stvari u svoju sobu',ok:()=>Object.keys(save.room.it).length>=5},{id:'xgift',e:'🎁',n:'Božićni poklon',h:'Otvori božićni poklon u štali',ok:()=>!!(save.gift&&save.gift.all)});
LEVELS.push(()=>{WD.waterY=null;
  const def={R:126,base:0,amp:3,f:.03,path:[[0,-94],[16,-70],[-6,-46],[-22,-20],[0,4],[20,28],[4,54],[0,84]],flats:[[0,-94,10,0],[0,92,20,0]]};
  makeTerrainWorld(def);start={x:0,z:-94,face:0};api.castle(10,98,Math.PI);WD.xtree={x:-11,z:88};
  {const y=topAt(-11,88);xTree(world,-11,y,88,1.9);S.push({t:'cyl',x:-11,z:88,r:1.6,top:y+9,bottom:y-5,tall:true});}for(let i=0;i<9;i++){const a=i/9*6.283;xGift(world,-11+Math.cos(a)*4.4,topAt(-11+Math.cos(a)*4.4,88+Math.sin(a)*4.4),88+Math.sin(a)*4.4,.9,i);}
  for(let i=0;i<(LOWQ?7:10);i++){const p=pathPoint(.06+i/10*.86),sd=(i%2?1:-1)*8.5,x=p[0]+Math.cos(p[2])*sd,z=p[1]-Math.sin(p[2])*sd,y=topAt(x,z);xTree(world,x,y,z,.72+rng()*.25);S.push({t:'cyl',x,z,r:.8,top:y+4,bottom:y-3,tall:true});}
  for(let i=0;i<22;i++){const p=pathPoint(.04+i/22*.92),sd=(i%2?1:-1)*4.6,x=p[0]+Math.cos(p[2])*sd,z=p[1]-Math.sin(p[2])*sd,y=topAt(x,z);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=p[2]+(i%2?Math.PI/2:-Math.PI/2);world.add(g);for(let k=0;k<6;k++)cyl(0,.15+k*.3,0,.11,.3,k%2?0xffffff:0xff4d5e,g);for(let k=0;k<5;k++){const a=Math.PI*(k+.5)/5;sph(.3-Math.cos(a)*.3,1.85+Math.sin(a)*.3,0,.12,.12,.12,k%2?0xff4d5e:0xffffff,g);}castAll(g);}
  for(const [x,z] of [[-40,-60],[44,-30],[-52,10],[50,50],[-30,60]])api.snowman(x,z,rng()*6);for(const [x,z,r] of [[52,-62,1],[-60,-24,2.2]])api.igloo(x,z,r);
  api.spring(38,0);api.plat(44,6,8,8,6.5,'cloud');api.ring(44,6,2,6);api.star(41,9,3,.8);
  gemsAlongPath(30);scatterTrees(LOWQ?110:190,'pine',7);placeFoals();fillGems(90);});
function xScene(){if(!th||!th.xmas)return;hemi.intensity=.6;sun.intensity=.5;sun.color.setHex(0xffe6c8);hemi.color.setHex(0xdfe6ff);hemi.groundColor.setHex(0x7a86c8);}
function sleighMake(){const g=new THREE.Group();world.add(g);const R0=0xd62f45,Y=0xffd166;box(0,.62,0,1.5,.16,2.4,R0,g);box(0,1.1,-1.15,1.5,1,.14,R0,g);for(const s of [-1,1]){box(s*.75,.95,-.2,.12,.6,2.1,R0,g);sph(s*.75,1.1,.95,.08,.42,.3,R0,g);box(s*.62,.12,.1,.1,.1,2.9,Y,g);sph(s*.62,.35,1.55,.07,.26,.12,Y,g);for(const z of [-.7,.8])cyl(s*.62,.35,z,.05,.45,Y,g);}box(0,1.62,-1.15,1.6,.1,.2,Y,g);castAll(g);
  const load=new THREE.Group();g.add(load);SLE={g,load,x:P.x,z:P.z-4,y:P.y,face:0};SLE.rope=[-1,1].map(()=>{const m=cyl(0,0,0,.035,1,0x8a5a3c);return m;});}
function sleighLoad(i){if(!SLE)return;const g=xGift(SLE.load,[-.38,.38,0,-.4,.4,0][i%6],.7+Math.floor(i/3)*.62,[-.6,-.6,.1,-.5,-.5,-.1][i%6],.62,i);castAll(g);}
function sleighDrop(){if(!SLE)return;SLE.load.clear?SLE.load.clear():SLE.load.children.slice().forEach(c=>SLE.load.remove(c));}
function sleighTick(dt){const s=SLE;if(!s)return;const dx=P.x-s.x,dz=P.z-s.z,d=Math.hypot(dx,dz)||1,L=3.7;if(d>20){s.x=P.x-Math.sin(P.face)*L;s.z=P.z-Math.cos(P.face)*L;}else if(d>L){s.x+=dx/d*(d-L);s.z+=dz/d*(d-L);}else if(d<2.6){s.x-=dx/d*(2.6-d);s.z-=dz/d*(2.6-d);}
  const a=Math.atan2(P.x-s.x,P.z-s.z);let df=a-s.face;df=Math.atan2(Math.sin(df),Math.cos(df));s.face+=df*Math.min(1,dt*8);const gy=groundAt(s.x,s.z,Math.max(s.y,P.y-1)+1.2);const ty=P.on?(gy>-8?gy:P.y):Math.max(gy>-8?gy:P.y,P.y-1.2);s.y+=(ty-s.y)*Math.min(1,dt*9);
  s.g.position.set(s.x,s.y,s.z);s.g.rotation.y=s.face;s.g.rotation.x=-Math.atan2(P.y-s.y,L)*.5;zara.position.set(s.x+Math.sin(s.face)*.55,s.y+.7,s.z+Math.cos(s.face)*.55);zara.rotation.y=s.face;dShadow.visible=false;
  s.rope.forEach((m,i)=>{const q=i?1:-1,ax=s.x+Math.sin(s.face)*1.5+Math.cos(s.face)*.62*q,az=s.z+Math.cos(s.face)*1.5-Math.sin(s.face)*.62*q,ay=s.y+.55,bx=P.x-Math.sin(P.face)*.5+Math.cos(P.face)*.5*q,bz=P.z-Math.cos(P.face)*.5-Math.sin(P.face)*.5*q,by=P.y+1.25;const A=new THREE.Vector3(ax,ay,az),B=new THREE.Vector3(bx,by,bz),D=B.clone().sub(A),l=D.length();m.position.copy(A).addScaledVector(D,.5);m.scale.set(.03,l,.03);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize());});
  if(GFXON&&P.on&&Math.hypot(P.vx,P.vz)>5&&Math.random()<dt*20)burst(s.x-Math.sin(s.face)*1.4,s.y+.15,s.z-Math.cos(s.face)*1.4,[0xffffff,0xe6f2ff],1,1);}
{const _sr=startRide;startRide=function(i){_sr(i);if(!duo){questStart();if(th.xmas){sleighMake();if(Q)Q.sleigh=true;}}};}
{const _sd=setupDuo;setupDuo=function(){_sd();if(Q){world.remove(Q.g);world.remove(Q.mk);Q.it.forEach(i=>{world.remove(i.m);world.remove(i.beam);});if(Q.b){world.remove(Q.b.m);world.remove(Q.b.beam);}Q=null;S=S.filter(s=>!s.quest);}$('pQuest').hidden=true;if(SLE){world.remove(SLE.g);SLE.rope.forEach(m=>world.remove(m));SLE=null;}};}
/* poklon svaki dan */
const XREW=[{d:'santa'},{g:50},{d:'scarf'},{g:60},{h:'bozicna'},{g:70},{d:'snowtrail'},{g:80}];
function giftState(){const y=xSeason();if(!y)return null;if(!save.gift||save.gift.y!==y)save.gift={y,n:0,last:'',all:save.gift&&save.gift.all||0};return save.gift;}
function giftReady(){const s=giftState();return !!s&&s.last!==dkey(xNow());}
function openGift(){const s=giftState();if(!s||!giftReady())return;let r=XREW[s.n];while(r&&((r.d&&save.owned.includes(r.d))||(r.h&&save.xhat))){s.n++;r=XREW[s.n];}if(!r)r={g:60};s.n++;s.last=dkey(xNow());s.all=(s.all||0)+1;let e,t;
  if(r.d){save.owned.push(r.d);save.wear[r.d]=true;const D=DECOR.find(x=>x.id===r.d);e={santa:'🎅',scarf:'🧣',snowtrail:'❄️'}[r.d];t=D.n;rebuildRig();placeStableActors();}else if(r.h){save.xhat=1;save.look=save.look||{hs:0,hc:0,out:0,oc:0,hat:0,gl:0};save.look.hat=HATS.findIndex(h=>h.id===r.h);e='🎅';t='Božićna kapa za Leonu';rebuildLeona();placeStableActors();}else{save.gems+=r.g;e='💎';t=`${r.g} dragulja`;}
  store();$('stGems').textContent=save.gems;$('giftE').textContent='🎁';$('giftT').textContent='Dodirni poklon!';$('bGiftOk').hidden=true;const bx=$('giftBox');bx.classList.remove('open');mode='gift';showScreen('sGift');say('Dodirni poklon!',true);
  bx.onclick=()=>{if(bx.classList.contains('open'))return;bx.classList.add('open');$('giftE').textContent=e;$('giftT').textContent=t;$('bGiftOk').hidden=false;sfx('win');burst(0,2.4,2,RAIN,80,7);say(`Dobila si: ${t}! Sutra te čeka novi poklon.`,true);setFocus($('bGiftOk'));};}
$('bGift').onclick=()=>{sfx('click');openGift();};$('bGiftOk').onclick=()=>{sfx('click');mode='stable';showScreen('sStable');stShow(null,true);stickerCheck(true);};
function leonaHat(L,o){if(!o||o.hat!=='bozicna')return L;try{L.updateMatrixWorld(true);let ref=null,bone=null;L.traverse(q=>{if(!ref&&q.isMesh&&/^hat_kruna_/.test(q.name))ref=q;if(q.isBone&&q.name==='head')bone=q;});const b=new THREE.Box3();const tmp=ref&&ref.parent;let c;if(ref){ref.geometry.computeBoundingBox();b.copy(ref.geometry.boundingBox).applyMatrix4(ref.matrixWorld);c=b.getCenter(new THREE.Vector3());c.y=b.min.y-.09;}else c=new THREE.Vector3(0,1.75,0);
  const h=new THREE.Group();h.position.copy(c);h.rotation.x=-.12;L.add(h);const q=(o1,o2)=>o1;cyl(0,.03,0,.27,.1,0xffffff,h);cone(0,.24,0,.24,.42,0xe03131,h);const t=cone(.1,.45,0,.12,.28,0xe03131,h);t.rotation.z=-.9;sph(.25,.5,0,.075,.075,.075,0xffffff,h);castAll(h);
  const par=bone||L.userData.head;if(par&&par.attach){L.updateMatrixWorld(true);par.attach(h);}}catch(e){console.warn(e);}return L;}
{const _ml=makeLeonaAny;makeLeonaAny=function(o){return leonaHat(_ml(o),o);};}
/* pojedinosti iz drugih dijelova */
{const _t=tire;tire=function(){foalsRefill();_t();};}
{const _es=enterStable;enterStable=function(){FO=null;RM=null;_es();stShow(null,true);};}
{const _bs=buildStable;buildStable=function(){_bs();xStable();if(XLT.length)castAll(world);};}
function modeTick(dt){xTick();if(mode==='foals')foalTick(dt);if(mode==='room')roomTick();}
function modeCam(dt){const port=camera.aspect<1,low=innerHeight<=460;let tp,tl;if(mode==='foals'){const s=FO&&FO.rig?FO.rig.scale:.3;tp=low?new THREE.Vector3(1.9,1.4+s*1.6,5):new THREE.Vector3(.9,1.7+s*2,port?7.6:5.4);tl=low?new THREE.Vector3(2.1,.5+s,0):new THREE.Vector3(.7,port?-.3:.15+s,0);}else{tp=port?new THREE.Vector3(0,9.5,14):low?new THREE.Vector3(0,9.4,12.6):new THREE.Vector3(0,7.6,10.8);tl=new THREE.Vector3(0,port?-1.6:low?-2:-.9,port?1.4:low?1.6:.7);}
  const k=Math.min(1,dt*3);camPos.lerp(tp,k);camLook.lerp(tl,k);camera.position.copy(camPos);camera.lookAt(camLook);}

/* ================= Osjećaj igre, glazba, dnevni zadatak, postavke ================= */
/* --- Squash & Stretch: opruga koja jednoroga rastegne u skoku i spljošti pri doskoku --- */
function sqTick(p,rg,dt){if(p._r!==rg){p._r=rg;p.sq=p.sv=0;}const w=rg.wrap;dt=Math.min(dt,.034);
  if(p._on===undefined){p._on=p.on;p._vy=p.vy;}
  if(p.vy-p._vy>8&&!p.on)p.sv+=3.4;                       /* odskok */
  if(p.on&&!p._on&&p._vy<-6)p.sv-=Math.min(4.4,-p._vy*.22);  /* doskok */
  p._on=p.on;p._vy=p.vy;for(let i=0;i<2;i++){p.sv+=(-p.sq*210-p.sv*17)*dt*.5;p.sq+=p.sv*dt*.5;}
  p.sq=Math.max(-.13,Math.min(.13,p.sq));const q=Math.abs(p.sq)<.0008?0:p.sq;w.scale.set(1-q*.5,1+q,1-q*.5);}
{const _ar=animateRide;animateRide=function(dt){_ar(dt);sqTick(P,rig,dt);};}
{const _es=enterStable;enterStable=function(){_es();if(rig)rig.wrap.scale.set(1,1,1);dayOpen();};}

/* --- glazba u slojevima: podloga svira uvijek, bas i ritam dolaze u galopu, svjetlucanje u letu --- */
const MKEY='leonin-jednorog-glazba';const MUS={on:true,bus:null,L:{},next:0,k:0,key:'',nb:null,lv:{pad:1,mel:0,bas:0,dru:0,spa:0},cur:null};try{MUS.on=localStorage.getItem(MKEY)!=='0';}catch(e){}
const MW=[[60,100,0],[62,104,0],[65,88,0],[57,86,1],[64,90,0],[62,102,0],[57,80,1],[59,84,1],[60,108,0],[60,102,0],[62,92,0],[65,104,0]];
const MCH=[[[0,4,7],[7,11,14],[9,12,16],[5,9,12],[0,4,7],[9,12,16],[5,9,12],[7,11,14]],[[0,3,7],[8,12,15],[3,7,10],[10,14,17],[0,3,7],[5,8,12],[8,12,15],[10,14,17]]],MSC=[[0,2,4,7,9],[0,3,5,7,10]];
function musInit(c){const m=MUS;m.ctx=c;m.bus=c.createGain();m.bus.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;m.bus.connect(lp);lp.connect(c.destination);m.L={};m.cur={};for(const k in m.lv){const g=c.createGain();g.gain.value=0;g.connect(m.bus);m.L[k]=g;m.cur[k]=0;}
  const n=Math.floor(c.sampleRate*.2),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=s/1073741824-1;}m.nb=b;m.next=c.currentTime+.1;m.k=0;}
function mNote(l,midi,t,d,type,v,a=.008){const c=MUS.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(midi-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g);g.connect(MUS.L[l]);o.start(t);o.stop(t+d+.02);}
function mHit(t,v){const c=MUS.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=MUS.nb;f.type='highpass';f.frequency.value=4200;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+.06);s.connect(f);f.connect(g);g.connect(MUS.L.dru);s.start(t);s.stop(t+.08);}
function mKick(t,v){const c=MUS.ctx,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(52,t+.1);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+.16);o.connect(g);g.connect(MUS.L.dru);o.start(t);o.stop(t+.18);}
/* što se u igri događa -> koliko se čuje koji sloj */
function musWant(){const v=MUS.lv;v.pad=1;v.mel=.75;v.bas=0;v.dru=0;v.spa=0;
  if(mode==='ride'){const sp=Math.hypot(P1.vx,P1.vz);v.bas=sp>1?.7:.3;if(sp>6){v.bas=1;v.dru=.75;}if(isRace){v.bas=v.dru=1;}if(P1.boost>0)v.dru=v.spa=1;if(!P1.on&&(P1.flying||P1.glide)){v.spa=1;v.dru=.2;v.bas=.5;}if(rideState==='win'||rideState==='finish'){v.mel=1;v.spa=.8;}}
  else if(mode==='fly'){v.spa=1;v.bas=.7;v.dru=.4;}return v;}
function musStep16(){const m=MUS,wi=mode==='ride'||mode==='fly'?levelIdx||0:0,W0=mode==='cave'?MW[7]:mode==='ride'||mode==='fly'?MW[wi%MW.length]:[60,84,0],q=60/(W0[1]*(isRace&&mode==='ride'?1.12:1))/4,root=W0[0],mi=W0[2];
  const k=m.k,t=m.next,s=k%16,bar=(k>>4)%8,ch=MCH[mi][bar],sc=MSC[mi],vs=m.lv;
  if(s===0){for(const x of ch)mNote('pad',root+x-(x>9?12:0),t,q*17,'triangle',.02,q*2.5);}
  if(s%2===0){const ph=(k>>6)%4===2?1:0,r=mulberry(wi*131+17+ph*977+(k%64>>1)*31)(),r2=mulberry(wi*57+5+ph*311+(k%64>>1)*13)();
    if(s%8===0||r<(s%4===0?.62:.26)){const near=ch[Math.floor(r2*3)]%12,pick=s%8===0?near:sc[Math.floor(r2*5)];const n=root+12+pick+(r>.55?0:pick<5?12:0);mNote('mel',n,t,q*5,'sine',.045);mNote('mel',n+12,t,q*2.5,'sine',.012);}}
  if(vs.bas>.05||m.cur.bas>.05){if(s===0||s===6||s===8||s===14)mNote('bas',root-24+(s===6||s===14?ch[2]%12:ch[0]%12),t,q*3.4,'triangle',.075);}
  if(vs.dru>.05||m.cur.dru>.05){if(s%8===0)mKick(t,.08);if(s%8===4)mKick(t,.036);if(s%4!==1)mHit(t,s%4===2?.03:.014);}   /* ritam galopa: ta-ta-tam */
  if(vs.spa>.05||m.cur.spa>.05){if(s%2===1||s%4===0){const x=ch[(k>>1)%3];mNote('spa',root+24+x%12+((k>>2)%2?12:0),t,q*3,'sine',.014);}}
  m.next+=q;m.k++;}
function musTick(){if(!ac)return;const m=MUS;if(!m.bus)musInit(ac);if(ac.state!=='running')return;const now=ac.currentTime,talk=TTS&&TTS.speaking;const vol=m.on&&!muted&&!document.hidden&&mode!=='loading'?(talk?.6:1.8):0;
  m.bus.gain.setTargetAtTime(vol,now,talk?.12:.5);if(!vol&&m.bus.gain.value<.01){m.next=now+.1;return;}
  const v=musWant();for(const k in v){m.cur[k]+=(v[k]-m.cur[k])*.25;m.L[k].gain.setTargetAtTime(v[k],now,v[k]>m.L[k].gain.value?.35:.9);}
  if(m.next<now)m.next=now+.05;let n=0;while(m.next<now+.32&&n++<12)musStep16();}
setInterval(()=>{try{musTick();}catch(e){}},110);
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else ac.resume();});
function setMus(on){MUS.on=on;try{localStorage.setItem(MKEY,on?'1':'0');}catch(e){}}

/* --- dnevni zadatak: jedan dan, jedan mali zadatak; ništa se ne gubi ako se preskoči --- */
const DAYT=[{id:'gem',e:'💎',n:20,t:'Skupi 20 dragulja'},{id:'castle',e:'🏰',n:1,t:'Dojaši do dvorca'},{id:'jump',e:'☁️',n:15,t:'Skoči 15 puta'},{id:'foal',e:'🦄',n:2,t:'Pronađi 2 mala jednoroga'},
  {id:'care',e:'💗',n:2,t:'Njeguj jednoroga 2 puta'},{id:'race',e:'🏁',n:1,t:'Odjuri jednu utrku'},{id:'quest',e:'🤝',n:1,t:'Pomozi jednom prijatelju dok jašeš'}];
const DAYG=40;let daySaid='';
function dayNow(){const d=xNow(),k=dkey(d);if(!save.day||save.day.k!==k){const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);save.day={k,i:(n*3)%DAYT.length,c:0,done:0};}return save.day;}
function dayBtn(){const s=dayNow(),q=DAYT[s.i%DAYT.length],b=$('bDay');b.innerHTML=s.done?'<span>☀️</span><b>✔</b>':`<span>${q.e}</span><b>${Math.min(s.c,q.n)} / ${q.n}</b>`;b.classList.toggle('ok',!!s.done);b.setAttribute('aria-label',`Zadatak za danas: ${q.t}`);}
function dayHit(id,n=1){const s=dayNow(),q=DAYT[s.i%DAYT.length];if(s.done||q.id!==id)return;s.c+=n;if(s.c>=q.n){s.done=1;s.c=q.n;save.dayN=(save.dayN||0)+1;save.gems+=DAYG;store();
    setTimeout(()=>{sfx('win');toast(`☀️ Zadatak za danas je gotov! +${DAYG} 💎`);say(`Bravo! Zadatak za danas je gotov. Dobila si ${DAYG} dragulja.`);if(mode==='ride')burst(P1.x,P1.y+2.5,P1.z,RAIN,40,6);if(mode==='stable')$('stGems').textContent=save.gems;},900);}
  if(mode==='stable'||mode==='brush'||mode==='feed')dayBtn();}
function dayOpen(){const s=dayNow(),q=DAYT[s.i%DAYT.length];dayBtn();if(s.done||daySaid===s.k||!save.made)return;daySaid=s.k;setTimeout(()=>{if(mode==='stable'){say(`Zadatak za danas: ${q.t}.`);$('bDay').classList.add('pop');}},3200);}
$('bDay').onclick=()=>{const s=dayNow(),q=DAYT[s.i%DAYT.length];sfx('click');$('bDay').classList.remove('pop');const m=s.done?'Današnji zadatak je gotov. Sutra te čeka novi!':q.n>1?`Zadatak za danas: ${q.t}. Imaš ${s.c} od ${q.n}.`:`Zadatak za danas: ${q.t}.`;$('stMsg').textContent=m;say(m,true);};
{const _s=stShow;stShow=function(g,q){_s(g,q);$('bDay').hidden=!!g;dayBtn();};}
{const _f=finishCare;finishCare=function(k){_f(k);dayHit('care');};}
{const _f=finishPlayer;finishPlayer=function(){_f();dayHit('race');};}
{const _f=onWorldWin;onWorldWin=function(){_f();dayHit('castle');};}
STICKERS.push({id:'dan1',e:'☀️',n:'Zadatak za danas',h:'Riješi dnevni zadatak',ok:()=>(save.dayN||0)>=1},{id:'dan7',e:'🌞',n:'Sunčana djevojčica',h:'Riješi 7 dnevnih zadataka',ok:()=>(save.dayN||0)>=7});

/* --- postavke i brojač sličica u sekundi --- */
const FPSK='leonin-jednorog-fps';let fpsOn=false,fpsT=0,fpsN=0,fpsW=0,fpsL=0;try{fpsOn=localStorage.getItem(FPSK)==='1';}catch(e){}
function fpsLoop(now){if(!fpsOn){$('fps').hidden=true;return;}if(fpsL){const d=now-fpsL;fpsT+=d;fpsN++;fpsW=Math.max(fpsW,d);if(fpsT>=700){$('fps').hidden=false;$('fps').textContent=`${Math.round(fpsN*1000/fpsT)} FPS · najduže ${Math.round(fpsW)} ms · oštrina ${Math.round(RSC*100)} % · razina ${GFXON?PERF:0}`;fpsT=fpsN=fpsW=0;}}fpsL=now;requestAnimationFrame(fpsLoop);}
function setFps(on){fpsOn=on;fpsL=fpsT=fpsN=fpsW=0;try{localStorage.setItem(FPSK,on?'1':'0');}catch(e){}requestAnimationFrame(fpsLoop);}if(fpsOn)requestAnimationFrame(fpsLoop);
const cfgO=$('cfgO');function cfgDraw(){const on=(id,v,a,b)=>{const e=$(id);e.classList.toggle('ez',!!v);e.textContent=v?a:b;};on('cfVoice',voiceOn,'🔊 Glas','🔇 Glas');on('cfMus',MUS.on,'🎵 Glazba','🔇 Glazba');on('cfVib',vibOn,'📳 Vibracija','📴 Vibracija');on('cfFps',fpsOn,'⏱️ Brojač FPS-a','⏱️ Brojač FPS-a');$('cfVib').hidden=!vibCan();}
document.querySelectorAll('.cfgBtn').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();audioInit();sfx('click');cfgDraw();cfgO.classList.add('on');}));
const cfgClose=()=>{if(!cfgO.classList.contains('on'))return false;cfgO.classList.remove('on');return true;};
$('cfVoice').onclick=()=>{toggleVoice();cfgDraw();};$('cfMus').onclick=()=>{setMus(!MUS.on);sfx('click');say(MUS.on?'Glazba je uključena.':'Glazba je isključena.',true);cfgDraw();};
$('cfVib').onclick=()=>{setVib(!vibOn);buzz(30);say(vibOn?'Vibracija je uključena.':'Vibracija je isključena.',true);cfgDraw();};$('cfFps').onclick=()=>{setFps(!fpsOn);sfx('click');cfgDraw();};
$('cfOk').onclick=()=>{sfx('click');cfgClose();};cfgO.addEventListener('click',e=>{if(e.target===cfgO)cfgClose();});
['pointerdown','pointerup','touchstart','touchmove','touchend'].forEach(n=>cfgO.addEventListener(n,e=>e.stopPropagation()));
addEventListener('keydown',e=>{if(!cfgO.classList.contains('on'))return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();cfgClose();}},true);
{const w=()=>{const p=window.__prijenos;window.__prijenos=()=>cfgClose()||!!(p&&p());};/* tek kad se učita i skripta za prijenos */if(document.readyState==='complete')w();else addEventListener('load',w);}

boot();
window.__g={get rig(){return rig;},get S(){return S;},get world(){return world;},topAt:(x,z)=>topAt(x,z),terrainAt:(x,z)=>terrainAt(x,z),get perf(){return PERF;},get pm(){return perfMon;},setPerf(n){PERF=n;applyPerf();},setMode:m=>mode=m,mount:()=>mountLeona(),fx:(s,t,r)=>fxTune(s,t,r),get bloom(){return bloom;},get composer(){return composer;},get leona(){return leona;},get camera(){return camera;},api:null,P,get mode(){return mode;},startRide,startRace,get gems(){return gems;},get foals(){return foals;},save,enterStable,get rideState(){return rideState;},get race(){return race;},get WD(){return WD;},get arches(){return arches;},get bones(){return bones;},dog,say,get voiceOn(){return voiceOn;},get hrVoice(){return hrVoice;},startDuoRace,startDuoRide,get duo(){return duo;},C1,C2,duoStep(n,a,b){for(let i=0;i<n;i++){time+=1/30;stateT+=1/30;updateSweepers(1/30);if(!duo||mode!=='ride')return;updateDuo(1/30,[Object.assign({},NOINP,a||{}),Object.assign({},NOINP,b||{})]);}},step(n,inp){for(let i=0;i<n;i++)update(1/30,Object.assign({},NOINP,inp||{}));},bunny:c=>makeBunny(c),bird:c=>makeBird(c),duck:(s,c)=>makeDuck(s,c),scene};
})();

