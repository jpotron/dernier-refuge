// Programmes graphiques. Tout sort déjà converti pour l'écran (une seule passe pleine résolution : économe sur téléphone).
const T='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n';
const COM=`uniform vec3 uCam,uSol,uSolC;uniform vec3 uBrA,uBrS;uniform float uDens,uExpo,uTemps;uniform samplerCube uEnv;uniform vec4 uEcl,uFeu;uniform vec3 uFeuC;uniform vec4 uLampe;uniform float uCielK;
vec3 envL(vec3 d,float l){vec3 c=textureLod(uEnv,d,l).rgb;return c*c*uCielK;}
vec3 teinteBrume(vec3 V){float s=max(dot(V,uSol),0.),h=max(dot(normalize(V.xz+1e-5),normalize(uSol.xz)),0.);return (uBrA+uBrS*(.46*pow(s,5.)+.24*h*h*h+.35*pow(s,40.)))*inversesqrt(uExpo);}
vec3 brume(vec3 c,vec3 V,float d,float y){float f=1.-exp(-d*uDens*mix(1.25,.7,clamp(y*.06,0.,1.)));return mix(c,teinteBrume(V),f);}
vec3 sortie(vec3 c){c*=uExpo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
vec3 lampes(vec3 p,vec3 N,vec3 V,float d){vec3 l=uEcl.xyz-p;float q=dot(l,l);vec3 r=vec3(1.,.62,.28)*uEcl.w*(.25+.75*max(dot(N,l)*inversesqrt(q),0.))/(1.+q*.22);
 l=uFeu.xyz-p;q=dot(l,l);r+=uFeuC*uFeu.w*max(dot(N,l)*inversesqrt(q),0.)/(1.+q);
 float c=dot(V,uLampe.xyz);r+=vec3(.95,.97,1.)*uLampe.w*smoothstep(.885,.985,c)*(.15+.85*max(-dot(N,V),0.))/(1.7+d*d*.013);return r;}
float eclat(vec3 N,vec3 V,vec3 L,float ro){vec3 H=normalize(L-V);float a=ro*ro+.002,n=max(dot(N,H),0.),k=n*n*(a*a-1.)+1.;return a*a/(3.14159*k*k)*.25/max(.12,dot(L,H)*dot(L,H)*(ro+.5));}
`;
const OMB=`uniform sampler2DShadow uOmbT;uniform float uOmbOn;
float ombre(vec3 s){if(uOmbOn<.5||s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;vec2 e=vec2(.0009,.0004);return .25*(texture(uOmbT,s+vec3(e.x,e.y,0))+texture(uOmbT,s+vec3(-e.y,e.x,0))+texture(uOmbT,s+vec3(-e.x,-e.y,0))+texture(uOmbT,s+vec3(e.y,-e.x,0)));}
`;
export const VILLE_V=T+`layout(location=0)in uvec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;layout(location=4)in vec2 aLM;layout(location=5)in vec4 aC;layout(location=6)in vec4 aK;
uniform mat4 uVP,uOmb;uniform vec3 uMin,uEch,uDec;out vec3 vP;out vec3 vN;out vec4 vT;out vec2 vUV,vLM;out vec4 vC;out vec4 vK;out vec3 vO;flat out int vL;
void main(){vP=uMin+vec3(aP.xyz)*uEch+uDec;vL=int(aP.w);vN=aN.xyz;vT=aT;vUV=aUV/2048.;vLM=aLM;vC=aC;vK=vec4(aK.rgb*3.,aK.a);vO=(uOmb*vec4(vP,1.)).xyz*.5+.5;gl_Position=uVP*vec4(vP,1.);}`;
// voiture ou tonneau détruit : pivote, tôle froissée ; uBr = brûlé, braises, graine, hauteur (0 pour un tonneau)
export const OBJET_V=VILLE_V.replace('out vec3 vP;','uniform mat3 uMo;uniform vec3 uPiv;uniform vec4 uBr;out vec3 vP;').replace(/vP=uMin[^;]*;/,'vP=uMin+vec3(aP.xyz)*uEch;{vec3 q=vP-uPiv,w=sin(vP.zxy*vec3(4.7,5.3,3.9)+uBr.z)+.6*sin(vP.yzx*vec3(9.1,8.3,10.7)+uBr.z*2.);float t=uBr.w>0.?smoothstep(.55,1.,q.y/uBr.w):0.;q+=w*(uBr.w>0.?vec3(.035,.022,.035)*(1.+t):vec3(.03));q.y-=t*(.10+.07*w.y)*min(uBr.w,2.);vP=uMo*q+uPiv+uDec;}').replace('vN=aN.xyz;vT=aT;','vN=uMo*aN.xyz;vT=vec4(uMo*aT.xyz,aT.w);');
// feuillage : carte découpée qui ondule au vent ; la lumière traverse un peu les aiguilles
export const FEUIL_V=VILLE_V.replace('uniform vec3 uMin','uniform float uTemps;uniform vec3 uMin').replace('+uDec;vL=','+uDec;{float w=sin(uTemps*1.15+vP.x*.42+vP.z*.31)+.45*sin(uTemps*2.9+vP.x*1.7-vP.z*1.3);vP.xz+=vec2(w,w*.6)*.055*aLM.x;}vL=');
export const FEUIL_F=T+COM+OMB+`in vec3 vP;in vec3 vN;in vec2 vUV,vLM;in vec4 vC;in vec4 vK;in vec3 vO;flat in int vL;uniform sampler2DArray uAlb;uniform float uMaxL;out vec4 s;
void main(){vec2 g=fwidth(vUV)*float(textureSize(uAlb,0).x);float n=max(0.,log2(max(g.x,g.y)));vec4 t=texture(uAlb,vec3(vUV,13.));if(t.a*(1.+n*.32)<.5)discard;
 vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,N=normalize(vN),alb=t.rgb*vK.rgb,am=vC.rgb*vC.rgb*uMaxL;float so=vC.a;if(so>.01)so*=ombre(vO);
 vec3 c=alb*(am+uSolC*so*(.22+.62*max(dot(N,uSol),0.)+.9*pow(max(dot(V,uSol),0.),4.))+lampes(vP,N,V,d));s=vec4(sortie(brume(c,V,d,vP.y)),1.);}`;
export const VILLE_F=(o)=>T+COM+OMB+`in vec3 vP;in vec3 vN;in vec4 vT;in vec2 vUV,vLM;in vec4 vC;in vec4 vK;in vec3 vO;flat in int vL;
uniform sampler2DArray uAlb,uNor;uniform sampler2D uLum,uBruit;${o.calque?'':'uniform sampler2D uRef;uniform mat4 uVP;vec4 miroir(vec3 p){vec4 q=uVP*vec4(p,1.);vec2 u=q.xy/max(q.w,.01)*.5+.5;vec3 c=texture(uRef,u).rgb;c*=c;return vec4(c*.62/((1.08-c)*uExpo),step(.1,q.w)*smoothstep(0.,.07,u.x)*smoothstep(1.,.93,u.x)*smoothstep(0.,.1,u.y)*smoothstep(1.,.88,u.y));}'}${o.calque?'uniform sampler2D uCalq;':''}uniform float uMaxL,uMouil,uPropre;${o.calque||o.obj?'':'uniform float uNature;'}${o.obj?'uniform vec4 uBr;':''}out vec4 s;float lisse_(vec3 a){return clamp(dot(a,vec3(1.6)),0.,1.);}
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN);float L=float(vL);
${o.calque?`vec4 t=texture(uCalq,vUV);if(t.a<.02)discard;vec3 alb=t.rgb*t.rgb;vec3 N=Ng;float ro=mix(.75,.35,step(t.g*3.,t.r));`
:`vec3 alb=texture(uAlb,vec3(vUV,L)).rgb;vec3 nr=texture(uNor,vec3(vUV,L)).rgb;float ro=nr.z;
 ${o.obj?'':`if(uNature>.5&&vL==3&&vK.a>.5){vec2 gx=dFdx(vUV),gy=dFdy(vUV);vec4 b0=texture(uBruit,vP.xz*.11);float k=smoothstep(.30,.70,vLM.x+(b0.g-.5)*.9+(alb.g-.08)*1.5),r=smoothstep(.35,.62,vLM.y+(b0.b-.5)*.55);if(k>.01){alb=mix(alb,textureGrad(uAlb,vec3(vUV,9.),gx,gy).rgb,k);nr=mix(nr,textureGrad(uNor,vec3(vUV,9.),gx,gy).rgb,k);}if(r>.01){vec2 w=Ng.y>.72?vUV*1.3:vec2(vP.x+vP.z,vP.y)*.17;gx=dFdx(w);gy=dFdy(w);alb=mix(alb,textureGrad(uAlb,vec3(w,8.),gx,gy).rgb*.6,r);nr=mix(nr,textureGrad(uNor,vec3(w,8.),gx,gy).rgb,r);}ro=nr.z;}`}
 float mx=max(alb.r,max(alb.g,alb.b)),mi=min(alb.r,min(alb.g,alb.b)),sat=(mx-mi)/(mx+.001);float ro_=(vL==7||vL==10)?smoothstep(.25,.6,sat):0.;if(uPropre>0.&&(vL==7||vL==10)){float g=smoothstep(.56,.70,texture(uBruit,vec2(vP.x+vP.z*.7,vP.y*.8+vP.z*.3)*.075).g*.75+texture(uBruit,vec2(vP.x+vP.z,vP.y)*.31).b*.30+.10*step(vP.y,.35)),e=(vL==7?.94:max(ro_,smoothstep(.10,.30,sat)))*(1.-g)*uPropre;alb=mix(alb,vL==7?vec3(.185)*(.94+.14*lisse_(alb)):vec3(.25)*(.8+.5*lisse_(alb)),e);ro=mix(ro,.52,e);nr.xy=mix(nr.xy,vec2(.5),e*(vL==7?.8:.25));ro_*=1.-e;}
 alb*=mix(vK.rgb,vec3(1.),ro_*step(.12,vK.r+vK.g));
 if(vL==8)alb*=.60;vec2 n2=(nr.xy*2.-1.)*(vL==0?.62:1.15);vec3 N=normalize(vT.xyz*n2.x+cross(Ng,vT.xyz)*sign(vT.w)*n2.y+Ng*sqrt(max(.05,1.-dot(n2,n2))));`}
 vec4 lm=vK.a>.5?vC:texture(uLum,vLM);vec3 am=lm.rgb*lm.rgb*uMaxL;
${o.calque?'float mare=0.;':`vec4 b1=texture(uBruit,vP.xz*.045+vP.y*.021),b2=texture(uBruit,vec2(vP.x+vP.z,vP.y)*.017);alb*=.62+.55*b1.r+.25*b2.g;${o.obj?'vec4 b3=texture(uBruit,vec2(vP.x+vP.z,vP.y)*.55+uBr.z);if(vL==12&&b3.g<.62)discard;alb=mix(alb,mix(vec3(.012,.011,.010),vec3(.075,.045,.028),smoothstep(.45,.75,b3.r)),uBr.x*(.90+.1*b1.g));ro=mix(ro,.9,uBr.x);':''}
 float mare=0.;if(vL<2&&Ng.y>.9){float m=b1.g*.62+texture(uBruit,vP.xz*.013+.37).b*.55+uMouil*.035;mare=smoothstep(.625,.675,m+(nr.x+nr.y-1.)*.12)*(vL==0?1.:.55);if(uMouil>0.)mare=max(mare,uMouil*(.30+.35*smoothstep(.35,.6,m)));alb*=mix(1.,.42,smoothstep(.50,.66,m)*(vL==0?1.:.6));ro=mix(mix(ro,.55,smoothstep(.45,.62,m)),.045,mare);N=normalize(mix(N,Ng,mare*.96));}
 else if(Ng.y<.5)alb*=mix(.62,1.,smoothstep(0.,1.6,vP.y+b1.b*1.2-.5));`}
 am*=max(.25,1.+.95*dot(N-Ng,vec3(-.38,.80,-.12)));float so=lm.a;if(so>.01)so*=ombre(vO);
 float nl=max(dot(N,uSol),0.);vec3 c=alb*(am+uSolC*nl*so+lampes(vP,N,V,d));
 vec3 R=reflect(V,N);float nv=max(dot(N,-V),0.),fr=.04+.96*pow(1.-nv,5.)*(1.-ro*.85);float la=dot(am,vec3(.33));
 ${o.bas?'':`if(ro<.62&&mare<.98){vec3 e=envL(R,ro*6.);float ci=smoothstep(.02,.42,R.y+(b1.r-.5)*.12);vec3 bat=am*.55+teinteBrume(R)*.10;c+=mix(bat,e,ci*smoothstep(.02,.22,la))*fr*smoothstep(.62,.25,ro)*(1.-mare)*(vL<2&&Ng.y>.9?.35:1.);}`}
 ${o.calque?'':`if(mare>.02){vec3 Q=normalize(vec3(R.x,max(R.y,.015),R.z)+vec3(b2.r-.5,0.,b2.b-.5)*.05+uMouil*(1.-mare)*vec3(nr.x-.5,0.,nr.y-.5)*.22+uMouil*.03*vec3(sin(uTemps*9.+vP.x*7.+b1.a*20.),0.,cos(uTemps*8.+vP.z*7.+b1.b*20.)));vec4 m=miroir(vP+Q*24.);vec3 h=mix(am*.5+teinteBrume(Q)*.18,envL(Q,2.)*.8,smoothstep(.22,.62,Q.y));float f=.03+.97*pow(1.-max(dot(Ng,-V),0.),4.);c=mix(c,mix(h,m.rgb,m.a)*vec3(.90,.93,.96),f*mare*.86);}`}
 if(so>.01)c+=uSolC*so*nl*min(eclat(N,V,uSol,max(ro,.12)),6.)*.55;
 if(uLampe.w>.01||uEcl.w>.01)c+=(vec3(.9)*uLampe.w*smoothstep(.90,.99,dot(V,uLampe.xyz))/(1.+d*d*.03))*pow(max(dot(R,-V),0.),mix(90.,8.,ro))*(1.1-ro)*.5;
 ${o.obj?'if(uBr.y>.01){vec4 b4=texture(uBruit,vec2(vP.x-vP.z,vP.y*1.6)*1.9+uBr.z);float li=smoothstep(.86,.985,1.-abs(b4.b*2.-1.)*1.6),zo=smoothstep(.50,.72,b3.g*.55+b2.r*.45+(b4.a-.5)*.25);c+=vec3(1.,.17,.015)*uBr.y*(li*.85+.10)*zo*zo*(.75+.25*sin(uTemps*6.+vP.x*5.+vP.z*4.))/max(1.,uExpo*.9);}':''}
 c=brume(c,V,d,vP.y);s=vec4(sortie(c),${o.calque?'t.a':'1.'});}`.replace(/b1\.r-\.5/g,o.calque?'0.':'b1.r-.5');
export const ZOMB_V=T+`layout(location=0)in vec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;layout(location=4)in uvec4 aJ;layout(location=5)in vec4 aW;
uniform mat4 uVP;uniform vec3 uMin,uEch;uniform vec4 uOs[69];uniform vec4 uPose;out vec3 vP,vN,vR;out vec4 vT;out vec2 vUV;flat out int vMa;
void main(){vMa=int(aP.w*5.+.5);vec3 p=uMin+aP.xyz*uEch;vR=p;vec4 a=vec4(0),b=a,c=a;for(int i=0;i<4;i++){int j=int(aJ[i])*3;float w=aW[i];a+=uOs[j]*w;b+=uOs[j+1]*w;c+=uOs[j+2]*w;}vec4 h=vec4(p,1.);vec3 q=vec3(dot(a,h),dot(b,h),dot(c,h)),n=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz)),t=vec3(dot(a.xyz,aT.xyz),dot(b.xyz,aT.xyz),dot(c.xyz,aT.xyz));
 float s=sin(uPose.w),k=cos(uPose.w);mat3 R=mat3(k,0,-s,0,1,0,s,0,k);vP=R*q+uPose.xyz;vN=R*n;vT=vec4(R*t,aT.w);vUV=vec2(aUV.x,1.-aUV.y);gl_Position=uVP*vec4(vP,1.);}`;
export const ZOMB_F=T+COM+`in vec3 vP,vN,vR;in vec4 vT;in vec2 vUV;flat in int vMa;uniform sampler2D uT,uN,uBruit;uniform vec3 uSH[4],uTe[3];uniform float uVis,uFond,uMouil;uniform vec4 uPlaie[6];out vec4 s;
void main(){vec4 t=texture(uT,vUV);bool pe=vMa==0,ch=vMa==3;if(t.a<(ch?.38:.45))discard;vec3 alb=t.rgb,nr=texture(uN,vUV).rgb;vec4 bb=texture(uBruit,(vR.xy+vR.zz*.7)*3.1);float ro=nr.z,b=bb.r;if(uFond>0.&&b<uFond)discard;
 // chaque individu a sa teinte de peau, de vêtement et de cheveux ; le sang garde la sienne
 float sg=smoothstep(.45,.80,(alb.r-max(alb.g,alb.b))/(alb.r+.004));if(vMa<4)alb*=mix(pe?uTe[0]:ch?uTe[2]:uTe[1],vec3(1.),sg);
 float gm=texture(uBruit,vR.xy*vec2(2.1,1.1)+vR.z*.9).g;if(uMouil>0.&&vMa<4){float mo=uMouil*(.55+.45*gm);alb*=1.-.42*mo*(pe?.35:1.);ro=mix(ro,pe?.50:vMa==1?.66:.42,mo);}
 vec3 Ng=normalize(vN),T1=normalize(vT.xyz-Ng*dot(Ng,vT.xyz)),D=vP-uCam;float d=length(D);vec3 V=D/d;vec2 n2=nr.xy*2.-1.;vec3 N=normalize(T1*n2.x+cross(Ng,T1)*sign(vT.w)*n2.y+Ng*sqrt(max(.05,1.-dot(n2,n2))));
 // mèches fines qui partent du sommet du crâne : casse l'aspect lisse des chevelures
 if(ch){float an=atan(vR.x,vR.z-.045)+(bb.b-.5)*.22,l=max(0.,log2(d*2.));float f1=textureLod(uBruit,vec2(an*3.1831,vR.y*1.3),l).a,f2=textureLod(uBruit,vec2(an*.6366+.37,vR.y*.7),l).b,m=mix(f1,f2,.22);alb*=mix(.32,1.45,smoothstep(.28,.74,m));N=normalize(N+cross(Ng,vec3(0.,1.,0.))*(f1-.5)*1.3);ro=.6;}
 for(int i=0;i<6;i++){if(uPlaie[i].w<=0.)continue;float r=distance(vR,uPlaie[i].xyz)+(b-.5)*.05+(bb.a-.5)*.012,k=smoothstep(uPlaie[i].w,uPlaie[i].w*.55,r);alb=mix(alb,vec3(.055,.004,.003)*(.5+b),k);alb*=mix(1.,.12,smoothstep(.016,.009,r));ro=mix(ro,.20,k);}
 vec3 am=max(uSH[0]+.667*(uSH[1]*N.x+uSH[2]*N.y+uSH[3]*N.z),uSH[0]*.18);float nl=dot(N,uSol),n0=max(nl,0.),w=max((nl+.28)/1.28,0.);
 // la lumière pénètre un peu la peau (le rouge plus loin), pas le tissu ; ombre propre du corps par la normale du maillage
 float gs=smoothstep(-.12,.22,dot(Ng,uSol));vec3 df=pe?vec3(w*w,mix(n0,w*w,.42),mix(n0,w*w,.22)):vec3(n0);if(pe&&uVis>.02)df+=vec3(.16,.030,.012)*pow(max(dot(V,uSol),0.),3.)*pow(1.-max(dot(Ng,-V),0.),2.);
 vec3 c=alb*(am+uSolC*uVis*df*(pe?mix(gs,1.,.35):gs)+lampes(vP,N,V,d));
 float nv=max(dot(N,-V),0.);
 if(ch){vec3 Th=normalize(vec3(0.,1.,0.)-N*N.y+vec3(bb.a-.5,0.,bb.g-.5)*.35),Hh=normalize(uSol-V);float th=dot(Th,Hh),sp=pow(max(0.,1.-th*th),34.);c+=(uSolC*uVis*gs*(.35+alb*5.)*.030*sp+envL(reflect(V,N),5.)*alb*.35*pow(1.-nv,2.));}
 else{float te=vMa==1?.38:pe?.62:1.,fr=(.04+.55*pow(1.-nv,5.)*(1.-ro*.7))*te;c+=(envL(reflect(V,N),ro*6.)*.55*min(1.,dot(uSH[0],vec3(1.6)))*fr)*(1.2-ro);if(uVis>.02&&nl>0.)c+=uSolC*uVis*nl*gs*min(eclat(N,V,uSol,max(ro,.18)),5.)*.7*te;}
 vec3 Le=uEcl.xyz-vP;float le=dot(Le,Le);c+=min(uEcl.w,14.)*vec3(1.,.6,.3)/(1.+le*.1)*pow(max(dot(N,normalize(Le/sqrt(le+.001)-V)),0.),mix(60.,6.,ro))*(1.-ro)*(vMa==1?.12:.24);
 c+=(uLampe.w*.6*smoothstep(.9,.99,dot(V,uLampe.xyz))/(1.+d*d*.02))*pow(nv,mix(60.,6.,ro))*(1.-ro)*.35;
 s=vec4(sortie(brume(c,V,d,vP.y)),1.);}`;
export const OMBRE_F=T+`in vec2 vUV;uniform sampler2D uT;void main(){if(texture(uT,vUV).a<.45)discard;}`;
export const ARME_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aM;uniform mat4 uP;uniform vec4 uM[3];uniform vec3 uDec;uniform mat3 uVue;out vec3 vV,vN,vW,vO;out vec4 vC,vM;
void main(){vec4 p=vec4(aP+uDec,1.);vO=aP;vV=vec3(dot(uM[0],p),dot(uM[1],p),dot(uM[2],p));vec3 n=vec3(dot(uM[0].xyz,aN.xyz),dot(uM[1].xyz,aN.xyz),dot(uM[2].xyz,aN.xyz));vN=uVue*n;vW=uVue*vV;vC=aC;vM=aM;gl_Position=uP*vec4(vV,1.);}`;
export const ARME_F=T+COM+`in vec3 vV,vN,vW,vO;in vec4 vC,vM;uniform sampler2D uBruit;uniform sampler2DArray uNor;uniform vec3 uSH[4];uniform float uVis,uChaud;out vec4 s;
void main(){vec3 N=normalize(vN),V=normalize(vW),alb=vC.rgb*vC.rgb;float ao=vC.a,me=vM.x,ro=vM.y;int g=int(vM.z*3.+.5);vec4 b=texture(uBruit,vO.zy*2.3+vO.x),f=texture(uBruit,vec2(vO.z*1.1,vO.y*9.+vO.x*7.));
 if(g==0){ro=clamp(ro+(b.r-.5)*.35+(f.g-.5)*.18,.2,.9);alb*=.75+.5*b.g;}else if(g==1){ro+=(b.a-.5)*.15;alb*=.85+.3*b.r;}else if(g==2){vec3 a=abs(N);vec2 u=a.y>a.x&&a.y>a.z?vO.xz:a.x>a.z?vO.zy:vO.xy;vec2 n=texture(uNor,vec3(u*4.5,15.)).xy*2.-1.;N=normalize(N+vec3(n.x,n.y,-n.x)*.55);alb*=.55+.75*b.r;}else ro+=(b.r-.5)*.2;
 vec3 am=max(uSH[0]+.667*(uSH[1]*N.x+uSH[2]*N.y+uSH[3]*N.z),uSH[0]*.2)*ao;float nl=max(dot(N,uSol),0.);vec3 F0=mix(vec3(.04),alb,me),df=alb*(1.-me);vec3 ec=vec3(1.,.62,.28)*uEcl.w*.127/(1.+dot(uEcl.xyz-uCam,uEcl.xyz-uCam)*.22)*max(dot(N,normalize(vec3(0,.2,0)-V*-1.)),0.15);
 vec3 c=df*(am+uSolC*uVis*nl*smoothstep(.15,.6,ao)+ec);float nv=max(dot(N,-V),0.);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);vec3 R=reflect(V,N);float oc=ao*ao*clamp(dot(uSH[0],vec3(1.4)),.08,1.);
 c+=(mix(am*.9,envL(R,ro*6.),smoothstep(-.25,.35,R.y))*oc+ec*2.)*F;if(uVis>.02)c+=F*uSolC*uVis*nl*min(eclat(N,V,uSol,ro)*5.,14.)*smoothstep(.2,.7,ao);
 c+=vec3(1.,.16,.02)*uChaud*smoothstep(-.72,-1.05,vO.z)*smoothstep(-1.19,-1.12,vO.z)*step(vM.z,.1)*smoothstep(.026,.018,abs(vO.y+.144))*.42;s=vec4(sortie(c),1.);}`;
export const CIEL_V=T+`uniform mat4 uInv;out vec3 vD;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vec4 a=uInv*vec4(p,1.,1.),b=uInv*vec4(p,-1.,1.);vD=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(p,.99999,1.);}`;
export const CIEL_F=(cube)=>T+(cube?'uniform vec3 uSol,uBrA,uBrS;uniform float uCielK;vec3 teinteBrume(vec3 V){float s=max(dot(V,uSol),0.),h=max(dot(normalize(V.xz+1e-5),normalize(uSol.xz)),0.);return uBrA+uBrS*(.55*pow(s,5.)+.30*h*h*h);}':COM)+`in vec3 vD;uniform sampler2D uCiel,uBruit;uniform float uAz;uniform vec3 uNuA,uNuB,uNuS,uSolB;uniform vec4 uNuF;out vec4 s;
float h1(float n){return fract(sin(n*127.1)*43758.5);}
void main(){vec3 V=normalize(vD);float az=atan(V.z,V.x)/6.2831853,y=max(V.y,0.);vec3 c=textureLod(uCiel,vec2(az-uAz+.60449,asin(y)/1.5707963*.985+.008),0.).rgb;c=c*c*uCielK;c=c/(1.+max(c.r-2.5,0.)*.25);
 vec3 b=teinteBrume(V);c=mix(c,b,exp(-y*5.5)*.93);
${cube?'if(V.y<0.)c=mix(c,uSolB,smoothstep(0.,-.25,V.y));s=vec4(sqrt(clamp(c/uCielK,0.,1.)),1.);':`float sd=max(dot(V,uSol),0.);{vec2 p=V.xz/(y+.16);vec4 n=texture(uBruit,p*.055+uTemps*.0007),m=texture(uBruit,p*.17+n.rg*.10-uTemps*.0011),k=texture(uBruit,p*.52+m.rg*.08);float e=n.r*.55+m.g*.30+k.r*.15,cv=smoothstep(.36,.66,e),ep=smoothstep(.50,.86,e);vec3 lu=mix(uNuA,uNuB,pow(sd,3.)*.85+.10)*(1.15-.75*ep),so=uNuS+uBrS*pow(sd,4.)*uNuF.x;c=mix(c,mix(lu,so,ep*.85),cv*smoothstep(.0,.16,y)*.90);}c*=.80/uExpo;c+=uSolC*(pow(sd,900.)*3.+pow(sd,60.)*.14);
 for(int i=0;i<2;i++){float k=i==0?64.:41.,u=(az+float(i)*.013)*k,q=floor(u),f=u-q,h=(i==0?.045:.075)+h1(q+float(i)*77.)*(i==0?.085:.12);h-=step(.6,h1(q+3.))*.035*step(.5,fract(f*2.3+h1(q)));h+=.02*step(.93,h1(floor(u*9.)+5.));c=mix(c,b*(i==0?uNuF.y:uNuF.z),step(V.y,h)*(i==0?.75:.85));}
 s=vec4(sortie(c),1.);`}}`;
export const PART_V=T+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;uniform mat4 uVP;uniform vec3 uDr,uHa,uCam;out vec2 vUV;out vec4 vK;out float vA;out vec3 vP;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 x,y;if(a3.w>0.){y=normalize(a3.xyz)*a3.w;x=normalize(cross(y,a0.xyz-uCam))*a0.w;}else{float c=cos(a1.x),s=sin(a1.x);x=(uDr*c+uHa*s)*a0.w;y=(uHa*c-uDr*s)*a0.w*a1.y;}
 vP=a0.xyz+x*q.x+y*q.y;gl_Position=uVP*vec4(vP,1.);float k=a1.z;vec2 u=q*.5+.5;if(k<32.)vUV=(vec2(mod(k,8.),7.-floor(k/8.))+u)/8.;else{k-=32.;vUV=(vec2(mod(k,4.),1.-floor(k/4.))+u)/4.;}vK=a2;vA=a1.w;}`;
export const PART_F=T+COM+`in vec2 vUV;in vec4 vK;in float vA;in vec3 vP;uniform sampler2D uT;out vec4 s;void main(){vec4 t=texture(uT,vUV);vec3 D=vP-uCam;float d=length(D),a=t.a*vK.a*smoothstep(.15,.9,d);if(a<.004)discard;vec3 c=t.rgb*t.rgb*vK.rgb;float f=exp(-d*uDens);vec3 e=sortie(c*f)*a,n=sortie(brume(c,D/d,d,vP.y))*a;s=vec4(mix(n,e,vA),a*(1.-vA));}`;
// pluie : traits tirés dans un volume qui suit le joueur, sans aucune donnée ; rien sous les toits
export const PLUIE_V=T+`uniform mat4 uVP;uniform vec3 uCam;uniform float uTemps;uniform vec4 uAbri[2],uTrou;out vec2 vUV;out float vA;
vec3 h3(float n){return fract(sin(vec3(n*12.9898,n*78.233,n*39.425))*43758.5453);}
void main(){float i=float(gl_InstanceID);vec3 r=h3(i+1.),B=vec3(17.,9.,17.);float v=8.5+r.x*3.;vec3 p=r*B;p.y-=uTemps*v;p.x+=uTemps*1.3;p=mod(p-uCam,B)-B*vec3(.5,.42,.5)+uCam;float s=1.;for(int k=0;k<2;k++)if(p.x>uAbri[k].x&&p.z>uAbri[k].y&&p.x<uAbri[k].z&&p.z<uAbri[k].w)s=0.;if(p.x>uTrou.x&&p.z>uTrou.y&&p.x<uTrou.z&&p.z<uTrou.w)s=1.;
 vec3 d=normalize(vec3(1.3,-v,0.)),x=normalize(cross(d,p-uCam));vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);float l=distance(p,uCam);vUV=q;vA=s*smoothstep(.7,2.2,l)*smoothstep(8.5,4.,l);p+=x*(q.x-.5)*(.0045+.0011*l)-d*q.y*.42;gl_Position=uVP*vec4(p,1.);if(s<.5)gl_Position=vec4(2.,2.,2.,1.);}`;
export const PLUIE_F=T+`in vec2 vUV;in float vA;uniform vec3 uC;out vec4 s;void main(){float a=vA*(1.-abs(vUV.x*2.-1.))*vUV.y*(1.-vUV.y)*4.;s=vec4(uC*a,a*.25);}`;
export const TACHE_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec2 aUV;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform vec3 uCam;uniform float uDens;out vec2 vUV;out vec4 vC;void main(){vUV=aUV;vC=vec4(aC.rgb,aC.a*exp(-distance(aP,uCam)*uDens*1.3));gl_Position=uVP*vec4(aP,1.);gl_Position.z-=.0004*gl_Position.w;}`;
export const TACHE_F=T+`in vec2 vUV;in vec4 vC;uniform sampler2D uT;out vec4 s;void main(){float a=texture(uT,vUV).a*vC.a;s=vec4(mix(vec3(1.),vC.rgb,a),1.);}`;
const PLEIN=T+`out vec2 vUV;void main(){vUV=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(vUV*2.-1.,0.,1.);}`;
export const PLEIN_V=PLEIN;
export const SEUIL_F=T+`in vec2 vUV;uniform sampler2D uT;uniform vec2 uPx;out vec4 s;void main(){vec3 c=(texture(uT,vUV+uPx*vec2(1,1)).rgb+texture(uT,vUV+uPx*vec2(-1,1)).rgb+texture(uT,vUV+uPx*vec2(1,-1)).rgb+texture(uT,vUV+uPx*vec2(-1,-1)).rgb)*.25;s=vec4(c,1.);}`;
export const FLOU_F=T+`in vec2 vUV;uniform sampler2D uT;uniform vec2 uPx;out vec4 s;void main(){s=texture(uT,vUV)*.227+(texture(uT,vUV+uPx*1.3846)+texture(uT,vUV-uPx*1.3846))*.316+(texture(uT,vUV+uPx*3.2308)+texture(uT,vUV-uPx*3.2308))*.0703;}`;
export const FLOUS_F=FLOU_F.replace(/}\s*$/,'float l=max(s.r,max(s.g,s.b));s.rgb*=smoothstep(.70,.98,l);}');
export const RAYONS_F=T+`in vec2 vUV;uniform sampler2D uT;uniform vec3 uS;out vec4 s;void main(){vec2 d=(uS.xy-vUV)/20.,u=vUV+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);vec3 c=vec3(0);float w=1.;for(int i=0;i<20;i++){c+=texture(uT,u).rgb*w;w*=.95;u+=d;}s=vec4(c/13.*uS.z,1.);}`;
export const FINAL_F=(fxaa)=>T+`in vec2 vUV;uniform sampler2D uT,uB,uR;uniform vec2 uPx;uniform float uTemps,uMal,uNet;uniform vec2 uRay;uniform vec3 uHauts,uRayC;out vec4 s;
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec3 c=texture(uT,vUV).rgb,n=texture(uT,vUV+vec2(0,uPx.y)).rgb,b=texture(uT,vUV-vec2(0,uPx.y)).rgb,e=texture(uT,vUV+vec2(uPx.x,0)).rgb,o=texture(uT,vUV-vec2(uPx.x,0)).rgb;
${fxaa?`float lc=lu(c),ln=lu(n),lb=lu(b),le=lu(e),lo=lu(o),mi=min(lc,min(min(ln,lb),min(le,lo))),ma=max(lc,max(max(ln,lb),max(le,lo)));if(ma-mi>max(.045,ma*.11)){vec2 g=vec2(lb+lc*.0-ln,le-lo);g=vec2(-(ln-lb),(le-lo));float r=1./(min(abs(g.x),abs(g.y))+.04);g=clamp(g*r,-4.,4.)*uPx;vec3 a=.5*(texture(uT,vUV-g*.1667).rgb+texture(uT,vUV+g*.1667).rgb);vec3 k=a*.5+.25*(texture(uT,vUV-g*.5).rgb+texture(uT,vUV+g*.5).rgb);float l=lu(k);c=(l<mi||l>ma)?a:k;}else`:''}
 {vec3 q=c*4.-n-b-e-o;c=clamp(c+q*uNet,min(c,min(min(n,b),min(e,o))),max(c,max(max(n,b),max(e,o))));}
 vec3 bl=texture(uB,vUV).rgb;c=1.-(1.-c)*(1.-bl*.55);c+=texture(uR,vUV).rgb*uRayC*uRay.x;
 float l=lu(c);c=mix(vec3(l),c,.90);c=mix(c*vec3(.93,1.,1.05),c*uHauts,smoothstep(.15,.75,l));c=c*c*(3.-2.*c)*.26+c*.74;
 vec2 v=vUV-.5;float vi=dot(v,v);c*=1.-vi*.62;c=mix(c,vec3(lu(c))*vec3(.75,.10,.07)+vec3(.10,0.,0.),uMal*smoothstep(.06,.42,vi+.10*uMal));
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTemps)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.032;s=vec4(c,1.);}`;
