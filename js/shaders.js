// Programmes d'image de Dernier Refuge, bâtis sur le moteur commun (dossier moteur/) : tout reste en lumière réelle, la conversion vers l'écran se fait à la fin.
import {COMMUN,OMBRES,MIROIR,CREUX,src} from '../moteur/nuanceurs.js';export {src};
// lumières du jeu : tir (uEcl), feu ou néon proche (uFeu), lampe torche (uLampe : direction, force) ; brume de la carte
const JEU=`uniform vec4 uEcl,uFeu,uLampe;uniform vec3 uFeuC;uniform float uDens,uEnvM;uniform samplerCube uEnv;
vec3 envL(vec3 d,float ro){return textureLod(uEnv,d,ro*uEnvM).rgb;}
vec3 voileT(vec3 V){float s=max(dot(V,uSol),0.),h=max(dot(normalize(V.xz+1e-5),normalize(uSol.xz)),0.);return uBrA+uBrS*(.46*pow(s,5.)+.24*h*h*h+.35*pow(s,40.));}
vec3 voile(vec3 c,vec3 V,float d,float y){float f=1.-exp(-d*uDens*mix(1.25,.7,clamp(y*.06,0.,1.)));return mix(c,voileT(V),f);}
vec3 lampes(vec3 p,vec3 N,vec3 V,float d){vec3 l=uEcl.xyz-p;float q=dot(l,l);vec3 r=vec3(1.,.62,.28)*uEcl.w*(.25+.75*max(dot(N,l)*inversesqrt(q),0.))/(1.+q*.22);
 l=uFeu.xyz-p;q=dot(l,l);r+=uFeuC*uFeu.w*max(dot(N,l)*inversesqrt(q),0.)/(1.+q);
 // faisceau de la torche : cœur vif, bord franc mais fondu, et un peu de lumière perdue autour
 float c=dot(V,uLampe.xyz),b=smoothstep(.885,.945,c)*(.62+.38*smoothstep(.93,.998,c))+.07*smoothstep(.72,.90,c);r+=vec3(.95,.97,1.)*uLampe.w*b*(.15+.85*max(-dot(N,V),0.))/(1.7+d*d*.013);return r;}
`;
export const VILLE_V=`layout(location=0)in uvec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;layout(location=4)in vec2 aLM;layout(location=5)in vec4 aC;layout(location=6)in vec4 aK;
uniform mat4 uVP;uniform vec3 uMin,uEch,uDec;out vec3 vP;out vec3 vN;out vec4 vT;out vec2 vUV,vLM;out vec4 vC;out vec4 vK;flat out int vL;
void main(){vP=uMin+vec3(aP.xyz)*uEch+uDec;vL=int(aP.w);vN=aN.xyz;vT=aT;vUV=aUV/2048.;vLM=aLM;vC=aC;vK=vec4(aK.rgb*3.,aK.a);gl_Position=uVP*vec4(vP,1.);}`;
// pièce mobile entière (hélicoptère) : tourne autour de son pivot puis se déplace
export const MOBILE_V=VILLE_V.replace('out vec3 vP;','uniform mat3 uMo;uniform vec3 uPiv;out vec3 vP;').replace(/vP=uMin[^;]*;/,'vP=uMo*(uMin+vec3(aP.xyz)*uEch-uPiv)+uPiv+uDec;').replace('vN=aN.xyz;vT=aT;','vN=uMo*aN.xyz;vT=vec4(uMo*aT.xyz,aT.w);');
// voiture ou tonneau détruit : pivote, tôle froissée ; uBr = brûlé, braises, graine, hauteur (0 pour un tonneau)
export const OBJET_V=VILLE_V.replace('out vec3 vP;','uniform mat3 uMo;uniform vec3 uPiv;uniform vec4 uBr;out vec3 vP;').replace(/vP=uMin[^;]*;/,'vP=uMin+vec3(aP.xyz)*uEch;{vec3 q=vP-uPiv,w=sin(vP.zxy*vec3(4.7,5.3,3.9)+uBr.z)+.6*sin(vP.yzx*vec3(9.1,8.3,10.7)+uBr.z*2.);float t=uBr.w>0.?smoothstep(.55,1.,q.y/uBr.w):0.;q+=w*(uBr.w>0.?vec3(.035,.022,.035)*(1.+t):vec3(.03));q.y-=t*(.10+.07*w.y)*min(uBr.w,2.);vP=uMo*q+uPiv+uDec;}').replace('vN=aN.xyz;vT=aT;','vN=uMo*aN.xyz;vT=vec4(uMo*aT.xyz,aT.w);');
// feuillage : carte découpée qui ondule au vent ; la lumière traverse un peu les aiguilles
export const FEUIL_V=VILLE_V.replace('uniform vec3 uMin','uniform float uTemps;uniform vec3 uMin').replace('+uDec;vL=','+uDec;{float w=sin(uTemps*1.15+vP.x*.42+vP.z*.31)+.45*sin(uTemps*2.9+vP.x*1.7-vP.z*1.3);vP.xz+=vec2(w,w*.6)*.055*aLM.x;if(aLM.y>0.){float f=uTemps*5.4-aLM.x*8.2,a=.34*aLM.x;vP+=aN.xyz*(sin(f)+.32*sin(f*1.73+vP.y*1.6))*a;vP.y+=.05*aLM.x*sin(f*.6);}}vL=').replace('vN=aN.xyz;','vN=aN.xyz;if(aLM.y>0.)vN+=aT.xyz*.95*cos(uTemps*5.4-aLM.x*8.2)*smoothstep(0.,.25,aLM.x);');
export const FEUIL_F=COMMUN+OMBRES+JEU+`in vec3 vP;in vec3 vN;in vec2 vUV,vLM;in vec4 vC;in vec4 vK;flat in int vL;uniform sampler2DArray uAlb;uniform float uMaxL,uNeige;out vec4 s;
void main(){vec2 g=fwidth(vUV)*float(textureSize(uAlb,0).x);float n=max(0.,log2(max(g.x,g.y)));vec4 t=texture(uAlb,vec3(vUV,13.));float a=t.a*(1.+n*.32);
#ifdef LISSE
 a=clamp((a-.5)/max(fwidth(a),.02)+.5,0.,1.);if(a<.02)discard;
#else
 if(a<.5)discard;a=1.;
#endif
 vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,N=normalize(vN),alb=t.rgb*vK.rgb,am=ombreClaire(vC.rgb*vC.rgb*uMaxL*uFond);
#ifdef VIF
 float so=ombreL(vP,uSol,gl_FragCoord.xy,vC.a);
#else
 float so=vC.a;
#endif
 vec3 c=alb*(am+uSolC*so*(.22+.62*max(dot(N,uSol),0.))+lampes(vP,N,V,d))+alb*mix(vec3(1.12,1.08,.55)*.9,vec3(.42,.44,.42),uNeige)*uSolC*so*pow(max(dot(V,uSol),0.),4.);s=vec4(plie(voile(c,V,d,vP.y)),a);}`;
export const FEUILN_F=`in vec2 vUV;uniform sampler2DArray uAlb;void main(){if(texture(uAlb,vec3(vUV,13.)).a<.5)discard;}`;
// options : BAS (téléphones modestes), CALQUE (marquages posés), OBJ (épave), VIF (ombres nettes du soleil), RELIEF et PAS (joints creusés)
export const VILLE_F=COMMUN+OMBRES+JEU+`
#ifdef RELIEF
${CREUX}
#endif
in vec3 vP;in vec3 vN;in vec4 vT;in vec2 vUV,vLM;in vec4 vC;in vec4 vK;flat in int vL;
uniform sampler2DArray uAlb,uNor;uniform sampler2D uLum,uBruit;uniform float uMaxL,uMouil,uPropre,uCielF,uCreux[16];out vec4 s;float lisse_(vec3 a){return clamp(dot(a,vec3(1.6)),0.,1.);}
#ifdef CALQUE
uniform sampler2D uCalq;
#else
${MIROIR}
#ifndef OBJ
uniform float uNature,uNeige;
#else
uniform vec4 uBr;
#endif
#endif
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN);float L=float(vL),h=.6;
#ifdef CALQUE
 vec4 t=texture(uCalq,vUV);if(t.a<.02)discard;vec3 alb=t.rgb*t.rgb;vec3 N=Ng;float ro=mix(.75,.35,step(t.g*3.,t.r));
#else
 vec2 uv=vUV;
#ifndef OBJ
 bool so_=uNeige>.5&&vL==3&&vK.a>.5;if(so_)uv=vP.xz*vec2(.25,-.25);
#endif
 vec2 dx=dFdx(uv),dy=dFdy(uv);vec3 Bt=cross(Ng,vT.xyz)*sign(vT.w);
#ifdef RELIEF
 {float am=uCreux[vL]*smoothstep(float(RELIEF),float(RELIEF)*.45,d);if(am>0.&&vK.a<.5)uv=creuse(uNor,L,uv,dx,dy,vec3(dot(V,vT.xyz),-dot(V,Bt),dot(V,Ng)),am,d,float(RELIEF),h);}
#endif
 vec3 alb=textureGrad(uAlb,vec3(uv,L),dx,dy).rgb;vec4 nr=textureGrad(uNor,vec3(uv,L),dx,dy);float ro=nr.z;
#ifdef RELIEF
 h=nr.a;
#endif
#ifndef OBJ
 vec2 sv=vP.xz*.25,sx=dFdx(sv),sy=dFdy(sv);float ne=0.;
 if(uNature>.5&&vL==3&&vK.a>.5){vec4 b0=texture(uBruit,vP.xz*.11);float k=smoothstep(.30,.70,vLM.x+(b0.g-.5)*.9+(uNeige>.5?0.:alb.g-.08)*1.5),r=smoothstep(.35,.62,vLM.y+(b0.b-.5)*.55);if(k>.01){alb=mix(alb,textureGrad(uAlb,vec3(uv,9.),dx,dy).rgb,k);nr=mix(nr,textureGrad(uNor,vec3(uv,9.),dx,dy),k);}if(r>.01){vec2 w=Ng.y>.72?uv*1.3:vec2(vP.x+vP.z,vP.y)*.17,gx=dFdx(w),gy=dFdy(w);alb=mix(alb,textureGrad(uAlb,vec3(w,8.),gx,gy).rgb*(uNeige>.5?.95:.6),r);nr=mix(nr,textureGrad(uNor,vec3(w,8.),gx,gy),r);}ro=nr.z;ne=uNeige*(1.-r)*(1.-.45*k);
  // traces de roues : deux sillons parallèles, deux passages, crampons marqués de près
  if(so_&&vUV.x<.8&&d<60.){float la=vUV.x*4.,lo=vUV.y*4.,t=0.,c=0.;for(int i=0;i<2;i++){float q=la-(i==0?.86:1.12)+(texture(uBruit,vec2(lo*.012+float(i)*.37,.2+float(i)*.31)).g-.5)*1.5,b=smoothstep(.17,.13,abs(q));t=max(t,b);c+=b*(.5+.5*sin(lo*52.+abs(q)*30.))*smoothstep(16.,5.,d);}float ef=smoothstep(.30,.62,b0.r+.15)*(1.-r);t*=ef;alb*=1.-t*(.20+.13*c);nr.xy+=(vec2(.0,.13)*(c-.5)*t+(t-.5*ef)*0.);h-=t*.25;}
 }
#endif
 float mx=max(alb.r,max(alb.g,alb.b)),mi=min(alb.r,min(alb.g,alb.b)),sat=(mx-mi)/(mx+.001);float ro_=(vL==7||vL==10)?smoothstep(.25,.6,sat):0.;if(uPropre>0.&&(vL==7||vL==10)){float g=smoothstep(.56,.70,texture(uBruit,vec2(vP.x+vP.z*.7,vP.y*.8+vP.z*.3)*.075).g*.75+texture(uBruit,vec2(vP.x+vP.z,vP.y)*.31).b*.30+.10*step(vP.y,.35))*clamp(2.-uPropre,0.,1.),e=(vL==7?.94:max(ro_,smoothstep(.10,.30,sat)))*(1.-g)*min(uPropre,1.);alb=mix(alb,vL==7?vec3(.185)*(.94+.14*lisse_(alb)):vec3(.25)*(.8+.5*lisse_(alb)),e);ro=mix(ro,.52,e);nr.xy=mix(nr.xy,vec2(.5),e*(vL==7?.8:.25));ro_*=1.-e;}
 alb*=mix(vK.rgb,vec3(1.),ro_*step(.12,vK.r+vK.g));
 if(vL==8)
#ifdef OBJ
  alb*=.60;
#else
  alb*=uNeige>.5?.95:.60;
#endif
#ifndef OBJ
#ifndef MOBILE
 // la neige se pose sur tout ce qui regarde le ciel, sauf à l'abri (peu de lumière du ciel) ; plus épaisse dans les creux
 if(uNeige>.5&&ne<.01&&vL!=9){vec3 li=vK.a>.5?vC.rgb:texture(uLum,vLM).rgb;vec4 b0=texture(uBruit,vP.xz*.31+vP.y*.17);float a=smoothstep(.10,.26,dot(li*li,vec3(.33))*uMaxL)*(vK.a>.5?1.-vLM.x:1.),q=Ng.y+(vL==8?.10:0.)+(b0.g-.5)*.62+(b0.b-.5)*.30+(.5-lisse_(alb*1.6))*.10+(vL==8?dot(nr.xy-.5,vT.xz)*.35:0.);ne=smoothstep(.60,.76,q)*a*step(.12,Ng.y);if(ne>.01){vec3 z=textureGrad(uAlb,vec3(sv,3.),sx,sy).rgb;vec4 zn=textureGrad(uNor,vec3(sv,3.),sx,sy);alb=mix(alb,z,ne);nr.xy=mix(nr.xy,zn.xy,ne);ro=mix(ro,zn.z,ne);h=mix(h,.6,ne);}}
#endif
#endif
 vec2 n2=(nr.xy*2.-1.)*(vL==0?.62:1.15);
#ifdef RELIEF
 // grain fin de près : la matière reste nette même le nez dessus
 float pr=smoothstep(4.5,1.,d);if(pr>.01){vec2 u=vUV*3.7;float l=max(0.,log2(length(vec2(length(dx),length(dy)))*3.7*256.));vec2 e=vec2(.006,0.);float a0=textureLod(uBruit,u,l).a,ax=textureLod(uBruit,u+e,l).a,ay=textureLod(uBruit,u+e.yx,l).a;n2+=vec2(a0-ax,a0-ay)*.9*pr*(1.-.7*float(vL==12));alb*=1.+(a0-.5)*.30*pr;}
#endif
 vec3 N=normalize(vT.xyz*n2.x+Bt*n2.y+Ng*sqrt(max(.05,1.-dot(n2,n2))));
#endif
 vec4 lm=vK.a>.5?vC:texture(uLum,vLM);vec3 am=lm.rgb*lm.rgb*uMaxL;float mare=0.;
#ifdef CALQUE
 vec4 b1=vec4(.5);
#else
 vec4 b1=texture(uBruit,vP.xz*.045+vP.y*.021),b2=texture(uBruit,vec2(vP.x+vP.z,vP.y)*.017);
#ifdef OBJ
 alb*=.62+.55*b1.r+.25*b2.g;
#else
 alb*=mix(.62+.55*b1.r+.25*b2.g,.90+.16*b1.r+.05*b2.g,ne);
#endif

#ifdef OBJ
 vec4 b3=texture(uBruit,vec2(vP.x+vP.z,vP.y)*.55+uBr.z);if(vL==12&&b3.g<.62)discard;alb=mix(alb,mix(vec3(.012,.011,.010),vec3(.075,.045,.028),smoothstep(.45,.75,b3.r)),uBr.x*(.90+.1*b1.g));ro=mix(ro,.9,uBr.x);
#endif
 if(vL<2&&Ng.y>.9){float m=b1.g*.62+texture(uBruit,vP.xz*.013+.37).b*.55+uMouil*.035;mare=smoothstep(.61,.69,m+(nr.x+nr.y-1.)*.08+(.6-h)*.04)*(vL==0?1.:.55);if(uMouil>0.)mare=max(mare,uMouil*(.30+.35*smoothstep(.35,.6,m)));alb*=mix(1.,.42,smoothstep(.50,.66,m)*(vL==0?1.:.6));ro=mix(mix(ro,.55,smoothstep(.45,.62,m)),.045,mare);N=normalize(mix(N,Ng,mare*.96));}
 else if(Ng.y<.5)alb*=mix(.62,1.,smoothstep(0.,1.6,vP.y+b1.b*1.2-.5));
#endif
 // les creux reçoivent moins de ciel ; la lumière vient surtout d'en haut
 am*=max(.25,1.+.95*dot(N-Ng,vec3(-.38,.80,-.12)))*uFond*(.70+.30*smoothstep(0.,.6,h));am=ombreClaire(am);
 float nl=max(dot(N,uSol),0.),ns=dot(Ng,uSol),so=lm.a;
#ifdef VIF
 // là où le calcul d'avance dit « jamais de soleil » (montagne au loin, fente entre mur et plafond), on le croit
 so=ns>0.?ombreL(vP,Ng,gl_FragCoord.xy,lm.a)*smoothstep(0.,.05,ns)*smoothstep(0.,.15,lm.a):0.;
#endif
 vec3 F0=vec3(.04),S=uSolC*so,c=alb*(am+S*nl+lampes(vP,N,V,d));
 vec3 R=reflect(V,N);float nv=max(dot(N,-V),.02),la=dot(am,vec3(.33));
#ifndef BAS
 {vec3 e=envL(R,ro);float ci=smoothstep(.02,.42,R.y+(b1.r-.5)*.12);vec3 bat=am*.45+voileT(R)*.08;c+=mix(bat,e,ci*smoothstep(.02,.22,la))*refletAmb(F0,ro,nv)*(1.-mare)*(vL<2&&Ng.y>.9?.6:1.);}
#endif
#ifndef CALQUE
 if(mare>.02){vec3 Q=normalize(vec3(R.x,max(R.y,.015),R.z)+vec3(b2.r-.5,0.,b2.b-.5)*.05+uMouil*(1.-mare)*vec3(nr.x-.5,0.,nr.y-.5)*.22+uMouil*.03*vec3(sin(uTemps*9.+vP.x*7.+b1.a*20.),0.,cos(uTemps*8.+vP.z*7.+b1.b*20.)));
#ifdef BAS
  vec4 m=vec4(mix(am*.28+voileT(Q)*.10,envL(Q,.25)*.55,smoothstep(.30,.75,Q.y)),1.);
#else
  vec4 m=d<45.?miroir(vP,Q,grain(gl_FragCoord.xy)):vec4(0.);
#endif
  vec3 e=mix(am*.5,mix(voileT(Q),envL(Q,.2)*uCielF,smoothstep(.0,.45,Q.y)),clamp(la/(lum(uBrA)*1.2+.001),0.,1.)); // rien touché : c'est le ciel, s'il est visible d'ici ; sorti de l'image : sans doute un mur
  e=mix(e,am*.45+voileT(Q)*.12,(m.a>0.?1.:m.r)*.8);if(m.a<=0.)m.rgb=vec3(0.);
  float f=.03+.97*pow(1.-max(dot(Ng,-V),0.),4.);c=mix(c,mix(e,min(m.rgb,vec3(12.)),m.a)*vec3(.90,.93,.96),f*mare*.86);}
#endif
 if(so>.01)c+=S*nl*min(eclat(N,V,uSol,max(ro,.10),F0),vec3(12.));
#ifndef CALQUE
#ifndef OBJ
#ifndef BAS
 // cristaux : quelques grains orientés au hasard renvoient le soleil
 if(ne>.4&&so>.05&&d<16.){vec2 q=vP.xz*(d<5.?150.:70.),ce=floor(q);vec3 r=fract(sin(vec3(dot(ce,vec2(127.1,311.7)),dot(ce,vec2(269.5,183.3)),dot(ce,vec2(419.2,371.9))))*43758.5453);vec3 g=normalize(Ng+(r-.5)*1.5);float e=pow(max(dot(g,normalize(uSol-V)),0.),220.)*step(length(fract(q)-.5),.42);c+=S*e*2.6*(ne-.4)*smoothstep(16.,6.,d);}
#endif
#endif
#endif
 if(uLampe.w>.01||uEcl.w>.01)c+=(vec3(.9)*uLampe.w*smoothstep(.90,.99,dot(V,uLampe.xyz))/(1.+d*d*.03))*pow(max(dot(R,-V),0.),mix(90.,8.,ro))*(1.1-ro)*.5;
#ifdef OBJ
 if(uBr.y>.01){vec4 b4=texture(uBruit,vec2(vP.x-vP.z,vP.y*1.6)*1.9+uBr.z);float li=smoothstep(.86,.985,1.-abs(b4.b*2.-1.)*1.6),zo=smoothstep(.50,.72,b3.g*.55+b2.r*.45+(b4.a-.5)*.25);c+=vec3(1.,.17,.015)*uBr.y*(li*1.6+.14)*zo*zo*(.75+.25*sin(uTemps*6.+vP.x*5.+vP.z*4.));}
#endif
#ifdef CALQUE
 s=vec4(plie(voile(c,V,d,vP.y)),t.a);}
#else
 s=vec4(plie(voile(c,V,d,vP.y)),1.);}
#endif
`;
export const ZOMB_V=`layout(location=0)in vec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;layout(location=4)in uvec4 aJ;layout(location=5)in vec4 aW;
uniform mat4 uVP;uniform vec3 uMin,uEch;uniform vec4 uOs[69];uniform vec4 uPose;out vec3 vP,vN,vR;out vec4 vT;out vec2 vUV;flat out int vMa;
void main(){vMa=int(aP.w*5.+.5);vec3 p=uMin+aP.xyz*uEch;vR=p;vec4 a=vec4(0),b=a,c=a;for(int i=0;i<4;i++){int j=int(aJ[i])*3;float w=aW[i];a+=uOs[j]*w;b+=uOs[j+1]*w;c+=uOs[j+2]*w;}vec4 h=vec4(p,1.);vec3 q=vec3(dot(a,h),dot(b,h),dot(c,h)),n=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz)),t=vec3(dot(a.xyz,aT.xyz),dot(b.xyz,aT.xyz),dot(c.xyz,aT.xyz));
 float s=sin(uPose.w),k=cos(uPose.w);mat3 R=mat3(k,0,-s,0,1,0,s,0,k);vP=R*q+uPose.xyz;vN=R*n;vT=vec4(R*t,aT.w);vUV=vec2(aUV.x,1.-aUV.y);gl_Position=uVP*vec4(vP,1.);}`;
export const ZOMB_F=COMMUN+OMBRES+JEU+`in vec3 vP,vN,vR;in vec4 vT;in vec2 vUV;flat in int vMa;uniform sampler2D uT,uN,uBruit;uniform vec3 uSH[4],uTe[3];uniform float uVis,uFondu,uMouil;uniform vec4 uPlaie[6];out vec4 s;
void main(){vec4 t=texture(uT,vUV);bool pe=vMa==0,ch=vMa==3;if(t.a<(ch?.38:.45))discard;vec3 alb=t.rgb,nr=texture(uN,vUV).rgb;vec4 bb=texture(uBruit,(vR.xy+vR.zz*.7)*3.1);float ro=nr.z,b=bb.r;if(uFondu>0.&&b<uFondu)discard;
 // chaque individu a sa teinte de peau, de vêtement et de cheveux ; le sang garde la sienne
 float sg=smoothstep(.45,.80,(alb.r-max(alb.g,alb.b))/(alb.r+.004));if(vMa<4)alb*=mix(pe?uTe[0]:ch?uTe[2]:uTe[1],vec3(1.),sg);
 float gm=texture(uBruit,vR.xy*vec2(2.1,1.1)+vR.z*.9).g;if(uMouil>0.&&vMa<4){float mo=uMouil*(.55+.45*gm);alb*=1.-.42*mo*(pe?.35:1.);ro=mix(ro,pe?.50:vMa==1?.66:.42,mo);}
 vec3 Ng=normalize(vN),T1=normalize(vT.xyz-Ng*dot(Ng,vT.xyz)),D=vP-uCam;float d=length(D);vec3 V=D/d;vec2 n2=nr.xy*2.-1.;
#ifndef BAS
 // trame du tissu et pores de la peau, vus de près
 {float pr=smoothstep(3.2,.9,d);if(pr>.01&&!ch){vec2 u=vUV*(pe?34.:52.);float a0=texture(uBruit,u).a;n2+=(vec2(a0,texture(uBruit,u+.31).a)-.5)*(pe?.10:.20)*pr;alb*=1.+(a0-.5)*(pe?.14:.26)*pr;}}
#endif
 vec3 N=normalize(T1*n2.x+cross(Ng,T1)*sign(vT.w)*n2.y+Ng*sqrt(max(.05,1.-dot(n2,n2))));
 // mèches fines qui partent du sommet du crâne : casse l'aspect lisse des chevelures
 if(ch){float an=atan(vR.x,vR.z-.045)+(bb.b-.5)*.22,l=max(0.,log2(d*2.));float f1=textureLod(uBruit,vec2(an*3.1831,vR.y*1.3),l).a,f2=textureLod(uBruit,vec2(an*.6366+.37,vR.y*.7),l).b,m=mix(f1,f2,.22);alb*=mix(.32,1.45,smoothstep(.28,.74,m));N=normalize(N+cross(Ng,vec3(0.,1.,0.))*(f1-.5)*1.3);ro=.6;}
 for(int i=0;i<6;i++){if(uPlaie[i].w<=0.)continue;float r=distance(vR,uPlaie[i].xyz)+(b-.5)*.05+(bb.a-.5)*.012,k=smoothstep(uPlaie[i].w,uPlaie[i].w*.55,r);alb=mix(alb,vec3(.055,.004,.003)*(.5+b),k);alb*=mix(1.,.12,smoothstep(.016,.009,r));ro=mix(ro,.20,k);}
 vec3 am=ombreClaire(max(uSH[0]+.667*(uSH[1]*N.x+uSH[2]*N.y+uSH[3]*N.z),uSH[0]*.18)*uFond);float nl=dot(N,uSol),n0=max(nl,0.),w=max((nl+.28)/1.28,0.);
#ifdef VIF
 float vi=ombreL(vP,Ng,gl_FragCoord.xy,uVis);
#else
 float vi=uVis;
#endif
 // la lumière pénètre un peu la peau (le rouge plus loin), pas le tissu ; ombre propre du corps par la normale du maillage
 float gs=smoothstep(-.12,.22,dot(Ng,uSol));vec3 df=pe?vec3(w*w,mix(n0,w*w,.42),mix(n0,w*w,.22)):vec3(n0);if(pe&&vi>.02)df+=vec3(.16,.030,.012)*pow(max(dot(V,uSol),0.),3.)*pow(1.-max(dot(Ng,-V),0.),2.);
 vec3 c=alb*(am+uSolC*vi*df*(pe?mix(gs,1.,.35):gs)+lampes(vP,N,V,d));
 float nv=max(dot(N,-V),.02),oc=min(1.,dot(uSH[0],vec3(1.6)));vec3 F0=vec3(pe?.028:.035);
 if(ch){vec3 Th=normalize(vec3(0.,1.,0.)-N*N.y+vec3(bb.a-.5,0.,bb.g-.5)*.35),Hh=normalize(uSol-V);float th=dot(Th,Hh),sp=pow(max(0.,1.-th*th),34.);c+=(uSolC*vi*gs*(.35+alb*5.)*.030*sp+envL(reflect(V,N),.85)*oc*alb*.35*pow(1.-nv,2.));}
 else{float te=vMa==1?.45:pe?.75:1.;c+=envL(reflect(V,N),max(ro,.25))*oc*refletAmb(F0,ro,nv)*te;if(vi>.02&&nl>0.)c+=uSolC*vi*nl*gs*min(eclat(N,V,uSol,max(ro,.18),F0),vec3(6.))*te;}
 vec3 Le=uEcl.xyz-vP;float le=dot(Le,Le);c+=min(uEcl.w,14.)*vec3(1.,.6,.3)/(1.+le*.1)*pow(max(dot(N,normalize(Le/sqrt(le+.001)-V)),0.),mix(60.,6.,ro))*(1.-ro)*(vMa==1?.12:.24);
 c+=(uLampe.w*.6*smoothstep(.9,.99,dot(V,uLampe.xyz))/(1.+d*d*.02))*pow(nv,mix(60.,6.,ro))*(1.-ro)*.35;
 s=vec4(plie(voile(c,V,d,vP.y)),1.);}`;
export const OMBRE_F=`in vec2 vUV;uniform sampler2D uT;void main(){if(texture(uT,vUV).a<.45)discard;}`;
export const ARME_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aM;uniform mat4 uP;uniform vec4 uM[3];uniform vec3 uDec;uniform mat3 uVue;out vec3 vV,vN,vW,vO;out vec4 vC,vM;
void main(){vec4 p=vec4(aP+uDec,1.);vO=aP;vV=vec3(dot(uM[0],p),dot(uM[1],p),dot(uM[2],p));vec3 n=vec3(dot(uM[0].xyz,aN.xyz),dot(uM[1].xyz,aN.xyz),dot(uM[2].xyz,aN.xyz));vN=uVue*n;vW=uVue*vV;vC=aC;vM=aM;gl_Position=uP*vec4(vV,1.);}`;
// écusson : treize bandes, carré bleu semé d'étoiles, ourlet ; tout est tracé, donc net de près
const DRAPEAU=`vec3 drapeau(vec2 u){vec2 e=fwidth(u)+1e-5;float bo=min(min(u.x,1.-u.x)*1.85,min(u.y,1.-u.y));vec2 v=clamp((u-vec2(.035,.06))/vec2(.93,.88),0.,1.);float n=v.y*13.,f=fract(n),w=max(e.y*13./.88,.02),r=mod(floor(n),2.);float s=mix(r,1.-r,smoothstep(1.-w,1.,f));vec3 c=mix(vec3(.42,.022,.030),vec3(.62,.60,.56),s);
 vec2 k=vec2(v.x/.42,(v.y-6./13.)/(7./13.));if(k.x<1.&&k.y>0.){c=vec3(.018,.030,.110);vec2 g=vec2(k.x*6.,k.y*5.),i=fract(g)-.5,j=fract(g+.5)-.5;float d=min(length(i*vec2(1.,.82)),(g.x>.5&&g.x<5.5&&g.y>.5&&g.y<4.5)?length(j*vec2(1.,.82)):9.);c=mix(c,vec3(.62,.60,.56),1.-smoothstep(.13,.13+max(e.x*14.,.05),d));}
 return mix(vec3(.17,.13,.065),c,smoothstep(.028,.040,bo));}
`;
export const ARME_F=COMMUN+OMBRES+JEU+DRAPEAU+`in vec3 vV,vN,vW,vO;in vec4 vC,vM;uniform sampler2D uBruit;uniform sampler2DArray uNor;uniform vec3 uSH[4];uniform float uVis,uChaud;out vec4 s;
void main(){vec3 N=normalize(vN),V=normalize(vW),alb=vC.rgb*vC.rgb;float ao=vC.a,me=vM.x,ro=vM.y;int g=int(vM.z*3.+.5);vec4 b=texture(uBruit,vO.zy*2.3+vO.x),f=texture(uBruit,vec2(vO.z*1.1,vO.y*9.+vO.x*7.));
 if(g==0){ro=clamp(ro+(b.r-.5)*.35+(f.g-.5)*.18,.2,.9);alb*=.75+.5*b.g;}else if(g==1){ro+=(b.a-.5)*.15;alb*=.85+.3*b.r;}else if(g==2){vec3 a=abs(N);vec2 u=a.y>a.x&&a.y>a.z?vO.xz:a.x>a.z?vO.zy:vO.xy;if(vM.w>.75)u=vC.xy*vec2(.34,.5);vec2 n=texture(uNor,vec3(u*4.5,15.)).xy*2.-1.;N=normalize(N+vec3(n.x,n.y,-n.x)*(vM.w>.25?.22:.45));alb*=.55+.75*b.r;}else ro+=(b.r-.5)*.2;
 // manche camouflée : trois teintes en taches, à deux échelles ; écusson cousu
 if(vM.w>.75){vec2 u=vC.xy*vec2(2.,3.1);vec4 q=texture(uBruit,u),r=texture(uBruit,u*2.+.37);float a=q.r+.34*(r.g-.5),e=q.g+.30*(r.r-.5),k=.75+.5*b.r;alb=mix(vec3(.170,.160,.118),vec3(.072,.082,.050),smoothstep(.475,.50,a));alb=mix(alb,vec3(.066,.054,.040),smoothstep(.565,.585,e));alb=mix(alb,vec3(.262,.250,.196),smoothstep(.64,.66,q.b+.2*(r.b-.5)));alb*=.45+.60*k;}
 else if(vM.w>.25)alb=drapeau(vC.xy)*(.62+.5*b.r);
#ifdef VIF
 float vi=ombreL(uCam+vW,N,gl_FragCoord.xy,uVis);
#else
 float vi=uVis;
#endif
 vec3 am=ombreClaire(max(uSH[0]+.667*(uSH[1]*N.x+uSH[2]*N.y+uSH[3]*N.z),uSH[0]*.2)*uFond)*ao+vec3(.95,.97,1.)*uLampe.w*.010*ao*(.5+.5*N.y);float nl=max(dot(N,uSol),0.);vec3 F0=mix(vec3(.04),alb,me),df=alb*(1.-me);vec3 ec=vec3(1.,.62,.28)*uEcl.w*.127/(1.+dot(uEcl.xyz-uCam,uEcl.xyz-uCam)*.22)*max(dot(N,normalize(vec3(0,.2,0)+V)),.15);
 float so=vi*smoothstep(.15,.6,ao);vec3 c=df*(am+uSolC*nl*so+ec);float nv=max(dot(N,-V),.02);vec3 F=me>.5?refletAmb(F0,ro,nv):F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);vec3 R=reflect(V,N);float oc=ao*ao*clamp(dot(uSH[0],vec3(1.4)),.08,1.);
 c+=(mix(am*.9,envL(R,ro),smoothstep(-.25,.35,R.y))*oc+ec*2.)*F;if(vi>.02)c+=uSolC*nl*vi*smoothstep(.2,.7,ao)*min(eclat(N,V,uSol,max(ro,.12),F0),vec3(16.));
 c+=vec3(1.,.16,.02)*uChaud*smoothstep(-.72,-1.05,vO.z)*smoothstep(-1.19,-1.12,vO.z)*step(vM.z,.1)*smoothstep(.026,.018,abs(vO.y+.144))*.8;s=vec4(plie(c),1.);}`;
// vitre du viseur : à peine teintée, reflet du ciel sur les bords ; cercle et point rouges alignés sur le canon, donc justes même si l'œil bouge
export const VITRE_F=COMMUN+JEU+`in vec3 vV,vN,vW,vO;in vec4 vC,vM;uniform vec4 uM[3];uniform vec3 uSH[4];uniform float uPoint;out vec4 s;
void main(){vec3 N=normalize(vN),V=normalize(vW),r=reflect(V,N);float f=.04+.96*pow(1.-abs(dot(N,V)),5.),oc=clamp(dot(uSH[0],vec3(1.4)),.05,1.);vec3 e=envL(r,.12)*oc*f*.9+vec3(.012,.018,.022)*oc;
 vec3 a=-vec3(uM[0].z,uM[1].z,uM[2].z),d=normalize(vV);float q=length(cross(a,d))*1000./uPoint,w=max(fwidth(q),.25);
 float an=1.-smoothstep(w*.6,w*1.6,abs(q-17.)),po=1.-smoothstep(1.1,1.1+w*1.3,q);vec3 g=normalize(vV);float t=atan(dot(g,vec3(uM[0].y,uM[1].y,uM[2].y)),dot(g,vec3(uM[0].x,uM[1].x,uM[2].x)));
 float ti=(1.-smoothstep(w*.5,w*1.4,min(abs(dot(d-a,vec3(uM[0].x,uM[1].x,uM[2].x))),abs(dot(d-a,vec3(uM[0].y,uM[1].y,uM[2].y))))*1000./uPoint))*step(17.,q)*step(q,21.5);
 float k=clamp(an*.95+po+ti*.95,0.,1.);vec3 c=vec3(1.9,.012,.006)*mix(.10,1.,oc);float ha=(exp(-abs(q-17.)*.55)*.16+exp(-q*.5)*.22);s=vec4(plie(e)*(1.-k)+plie(c)*min(1.,k+ha),.05+.88*k);}`;
// montagnes au loin : neige, roche dans les pentes, forêts en bas ; détail tiré du bruit commun, donc net à toute distance
export const MONT_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;uniform mat4 uVP;out vec3 vP,vN;out vec4 vC;void main(){vP=aP;vN=aN.xyz;vC=aC;gl_Position=uVP*vec4(aP,1.);}`;
export const MONT_F=COMMUN+JEU+`in vec3 vP,vN;in vec4 vC;uniform sampler2D uBruit;uniform vec3 uAmb;uniform float uLoin;out vec4 s;
vec2 pl(vec3 q,vec3 G){return G.y>.62?q.xz:abs(G.x)>abs(G.z)?vec2(q.z,q.y*1.1):vec2(q.x,q.y*1.1);}
float ht(vec2 p){vec4 a=texture(uBruit,p*.0031),b=texture(uBruit,p*.0127+.3),c=texture(uBruit,p*.047+.6);return a.g*26.+abs(b.r-.5)*-17.+c.b*2.6;}
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,G=normalize(vN);vec2 p=pl(vP,G);float e=max(1.2,d*.004),h0=ht(p);vec3 N=normalize(G-vec3(ht(p+vec2(e,0.))-h0,0.,ht(p+vec2(0.,e))-h0)/e*.40*(1.-.5*vC.b));
 vec4 b=texture(uBruit,p*.019),c=texture(uBruit,p*.071),f=texture(uBruit,p*.23);float r=smoothstep(.79,.57,N.y+(b.r-.5)*.42+(c.g-.5)*.20+(f.b-.5)*.10);
 vec3 ne=vec3(.80,.835,.88)*(.92+.14*b.g),ro=mix(vec3(.105,.098,.092),vec3(.20,.185,.165),c.r)*(.55+.9*f.g);vec3 alb=mix(ne,ro,r);
 float fo=smoothstep(.35,.62,vC.b*1.25+(c.b-.5)*.9+(f.r-.5)*.7-.12);alb=mix(alb,vec3(.030,.044,.040)*(.6+1.1*f.a)+vec3(.20,.22,.24)*smoothstep(.56,.80,f.g),fo*.92);
 float nl=max(dot(N,uSol),0.);vec3 am=uAmb*(.55+.45*N.y)*vC.r;vec3 k=alb*(am+uSolC*vC.g*mix(nl,nl*.5+.2,fo));s=vec4(plie(voile(k,V,d*uLoin,8.)),1.);}`;
export const CIEL_V=`uniform mat4 uInv;out vec3 vD;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vec4 a=uInv*vec4(p,1.,1.),b=uInv*vec4(p,-1.,1.);vD=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(p,.99999,1.);}`;
// CUBE : ciel simplifié pour les reflets
export const CIEL_F=COMMUN+JEU+`in vec3 vD;uniform sampler2D uCiel,uBruit;uniform float uAz,uCielK,uCielF;uniform vec3 uNuA,uNuB,uNuS,uSolB;uniform vec4 uNuF;out vec4 s;
float h1(float n){return fract(sin(n*127.1)*43758.5);}
void main(){vec3 V=normalize(vD);float az=atan(V.z,V.x)/6.2831853,y=max(V.y,0.);vec3 c=textureLod(uCiel,vec2(az-uAz+.60449,asin(y)/1.5707963*.985+.008),0.).rgb;c=c*c*uCielK;c=c/(1.+max(c.r-2.5,0.)*.25);
 vec3 b=voileT(V);c=mix(c,b,exp(-y*5.5)*.93);
#ifdef CUBE
 if(V.y<0.)c=mix(c,uSolB,smoothstep(0.,-.25,V.y));s=vec4(max(c,vec3(0.)),1.);}
#else
 float sd=max(dot(V,uSol),0.);{vec2 p=V.xz/(y+.16);vec4 n=texture(uBruit,p*.055+uTemps*.0007),m=texture(uBruit,p*.17+n.rg*.10-uTemps*.0011),k=texture(uBruit,p*.52+m.rg*.08),f=texture(uBruit,p*1.35+k.rg*.05);float e=n.r*.55+m.g*.28+k.r*.13+f.r*.04,cv=smoothstep(.36+uNuF.w,.66+uNuF.w,e),ep=smoothstep(.50+uNuF.w,.86+uNuF.w,e);
  // tranche des nuages côté soleil : ourlet lumineux
  float e2=texture(uBruit,p*.17+n.rg*.10-uTemps*.0011+uSol.xz*.012).g,or=clamp((m.g-e2)*2.6,0.,1.);vec3 lu=mix(uNuA,uNuB,pow(sd,3.)*.85+.10+.30*or*(1.-ep))*(1.15-.75*ep),so=uNuS+uBrS*pow(sd,4.)*uNuF.x;c=mix(c,mix(lu,so,ep*.85),cv*smoothstep(.0,.16,y)*.90);}c*=uCielF;c+=uSolC*(smoothstep(.99982,.99994,sd)*24.+pow(sd,900.)*3.+pow(sd,60.)*.14);
 if(uNuF.y>0.)for(int i=0;i<2;i++){float k=i==0?64.:41.,u=(az+float(i)*.013)*k,q=floor(u),f=u-q,h=(i==0?.045:.075)+h1(q+float(i)*77.)*(i==0?.085:.12);h-=step(.6,h1(q+3.))*.035*step(.5,fract(f*2.3+h1(q)));h+=.02*step(.93,h1(floor(u*9.)+5.));c=mix(c,b*(i==0?uNuF.y:uNuF.z),step(V.y,h)*(i==0?.75:.85));}
 s=vec4(plie(c),1.);}
#endif
`;
export const PART_V=`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;uniform mat4 uVP;uniform vec3 uDr,uHa,uCam;out vec2 vUV;out vec4 vK;out float vA;out vec3 vP;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 x,y;if(a3.w>0.){y=normalize(a3.xyz)*a3.w;x=normalize(cross(y,a0.xyz-uCam))*a0.w;}else{float c=cos(a1.x),s=sin(a1.x);x=(uDr*c+uHa*s)*a0.w;y=(uHa*c-uDr*s)*a0.w*a1.y;}
 vP=a0.xyz+x*q.x+y*q.y;gl_Position=uVP*vec4(vP,1.);float k=a1.z;vec2 u=q*.5+.5;if(k<32.)vUV=(vec2(mod(k,8.),7.-floor(k/8.))+u)/8.;else{k-=32.;vUV=(vec2(mod(k,4.),1.-floor(k/4.))+u)/4.;}vK=a2;vA=a1.w;}`;
// ce qui éclaire (feu, étincelles) s'ajoute sans jamais dépasser le blanc ; ce qui masque (fumée, poussière) recouvre
export const PART_F=COMMUN+JEU+`in vec2 vUV;in vec4 vK;in float vA;in vec3 vP;uniform sampler2D uT;out vec4 s;void main(){vec4 t=texture(uT,vUV);vec3 D=vP-uCam;float d=length(D),a=t.a*vK.a*smoothstep(.15,.9,d);if(a<.004)discard;vec3 c=t.rgb*t.rgb*vK.rgb;float f=exp(-d*uDens);vec3 e=plie(c*f*(1.+1.4*max(c.r,max(c.g,c.b))))*a,n=plie(voile(c,D/d,d,vP.y))*a;s=vec4(mix(n,e,vA),mix(a,uPli*max(e.r,max(e.g,e.b)),vA));}`;
// pluie : traits tirés dans un volume qui suit le joueur, sans aucune donnée ; rien sous les toits
export const PLUIE_V=`uniform mat4 uVP;uniform vec3 uCam;uniform float uTemps;uniform vec4 uAbri[2],uTrou;out vec2 vUV;out float vA;
vec3 h3(float n){return fract(sin(vec3(n*12.9898,n*78.233,n*39.425))*43758.5453);}
void main(){float i=float(gl_InstanceID);vec3 r=h3(i+1.),B=vec3(17.,9.,17.);float v=8.5+r.x*3.;vec3 p=r*B;p.y-=uTemps*v;p.x+=uTemps*1.3;p=mod(p-uCam,B)-B*vec3(.5,.42,.5)+uCam;float s=1.;for(int k=0;k<2;k++)if(p.x>uAbri[k].x&&p.z>uAbri[k].y&&p.x<uAbri[k].z&&p.z<uAbri[k].w)s=0.;if(p.x>uTrou.x&&p.z>uTrou.y&&p.x<uTrou.z&&p.z<uTrou.w)s=1.;
 vec3 d=normalize(vec3(1.3,-v,0.)),x=normalize(cross(d,p-uCam));vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);float l=distance(p,uCam);vUV=q;vA=s*smoothstep(.7,2.2,l)*smoothstep(8.5,4.,l);p+=x*(q.x-.5)*(.0045+.0011*l)-d*q.y*.42;gl_Position=uVP*vec4(p,1.);if(s<.5)gl_Position=vec4(2.,2.,2.,1.);}`;
export const PLUIE_F=`in vec2 vUV;in float vA;uniform vec3 uC;out vec4 s;void main(){float a=vA*(1.-abs(vUV.x*2.-1.))*vUV.y*(1.-vUV.y)*4.;s=vec4(uC*a,a*.25);}`;
export const TACHE_V=`layout(location=0)in vec3 aP;layout(location=1)in vec2 aUV;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform vec3 uCam;uniform float uDens;out vec2 vUV;out vec4 vC;void main(){vUV=aUV;vC=vec4(aC.rgb,aC.a*exp(-distance(aP,uCam)*uDens*1.3));gl_Position=uVP*vec4(aP,1.);gl_Position.z-=.0004*gl_Position.w;}`;
export const TACHE_F=`in vec2 vUV;in vec4 vC;uniform sampler2D uT;out vec4 s;void main(){float a=texture(uT,vUV).a*vC.a;s=vec4(mix(vec3(1.),vC.rgb,a),1.);}`;
