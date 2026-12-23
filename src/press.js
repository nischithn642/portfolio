// The opening picture: a tunnel of ink rings printed in three colours that never quite line up.
// It redraws thirty times a second, and only while it can be seen.
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;uniform vec2 R,F;uniform float T,G,S,E;uniform vec3 C[4];
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float tone(vec2 q,float k){vec2 d=(q-F)/S;float r=length(d),a=atan(d.y,d.x);
 float w=n(vec2(cos(a),sin(a))*2.2+T*.12+k)*1.1+n(d*3.+k*3.)*.35;
 float ring=.5+.5*sin(r*11.-T*1.5+w*4.+k*1.7);float shard=step(.55,n(vec2(a*3.2+k*5.,floor(r*4.-T*.5))));
 float v=mix(ring,ring*shard+.12,.45)*smoothstep(1.75,.35,r)*smoothstep(.08,.3,r);
 for(int i=0;i<4;i++){float t=T-C[i].z;if(t>0.&&t<1.6){float e=distance(q,C[i].xy)/S-t*1.5;v+=exp(-e*e*70.)*(1.-t/1.6);}}
 return v;}
float ink(vec2 q,float k,float ang,float g){float c=cos(ang),s=sin(ang);mat2 m=mat2(c,-s,s,c);vec2 u=m*q/g,i=floor(u)+.5;vec2 b=(i*g)*m;float v=tone(b,k);return smoothstep(.0,1.6/g,sqrt(clamp(v,0.,1.))*.68-length(u-i));}
void main(){vec2 q=gl_FragCoord.xy;float g=max(9.,S/44.);
 float row=floor(q.y/(S*.07)+floor(T*9.)),cut=step(1.-G*.45,h(vec2(row,floor(T*9.))));q.x+=cut*(h(vec2(row,2.))-.5)*S*.5*G;
 float o=S*(.012+.05*G);vec3 c=vec3(.047,.04,.11);
 c=mix(c,vec3(.98,.2,.48),ink(q+vec2(o,-o*.4),0.,.26,g)*.92);
 float cy=ink(q-vec2(o,-o*.4),1.3,1.31,g);c=mix(c,vec3(.1,.8,.9),cy*.8);
 float ye=ink(q,2.9,.78,g*1.5);c=mix(c,vec3(1.,.82,.16),ye*smoothstep(.95,.35,length((q-F)/S)));
 c=mix(vec3(.047,.04,.11),c,smoothstep(1.9,.75,length((q-F)/S)));c=mix(vec3(.047,.04,.11),c,smoothstep(E-S*.12,E+S*.5,gl_FragCoord.x));gl_FragColor=vec4(c,1.);}`;
export function press(canvas, focus, still) {
  const g = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' }); if (!g) return null;
  const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(pr, o); } g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) { console.warn(g.getProgramInfoLog(pr)); return null; }
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); const loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['R', 'F', 'T', 'G', 'S', 'E', 'C'].map((k) => [k, g.getUniformLocation(pr, k)])), hits = new Float32Array(12).fill(-9); let t = 4, kick = 0, next = 6.5, f, dpr = 1, timer = 0, h = 0, lx = 0, ly = 0, z = 0;
  const draw = () => { g.uniform2f(U.R, canvas.width, canvas.height); g.uniform2f(U.F, (f.x + lx) * dpr, canvas.height - (f.y + ly) * dpr); g.uniform1f(U.S, f.s * dpr * (1 + z * 1.6)); g.uniform1f(U.E, (f.edge - z * f.w * 1.4) * dpr); g.uniform1f(U.T, t); g.uniform1f(U.G, kick); g.uniform3fv(U.C, hits); g.drawArrays(g.TRIANGLES, 0, 3); };
  const fit = () => { f = focus(); dpr = Math.min(innerWidth < 768 ? 1.25 : 1.5, devicePixelRatio || 1); canvas.width = f.w * dpr; canvas.height = f.h * dpr; g.viewport(0, 0, canvas.width, canvas.height); draw(); }; fit(); new ResizeObserver(fit).observe(canvas.parentElement);
  let last = 0; const tick = (now) => { timer = requestAnimationFrame(tick); const dt = (now - last) / 1000; if (dt < 0.03) return; last = now; const d = Math.min(dt, 0.1); t += d; kick = Math.max(0, kick - d * 2); if (t > next) { kick = 0.75; next = t + 5 + Math.random() * 4; } draw(); };
  if (!still) new IntersectionObserver(([e]) => { cancelAnimationFrame(timer); if (e.isIntersecting) timer = requestAnimationFrame(tick); }).observe(canvas);
  return { zoom: (p) => { z = p; if (p < 1) draw(); }, hit: (x, y) => { if (still) return; hits.set([x * dpr, canvas.height - y * dpr, t], h * 3); h = (h + 1) % 4; kick = 1; }, look: (x, y) => { lx = x * f.s * 0.07; ly = y * f.s * 0.07; } };
}
