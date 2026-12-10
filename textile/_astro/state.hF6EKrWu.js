var e=(e,t)=>{let n=e+t;return Array.from({length:n},(t,r)=>Array.from({length:n},(t,i)=>+((i-r+n)%n<e)))},t={plain:{name:`Plain`,draft:[[1,0],[0,1]]},twill21:{name:`2/1 twill`,draft:e(2,1)},twill31:{name:`3/1 twill`,draft:e(3,1)},twill22:{name:`2/2 twill`,draft:e(2,2)},satin5:{name:`5-end satin`,draft:Array.from({length:5},(e,t)=>Array.from({length:5},(e,n)=>n===t*2%5?0:1))},basket22:{name:`2/2 basket`,draft:[[1,1,0,0],[1,1,0,0],[0,0,1,1],[0,0,1,1]]}},n=e=>e.reduce((t,n,r)=>t+(n===e[(r+1)%e.length]?0:1),0);function r({weave:e,warpNe:r,weftNe:i}){let a=t[e].draft,o=a.length,s=n(a[0]),c=n(a.map(e=>e[0]));return{epi:28*Math.sqrt(r)*o/(o+s),ppi:28*Math.sqrt(i)*o/(o+c)}}function i(e){let t=1+e.warpCrimp/100,n=1+e.weftCrimp/100,r=23.25*(e.epi*t/e.warpNe+e.ppi*n/e.weftNe),i=Math.min(28,e.epi/Math.sqrt(e.warpNe)),a=Math.min(28,e.ppi/Math.sqrt(e.weftNe)),o=e.width*.0254;return{gsm:r,oz:r/33.906,cover:i+a-i*a/28,ends:Math.round(e.epi*e.width),warpKg:e.epi*e.width*1e3*t*(590.5/e.warpNe)/1e6,weftKg:e.ppi*39.37*1e3*o*n*(590.5/e.weftNe)/1e6}}function a(e){let t=r(e),n=e.epi/t.epi,i=e.ppi/t.ppi;return n>1.6?{field:`epi`,max:Math.floor(t.epi*1.6)}:i>1.6?{field:`ppi`,max:Math.floor(t.ppi*1.6)}:n>1&&i>1?n<i?{field:`epi`,max:Math.floor(t.epi)}:{field:`ppi`,max:Math.floor(t.ppi)}:null}var o=`#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`,s=`#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes, uSett, uDia, uPan; uniform float uPpi, uFold, uTime, uFell, uShot; uniform int uN;
uniform vec3 uWarp, uWeft, uGap; uniform highp sampler2D uDraft;
out vec4 o;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float up(float e, float p){ float n = float(uN); return texelFetch(uDraft, ivec2(int(mod(e, n)), int(mod(p, n))), 0).r; }
float fold(vec2 q){ return sin(q.x*1.9 + q.y*.75 + uTime*.22)*.5 + sin(q.x*3.7 - q.y*1.15 + 1.7 + uTime*.15)*.22 + sin(q.y*2.1 + q.x*.6 + uTime*.11)*.2; }
// One yarn near its crossing. v: across, -1..1 at the edge; l: along, in yarn diameters; returns normal offset and shade.
vec2 fibre(float v, float l, float id){
  float lay = asin(clamp(v, -1., 1.))*.62;
  float s = l*.9 + lay + id*13.7;
  float ply = .5 + .5*sin(s*6.2832*1.15 + vn(vec2(s*1.3, id))*3.); ply = mix(ply, vn(vec2(s*3.2, id*3.1)), .45);
  float hair = vn(vec2(s*9., v*1.7 + id*9.)), fine = vn(vec2(s*21., v*4. + id*5.));
  return vec2((ply - .5)*.9 + (hair - .5)*.9, .46 + .40*ply + .36*hair*hair + .34*fine*fine); }
// cotton is matte: diffuse light, dark where the yarn dives under, dye uneven along it and paler on the worn crest
vec3 lit(vec3 dye, vec3 n, float f, float z, float l, float id, float bulge){
  vec3 L = normalize(vec3(-.62, .60, .62)); float deep = smoothstep(-.9, 1.55, z);
  float streak = vn(vec2(l*.16, id*5.1)), patchy = vn(vec2(l*1.3, id*2.3));
  float worn = smoothstep(.45, .95, f*(.45 + .55*patchy))*smoothstep(.7, 1.7, z);
  vec3 c = dye*(.62 + .5*streak + .28*patchy);
  c = mix(c, mix(c, vec3(dot(c, vec3(.33))), .25)*1.5 + .05, worn*.35);
  return c*f*(.30 + 1.12*max(dot(n, L), 0.))*mix(.16, 1., deep*deep)*mix(.34, 1., smoothstep(0., .8, bulge)); }
float uneven(float along, float id){ return 1. + (vn(vec2(along*.23, id*1.7)) - .5)*.40 + (vn(vec2(along*.9, id*2.9)) - .5)*.16; }
// fibres that leave one edge of a yarn and cross to its neighbour; v beyond 1 is outside the yarn
float fringe(float v, float l, float id){
  float o = abs(v), g = v > 0. ? 1. : -1.;
  float x = l*4.4 + g*o*1.5*(h1(id) - .2) + vn(vec2(l*1.7, o*2. + id))*1.6, k = floor(x*2.4);
  float on = step(.42, h2(vec2(k, id*3. + g))), reach = 1.05 + .75*h2(vec2(k + 9., id + g));
  return on*smoothstep(.20, .04, abs(fract(x*2.4) - .5))*smoothstep(.55, .85, o)*smoothstep(reach, reach - .5, o); }
vec3 cloth(vec2 q){
  vec2 t = q*uSett;
  t.x += (vn(vec2(t.x*.05, t.y*.05)) - .5)*.8;
  t.y += (vn(vec2(t.x*.05 + 9., t.y*.05)) - .5)*.8;
  float e = floor(t.x), p = floor(t.y), u = fract(t.x) - .5, w = fract(t.y) - .5;
  bool pick = p < uFell || (p == uFell && q.x < uShot);
  float best = -9., ha = 0.; vec3 col = uGap*.5, hc = col;
  // look one yarn to each side, so a yarn that spreads over its neighbour is drawn whole
  for(int k = -1; k <= 1; k++){
    float E = e + float(k), x = u - float(k) - (vn(vec2(t.y*.35, E*1.3)) - .5)*.2, side = w < 0. ? -1. : 1., l = q.y/uDia.x;
    float a = up(E, p), an = up(E, p + side), room = 2. - up(E - 1., p) - up(E + 1., p);
    float h = (pick || p + side < uFell) ? mix(a, an, smoothstep(0., 1., abs(w)))*2. - 1. : 0.;
    h *= .9 + .2*h2(vec2(E, p));
    float r = min(.66*uDia.x*uSett.x, .53)*uneven(t.y, E)*(1. + .07*h)*(1. + .05*room*a);
    float v = x/r; v *= 1. + (vn(vec2(l*9., E*3.7 + (x > 0. ? 9. : 0.))) - .5)*.17;
    float hr = fringe(v, l, E)*smoothstep(-.3, .6, h);
    if(hr > ha){ ha = hr; hc = uWarp; }
    if(abs(v) < 1.){
      float bulge = sqrt(1. - v*v), z = bulge*.8 + h*.95;
      if(z > best){ best = z; vec2 f = fibre(v, l, E);
        float tilt = (an - a)*side*smoothstep(0., .5, abs(w));
        col = lit(uWarp*(1. + (h1(E + 7.) - .5)*.34), normalize(vec3(v*.8 + f.x*.55, -tilt*.85 + f.x*.4, bulge*.8 + .55)), f.y, z, l, E, bulge); } } }
  for(int k = -1; k <= 1; k++){
    float P = p + float(k), y = w - float(k) - (vn(vec2(t.x*.35, P*1.7 + 50.)) - .5)*.2, side = u < 0. ? -1. : 1., l = q.x/uDia.y;
    if(!(P < uFell || (P == uFell && q.x < uShot))) continue;
    float a = 1. - up(e, P), an = 1. - up(e + side, P);
    float h = (mix(a, an, smoothstep(0., 1., abs(u)))*2. - 1.)*(.86 + .2*h2(vec2(e + 40., P)));
    float r = min(.66*uDia.y*uSett.y, .62)*uneven(t.x, P + 70.)*(1. + .07*h);
    float v = y/r; v *= 1. + (vn(vec2(l*9., P*3.7 + (y > 0. ? 59. : 50.))) - .5)*.17;
    float hr = fringe(v, l, P + 300.)*smoothstep(-.3, .6, h);
    if(hr > ha){ ha = hr; hc = uWeft; }
    if(abs(v) < 1.){
      float bulge = sqrt(1. - v*v), z = bulge*.8 + h*.95;
      if(z > best){ best = z; vec2 f = fibre(-v, l, P + 400.);
        float tilt = (an - a)*side*smoothstep(0., .5, abs(u));
        col = lit(uWeft*(1. + (h1(P + 3.) - .5)*.34), normalize(vec3(-tilt*.85 + f.x*.4, v*.8 + f.x*.55, bulge*.8 + .45)), f.y, z, l, P + 400., bulge); } } }
  return mix(col, hc*.72 + .015, ha*.42); }
// loose fibres standing off the surface: short, thin, curved, in five directions
float fuzz(vec2 q){
  float m = 0.; vec2 s = q/uDia.x*.42;
  for(int k = 0; k < 5; k++){ float K = float(k), an = K*1.27 + .4; vec2 r = mat2(cos(an), -sin(an), sin(an), cos(an))*s + K*7.3;
    r.y += (vn(r*.8 + K) - .5)*1.6; float row = floor(r.y), x = r.x*.8 + h1(row + K)*9., d = abs(fract(r.y) - .5);
    float on = step(.70, h2(vec2(floor(x), row + K*31.)))*smoothstep(.5, .25, abs(fract(x) - .5));
    m = max(m, on*smoothstep(.045, .012, d)*(.4 + .6*h1(row*3. + K))); }
  return m; }
void main(){
  vec2 s = gl_FragCoord.xy - .5*uRes, q = s/uPpi + uPan, g = s/min(uRes.x, uRes.y)*1.6;
  float f = fold(g), e = .01; vec2 gr = vec2(fold(g + vec2(e, 0)) - f, fold(g + vec2(0, e)) - f)/e*uFold;
  q += gr*.05*(uRes.y/uPpi);
  float px = 1./uPpi; vec3 col = vec3(0.);
  for(int i = 0; i < 3; i++) for(int j = 0; j < 3; j++) col += cloth(q + (vec2(i, j) - 1.)*px/3.);
  col /= 9.;
  col = mix(col, mix(uWeft, uWarp, .5)*1.2 + .06, fuzz(q)*.1*smoothstep(6., 14., uPpi*uDia.x));
  // below about 2 pixels a thread the threads would alias into moire, so fade to the cloth's average
  float r = 0.; for(int k = 0; k < uN; k++) r += up(float(k), 0.); r /= float(uN);
  float grain = vn(q*vec2(uSett.x*.22, 5.))*.5 + vn(q*vec2(5., uSett.y*.22))*.5;
  col = mix(mix(uWeft, uWarp, r)*.62*(.90 + .2*grain), col, smoothstep(1.3, 2.8, uPpi/max(uSett.x, uSett.y)));
  float sh = dot(normalize(vec3(-gr*.75, 1.)), normalize(vec3(-.5, .62, .78)))/.70;
  col *= mix(1., clamp(sh, .18, 1.45), min(uFold*1.6, 1.));
  o = vec4(pow(clamp(col, 0., 1.), vec3(1./2.2)), 1.); }`,c=e=>[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255)**2.2),l;async function u(){let e=document.createElement(`canvas`),t=e.getContext(`webgl2`,{antialias:!1});if(!t)return null;let n=await f(t);return e.addEventListener(`webglcontextlost`,()=>{l=null}),{board:e,draw:n}}async function d(e){let t=p(e),n=e.getContext(`2d`),r=await(l??=u().catch(()=>null));return(i,a)=>{if(!r||!l){t(i,a);return}let{board:o,draw:s}=r,{width:c,height:u}=e;o.width<c&&(o.width=c),o.height<u&&(o.height=u),s(i,a,c,u),n.drawImage(o,0,o.height-u,c,u,0,0,c,u)}}async function f(e){let n=e.getExtension(`KHR_parallel_shader_compile`),r=e.createProgram();for(let[t,n]of[[e.VERTEX_SHADER,o],[e.FRAGMENT_SHADER,s]]){let i=e.createShader(t);e.shaderSource(i,n),e.compileShader(i),e.attachShader(r,i)}for(e.linkProgram(r);n&&!e.isContextLost()&&!e.getProgramParameter(r,n.COMPLETION_STATUS_KHR);)await new Promise(e=>setTimeout(e,30));if(!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r));e.useProgram(r),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let i=e.getAttribLocation(r,`a`);e.enableVertexAttribArray(i),e.vertexAttribPointer(i,2,e.FLOAT,!1,0,0),e.bindTexture(e.TEXTURE_2D,e.createTexture());for(let t of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,t,e.NEAREST);e.pixelStorei(e.UNPACK_ALIGNMENT,1);let a={},l=(t,...n)=>e[`uniform${n.length}f`](a[t]??=e.getUniformLocation(r,t),...n),u=e.getUniformLocation(r,`uN`),d;return(n,r,i,a)=>{let{draft:o}=t[n.weave],s=o.length;d!==n.weave&&(e.texImage2D(e.TEXTURE_2D,0,e.R8,s,s,0,e.RED,e.UNSIGNED_BYTE,new Uint8Array(o.flat().map(e=>e*255))),e.uniform1i(u,s),d=n.weave),e.viewport(0,0,i,a),l(`uRes`,i,a),l(`uSett`,n.epi,n.ppi),l(`uDia`,1/(28*Math.sqrt(n.warpNe)),1/(28*Math.sqrt(n.weftNe))),l(`uPan`,...r.pan??[0,0]),l(`uPpi`,r.scale),l(`uFold`,r.fold??0),l(`uTime`,r.time??0),l(`uFell`,r.fell??1e6),l(`uShot`,r.shot??0),l(`uWarp`,...c(n.warpDye)),l(`uWeft`,...c(n.weftDye)),l(`uGap`,...c(r.gap??`#2a1210`)),e.drawArrays(e.TRIANGLES,0,3)}}function p(e){let n=e.getContext(`2d`);return(r,i)=>{let{draft:a}=t[r.weave],o=a.length,s=Math.max(3,i.scale/r.epi),c=Math.max(3,i.scale/r.ppi);n.fillStyle=i.gap??`#2a1210`,n.fillRect(0,0,e.width,e.height);for(let t=0;t*c<e.height;t++)for(let i=0;i*s<e.width;i++){let l=a[t%o][i%o],u=e.height-(t+1)*c;n.fillStyle=l?r.warpDye:r.weftDye,l?n.fillRect(i*s+s*.06,u,s*.88,c):n.fillRect(i*s,u+c*.06,s,c*.88)}}}var m={madder:{name:`Madder red`,cloth:[`#a5242f`,`#b0333a`]},indigo:{name:`Indigo`,cloth:[`#1f3763`,`#29457a`]},pomegranate:{name:`Pomegranate olive`,cloth:[`#7d7630`,`#8c8440`]},walnut:{name:`Walnut`,cloth:[`#6b4a33`,`#7a583f`]},undyed:{name:`Undyed`,cloth:[`#d8cfba`,`#e0d8c6`]}},h={e:{name:`Ends per inch`,min:40,max:200},p:{name:`Picks per inch`,min:30,max:150},w:{name:`Warp count (Ne)`,min:6,max:100},f:{name:`Weft count (Ne)`,min:6,max:100},b:{name:`Width (inches)`,min:36,max:126}},g={e:120,p:80,w:40,f:40,v:`plain`,b:63,d:`madder`,u:0},_=[{name:`Poplin`,use:`Shirts`,e:133,p:72,w:40,f:40,v:`plain`,d:`madder`},{name:`Sheeting`,use:`Bed linen`,e:60,p:60,w:20,f:20,v:`plain`,d:`undyed`},{name:`Lawn`,use:`Summer shirts`,e:92,p:88,w:60,f:60,v:`plain`,d:`indigo`},{name:`Drill`,use:`Workwear`,e:108,p:56,w:20,f:16,v:`twill31`,d:`pomegranate`},{name:`Denim`,use:`Jeans`,e:72,p:44,w:10,f:10,v:`twill31`,d:`indigo`,u:1},{name:`Twill`,use:`Trousers`,e:128,p:60,w:20,f:16,v:`twill31`,d:`walnut`},{name:`Sateen`,use:`Hotel bedding`,e:173,p:120,w:60,f:60,v:`satin5`,d:`undyed`},{name:`Canvas`,use:`Bags`,e:72,p:46,w:10,f:10,v:`basket22`,d:`madder`}];function v(e){let n=new URLSearchParams(e),r={...g};for(let[e,{min:t,max:i}]of Object.entries(h)){let a=parseFloat(n.get(e));Number.isFinite(a)&&(r[e]=Math.min(i,Math.max(t,Math.round(a))))}return Object.hasOwn(t,n.get(`v`)??``)&&(r.v=n.get(`v`)),Object.hasOwn(m,n.get(`d`)??``)&&(r.d=n.get(`d`)),n.get(`u`)===`1`&&(r.u=1),r}function y(e){let t=new URLSearchParams({e:e.e,p:e.p,w:e.w,f:e.f,v:e.v,b:e.b,d:e.d});return e.u&&t.set(`u`,1),`?${t}`}var b=e=>({weave:e.v,epi:e.e,ppi:e.p,warpNe:e.w,weftNe:e.f,width:e.b??g.b,warpCrimp:6,weftCrimp:4,warpDye:m[e.d].cloth[0],weftDye:e.u?`#b3ab99`:m[e.d].cloth[1]}),x=e=>`${e.e} × ${e.p} / ${e.w} × ${e.f}`,S=e=>`${t[e.v].name}, ${e.e} ends and ${e.p} picks per inch, warp ${e.w}s and weft ${e.f}s cotton, ${e.b} inches wide, ${m[e.d].name.toLowerCase()}${e.u&&e.d!==`undyed`?` warp with undyed weft`:``}`;export{x as a,y as c,a as d,i as f,v as i,d as l,h as n,b as o,_ as r,S as s,m as t,t as u};