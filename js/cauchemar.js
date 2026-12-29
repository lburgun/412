// 412 : les scènes du site.
(() => {
  'use strict';

  const L = window.LANGUES_412;
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rand = (a, b) => a + Math.random() * (b - a);

  const fige = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('fige', fige);
  root.classList.toggle('anime', !fige);

  const chant = $('ambient-audio');

  /* ---------- Pointeur ---------- */

  const souris = { x: innerWidth * 0.6, y: innerHeight * 0.4, vu: performance.now() };
  addEventListener('pointermove', (e) => {
    souris.x = e.clientX;
    souris.y = e.clientY;
    souris.vu = performance.now();
  }, { passive: true });

  /* ---------- Outils WebGL ---------- */

  const SOMMET = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  const COMMUN = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform vec2 uTorche;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer(vec2 a){return b2(.5*(.5*a))*.0625+b2(.5*a)*.25+b2(a);}
vec3 trame(vec3 c,vec2 p){float d=b2(.25*p)*.0625+b2(.5*p)*.25+b2(p);
  // Les tons sombres ont plus de nuances, pour un noir doux et sans gros points
  float k=max(c.r,max(c.g,c.b))>.17?13.:52.;
  return floor(clamp(c,0.,1.)*k+d*.76)/k;}
// Le noir du site, le même que --bg dans style.css
const vec3 FOND=vec3(.063,.055,.051);`;

  const FRAG_VISAGE = COMMUN + `
uniform sampler2D uImg;
uniform vec2 uOff; uniform float uOeil; uniform float uBas; uniform vec2 uRegard;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 lit(vec2 s){return texture2D(uImg,clamp(s/vec2(480.,360.),vec2(.002),vec2(.998))).rgb;}
// L'oeil dans le trou du casque : peau grise, cernes, paupière lourde.
vec3 regard(vec2 a,float o,vec2 g){
  a.y-=a.x*.07;
  float x=clamp(a.x/15.,-1.,1.), arc=1.-x*x;
  float haut=-arc*(-1.5+8.6*o)+.6, bas=arc*4.6+.6;
  float grain=fbm(a*.55+7.);
  vec3 peau=vec3(.50,.40,.35)*(.72+.5*grain);
  // Cerne violacé dessous, creux sombre au-dessus
  peau=mix(peau,vec3(.25,.12,.13),(1.-smoothstep(1.,8.,abs(a.y-bas-3.5)))*.75);
  peau*=mix(.38,1.,smoothstep(-15.,-6.,a.y));
  peau*=1.-.6*(1.-smoothstep(.0,1.3,abs(a.y-haut+2.8+arc*1.2)))*arc;
  peau*=1.-.35*(1.-smoothstep(.0,1.2,abs(a.y-bas-6.-arc*1.5)))*arc;
  float d=length(a/vec2(15.,9.));
  vec3 blanc=mix(vec3(.66,.61,.53),vec3(.46,.17,.14),smoothstep(.45,1.05,abs(x)));
  float veine=1.-smoothstep(.0,.07,abs(vn(vec2(a.x*.32,a.y*.75+3.))-.5));
  blanc=mix(blanc,vec3(.50,.08,.06),veine*smoothstep(.3,.8,abs(x))*.75);
  vec2 q=a-vec2(g.x*4.2,g.y*2.2-.6); float ir=length(q);
  vec3 iris=mix(vec3(.40,.45,.43),vec3(.17,.20,.20),vn(vec2(atan(q.y,q.x)*5.,ir*.7)));
  iris*=.65+.5*smoothstep(-3.,5.,q.y);
  blanc=mix(blanc,iris,1.-smoothstep(5.4,6.3,ir));
  blanc=mix(blanc,vec3(.05,.05,.05),(1.-smoothstep(.0,1.,abs(ir-5.7)))*.7);
  blanc=mix(blanc,vec3(.01),1.-smoothstep(1.7,2.5,ir));
  blanc*=.30+.70*smoothstep(.0,4.5,a.y-haut);
  blanc+=vec3(.62,.60,.55)*(1.-smoothstep(.7,1.3,length(q-vec2(-2.2,-2.))));
  float dans=smoothstep(-.4,.4,a.y-haut)*smoothstep(-.4,.4,bas-a.y)*step(abs(a.x),15.);
  vec3 c=mix(peau,blanc,dans);
  float large=step(abs(a.x),15.);
  c=mix(c,vec3(.07,.03,.03),(1.-smoothstep(.3,1.3,abs(a.y-haut)))*large*.9);
  c=mix(c,vec3(.48,.17,.14),(1.-smoothstep(.2,1.,abs(a.y-bas)))*large*.7);
  // L'ombre du casque ronge les bords
  return c*(1.-smoothstep(9.,20.5,length(a*vec2(1.,1.12)+vec2(0.,-1.5))));
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 s=p-uOff;
  vec3 c=lit(s);
  float l=lum(c), lm=l, somme=l, mur=0.; vec3 cm=c;
  // Le personnage a été filmé devant un mur blanc. La moyenne de 3x3 pixels
  // sépare le mur (plus de .89) du reste ; au bord, on garde la couleur la plus
  // sombre du voisinage pour ne pas laisser de contour clair.
  {
    for(int i=0;i<9;i++){
      if(i==4) continue;
      vec3 v=lit(s+vec2(mod(float(i),3.)-1.,floor(float(i)/3.)-1.)); float lv=lum(v);
      somme+=lv; if(lv<lm){lm=lv;cm=v;}
    }
    float loin=l;
    for(int i=0;i<8;i++){
      float an=float(i)*.7854; vec3 v=lit(s+vec2(cos(an),sin(an))*2.6); float lv=lum(v);
      loin=max(loin,lv); if(lv<lm){lm=lv;cm=v;}
    }
    float bord=smoothstep(.885,.915,loin);
    c=mix(c,cm*.86,bord);
    // Hors de la silhouette, les taches claires du mur ne comptent pas.
    float dx=abs(s.x-239.);
    float hors=1.-smoothstep(74.,82.,s.y)*(1.-smoothstep(0.,6.,dx-mix(94.,105.+(s.y-245.)*.75,step(240.,s.y))));
    float seuil=mix(.893,.80,hors);
    mur=max(smoothstep(seuil-.019,seuil,somme/9.)*mix(1.,smoothstep(.64,.74,l),hors),1.-smoothstep(0.,8.,min(s.x,480.-s.x)));
    mur=max(mur,smoothstep(318.,357.,s.y));
    // Dernières miettes claires au bord de la capuche
    mur=max(mur,smoothstep(.70,.78,l)*smoothstep(50.,60.,dx)*(1.-smoothstep(236.,246.,s.y)));
    mur=max(mur,step(70.,dx)*step(222.,s.y)*step(s.y,247.));
  }
  vec3 perso=pow(c,vec3(1.75))*vec3(1.,.83,.66)*.92;
  float corps=length((s-vec2(238.,165.))/vec2(270.,235.));
  float torche=length(p-uTorche)/175.;
  float tremble=.95+.05*vn(vec2(uT*7.,2.));
  float L=(1.-smoothstep(.25,1.05,corps))*.66+(1.-smoothstep(.0,1.,torche))*.55*(1.-smoothstep(.7,1.25,corps));
  L*=tremble*mix(1.,.62,smoothstep(225.,310.,s.y));

  {
    float trou=1.-smoothstep(.34,.50,l);
    vec2 a=s-vec2(207.,183.);
    trou*=step(length(a),24.);
    perso=mix(perso,regard(a,uOeil,uRegard),trou);
  }
  // Une pièce sombre, éclairée partout pareil : pas de halo autour du corps
  float piece=1.-smoothstep(.1,.85,length(p/vec2(uRes.x,uBas)-vec2(.5,.42)));
  vec3 fond=FOND*(1.+piece*(.35+.9*fbm(p*.012+3.)));
  c=mix(fond,perso*L,(1.-mur)*smoothstep(.0,.22,L));
  // La brume du large, posée entre le casque et le commandement
  float banc=smoothstep(uBas*.66,uBas*1.02,p.y)*(1.-smoothstep(uBas*1.02,uRes.y,p.y));
  float brume=fbm(vec2(p.x*.011-uT*.045,p.y*.030)+fbm(vec2(p.x*.02+uT*.03,p.y*.04))*1.3);
  c=mix(c,vec3(.235,.220,.205),banc*smoothstep(.28,.80,brume)*.85);
  c=mix(c,FOND,smoothstep(uBas*1.1,uRes.y-2.,p.y));
  c+=(h21(p+floor(uT*12.))-.5)*.014;
  gl_FragColor=vec4(trame(c,p),1.);
}`;

  // Hauteur rangée sur 16 bits dans une texture : le relief n'est calculé qu'une
  // fois par pixel, au lieu d'une fois par voisin.
  const RANGE = `
vec2 range16(float v){v=clamp(v,0.,.9999)*255.;return vec2(floor(v)/255.,fract(v));}
float lit16(vec4 t){return t.r+t.g/255.;}`;
  // Du noir, et un oeil qu'on distingue à peine.
  const TW = 318, TH = 203;
  const FRAG_MUR_RELIEF = COMMUN + RANGE + `
uniform vec4 uYeux[14]; uniform vec4 uEtat[14];
float relief(vec2 p){
  vec2 q=p*.0135;
  vec2 w=vec2(fbm(q+vec2(0.,uT*.025)),fbm(q+vec2(5.2,1.3)));
  float n=fbm(q+w*2.6);
  float plis=1.-abs(2.*fbm(q*1.7+w*1.8+3.)-1.);
  float h=n*.75+plis*plis*.55;
  h+=.07*sin(uT*1.5+n*8.+p.x*.012);
  for(int i=0;i<14;i++){
    vec4 y=uYeux[i]; float d=length((p-y.xy)/vec2(1.25,1.))/y.z;
    h+=exp(-d*d*.42)*.42*(1.-uEtat[i].z*1.9);
  }
  return h;
}
void main(){
  float h=relief(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y));
  gl_FragColor=vec4(range16((h+.5)/3.5),0.,1.);
}`;
  const FRAG_MUR = COMMUN + RANGE + `
uniform sampler2D uRelief;
uniform sampler2D uSang; uniform vec4 uYeux[14]; uniform vec4 uEtat[14];
uniform float uEch; uniform vec2 uDeborde;
float lr(vec2 i){return lit16(texture2D(uRelief,(i+.5)/uRes));}
// Le relief est calculé en petit, puis lissé ici.
float relief(vec2 q){
  vec2 s=vec2(q.x,uRes.y-q.y)-.5,i=floor(s),f=s-i;
  return mix(mix(lr(i),lr(i+vec2(1.,0.)),f.x),mix(lr(i+vec2(0.,1.)),lr(i+vec2(1.,1.)),f.x),f.y)*3.5-.5;
}
// Un oeil : u centré (rayon 1), e = regard, crevé, pupille. Peint par-dessus la chair.
float fil(vec2 q,float l){q+=(vec2(vn(q*1.3),vn(q*1.3+7.))-.5)*1.5;return 1.-smoothstep(l*.3,l,abs(vn(q)-.5));}
vec3 oeil(vec3 chair,vec2 u,vec4 e,float o,float k,vec3 ld,float L,float fin){
  float a0=(h21(vec2(k,1.7))-.5)*.5, m=h21(vec2(k,3.1))>.5?1.:-1.;
  mat2 rot=mat2(cos(a0),-sin(a0),sin(a0),cos(a0));
  u=rot*u; u.x*=m; vec2 g=rot*e.xy; g.x*=m; ld.xy=rot*ld.xy; ld.x*=m;
  float x=u.x/1.36, a=max(0.,1.-x*x), coin=1.-smoothstep(.86,1.02,abs(x));
  float ond=(vn(vec2(x*3.+k,k))-.5)*.17*a;
  float bas=.56*pow(a,.68)*(.8+.2*o)+.07*x+ond;
  float haut=mix(bas,-.84*pow(a,.60)*(1.-.16*x)+.07*x+ond,o);
  float eh=haut-u.y, eb=u.y-bas;
  float lum=L*1.05+.10;
  // Paupières gonflées, violacées, avec leurs plis
  float bosse=1.-smoothstep(.75,1.45,length(u*vec2(.86,1.02)));
  vec3 peau=mix(vec3(.46,.15,.13),vec3(.25,.06,.11),smoothstep(.3,.7,fbm(u*2.6+k)));
  peau=mix(peau,vec3(.30,.02,.05),fil(u*vec2(3.,4.)+k*5.,.07)*.6);
  float ombrage=.55+.6*max(dot(normalize(vec3(u*.75,.9)),ld),0.);
  vec3 c=mix(chair,peau*ombrage*lum,bosse*.8);
  c*=1.-.6*coin*(1.-smoothstep(.0,.07,abs(eh-.24-.10*(1.-o))))*a;
  c*=1.-.45*coin*(1.-smoothstep(.0,.08,abs(eb-.27)))*a;
  // Le globe
  const float R=1.42;
  vec3 P=vec3(u/R,0.); P.z=sqrt(max(0.,1.-dot(P.xy,P.xy)));
  vec3 G=normalize(vec3(g*.50,1.)), T1=normalize(cross(vec3(0.,1.,0.),G)), T2=cross(G,T1);
  vec2 q=vec2(dot(P,T1),dot(P,T2))*R; float ir=length(q)/.43; vec2 di=q/max(length(q),.001);
  float bord=smoothstep(.35,1.25,abs(u.x)+.25*abs(u.y));
  vec3 b=mix(vec3(.74,.68,.55),vec3(.60,.20,.16),bord);
  // Le blanc est irrité tout autour de l'iris
  b=mix(b,vec3(.62,.24,.19),(1.-smoothstep(1.,1.75,ir))*.45);
  b=mix(b,vec3(.70,.56,.30),smoothstep(.45,.75,fbm(u*2.3+k*3.))*.5);
  float veines=max(fil(vec2(u.x*2.3,u.y*4.6)+k*11.,.075),fil(vec2(u.x*5.,u.y*9.)+k*17.,.09)*.65);
  b=mix(b,vec3(.50,.035,.03),veines*smoothstep(.95,1.9,ir)*(.45+.5*bord));
  // Certains ont un vaisseau éclaté
  float hemo=step(.55,h21(vec2(k,9.3)))*smoothstep(.40,.66,fbm(u*1.7+k*7.)+.10*(vn(u*13.)-.5))*smoothstep(.95,1.3,ir);
  b=mix(b,vec3(.36,.012,.015),hemo*.88);
  // L'iris : des fibres, une collerette, un cerne flou
  float sorte=h21(vec2(k,5.9)), pu=e.w;
  vec3 i1=sorte<.4?vec3(.27,.29,.27):sorte<.75?vec3(.25,.17,.08):vec3(.47,.47,.42);
  float fib=vn(di*15.+ir*1.2+k)*.6+vn(di*34.+ir*2.5)*.4;
  vec3 iris=i1*(.35+1.25*fib);
  iris=mix(iris,vec3(.30,.19,.08)*(.5+fib),(1.-smoothstep(.04,.26,ir-pu-.05))*.65);
  iris*=1.-.75*smoothstep(.68,1.,ir);
  iris*=.65+.7*smoothstep(.6,-.7,dot(di,normalize(ld.xy+.001))*ir);
  float flou=fin*2.+.03;
  iris=mix(vec3(.004),iris,smoothstep(pu-flou,pu+flou,ir+.05*(vn(di*4.+k)-.5)));
  // Voile laiteux d'un oeil mort
  if(sorte>.75) iris=mix(iris,vec3(.50,.52,.50),.42*(1.-smoothstep(.3,1.,ir)));
  b=mix(iris,b,smoothstep(.93-flou,1.05+flou,ir));
  vec3 N=normalize(P+vec3(P.xy-G.xy,0.)*.7*(1.-smoothstep(.8,1.15,ir)));
  b*=.20+.95*max(dot(P,ld)*.8+.2,0.);
  // L'ombre de la paupière et le creux des coins
  b*=mix(.16,1.,smoothstep(.0,.36,-eh))*mix(.5,1.,smoothstep(.0,.14,-eb))*mix(.45,1.,coin);
  b*=lum*1.25;
  // Humide : un reflet net, un autre plus large, et le bord des larmes
  vec3 lr1=normalize(ld+vec3(-.42,-.50,0.));
  float r1=max(dot(reflect(-lr1,N),vec3(0.,0.,1.)),0.);
  float r2=max(dot(reflect(-normalize(vec3(-.45,-.62,.75)),N),vec3(0.,0.,1.)),0.);
  float mouille=.6+.4*vn(u*14.+k);
  b+=vec3(1.,.95,.88)*(pow(r1,170.)*1.5+pow(r1,22.)*.13*mouille)*(L+.05)+vec3(.55,.60,.62)*pow(r2,240.)*.55*(.25+L);
  b+=vec3(.9,.65,.58)*(1.-smoothstep(.0,.045,abs(eb+.045)))*(.25+.75*vn(vec2(x*9.,k)))*L*.5;
  // La chair rose du coin de l'oeil
  float car=.85*(1.-smoothstep(.02,.34,length((u-vec2(-1.16,-.05))*vec2(.8,1.2))));
  b=mix(b,vec3(.42,.10,.09)*(.6+.8*vn(u*11.+k))*lum+vec3(.8,.5,.45)*pow(r1,12.)*L*.3,car);
  // Le bord des paupières, à vif
  float bh=1.-smoothstep(.05,.09,eh), bb=1.-smoothstep(.07,.12,eb);
  float f2=fin*1.5;
  vec3 vif=mix(vec3(.50,.17,.14),vec3(.24,.03,.04),vn(vec2(x*8.+k,2.)))*lum;
  c=mix(c,vif+vec3(1.,.7,.62)*pow(vn(vec2(x*13.,k*3.)),3.)*L*.5,max(bh*step(0.,eh)*step(eh,.2),bb*step(0.,eb))*coin);
  // Des cils rares et collés
  float cx=x/(1.+.55*max(eh,0.))*12.+k, id=floor(cx), hz=h21(vec2(id,k)), lg=(.07+.15*hz)*(.4+.6*a);
  float cil=(1.-smoothstep(.0,.10+fin*4.,abs(fract(cx)-.5+.25*(hz-.5))-.14*(1.-eh/lg)))*step(.62,hz)*step(.0,eh)*(1.-smoothstep(lg*.8,lg,eh));
  c=mix(c,vec3(.018,.010,.010),cil*coin*.85);
  float dans=smoothstep(-f2,f2,-eh)*smoothstep(-f2,f2,-eb)*step(abs(x),1.)*smoothstep(.01,.06,o);
  c=mix(c,b,dans);
  return c;
}

void main(){
  vec2 p=gl_FragCoord.xy/uEch; p.y=uRes.y-p.y;
  // Le mur n'a pas de bord droit : la chair s'étire en racines dans les sections voisines
  float cote=step(uRes.y*.5,p.y), de=mix(uDeborde.x,uDeborde.y,cote), y0=mix(p.y,uRes.y-p.y,cote);
  float rx=p.x+(vn(vec2(p.x*.03,y0*.05+cote*9.))-.5)*16.;
  float rac=pow(vn(vec2(rx*.085,cote*31.+2.)),2.2)*.75+pow(vn(vec2(rx*.021,cote*17.+5.)),2.)*.6;
  float dedans=y0-de*(1.45-1.5*rac);
  if(dedans<0.){gl_FragColor=vec4(0.);return;}
  float h=relief(p),hx=(relief(p+vec2(1.,0.))-h)*1.6,hy=(relief(p+vec2(0.,1.))-h)*1.6;
  vec3 n=normalize(vec3(-hx*9.,-hy*9.,1.));
  vec2 vq=p*.02; vq+=vec2(vn(vq*1.4),vn(vq*1.4+9.))*1.6;
  float veine=1.-smoothstep(.0,.055,abs(vn(vq)*.55+vn(vq*2.1)*.3+vn(vq*4.3)*.15-.5));
  vec3 c=mix(vec3(.17,.015,.02),vec3(.60,.19,.15),smoothstep(.45,1.15,h));
  c=mix(c,vec3(.78,.50,.35),smoothstep(1.02,1.42,h)*.75);
  c=mix(c,vec3(.24,.05,.13),veine*(.55+.25*sin(uT*3.1)));
  vec2 dt=uTorche-p; float dl=length(dt);
  vec3 ld=normalize(vec3(dt,75.));
  float dif=max(dot(n,ld),0.);
  float spec=pow(max(dot(reflect(-ld,n),vec3(0,0,1)),0.),26.);
  float tremble=.92+.08*vn(vec2(uT*8.,5.));
  float L=(1.-smoothstep(15.,215.,dl))*tremble;
  c=c*(dif*1.12*L+.045+.13*dif)+vec3(1.,.72,.6)*spec*L*.85;
  // Seul l'oeil le plus proche est dessiné
  vec4 y=vec4(0.,0.,1.,0.),e=vec4(0.); float d=9.,k=0.;
  for(int i=0;i<14;i++){
    vec4 a=uYeux[i]; float m=length((p-a.xy)/vec2(1.3,1.))/a.z;
    if(m<d){d=m;y=a;e=uEtat[i];k=float(i);}
  }
  if(d<1.5){
    vec2 q=p-y.xy; float r=y.z;
    if(e.z>.5){
      float decoupe=d+.22*vn(vec2(atan(q.y,q.x)*3.+k,k*3.));
      float t=1.-smoothstep(.75,1.18,decoupe);
      vec3 plaie=mix(vec3(.38,.03,.03),vec3(.02,0.,0.),smoothstep(.95,.35,decoupe));
      plaie+=vec3(.6,.25,.2)*step(.80,vn(q*.5+k))*.6;
      c=mix(c,plaie*(L*1.1+.10),t);
    } else {
      c=oeil(c,q/r,e,y.w,k*.37+1.,ld,L,1./(r*uEch));
    }
  }
  float sang=texture2D(uSang,p/uRes).r;
  vec2 ex=vec2(1.5/uRes.x,0.),ey=vec2(0.,1.5/uRes.y);
  vec2 gs=vec2(texture2D(uSang,p/uRes+ex).r-texture2D(uSang,p/uRes-ex).r,texture2D(uSang,p/uRes+ey).r-texture2D(uSang,p/uRes-ey).r);
  float caillot=fbm(p*.11);
  vec3 rouge=mix(vec3(.11,0.,.004),vec3(.47,.015,.01),caillot*.75+.3*dif);
  rouge+=vec3(.75,.34,.28)*smoothstep(.12,.6,gs.x+gs.y)*.7;
  c=mix(c,rouge*(L*1.15+.09)+vec3(1.,.5,.42)*spec*L,smoothstep(.25,.45,sang)*.94);
  // Les racines s'arrondissent et s'assombrissent vers leur bord
  c*=mix(.25,1.,smoothstep(0.,de*.55,dedans));
  c+=(h21(p+floor(uT*12.))-.5)*.016;
  float al=smoothstep(0.,1.2,dedans);
  gl_FragColor=vec4(floor(clamp(max(c,FOND*.55),0.,1.)*56.+bayer(gl_FragCoord.xy)*.9)/56.*al,al);
}`;

  // La table : l'image du jeu, éclairée à la bougie, et les bols qui se vident.
  const FRAG_TABLE = COMMUN + `
uniform sampler2D uTable,uVide; uniform vec2 uOff; uniform vec4 uMange; uniform float uFlamme;
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 s=p-uOff, uv=(floor(s)+.5)/vec2(${TW}.,${TH}.);
  vec3 c=vec3(0.);
  if(s.x>=0.&&s.y>=0.&&s.x<${TW}.&&s.y<${TH}.){
    float m=0.;
    if(s.y<67.) m=s.x<159.?(s.y<44.?uMange.x:uMange.y):(s.y<44.?uMange.z:uMange.w);
    c=mix(texture2D(uTable,uv).rgb,texture2D(uVide,uv).rgb,step(bayer(p)+.02,m));
  }
  float bougie=1.-smoothstep(10.,135.,length((p-uTorche)*vec2(1.,1.15)));
  bougie*=(.90+.10*vn(vec2(uT*7.,3.)))*uFlamme;
  c*=mix(vec3(.56,.52,.55)*(.2+.8*uFlamme),vec3(1.38,1.12,.86),bougie);
  float fin=min(uRes.y,uOff.y+${TH}.);
  c*=1.-smoothstep(fin-38.,fin-3.,p.y);
  float piece=1.-smoothstep(.1,.85,length(p/uRes-vec2(.5,.42)));
  vec3 fond=FOND*(1.+piece*smoothstep(0.,uRes.y*.3,p.y)*(.35+.9*fbm(p*.02+3.)));
  gl_FragColor=vec4(trame(max(c,mix(fond,FOND,smoothstep(uRes.y*.8,uRes.y,p.y))),p),1.);
}`;

  // Les programmes sont compilés en arrière-plan, l'un après l'autre : la page
  // n'attend jamais la carte graphique. pret() dit quand on peut dessiner.
  const file = [];
  const creeGL = (canvas, frags, alpha = false) => {
    const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha });
    if (!gl) return null;
    const para = gl.getExtension('KHR_parallel_shader_compile');
    const passes = [];
    let etat = 0;
    const ombre = (type, src) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const g = {
      gl,
      lance() {
        etat = 1;
        for (const frag of frags) {
          const prog = gl.createProgram();
          const f = ombre(gl.FRAGMENT_SHADER, frag);
          gl.attachShader(prog, ombre(gl.VERTEX_SHADER, SOMMET));
          gl.attachShader(prog, f);
          gl.bindAttribLocation(prog, 0, 'a');
          gl.linkProgram(prog);
          passes.push({ prog, f, u: {} });
        }
      },
      pret() {
        if (etat !== 1) return etat === 2;
        if (para && !passes.every((q) => gl.getProgramParameter(q.prog, para.COMPLETION_STATUS_KHR))) return false;
        for (const { prog, f, u } of passes) {
          if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.error('412', gl.getShaderInfoLog(f), gl.getProgramInfoLog(prog));
            etat = 3;
            return false;
          }
          const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
          for (let i = 0; i < n; i++) {
            const nomU = gl.getActiveUniform(prog, i).name;
            u[nomU.replace('[0]', '')] = gl.getUniformLocation(prog, nomU);
          }
        }
        etat = 2;
        return true;
      },
      enCours: () => etat === 1,
      passe(i, w, h, vers = null) {
        gl.useProgram(passes[i].prog);
        gl.bindFramebuffer(gl.FRAMEBUFFER, vers);
        gl.viewport(0, 0, w, h);
        gl.uniform2f(passes[i].u.uRes, w, h);
        return passes[i].u;
      },
      texture(unite, filtre) {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unite);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtre);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre);
        const envoie = (source) => {
          gl.activeTexture(gl.TEXTURE0 + unite);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        };
        envoie.objet = t;
        return envoie;
      },
      // Texture dans laquelle on dessine, redimensionnée au besoin.
      tampon(unite) {
        const t = g.texture(unite, gl.NEAREST).objet;
        const cadre = gl.createFramebuffer();
        let W = 0, H = 0;
        return (w, h) => {
          if (w !== W || h !== H) {
            W = w; H = h;
            gl.activeTexture(gl.TEXTURE0 + unite);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
          }
          return cadre;
        };
      },
    };
    file.push(g);
    return g;
  };

  /* ---------- Sang : des gouttes qui coulent dans un petit canvas ---------- */

  const creeSang = (w, h) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighten';
    let gouttes = [];
    let vide = true;
    return {
      canvas, c,
      change: true,
      touche() { this.change = true; vide = false; },
      goutte(x, y, vie = rand(40, 190), l = rand(1.5, 4)) {
        if (gouttes.length < 160) gouttes.push({ x, y, l, vie, depart: vie, v: rand(0.3, 1.1), pause: 0 });
      },
      avance() {
        if (!gouttes.length) return;
        this.touche();
        gouttes = gouttes.filter((g) => {
          if (g.pause > 0) { g.pause--; return true; }
          if (Math.random() < 0.012) g.pause = rand(10, 60);
          g.x += rand(-0.22, 0.22);
          g.y += g.v;
          g.vie -= g.v;
          // La coulée s'affine, la goutte reste ronde au bout.
          const l = Math.max(0.6, g.l * (0.45 + 0.55 * Math.min(1, g.vie / g.depart)) * 0.5);
          c.fillStyle = 'rgb(215,0,0)';
          c.fillRect(g.x - l, g.y - 1, l * 2, g.v + 2);
          c.fillStyle = 'rgb(255,0,0)';
          c.beginPath();
          c.arc(g.x, g.y + 1, l + 0.5, 0, 6.283);
          c.fill();
          return g.vie > 0 && g.y < h;
        });
      },
      flaque(x, y, r) {
        this.touche();
        c.fillStyle = 'rgb(235,0,0)';
        for (let i = 0; i < 46; i++) {
          const a = rand(0, 6.283);
          const d = Math.pow(Math.random(), 1.7) * r * 3.6;
          const t = Math.max(1, rand(0.5, 1) * r * 0.42 * (1 - d / (r * 4)));
          for (let k = 0; k < 4; k++) {
            const dd = d * (1 - k * 0.09);
            c.beginPath();
            c.arc(x + Math.cos(a) * dd, y + Math.sin(a) * dd, Math.max(0.7, t * (1 - k * 0.22)), 0, 6.283);
            c.fill();
          }
        }
        for (let i = 0; i < 9; i++) this.goutte(x + rand(-r, r) * 1.1, y + rand(0, r), rand(30, 150));
      },
      efface() {
        gouttes = [];
        if (vide) return;
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#000';
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'lighten';
        vide = true;
        this.change = true;
      },
    };
  };

  /* ---------- Boucle : seules les scènes visibles sont dessinées ---------- */

  // Dessin à chaque image de l'écran, simulation à 30 pas par seconde.
  let pas30 = 1;
  const vers = (a) => 1 - Math.pow(1 - a, pas30);
  const scenes = [];
  const ajoute = (el, dessine) => {
    const s = { el, dessine, visible: false };
    scenes.push(s);
    new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }).observe(el);
  };

  // Taille interne du canvas pour qu'un pixel dessiné = px pixels de l'écran.
  const ajuste = (canvas, px) => {
    const d = Math.min(devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.ceil(canvas.clientWidth * d / px));
    const h = Math.max(1, Math.ceil(canvas.clientHeight * d / px));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    return false;
  };
  const versCanvas = (canvas, x, y) => {
    const r = canvas.getBoundingClientRect();
    return [(x - r.left) * canvas.width / r.width, (y - r.top) * canvas.height / r.height];
  };
  const progression = (section) => {
    const r = section.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };
  const regardVers = (x, y, cx, cy, portee) => {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / portee);
    return [dx / d * f, dy / d * f];
  };

  /* ---------- 1. Le casque ---------- */

  let chargeImages;
  const images = new Promise((oui, non) => {
    chargeImages = () => {
      const e = document.createElement('script');
      e.src = 'js/images.js';
      e.onload = () => oui(window.IMAGES_412);
      e.onerror = non;
      document.head.append(e);
    };
  });
  images.catch(() => {});
  const decode = (src) => {
    const b = atob(src.slice(src.indexOf(',') + 1));
    const o = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
    return createImageBitmap(new Blob([o], { type: 'image/webp' }));
  };
  // Seules les images proches de la position courante restent en mémoire.
  const scenePortrait = (canvas) => {
    const g = creeGL(canvas, [FRAG_VISAGE]);
    if (!g) return null;
    const image = g.texture(0, g.gl.NEAREST);
    let derniere = null;
    return {
      pret: g.pret,
      dessine(img, t, off, o) {
        const { gl } = g;
        if (img !== derniere) { image(img); derniere = img; }
        const u = g.passe(0, canvas.width, canvas.height);
        gl.uniform1i(u.uImg, 0);
        gl.uniform1f(u.uT, t);
        gl.uniform2f(u.uOff, off[0], off[1]);
        gl.uniform2f(u.uTorche, o.torche[0], o.torche[1]);
        gl.uniform2f(u.uRegard, o.regard[0], o.regard[1]);
        gl.uniform1f(u.uOeil, o.oeil || 0);
        gl.uniform1f(u.uBas, o.bas);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };

  const taillePixel = (canvas, hauteur) => {
    const d = Math.min(devicePixelRatio || 1, 3);
    return Math.max(1, Math.round(Math.min(hauteur, canvas.clientWidth * 1.15) * d / 360));
  };

  // Chaque scène ouvre son contexte graphique à son tour, une fois la page affichée.
  const etapes = [];
  if (window.WebGLRenderingContext) root.classList.add('webgl');

  etapes.push(() => {
  const heroCanvas = $('hero-canvas');
  const hero = scenePortrait(heroCanvas);
  root.classList.toggle('webgl', !!hero);
  if (hero) {
    let image = null;
    images.then((im) => decode(im.casque)).then((b) => { image = b; }).catch(() => {});
    let oeil = 0.55;
    let montre = false;
    ajoute(heroCanvas, (t) => {
      if (!hero.pret()) return;
      const haut = $('accueil').clientHeight;
      ajuste(heroCanvas, taillePixel(heroCanvas, haut));
      if (!image) return;
      const large = heroCanvas.clientWidth > haut * 1.1;
      const W = heroCanvas.width, H = heroCanvas.height * haut / heroCanvas.clientHeight;
      const off = [
        Math.round(W * (large ? 0.66 : 0.5) - 240),
        Math.round(large ? 0 : H * 0.10),
      ];
      const m = versCanvas(heroCanvas, souris.x, souris.y);
      // Un oeil fatigué dans le trou. Quand on ne bouge plus, il s'ouvre en grand.
      const repos = performance.now() - souris.vu;
      const cligne = !fige && (t % 5.3) < 0.16;
      const cible = cligne ? 0 : repos > 3500 ? 1 : 0.55;
      oeil += (cible - oeil) * vers(cligne ? 0.6 : cible === 1 ? 0.03 : 0.2);
      hero.dessine(image, t, off, {
        oeil, torche: m, bas: H,
        regard: regardVers(m[0], m[1], off[0] + 207, off[1] + 183, 130),
      });
      if (!montre) { montre = true; root.classList.add('hero-pret'); }
    });
  }

  });

  /* ---------- 2. Le commandement ---------- */

  if (!fige) {
    const verset = $('verset');
    ajoute($('loi'), () => {
      const b = $('loi').getBoundingClientRect();
      verset.style.opacity = String(1 - smooth(0.2, 0.7, Math.abs(b.top + b.height / 2 - innerHeight / 2) / innerHeight));
    });
  }

  /* ---------- 3. Le mur de chair ---------- */

  etapes.push(() => {
  const murCanvas = $('mur-canvas');
  const mur = creeGL(murCanvas, [FRAG_MUR_RELIEF, FRAG_MUR], true);
  if (mur) {
    const sangTex = mur.texture(0, mur.gl.LINEAR);
    const reliefTex = mur.tampon(1);
    let reliefPret = false;
    const torche = [0, 0];
    let lent = 1, dernierMur = 0, moyenne = 16;
    let sang, yeux = [];
    // W x H : grille du relief et du sang ; l'image finale est ech fois plus fine.
    let W = 0, H = 0, ech = 2, haut = 0, bas = 0;
    const surMur = (x, y) => versCanvas(murCanvas, x, y).map((v) => v / ech);

    const seme = () => {
      sang = creeSang(W, H);
      yeux = [];
      const milieu = H - haut - bas, base = Math.min(W, milieu);
      for (let i = 0; i < 14; i++) {
        let y;
        for (let k = 0; k < 80; k++) {
          y = { x: rand(0.07, 0.93) * W, y: haut + rand(0.14, 0.88) * milieu, r: base * (i < 3 ? rand(0.095, 0.125) : rand(0.036, 0.075)), o: 0, pu: 0.4, sx: 0, sy: 0, saute: 0, creve: 0, gx: 0, gy: 0, peur: 0 };
          const vivant = y;
          if (yeux.every((z) => Math.hypot(z.x - vivant.x, z.y - vivant.y) > (z.r + vivant.r) * 1.7)) break;
        }
        yeux.push(y);
      }
    };

    const creve = (oeil) => {
      oeil.creve = 1;
      sang.flaque(oeil.x, oeil.y, oeil.r);
      yeux.forEach((y) => { if (!y.creve) y.peur = rand(20, 70); });
      // L'oeil repousse ailleurs qu'en face de toi, plus tard.
      setTimeout(() => { oeil.creve = 0; oeil.o = 0; oeil.peur = 60; }, rand(9000, 16000));
    };

    murCanvas.addEventListener('click', (e) => {
      const [x, y] = surMur(e.clientX, e.clientY);
      const touche = yeux
        .filter((o) => !o.creve && Math.hypot((x - o.x) / 1.3, y - o.y) < Math.max(o.r * 1.25, W * 0.02))
        .sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y))[0];
      if (touche) creve(touche);
    });
    murCanvas.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const o = yeux.find((y) => !y.creve);
      if (o) creve(o);
    });

    const yeuxU = new Float32Array(56), etatU = new Float32Array(56);
    ajoute(murCanvas, (t, n) => {
      if (!mur.pret()) return;
      const d = Math.min(devicePixelRatio || 1, 3);
      // Machine lente : des pixels plus gros plutôt qu'une image saccadée.
      const ecart = t * 1000 - dernierMur;
      dernierMur = t * 1000;
      if (ecart < 150) moyenne += (ecart - moyenne) * 0.08;
      if (moyenne > 38 && lent < 1.8 && !yeux.some((y) => y.creve)) { lent += 0.4; moyenne = 16; }
      const px = Math.max(2, Math.round(lent * Math.sqrt(murCanvas.clientWidth * murCanvas.clientHeight * d * d / 150000)));
      const w = Math.ceil(murCanvas.clientWidth * d / px), h = Math.ceil(murCanvas.clientHeight * d / px);
      const fin = lent > 1 ? 1 : 2;
      if (w !== W || h !== H || fin !== ech) {
        W = w; H = h; ech = fin;
        murCanvas.width = W * ech;
        murCanvas.height = H * ech;
        const r = murCanvas.getBoundingClientRect(), s = $('jeu').getBoundingClientRect();
        haut = (s.top - r.top) * H / r.height;
        bas = (r.bottom - s.bottom) * H / r.height;
        seme();
        reliefPret = false;
      }
      // Sans souris (ou immobile), la torche erre toute seule.
      let cible = surMur(souris.x, souris.y);
      if (performance.now() - souris.vu > 4000) {
        cible = [W * (0.5 + 0.33 * Math.sin(t * 0.31)), H * (0.5 + 0.22 * Math.sin(t * 0.47 + 1))];
      }
      torche[0] += (cible[0] - torche[0]) * vers(0.13);
      torche[1] += (cible[1] - torche[1]) * vers(0.13);
      yeux.forEach((y, i) => {
        const dist = Math.hypot(torche[0] - y.x, torche[1] - y.y);
        const cligne = !fige && (t * 0.7 + i * 1.91) % 4.3 < 0.12;
        const curieux = Math.sin(t * 0.23 + i * 2.4) > 0.72;
        if (n && y.peur > 0) y.peur--;
        const ouv = cligne || y.peur > 0 ? 0 : dist < Math.min(W, H) * 0.42 || curieux ? 1 : 0;
        y.o += (ouv - y.o) * vers(ouv ? 0.07 : 0.3);
        const g = regardVers(torche[0], torche[1], y.x, y.y, 70);
        y.gx += (g[0] - y.gx) * vers(0.2);
        y.gy += (g[1] - y.gy) * vers(0.2);
        // Le regard tremble par petits sauts, la pupille se serre à la lumière.
        if (t > y.saute && !fige) { y.saute = t + rand(0.25, 1.7); y.sx = rand(-0.09, 0.09); y.sy = rand(-0.06, 0.06); }
        y.pu += ((dist < y.r * 4 ? 0.2 : 0.46) - y.pu) * vers(0.05);
        yeuxU.set([y.x, y.y, y.r, y.o < 0.04 ? 0 : y.o], i * 4);
        etatU.set([y.gx + y.sx, y.gy + y.sy, y.creve, y.pu], i * 4);
      });
      if (n) {
        sang.avance();
        for (const y of yeux) if (y.creve && Math.random() < 0.006) sang.goutte(y.x + rand(-y.r, y.r) * 0.6, y.y + y.r * 0.5, rand(40, 200));
      }
      const { gl } = mur;
      if (sang.change) { sangTex(sang.canvas); sang.change = false; }
      const temps = fige ? 3 : t;
      if (n || !reliefPret) {
        reliefPret = true;
        const v = mur.passe(0, W, H, reliefTex(W, H));
        gl.uniform1f(v.uT, temps);
        gl.uniform4fv(v.uYeux, yeuxU);
        gl.uniform4fv(v.uEtat, etatU);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const u = mur.passe(1, W * ech, H * ech);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uEch, ech);
      gl.uniform2f(u.uDeborde, haut, bas);
      murCanvas.classList.add('pret');
      gl.uniform1i(u.uSang, 0);
      gl.uniform1i(u.uRelief, 1);
      gl.uniform1f(u.uT, temps);
      gl.uniform2f(u.uTorche, torche[0], torche[1]);
      gl.uniform4fv(u.uYeux, yeuxU);
      gl.uniform4fv(u.uEtat, etatU);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  }

  });

  /* ---------- 4. La table ---------- */

  etapes.push(() => {
  const toile = $('table-canvas');
  const g = creeGL(toile, [FRAG_TABLE]);
  if (!g) { $('table-secours').hidden = false; return; }
  const plein = g.texture(0, g.gl.NEAREST), vide = g.texture(1, g.gl.NEAREST);
  let prete = false;
  images.then((im) => Promise.all([decode(im.table), decode(im.vide)])).then(([a, b]) => { plein(a); vide(b); prete = true; }).catch(() => {});
  // Les bols pleins : ils se vident dès que la lumière les quitte.
  const bols = [[122, 32], [119, 55], [193, 33], [200, 54]].map(([x, y]) => ({ x, y }));
  const remplit = () => { for (const b of bols) Object.assign(b, { vu: 0, loin: 0, mange: 0 }); };
  remplit();
  const bougie = [159, 40];
  let avant = 0, flamme = 1, fini = 0;
  ajoute(toile, (t) => {
    if (!prete || !g.pret()) return;
    const dt = Math.min(0.1, t - avant);
    // Quand on revient plus tard, la table est de nouveau servie.
    if (t - avant > 4) { remplit(); fini = 0; }
    avant = t;
    const d = Math.min(devicePixelRatio || 1, 3);
    const l = toile.clientWidth, h = toile.clientHeight, large = l > h * 1.1;
    ajuste(toile, Math.max(1, Math.floor(Math.min(h * d / TH, l * d * (large ? 0.56 : 1) / 182))));
    const W = toile.width, H = toile.height;
    const nav = Math.ceil(72 * H / h);
    const off = [Math.round(W * (large ? 0.68 : 0.5)) - 159, Math.max(nav, large ? H - TH : 0)];
    let cible = versCanvas(toile, souris.x, souris.y);
    // Sans souris, la bougie se promène toute seule.
    if (performance.now() - souris.vu > 4000) {
      cible = [off[0] + 159 + 58 * Math.sin(t * 0.43), off[1] + 88 - 62 * Math.cos(t * 0.29)];
    }
    if (fige) cible = [off[0] + 159, off[1] + 45];
    bougie[0] += (cible[0] - bougie[0]) * vers(0.16);
    bougie[1] += (cible[1] - bougie[1]) * vers(0.16);
    if (!fige) {
      for (const b of bols) {
        const e = Math.hypot(bougie[0] - off[0] - b.x, bougie[1] - off[1] - b.y);
        if (e < 46) { b.vu += dt; b.loin = 0; } else if (e > 66 && b.vu > 0.25) b.loin += dt;
        if (b.loin > 0.5) b.mange = Math.min(1, b.mange + dt / 0.9);
      }
      // Quand il n'y a plus rien à manger, la bougie s'étouffe un instant.
      if (bols.every((b) => b.mange === 1)) fini += dt;
      flamme += ((fini > 1.6 && fini < 3.8 ? 0.02 : 1) - flamme) * vers(0.12);
    }
    const { gl } = g;
    const u = g.passe(0, W, H);
    gl.uniform1i(u.uTable, 0);
    gl.uniform1i(u.uVide, 1);
    gl.uniform1f(u.uT, t);
    gl.uniform2f(u.uOff, off[0], off[1]);
    gl.uniform2f(u.uTorche, bougie[0], bougie[1]);
    gl.uniform4f(u.uMange, ...bols.map((b) => b.mange));
    gl.uniform1f(u.uFlamme, flamme);
    toile.classList.add('pret');
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
  });

  /* ---------- 5. Les cierges, entre la table et le bas de page ---------- */

  etapes.push(() => {
    const toile = $('cierges');
    const c = toile.getContext('2d');
    const b2 = (x, y) => { const v = Math.floor(x) / 2 + Math.floor(y) ** 2 * 0.75; return v - Math.floor(v); };
    const bayer = (x, y) => b2(x / 4, y / 4) / 16 + b2(x / 2, y / 2) / 4 + b2(x, y);
    const CIRE = [[22, 17, 15], [44, 32, 26], [78, 56, 42], [120, 88, 62], [166, 126, 88], [208, 170, 122], [236, 208, 162]];
    let fond = null, cierges = [];
    const prepare = () => {
      const W = toile.width, H = toile.height, sol = Math.round(H * 0.74);
      cierges = [];
      // Des petits groupes, comme devant un autel
      const groupes = Math.max(2, Math.round(W / 130));
      for (let g = 0; g < groupes; g++) {
        const cx = (g + 0.5 + rand(-0.22, 0.22)) * W / groupes, n = Math.round(rand(2, 5));
        for (let i = 0; i < n; i++) {
          cierges.push({ x: Math.round(cx + (i - (n - 1) / 2) * rand(9, 12)), l: Math.round(rand(2.6, 4.4)), h: Math.round(rand(6, sol * 0.52)), g: rand(0, 99), penche: 0 });
        }
      }
      const im = c.createImageData(W, H);
      const met = (x, y, [r, v, b], a = 255) => {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const i = (y * W + x) * 4;
        im.data[i] = r; im.data[i + 1] = v; im.data[i + 2] = b; im.data[i + 3] = a;
      };
      const lueur = (x, y) => cierges.reduce((s, k) => s + Math.exp(-(((x - k.x) / 17) ** 2) - ((y - (sol - k.h - 4)) / 15) ** 2), 0);
      const ton = (v, x, y) => CIRE[Math.floor(clamp(v, 0, 0.999) * (CIRE.length - 1) + bayer(x, y) * 0.95)];
      for (let x = 0; x < W; x++) {
        // La cire a coulé partout : un rebord irrégulier, puis des coulures vers le bas de page
        let pres = 0;
        for (const k of cierges) pres = Math.max(pres, Math.exp(-(((x - k.x) / (k.l * 2.6)) ** 2)));
        const onde = Math.sin(x * 0.13) + Math.sin(x * 0.047 + 2) + Math.sin(x * 0.31 + 1) * 0.5;
        const haut = Math.round(sol - 1 - pres * 3 - (onde + 2.5) * 0.35);
        const file = Math.max(0, Math.sin(x * 0.62) + Math.sin(x * 0.23 + 1.4) - 0.7) * (0.25 + pres);
        const bas = Math.round(sol + 3 + pres * 3 + file * H * 0.13);
        for (let y = 0; y < H; y++) {
          const e = lueur(x, y);
          if (y >= haut && y <= bas) met(x, y, ton(0.1 + e * 0.36 * (1 - (y - haut) / (bas - haut + 6)) + (y === haut ? 0.16 : 0), x, y));
          else if (y < haut && bayer(x, y) < e * 0.55) met(x, y, [150, 84, 36], 34);
        }
      }
      for (const k of cierges) {
        const tete = sol - k.h;
        for (let dx = -k.l - 1; dx <= k.l + 1; dx++) {
          const u = dx / k.l, coule = Math.abs(dx) > k.l ? rand(0.1, 0.45) * k.h : 0;
          const creux = Math.abs(u) < 0.5 ? 1 : 0;
          for (let y = tete + creux; y < sol + 1; y++) {
            if (coule && (y < tete + 1 || y > tete + coule)) continue;
            const v = 0.94 - (y - tete) / Math.max(18, k.h) * 0.62 - Math.max(0, u + 0.15) * 0.34 - (Math.abs(u) > 0.9 ? 0.1 : 0);
            met(k.x + dx, y, ton(v, k.x + dx, y));
          }
        }
        met(k.x, tete, [20, 12, 10]);
        met(k.x, tete - 1, [20, 12, 10]);
      }
      fond = document.createElement('canvas');
      fond.width = W;
      fond.height = H;
      fond.getContext('2d').putImageData(im, 0, 0);
      return sol;
    };
    let sol = 0, peint = false;
    ajoute(toile, (t, n) => {
      if (!n && peint) return;
      const d = Math.min(devicePixelRatio || 1, 3);
      if (ajuste(toile, Math.max(2, Math.round(3 * d))) || !fond) { sol = prepare(); peint = false; }
      if (fige && peint) return;
      peint = true;
      const m = versCanvas(toile, souris.x, souris.y);
      c.clearRect(0, 0, toile.width, toile.height);
      c.drawImage(fond, 0, 0);
      for (const k of cierges) {
        const y = sol - k.h - 1, dx = k.x - m[0], dy = y - m[1];
        // La flamme se couche quand la souris passe à côté
        const souffle = fige ? 0 : Math.sign(dx || 1) * 5 * Math.exp(-(dx * dx + dy * dy) / 260);
        k.penche += (souffle + Math.sin(t * 2.1 + k.g) * 0.7 - k.penche) * 0.25;
        const haute = 7 + Math.sin(t * 9 + k.g) * 0.7 + Math.sin(t * 5.3 + k.g * 2) * 0.8 - Math.abs(souffle) * 0.6;
        for (let i = 0; i < haute; i++) {
          const f = i / haute, l = f < 0.35 ? 1 + f * 2.2 : (1 - f) * 2.7;
          const x = Math.round(k.x + k.penche * f * f), r = Math.max(0, Math.round(l - 0.35));
          c.fillStyle = f > 0.72 ? '#a8501a' : '#e09a3c';
          c.fillRect(x - r, y - i, r * 2 + 1, 1);
          if (f < 0.66 && i > 0) { c.fillStyle = '#ffe9b4'; c.fillRect(x - Math.max(0, r - 1), y - i, Math.max(0, r - 1) * 2 + 1, 1); }
        }
      }
    });
  });

  // Le mur est le plus long à préparer : il passe en dernier pour ne bloquer personne.
  etapes.push(etapes.splice(1, 1)[0]);

  /* ---------- Onglet abandonné ---------- */

  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden ? L.t('reviens') : L.t('titre');
  });

  /* ---------- Mise en route ---------- */

  let dernierPas = 0, reste = 0, hauteur = 1, mesuree = -1e9;
  if (chant) chant.preservesPitch = false;
  const boucle = (ms) => {
    requestAnimationFrame(boucle);
    const dt = ms - dernierPas;
    // 60 à 72 images par seconde suffisent, même sur un écran à 144 Hz.
    if (dt < 12) return;
    dernierPas = ms;
    pas30 = Math.min(3, dt / 33.3);
    reste += dt;
    const n = reste >= 32;
    if (n) reste = reste > 66 ? 0 : reste - 33.3;
    for (const s of scenes) if (s.visible) s.dessine(fige ? 3 : ms / 1000, n);
    if (!n) return;
    // Un seul programme graphique se prépare à la fois.
    if (file.length) {
      if (file[0].pret() || !file[0].enCours()) file.shift();
    } else if (etapes.length) {
      etapes.shift()();
      if (file.length) file[0].lance();
    }
    if (!chant || chant.paused) return;
    // Plus on descend, plus le chant ralentit.
    if (ms - mesuree > 1000) { mesuree = ms; hauteur = Math.max(1, root.scrollHeight - innerHeight); }
    const fond = clamp(scrollY / hauteur);
    const vitesse = 1 - 0.25 * fond;
    if (Math.abs(chant.playbackRate - vitesse) > 0.02) chant.playbackRate = vitesse;
  };
  // On laisse d'abord la page s'afficher, puis on prépare le reste.
  requestAnimationFrame(() => setTimeout(() => {
    requestAnimationFrame(boucle);
    chargeImages();
  }));
})();
