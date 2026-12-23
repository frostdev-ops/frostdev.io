// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-lines.spv. Do not edit.
const f=Math.fround;
const sin=Math.sin;
const cos=Math.cos;
const acos=Math.acos;
const atan2=Math.atan2;
const exp=Math.exp;
const pow=Math.pow;
const sqrt=Math.sqrt;
const floor=Math.floor;
const abs=Math.abs;
const imul=Math.imul;
const part=(x)=>x-Math.floor(x);
const unit=(x)=>x>0?x<1?x:1:0;
const clamp=(x,a,b)=>{const y=x>a?x:a;return y<b?y:b;};
const most=(x,y)=>x>y||y!==y?x:y;
const least=(x,y)=>x<y||y!==y?x:y;
function spawn0(S,o,R,i,C,t){
const a=R[i];
const b=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const c=f(f(f(f((b>>>22^b)>>>0)*2.3283064365386963e-10)*.9980000257492065)+.0010000000474974513);
const d=imul(a,747796405)+-1403630843|0;
S[o+0]=C[1];
S[o+1]=C[2];
S[o+2]=C[3];
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=0;
S[o+8]=0;
S[o+9]=0;
S[o+10]=c;
R[i]=d;
return true;
}
function update0(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=false,v=false,w=0,aa=0,ab=0,ac=0,ad=0,ak=0;
l0:{
const ae=S[o+7];
const af=S[o+9];
const ag=S[o+10];
const ah=R[i];
const aj=C[0];
ak=f(f(S[o+8]-f(af*aj))+f(aj*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(af===2){
u=true;
q=ah;
p=ag;
n=1;
m=ae;
k=0;
j=S[o+6];
h=S[o+5];
g=S[o+4];
e=S[o+2];
d=S[o+1];
c=S[o+0];
break l0;
}
}
{
if(af===1){
const am=ah-979107840|0;
const an=imul((ah>>>(((ah>>>28)+4|0)&31)|0)^ah,277803737);
w=imul(ah,747796405)+-1403630843|0;
aa=0;
b=f(ag+(am>>>0<4096>>>0?f(am>>>0):floor(f(f(f((an>>>22^an)>>>0)*2.3283064365386963e-10)*4096))));
a=ae;
}else{
w=ah;
aa=af;
b=ag;
a=ae;
}
}
{
if(ak>=a){
v=false;
}else{
v=true;
}
}
const ap=C[19];
const aq=C[24];
const au=C[25];
const av=C[26];
const aw=C[29];
const ax=f(ak+.019999999552965164);
const ay=f(b-floor(b));
const az=f(part(f(ay*127.62999725341797)));
const ba=f(part(f(ay*2309.429931640625)));
const bb=f(part(f(f(ay*41.16999816894531)+f(az*3.0999999046325684))));
const bc=f(part(f(f(az*53.709999084472656)+f(ba*11.300000190734863))));
const bd=f(aq*ay);
const be=f(au*f(.8199999928474426+f(.36000001430511475*az)));
const bf=f(pow(unit(f(f(ax-bd)/be)),1.75));
const bg=f(1-bf);
const bh=f(bg*f(1-bg));
const bj=f(6.2831854820251465*f(f(1.25*bg)+f(1.5*ax)));
const bk=f(.6000000238418579+f(.800000011920929*bc));
const bm=f(6.2831854820251465*f(bb+f(f(.8999999761581421*bf)*bk)));
const bn=f(sqrt(f(.07999999821186066+f(.9200000166893005*ba))));
const bp=f(f(av*f(.1599999964237213*(1-f(pow(bg,.800000011920929)))+1*f(pow(bg,.800000011920929))))*bn);
const bq=f(.6000000238418579*bc);
const bu=f(bg*bg);
const bv=f(f(ba-.5)*.8999999761581421);
const bw=f(10*C[8]);
const bx=f(pow(unit(f(f(ak-bd)/be)),1.75));
const bz=f(1-bx);
const ca=f(bz*f(1-bz));
const cb=f(6.2831854820251465*f(f(1.25*bz)+f(1.5*ak)));
const cc=f(6.2831854820251465*f(bb+f(f(.8999999761581421*bx)*bk)));
const cd=f(f(av*f(.1599999964237213*(1-f(pow(bz,.800000011920929)))+1*f(pow(bz,.800000011920929))))*bn);
const ce=f(bz*bz);
const cf=f(f(f(f(f(1.100000023841858*ca)*f(sin(cb)))+f(f(cos(cc))*cd))*ap)+0);
const cg=f(f(f(f(ca*f(f(.75*f(cos(f(cb+.6000000238418579))))-.699999988079071))+f(f(f(f(f(sin(cc))*cd)*.8500000238418579)+aw)-f(f(f(bq*ce)*ce)*ce)))*ap)+0);
const ch=f(f(f(0+f(f(bv*ce)*ce))*ap)+f(bz*bw));
const cj=f(f(f(f(f(f(1.100000023841858*bh)*f(sin(bj)))+f(f(cos(bm))*bp))*ap)+0)-cf);
const ck=f(f(f(f(f(bh*f(f(.75*f(cos(f(bj+.6000000238418579))))-.699999988079071))+f(f(f(f(f(sin(bm))*bp)*.8500000238418579)+aw)-f(f(f(bq*bu)*bu)*bu)))*ap)+0)-cg);
const cm=f(f(f(f(0+f(f(bv*bu)*bu))*ap)+f(bg*bw))-ch);
{
if(f(cj*cj+ck*ck+cm*cm)<9.999999974752427e-7){
ad=-1;
ac=0;
ab=0;
}else{
ad=cm;
ac=ck;
ab=cj;
}
}
const cn=C[4];
const cp=C[5];
const cq=C[6];
const cu=C[7];
const cv=C[28];
const cw=false?f(ak/a):ak;
const cx=f(f(cp*ad-cq*ac)+f(ab*cu));
const cy=f(f(cq*ab-cn*ad)+f(ac*cu));
const cz=f(f(cn*ac-cp*ab)+f(ad*cu));
const da=f(f(cp*ch-cq*cg)+f(cf*cu));
const db=f(f(cq*cf-cn*ch)+f(cg*cu));
const dc=f(f(cn*cg-cp*cf)+f(ch*cu));
u=v;
q=w;
p=b;
n=aa;
m=a;
k=least(f(f((cv>0?f(f(64*bc)+f(50*cw)):f(f(-cv*.9990000128746033)*unit(f(f(cw-f(aq*ay))/f(au*f(.8199999928474426+f(.36000001430511475*az)))))))+0)*.009999999776482582),f(.9900000095367432*a));
j=f(ad+f(f(cn*cy-cp*cx)*2));
h=f(ac+f(f(cq*cx-cn*cz)*2));
g=f(ab+f(f(cp*cz-cq*cy)*2));
e=f(C[3]+f(ch+f(f(cn*db-cp*da)*2)));
d=f(C[2]+f(cg+f(f(cq*da-cn*dc)*2)));
c=f(C[1]+f(cf+f(f(cp*dc-cq*db)*2)));
}
S[o+0]=c;
S[o+1]=d;
S[o+2]=e;
S[o+4]=g;
S[o+5]=h;
S[o+6]=j;
S[o+3]=k;
S[o+7]=m;
S[o+8]=ak;
S[o+9]=n;
S[o+10]=p;
R[i]=q;
return u;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0;
l0:{
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[4];
const an=L[5];
const ap=L[6];
const aq=L[3];
const au=L[7];
{
if(S[o+9]>.05000000074505806){
k=false;
j=au;
h=aq;
g=ap;
e=an;
d=am;
c=ak;
b=aj;
a=ah;
break l0;
}
}
const av=f(f(f(C[23]-0)*8)+.10000000149011612)|0;
const aw=(av&2)!==0;
const ax=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ay=C[16]>.019999999552965164?C[16]:.019999999552965164;
const az=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(aw||(av&4)!==0){
const ba=aw?.20000000298023224:.5;
w=f(am*f(f(1*(1-ba)+ax*ba)/ax));
v=f(an*f(f(1*(1-ba)+ay*ba)/ay));
u=f(ap*f(f(1*(1-ba)+az*ba)/az));
}else{
w=am;
v=an;
u=ap;
}
}
{
if((av&1)!==0){
const bb=f(w/ax);
const bc=f(v/ay);
const bd=f(u/az);
const be=most(ax,most(ay,az));
const bf=f(f(f(bb*.3499999940395355+bc*.550000011920929+bd*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(ax*.3499999940395355+ay*.550000011920929+az*.10000000149011612)/be),.07999999821186066,1),-.3799999952316284)));
const bg=unit(f(3*f(1-f(least(ax,least(ay,az))/be))));
q=f(bd*(1-bg)+f(f(az*bf)/be)*bg);
aa=f(bc*(1-bg)+f(f(ay*bf)/be)*bg);
ab=f(bb*(1-bg)+f(f(ax*bf)/be)*bg);
}else{
q=u;
aa=v;
ab=w;
}
}
const bh=S[o+8];
const bj=f(S[o+10]-floor(S[o+10]));
const bk=f(part(f(bj*127.62999725341797)));
const bm=f(part(f(f(bj*41.16999816894531)+f(bk*3.0999999046325684))));
const bn=C[27];
const bp=bn>0;
{
if(false||true&&bp||false||false){
l5:{
const bq=S[o+4];
const bu=S[o+5];
const bv=S[o+6];
const bw=most(f(sqrt(bq*bq+bu*bu+bv*bv)),.000009999999747378752);
const bx=f(bu/bw);
const bz=f(1-f(bx*bx));
const ca=f(cos(au));
const cb=f(bx*.9269999861717224);
const cc=f(ca*ca);
const cd=f(sin(au));
const ce=f(f(f(.140625*cd)*cd)+cc);
const cf=f(f(f(ca*cb)+f(sqrt(most(f(f(f(cc*cb)*cb)-f(ce*f(f(cb*cb)-f(f(bz*.375)*.375)))),0))))/ce);
{
if(bz<.019999999552965164||cf<.00009999999747378752){
n=au;
af=unit(cf);
break l5;
}
}
const cg=f(bq/bw);
const ch=f(bv/bw);
const cj=f(-cd*cf);
const ck=f(ca*cf);
const cm=f(S[o+0]-C[1]);
const cn=f(S[o+1]-C[2]);
const cp=f(S[o+2]-C[3]);
const cq=f(f(ck-cb)/.375);
const cu=f(f(f(cj*cg)+f(cq*ch))/bz);
const cv=f(f(f(cj*ch)-f(cq*cg))/bz);
const cw=f(cm*-cv+cp*cu);
const cx=most(f(f(f(6+f(1.2000000476837158*f(sqrt(cm*cm+cn*cn+cp*cp))))+f(cw*.9269999861717224))-f(cn*.375)),1);
const cy=f(f(cq*.9269999861717224)-f(bx*.375));
const cz=f(cj-f(f(f(cm*cu+cp*cv)/cx)*cy));
const da=f(ck-f(f(f(f(cw*.375)+f(cn*.9269999861717224))/cx)*cy));
n=f(atan2(-cz,da));
af=least(f(sqrt(cz*cz+da*da)),1);
}
m=n;
ae=af;
}else{
m=f(f(6.2831854820251465*bj)+f(f(f(bm-.5)*5)*bh));
ae=1;
}
}
const db=f(f(bh-f(C[24]*bj))/f(C[25]*f(.8199999928474426+f(.36000001430511475*bk))));
const dc=C[8]>.0010000000474974513?C[8]:.0010000000474974513;
const dd=f(sqrt(f(1-f(pow(unit(db),1.75)))));
const de=f(f(f(.699999988079071+f(.6000000238418579*bm))*f(.3499999940395355*(1-unit(f(db*7)))+1*unit(f(db*7))))*f(.4000000059604645*(1-dd)+1*dd));
const df=f(f(ah/dc)*de);
const dg=f(f(ak/dc)*de);
{
if(bp){
ac=dg;
ad=f(f(df*1.2000000476837158)*(1-ae)+f(f(f(bn*C[19])*f(.699999988079071+f(.6000000238418579*f(part(f(f(bk*53.709999084472656)+f(f(part(f(bj*2309.429931640625)))*11.300000190734863)))))))*f(.5*(1-dd)+1*dd))*ae);
ag=df;
}else{
ac=dg;
ad=f(f(aj/dc)*de);
ag=df;
}
}
const dh=f(aq*f(unit(f(db*9))*unit(f(f(1-db)*7))));
{
if(C[28]<0){
p=f(dh*f(1-f(f(f(.75*bj)*bj)*bj)));
}else{
p=dh;
}
}
const dj=f(.7200000286102295*(1-bk)+1.1799999475479126*bk);
k=db>0&&db<1;
j=m;
h=p;
g=f(q*dj);
e=f(aa*dj);
d=f(ab*dj);
c=ac;
b=ad;
a=ag;
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function update1(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ag=0;
l0:{
const ab=S[o+7];
const ac=S[o+9];
const ad=S[o+10];
const ae=R[i];
const af=C[0];
ag=f(f(S[o+8]-f(ac*af))+f(af*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(ac===2){
q=true;
p=ae;
n=ad;
m=1;
k=ab;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(ac===1){
const ah=ae-979107840|0;
const aj=imul((ae>>>(((ae>>>28)+4|0)&31)|0)^ae,277803737);
v=imul(ae,747796405)+-1403630843|0;
w=f(ad+(ah>>>0<4096>>>0?f(ah>>>0):floor(f(f(f((aj>>>22^aj)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=ab;
}else{
v=ae;
w=ad;
aa=ac;
a=ab;
}
}
{
if(ag>=a){
u=false;
}else{
u=true;
}
}
const ak=C[4];
const am=C[5];
const an=C[6];
const ap=C[7];
const aq=C[19];
const au=C[27];
const av=f(w-floor(w));
const aw=f(part(f(av*127.62999725341797)));
const ax=f(part(f(av*2309.429931640625)));
const ay=f(part(f(f(aw*53.709999084472656)+f(ax*11.300000190734863))));
const az=f(f(am*-1-an*0)+f(0*ap));
const ba=f(f(an*0-ak*-1)+f(0*ap));
const bb=f(f(ak*0-am*0)+f(-1*ap));
const bc=f(.05999999865889549+f(.8600000143051147*aw));
const bd=f(bc*f(1-bc));
const be=f(f(C[24]*(1-av)+C[25]*av)+f(C[26]*f(pow(f(.9399999976158142-f(.8600000143051147*aw)),.5699999928474426))));
const bf=f(6.2831854820251465*f(f(1.25*bc)+f(1.5*be)));
const bg=f(6.2831854820251465*f(part(f(f(av*41.16999816894531)+f(aw*3.0999999046325684)))));
const bh=f(cos(bg));
const bj=f(sqrt(ay));
const bk=f(ag-be);
const bm=bk>0?bk:0;
const bn=f(f(f(f(f(f(1.100000023841858*bd)*f(sin(bf)))+f(f(bh*au)*bj))+f(f(bh*.699999988079071)*bm))*aq)+0);
const bp=f(f(f(f(f(bd*f(f(.75*f(cos(f(bf+.6000000238418579))))-.699999988079071))+f(f(f(.699999988079071*f(sin(bg)))*au)*bj))+f(f(f(.5+f(.8999999761581421*ax))*bm)-f(f(4.900000095367432*bm)*bm)))*aq)+0);
const bq=f(f(f(f(0+f(f(0*au)*bj))+0)*aq)+f(f(bc*f(10*C[8]))-f(f(7*f(.3499999940395355+f(.6499999761581421*ax)))*f((bk<0?bk:0)+f(f(1-f(exp(f(-1.600000023841858*bm))))/1.600000023841858)))));
const bu=f(f(am*bq-an*bp)+f(bn*ap));
const bv=f(f(an*bn-ak*bq)+f(bp*ap));
const bw=f(f(ak*bp-am*bn)+f(bq*ap));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f(f(f(64*ay)+f(40*(false?f(ag/a):ag)))+0)*.009999999776482582),f(.9900000095367432*a));
h=f(-1+f(f(ak*ba-am*az)*2));
g=f(0+f(f(an*az-ak*bb)*2));
e=f(0+f(f(am*bb-an*ba)*2));
d=f(C[3]+f(bq+f(f(ak*bv-am*bu)*2)));
c=f(C[2]+f(bp+f(f(an*bu-ak*bw)*2)));
b=f(C[1]+f(bn+f(f(am*bw-an*bv)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ag;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=false,k=0,m=0,n=0,p=0,q=0,u=0;
l0:{
const v=L[0];
const w=L[1];
const aa=L[2];
const ab=L[4];
const ac=L[5];
const ad=L[6];
{
if(S[o+9]>.05000000074505806){
j=false;
h=L[7];
g=ad;
e=ac;
d=ab;
c=aa;
b=w;
a=v;
break l0;
}
}
const ae=f(f(f(C[23]-1)*8)+.10000000149011612)|0;
const af=(ae&2)!==0;
const ag=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ah=C[16]>.019999999552965164?C[16]:.019999999552965164;
const aj=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(af||(ae&4)!==0){
const ak=af?.20000000298023224:.5;
p=f(ab*f(f(1*(1-ak)+ag*ak)/ag));
n=f(ac*f(f(1*(1-ak)+ah*ak)/ah));
m=f(ad*f(f(1*(1-ak)+aj*ak)/aj));
}else{
p=ab;
n=ac;
m=ad;
}
}
{
if((ae&1)!==0){
const am=f(p/ag);
const an=f(n/ah);
const ap=f(m/aj);
const aq=most(ag,most(ah,aj));
const au=f(f(f(am*.3499999940395355+an*.550000011920929+ap*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(ag*.3499999940395355+ah*.550000011920929+aj*.10000000149011612)/aq),.07999999821186066,1),-.3799999952316284)));
const av=unit(f(3*f(1-f(least(ag,least(ah,aj))/aq))));
k=f(ap*(1-av)+f(f(aj*au)/aq)*av);
q=f(an*(1-av)+f(f(ah*au)/aq)*av);
u=f(am*(1-av)+f(f(ag*au)/aq)*av);
}else{
k=m;
q=n;
u=p;
}
}
const aw=S[o+8];
const ax=f(S[o+10]-floor(S[o+10]));
const ay=f(part(f(ax*127.62999725341797)));
const az=f(part(f(f(ax*41.16999816894531)+f(ay*3.0999999046325684))));
const ba=f(aw-f(f(C[24]*(1-ax)+C[25]*ax)+f(C[26]*f(pow(f(.9399999976158142-f(.8600000143051147*ay)),.5699999928474426)))));
const bb=f(.75+f(.5*f(part(f(ax*2309.429931640625)))));
const bc=C[8]>.0010000000474974513?C[8]:.0010000000474974513;
const bd=f(f(f(.550000011920929+f(f(.8999999761581421*az)*az))*unit(f(f(ba+.11999999731779099)*9)))*unit(f(f(S[o+7]-aw)*8)));
j=ba>-.11999999731779099;
h=f(f(6.2831854820251465*ax)+f(f(f(az-.5)*5)*aw));
g=f(k*bb);
e=f(q*bb);
d=f(u*bb);
c=f(f(aa/bc)*bd);
b=f(f(w/bc)*bd);
a=f(f(v/bc)*bd);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[7]=h;
return j;
}
function update2(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ag=0;
l0:{
const ab=S[o+7];
const ac=S[o+9];
const ad=S[o+10];
const ae=R[i];
const af=C[0];
ag=f(f(S[o+8]-f(ac*af))+f(af*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(ac===2){
q=true;
p=ae;
n=ad;
m=1;
k=ab;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(ac===1){
const ah=ae-979107840|0;
const aj=imul((ae>>>(((ae>>>28)+4|0)&31)|0)^ae,277803737);
v=imul(ae,747796405)+-1403630843|0;
w=f(ad+(ah>>>0<4096>>>0?f(ah>>>0):floor(f(f(f((aj>>>22^aj)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=ab;
}else{
v=ae;
w=ad;
aa=ac;
a=ab;
}
}
{
if(ag>=a){
u=false;
}else{
u=true;
}
}
const ak=C[4];
const am=C[5];
const an=C[6];
const ap=C[7];
const aq=C[19];
const au=C[24];
const av=C[25];
const aw=C[27];
const ax=f(w-floor(w));
const ay=f(part(f(ax*2309.429931640625)));
const az=f(.10000000149011612*f(part(f(f(f(part(f(ax*127.62999725341797)))*53.709999084472656)+f(ay*11.300000190734863)))));
const ba=f(f(am*1-an*0)+f(0*ap));
const bb=f(f(an*0-ak*1)+f(0*ap));
const bc=f(f(ak*0-am*0)+f(1*ap));
const bd=f(6.2831854820251465*ax);
const be=f(f(1-f(exp(f(-3*most(f(f(ag-av)-az),0)))))/3);
const bf=f(f(f(f(f(cos(bd))*aw)*be)*aq)+0);
const bg=f(f(f(f(f(f(f(sin(bd))*.5)*aw)+C[28])*be)*aq)+0);
const bh=f(f(f(f(f((au>.5?-1:1)*aw)*f(.4000000059604645+ay))*be)*aq)+f(au*f(10*C[8])));
const bj=f(f(am*bh-an*bg)+f(bf*ap));
const bk=f(f(an*bf-ak*bh)+f(bg*ap));
const bm=f(f(ak*bg-am*bf)+f(bh*ap));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f(f(f(C[29]*.9990000128746033)*unit(f(f(f((false?f(ag/a):ag)-av)-az)/C[26])))+0)*.009999999776482582),f(.9900000095367432*a));
h=f(1+f(f(ak*bb-am*ba)*2));
g=f(0+f(f(an*ba-ak*bc)*2));
e=f(0+f(f(am*bc-an*bb)*2));
d=f(C[3]+f(bh+f(f(ak*bk-am*bj)*2)));
c=f(C[2]+f(bg+f(f(an*bj-ak*bm)*2)));
b=f(C[1]+f(bf+f(f(am*bm-an*bk)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ag;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0;
l0:{
const w=L[0];
const aa=L[1];
const ab=L[2];
const ac=L[4];
const ad=L[5];
const ae=L[6];
const af=L[3];
{
if(S[o+9]>.05000000074505806){
k=false;
j=L[7];
h=af;
g=ae;
e=ad;
d=ac;
c=ab;
b=aa;
a=w;
break l0;
}
}
const ag=f(f(f(C[23]-2)*8)+.10000000149011612)|0;
const ah=(ag&2)!==0;
const aj=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ak=C[16]>.019999999552965164?C[16]:.019999999552965164;
const am=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(ah||(ag&4)!==0){
const an=ah?.20000000298023224:.5;
q=f(ac*f(f(1*(1-an)+aj*an)/aj));
p=f(ad*f(f(1*(1-an)+ak*an)/ak));
n=f(ae*f(f(1*(1-an)+am*an)/am));
}else{
q=ac;
p=ad;
n=ae;
}
}
{
if((ag&1)!==0){
const ap=f(q/aj);
const aq=f(p/ak);
const au=f(n/am);
const av=most(aj,most(ak,am));
const aw=f(f(f(ap*.3499999940395355+aq*.550000011920929+au*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(aj*.3499999940395355+ak*.550000011920929+am*.10000000149011612)/av),.07999999821186066,1),-.3799999952316284)));
const ax=unit(f(3*f(1-f(least(aj,least(ak,am))/av))));
m=f(au*(1-ax)+f(f(am*aw)/av)*ax);
u=f(aq*(1-ax)+f(f(ak*aw)/av)*ax);
v=f(ap*(1-ax)+f(f(aj*aw)/av)*ax);
}else{
m=n;
u=p;
v=q;
}
}
const ay=S[o+8];
const az=f(S[o+10]-floor(S[o+10]));
const ba=f(part(f(az*127.62999725341797)));
const bb=f(part(f(f(az*41.16999816894531)+f(ba*3.0999999046325684))));
const bc=f(f(f(ay-C[25])-f(.10000000149011612*f(part(f(f(ba*53.709999084472656)+f(f(part(f(az*2309.429931640625)))*11.300000190734863))))))/C[26]);
const bd=f(.75*(1-ba)+1.100000023841858*ba);
const be=C[8]>.0010000000474974513?C[8]:.0010000000474974513;
const bf=f(f(.6499999761581421+f(.699999988079071*bb))*f(.3499999940395355*(1-f(1-f(pow(f(1-unit(bc)),3))))+1*f(1-f(pow(f(1-unit(bc)),3)))));
k=bc>0&&bc<1;
j=f(f(6.2831854820251465*az)+f(f(f(bb-.5)*5)*ay));
h=f(af*f(unit(f(bc*8))*f(1-bc)));
g=f(m*bd);
e=f(u*bd);
d=f(v*bd);
c=f(f(ab/be)*bf);
b=f(f(aa/be)*bf);
a=f(f(w/be)*bf);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function spawn3(S,o,R,i,C,t){
const a=R[i];
const b=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const c=f(f(f(f((b>>>22^b)>>>0)*2.3283064365386963e-10)*.9980000257492065)+.0010000000474974513);
S[o+0]=C[1];
S[o+1]=C[2];
S[o+2]=C[3];
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=0;
S[o+8]=0;
S[o+9]=2;
S[o+10]=c;
R[i]=979107840;
return true;
}
function update3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,ay=0,ey=0;
l0:{
const aq=S[o+7];
const au=S[o+9];
const av=S[o+10];
const aw=R[i];
const ax=C[0];
ay=f(f(S[o+8]-f(au*ax))+f(ax*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(au===2){
q=true;
p=aw;
n=av;
m=1;
k=aq;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(au===1){
const az=aw-979107840|0;
const ba=imul((aw>>>(((aw>>>28)+4|0)&31)|0)^aw,277803737);
v=imul(aw,747796405)+-1403630843|0;
w=f(av+(az>>>0<4096>>>0?f(az>>>0):floor(f(f(f((ba>>>22^ba)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=aq;
}else{
v=aw;
w=av;
aa=au;
a=aq;
}
}
{
if(ay>=a){
u=false;
}else{
u=true;
}
}
const bb=floor(w);
const bc=most(floor(f(f(C[25]*(C[22]<1?C[22]:1))+.009999999776482582)),4);
{
const bd=C[19];
const be=C[24];
const bf=be>.5;
const bg=f(f(f(bb-f(bc*floor(f(bb/bc))))+.5)/bc);
const bh=f(.5/bc);
const bj=f(bg+bh);
const bk=f(10*C[8]);
const bm=f(bj*bk);
const bn=most(f(4.199999809265137*bd),f(bk/3.200000047683716));
const bp=f(2.299999952316284*ay);
const bq=f(6.2831854820251465*f(f(bm/bn)-bp));
const bu=f(sqrt(unit(f(f(4*bj)*f(1-bj)))));
const bv=unit(f(f(ay-.23999999463558197)/.2199999988079071));
const bw=f(1-f(f(bv*bv)*f(3-f(2*bv))));
const bx=f(f(.30000001192092896*bw)+.04500000178813934);
const bz=f(.2199999988079071*bw);
const ca=f(f(1.0800000429153442*f(1-f(pow(f(1-unit(f(ay/.30000001192092896))),2.200000047683716))))-.05999999865889549);
const cb=f(f(bu*bx)+f(f(bz*f(exp(f(-9*abs(f(ca-bj))))))*unit(f(bj*6))));
const cc=most(f(ay-.46000000834465027),0);
const cd=ay>.46000000834465027?f(f(exp(f(-7*cc)))*f(cos(f(46*cc)))):0;
const ce=f(f(f(cos(bq))*cb)+f(f(.05999999865889549*bu)*cd));
const cf=unit(f(f(ay-.949999988079071)/.25));
const cg=f(f(.2800000011920929*bw)-f(.23999999463558197*f(f(cf*cf)*f(3-f(2*cf)))));
const ch=f(f(f(f(f(sin(bq))*cb)*.8999999761581421)+f(f(bu*bu)*cg))-f(f(.10000000149011612*bu)*cd));
{
if(bf){
const cj=f(6.2831854820251465*f(f(f(f(bm/most(f(1.5499999523162842*bd),f(bk/7)))*(be>1.5?-1:1))+f(.5*be))+.20000000298023224));
const ck=unit(f(ay/.46000000834465027));
const cm=f(1.7999999523162842*(1-f(f(ck*ck)*f(3-f(2*ck))))+1*f(f(ck*ck)*f(3-f(2*ck))));
const cn=unit(f(bj*8));
const cp=unit(f(f(1.0299999713897705-bj)*9));
af=f(ch+f(f(f(f(f(sin(cj))*.125)*cm)*cn)*cp));
ah=f(ce+f(f(f(f(f(cos(cj))*.125)*cm)*cn)*cp));
}else{
af=ch;
ah=ce;
}
}
const cq=f(bg-bh);
const cu=f(cq*bk);
const cv=f(6.2831854820251465*f(f(cu/bn)-bp));
const cw=f(sqrt(unit(f(f(4*cq)*f(1-cq)))));
const cx=f(f(cw*bx)+f(f(bz*f(exp(f(-9*abs(f(ca-cq))))))*unit(f(cq*6))));
const cy=f(f(f(cos(cv))*cx)+f(f(.05999999865889549*cw)*cd));
const cz=f(f(f(f(f(sin(cv))*cx)*.8999999761581421)+f(f(cw*cw)*cg))-f(f(.10000000149011612*cw)*cd));
{
if(bf){
const da=f(6.2831854820251465*f(f(f(f(cu/most(f(1.5499999523162842*bd),f(bk/7)))*(be>1.5?-1:1))+f(.5*be))+.20000000298023224));
const db=unit(f(ay/.46000000834465027));
const dc=f(1.7999999523162842*(1-f(f(db*db)*f(3-f(2*db))))+1*f(f(db*db)*f(3-f(2*db))));
const dd=unit(f(cq*8));
const de=unit(f(f(1.0299999713897705-cq)*9));
ae=f(cz+f(f(f(f(f(sin(da))*.125)*dc)*dd)*de));
ag=f(cy+f(f(f(f(f(cos(da))*.125)*dc)*dd)*de));
}else{
ae=cz;
ag=cy;
}
}
const df=f(bg*bk);
const dg=f(6.2831854820251465*f(f(df/bn)-bp));
const dh=f(sqrt(unit(f(f(4*bg)*f(1-bg)))));
const dj=f(f(dh*bx)+f(f(bz*f(exp(f(-9*abs(f(ca-bg))))))*unit(f(bg*6))));
const dk=f(f(f(cos(dg))*dj)+f(f(.05999999865889549*dh)*cd));
const dm=f(f(f(f(f(sin(dg))*dj)*.8999999761581421)+f(f(dh*dh)*cg))-f(f(.10000000149011612*dh)*cd));
{
if(bf){
const dn=f(6.2831854820251465*f(f(f(f(df/most(f(1.5499999523162842*bd),f(bk/7)))*(be>1.5?-1:1))+f(.5*be))+.20000000298023224));
const dp=unit(f(ay/.46000000834465027));
const dq=f(1.7999999523162842*(1-f(f(dp*dp)*f(3-f(2*dp))))+1*f(f(dp*dp)*f(3-f(2*dp))));
const du=unit(f(bg*8));
const dv=unit(f(f(1.0299999713897705-bg)*9));
an=f(dm+f(f(f(f(f(sin(dn))*.125)*dq)*du)*dv));
ap=f(dk+f(f(f(f(f(cos(dn))*.125)*dq)*du)*dv));
}else{
an=dm;
ap=dk;
}
}
l8:{
const dw=f(ay-1.1200000047683716);
const dx=f(f(ah*bd)-f(ag*bd));
const dy=f(f(af*bd)-f(ae*bd));
const dz=f(bm-cu);
const ea=f(ap*bd);
const eb=f(an*bd);
{
if(dw<=0){
ad=dz;
ac=dy;
ab=dx;
am=df;
ak=eb;
aj=ea;
break l8;
}
}
const ec=floor(f(bg*3.9800000190734863));
const ed=f(f((f(part(f(ec*.5)))>.25?-1:1)*f(1+f(.30000001192092896*ec)))*dw);
const ee=f(cos(ed));
const ef=f(sin(ed));
const eg=f(f(ec+.5)*.25);
const eh=f(eg*bk);
const ej=f(6.2831854820251465*f(f(eh/bn)-2.5759999752044678));
const ek=f(sqrt(unit(f(f(4*eg)*f(1-eg)))));
const em=f(f(ek*.04500000178813934)+f(f(0*f(exp(f(-9*abs(f(1.0200001001358032-eg))))))*unit(f(eg*6))));
const en=f(f(f(f(cos(ej))*em)+f(f(.05999999865889549*ek)*.004851717967540026))*bd);
const ep=f(f(f(f(f(f(sin(ej))*em)*.8999999761581421)+f(f(ek*ek)*-.18200065195560455))-f(f(.10000000149011612*ek)*.004851717967540026))*bd);
const eq=f(f(eb-ep)*1);
const eu=f(f(df-eh)*f(1-f(.07999999821186066*unit(f(dw*12)))));
ad=f(f(dy*ef)+f(dz*ee));
ac=f(f(dy*ee)-f(dz*ef));
ab=dx;
am=f(f(eh+f(f(eq*ef)+f(eu*ee)))+f(0*dw));
ak=f(f(ep+f(f(eq*ee)-f(eu*ef)))+f(f(-.30000001192092896-f(f(4.900000095367432*dw)*f(.8500000238418579+f(.10000000149011612*ec))))*dw));
aj=f(f(en+f(f(ea-en)*1))+f(f(f(ec-1.5)*.30000001192092896)*dw));
}
}
{
const ev=f(bb-f(bc*floor(f(bb/bc))));
const ew=f(ev*.5);
const ex=floor(ew);
ey=C[28]>8.5?f(f(f(4*f(3-f(ex-f(4*floor(f(ex*.25))))))+(f(ew-floor(ew))>.25?1:0))+C[29]):f(7-f(ev-f(8*floor(f(ev*.125)))));
}
const ez=C[4];
const fa=C[5];
const fb=C[6];
const fc=C[7];
const fd=f(f(fa*ad-fb*ac)+f(ab*fc));
const fe=f(f(fb*ab-ez*ad)+f(ac*fc));
const ff=f(f(ez*ac-fa*ab)+f(ad*fc));
const fg=f(f(fa*am-fb*ak)+f(aj*fc));
const fh=f(f(fb*aj-ez*am)+f(ak*fc));
const fj=f(f(ez*ak-fa*aj)+f(am*fc));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f(ey+.5)*.009999999776482582),f(.9900000095367432*a));
h=f(ad+f(f(ez*fe-fa*fd)*2));
g=f(ac+f(f(fb*fd-ez*ff)*2));
e=f(ab+f(f(fa*ff-fb*fe)*2));
d=f(C[3]+f(am+f(f(ez*fh-fa*fg)*2)));
c=f(C[2]+f(ak+f(f(fb*fg-ez*fj)*2)));
b=f(C[1]+f(aj+f(f(fa*fj-fb*fh)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ay;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0;
l0:{
const af=L[0];
const ag=L[2];
const ah=L[4];
const aj=L[5];
const ak=L[6];
const am=L[3];
const an=L[7];
{
if(S[o+9]>.05000000074505806){
k=false;
j=an;
h=am;
g=ak;
e=aj;
d=ah;
c=ag;
b=L[1];
a=af;
break l0;
}
}
const ap=f(f(f(C[23]-3)*8)+.10000000149011612)|0;
const aq=(ap&2)!==0;
const au=C[15]>.019999999552965164?C[15]:.019999999552965164;
const av=C[16]>.019999999552965164?C[16]:.019999999552965164;
const aw=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(aq||(ap&4)!==0){
const ax=aq?.20000000298023224:.5;
ab=f(aj*f(f(1*(1-ax)+av*ax)/av));
aa=f(ak*f(f(1*(1-ax)+aw*ax)/aw));
w=f(ah*f(f(1*(1-ax)+au*ax)/au));
}else{
ab=aj;
aa=ak;
w=ah;
}
}
{
if((ap&1)!==0){
const ay=f(w/au);
const az=f(ab/av);
const ba=f(aa/aw);
const bb=most(au,most(av,aw));
const bc=f(f(f(ay*.3499999940395355+az*.550000011920929+ba*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(au*.3499999940395355+av*.550000011920929+aw*.10000000149011612)/bb),.07999999821186066,1),-.3799999952316284)));
const bd=unit(f(3*f(1-f(least(au,least(av,aw))/bb))));
v=f(ay*(1-bd)+f(f(au*bc)/bb)*bd);
u=f(az*(1-bd)+f(f(av*bc)/bb)*bd);
q=f(ba*(1-bd)+f(f(aw*bc)/bb)*bd);
}else{
v=w;
u=ab;
q=aa;
}
}
l4:{
const be=S[o+4];
const bf=S[o+5];
const bg=S[o+6];
const bh=most(f(sqrt(be*be+bf*bf+bg*bg)),.000009999999747378752);
const bj=f(bf/bh);
const bk=f(1-f(bj*bj));
const bm=f(cos(an));
const bn=f(bj*.9269999861717224);
const bp=f(bm*bm);
const bq=f(sin(an));
const bu=f(f(f(.140625*bq)*bq)+bp);
const bv=f(f(f(bm*bn)+f(sqrt(most(f(f(f(bp*bn)*bn)-f(bu*f(f(bn*bn)-f(f(bk*.375)*.375)))),0))))/bu);
{
if(bk<.019999999552965164||bv<.00009999999747378752){
m=an;
ae=unit(bv);
break l4;
}
}
const bw=f(be/bh);
const bx=f(bg/bh);
const bz=f(-bq*bv);
const ca=f(bm*bv);
const cb=f(S[o+0]-C[1]);
const cc=f(S[o+1]-C[2]);
const cd=f(S[o+2]-C[3]);
const ce=f(f(ca-bn)/.375);
const cf=f(f(f(bz*bw)+f(ce*bx))/bk);
const cg=f(f(f(bz*bx)-f(ce*bw))/bk);
const ch=f(cb*-cg+cd*cf);
const cj=most(f(f(f(6+f(1.2000000476837158*f(sqrt(cb*cb+cc*cc+cd*cd))))+f(ch*.9269999861717224))-f(cc*.375)),1);
const ck=f(f(ce*.9269999861717224)-f(bj*.375));
const cm=f(bz-f(f(f(cb*cf+cd*cg)/cj)*ck));
const cn=f(ca-f(f(f(f(ch*.375)+f(cc*.9269999861717224))/cj)*ck));
m=f(atan2(-cm,cn));
ae=least(f(sqrt(cm*cm+cn*cn)),1);
}
const cp=S[o+8];
const cq=floor(S[o+10]);
const cu=most(floor(f(f(C[25]*(C[22]<1?C[22]:1))+.009999999776482582)),4);
const cv=f(1.0800000429153442*f(1-f(pow(f(1-unit(f(cp/.30000001192092896))),2.200000047683716))));
const cw=f(f(f(cq-f(cu*floor(f(cq/cu))))+.5)/cu);
const cx=unit(f(f(f(cp-1.1200000047683716)-.14000000059604645)/.20000000298023224));
const cy=f(am*f(1-f(f(cx*cx)*f(3-f(2*cx)))));
const cz=unit(f(f(f(cp-.949999988079071)+f(.05000000074505806*cw))/.20000000298023224));
const da=f(f(cz*cz)*f(3-f(2*cz)));
{
if(C[27]>.5){
const db=cp<.30000001192092896;
const dc=f(f(cw-(db?cv:f(1-f(f(cp-.30000001192092896)/.41999998688697815))))*(db?5:4));
n=f(cy*f(least(f(f(.41999998688697815+f(1*f(exp(f(-dc*dc)))))*f(pow(clamp(f(f(au*.3499999940395355+av*.550000011920929+aw*.10000000149011612)/most(au,most(av,aw))),.07999999821186066,1),-.3799999952316284))),1.7999999523162842)*f(1-da)));
p=q;
ac=u;
ad=v;
}else{
const dd=f(v*.4000000059604645+u*.4000000059604645+q*.4000000059604645);
const de=f(.8500000238418579*da);
n=cy;
p=f(q*(1-de)+f(.47999998927116394*dd)*de);
ac=f(u*(1-de)+f(.7200000286102295*dd)*de);
ad=f(v*(1-de)+f(.949999988079071*dd)*de);
}
}
const df=C[8];
const dg=df>.0010000000474974513?df:.0010000000474974513;
const dh=unit(f(f(cw*14)+.10000000149011612));
const dj=f(f(af/dg)*f(f(f(f(1*(1-cw)+.6000000238418579*cw)*f(.44999998807907104*(1-f(f(dh*dh)*f(3-f(2*dh))))+1*f(f(dh*dh)*f(3-f(2*dh)))))*f(.3499999940395355*(1-unit(f(f(cv-cw)*(C[24]>.5?6:12))))+1*unit(f(f(cv-cw)*(C[24]>.5?6:12)))))*f(1*(1-da)+.8199999928474426*da)));
k=cv>cw&&cq<cu;
j=m;
h=n;
g=p;
e=ac;
d=ad;
c=f(ag/dg);
b=most(f(f(f(f(f(C[26]*10)*df)/cu)*ae)*1.0399999618530273),f(.30000001192092896*dj));
a=dj;
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function update4(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ag=0;
l0:{
const ab=S[o+7];
const ac=S[o+9];
const ad=S[o+10];
const ae=R[i];
const af=C[0];
ag=f(f(S[o+8]-f(ac*af))+f(af*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(ac===2){
q=true;
p=ae;
n=ad;
m=1;
k=ab;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(ac===1){
const ah=ae-979107840|0;
const aj=imul((ae>>>(((ae>>>28)+4|0)&31)|0)^ae,277803737);
v=imul(ae,747796405)+-1403630843|0;
w=f(ad+(ah>>>0<4096>>>0?f(ah>>>0):floor(f(f(f((aj>>>22^aj)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=ab;
}else{
v=ae;
w=ad;
aa=ac;
a=ab;
}
}
{
if(ag>=a){
u=false;
}else{
u=true;
}
}
const ak=C[4];
const am=C[5];
const an=C[6];
const ap=C[7];
const aq=C[19];
const au=C[25];
const av=f(w-floor(w));
const aw=f(part(f(av*127.62999725341797)));
const ax=f(part(f(av*2309.429931640625)));
const ay=f(part(f(f(aw*53.709999084472656)+f(ax*11.300000190734863))));
const az=floor(f(5*ay));
const ba=f(6.2831854820251465*aw);
const bb=most(f(f(ag-1.1200000047683716)-f(.11999999731779099*ax)),0);
const bc=f(6.2831854820251465*f(part(f(f(av*41.16999816894531)+f(aw*3.0999999046325684)))));
const bd=f(f(cos(ba))+f(f(.11999999731779099+f(1.600000023841858*bb))*f(sin(f(bc+f(9*ag))))));
const be=f(6.2831854820251465*ay);
const bf=f(f(sin(ba))+f(f(.10000000149011612+f(1.2000000476837158*bb))*f(cos(f(be+f(7*ag))))));
const bg=most(f(sqrt(bd*bd+bf*bf+.550000011920929*.550000011920929)),.000009999999747378752);
const bh=f(bd/bg);
const bj=f(bf/bg);
const bk=f(.550000011920929/bg);
const bm=f(f(am*bk-an*bj)+f(bh*ap));
const bn=f(f(an*bh-ak*bk)+f(bj*ap));
const bp=f(f(ak*bj-am*bh)+f(bk*ap));
const bq=f(.029999999329447746+f(.9300000071525574*av));
const bu=f(10*C[8]);
const bv=f(bq*bu);
const bw=ag<1.1200000047683716?ag:1.1200000047683716;
const bx=f(6.2831854820251465*f(f(bv/most(f(4.199999809265137*aq),f(bu/3.200000047683716)))-f(2.299999952316284*bw)));
const bz=f(sqrt(unit(f(f(4*bq)*f(1-bq)))));
const ca=unit(f(f(bw-.23999999463558197)/.2199999988079071));
const cb=f(1-f(f(ca*ca)*f(3-f(2*ca))));
const cc=f(f(bz*f(f(.30000001192092896*cb)+.04500000178813934))+f(f(f(.2199999988079071*cb)*f(exp(f(-9*abs(f(f(f(1.0800000429153442*f(1-f(pow(f(1-unit(f(bw/.30000001192092896))),2.200000047683716))))-.05999999865889549)-bq))))))*unit(f(bq*6))));
const cd=most(f(bw-.46000000834465027),0);
const ce=bw>.46000000834465027?f(f(exp(f(-7*cd)))*f(cos(f(46*cd)))):0;
const cf=unit(f(f(bw-.949999988079071)/.25));
const cg=f(f(f(f(f(cos(bx))*cc)+f(f(.05999999865889549*bz)*ce))*aq)+f(f(f(bh*au)+f(f(.4000000059604645*f(sin(f(bc+f(7*bb)))))*bb))*aq));
const ch=f(f(f(f(f(f(f(sin(bx))*cc)*.8999999761581421)+f(f(bz*bz)*f(f(.2800000011920929*cb)-f(.23999999463558197*f(f(cf*cf)*f(3-f(2*cf)))))))-f(f(.10000000149011612*bz)*ce))*aq)+f(f(f(bj*au)+f(f(-1.600000023841858-f(1.399999976158142*bb))*bb))*aq));
const cj=f(bv+f(f(f(bk*au)+f(f(.30000001192092896*f(cos(f(be+f(5*bb)))))*bb))*aq));
const ck=f(f(am*cj-an*ch)+f(cg*ap));
const cm=f(f(an*cg-ak*cj)+f(ch*ap));
const cn=f(f(ak*ch-am*cg)+f(cj*ap));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f((az>2.5?f(az+11):az)+.5)*.009999999776482582),f(.9900000095367432*a));
h=f(bk+f(f(ak*bn-am*bm)*2));
g=f(bj+f(f(an*bm-ak*bp)*2));
e=f(bh+f(f(am*bp-an*bn)*2));
d=f(C[3]+f(cj+f(f(ak*cm-am*ck)*2)));
c=f(C[2]+f(ch+f(f(an*ck-ak*cn)*2)));
b=f(C[1]+f(cg+f(f(am*cn-an*cm)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ag;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=false,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0;
l0:{
const aa=L[0];
const ab=L[1];
const ac=L[2];
const ad=L[4];
const ae=L[5];
const af=L[6];
const ag=L[7];
{
if(S[o+9]>.05000000074505806){
j=false;
h=ag;
g=af;
e=ae;
d=ad;
c=ac;
b=ab;
a=aa;
break l0;
}
}
const ah=f(f(f(C[23]-4)*8)+.10000000149011612)|0;
const aj=(ah&2)!==0;
const ak=C[15]>.019999999552965164?C[15]:.019999999552965164;
const am=C[16]>.019999999552965164?C[16]:.019999999552965164;
const an=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(aj||(ah&4)!==0){
const ap=aj?.20000000298023224:.5;
v=f(ae*f(f(1*(1-ap)+am*ap)/am));
u=f(af*f(f(1*(1-ap)+an*ap)/an));
q=f(ad*f(f(1*(1-ap)+ak*ap)/ak));
}else{
v=ae;
u=af;
q=ad;
}
}
{
if((ah&1)!==0){
const aq=f(q/ak);
const au=f(v/am);
const av=f(u/an);
const aw=most(ak,most(am,an));
const ax=f(f(f(aq*.3499999940395355+au*.550000011920929+av*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(ak*.3499999940395355+am*.550000011920929+an*.10000000149011612)/aw),.07999999821186066,1),-.3799999952316284)));
const ay=unit(f(3*f(1-f(least(ak,least(am,an))/aw))));
p=f(aq*(1-ay)+f(f(ak*ax)/aw)*ay);
n=f(au*(1-ay)+f(f(am*ax)/aw)*ay);
m=f(av*(1-ay)+f(f(an*ax)/aw)*ay);
}else{
p=q;
n=v;
m=u;
}
}
l4:{
const az=S[o+4];
const ba=S[o+5];
const bb=S[o+6];
const bc=most(f(sqrt(az*az+ba*ba+bb*bb)),.000009999999747378752);
const bd=f(ba/bc);
const be=f(1-f(bd*bd));
const bf=f(cos(ag));
const bg=f(bd*.9269999861717224);
const bh=f(bf*bf);
const bj=f(sin(ag));
const bk=f(f(f(.140625*bj)*bj)+bh);
const bm=f(f(f(bf*bg)+f(sqrt(most(f(f(f(bh*bg)*bg)-f(bk*f(f(bg*bg)-f(f(be*.375)*.375)))),0))))/bk);
{
if(be<.019999999552965164||bm<.00009999999747378752){
k=ag;
w=unit(bm);
break l4;
}
}
const bn=f(az/bc);
const bp=f(bb/bc);
const bq=f(-bj*bm);
const bu=f(bf*bm);
const bv=f(S[o+0]-C[1]);
const bw=f(S[o+1]-C[2]);
const bx=f(S[o+2]-C[3]);
const bz=f(f(bu-bg)/.375);
const ca=f(f(f(bq*bn)+f(bz*bp))/be);
const cb=f(f(f(bq*bp)-f(bz*bn))/be);
const cc=f(bv*-cb+bx*ca);
const cd=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bv*bv+bw*bw+bx*bx))))+f(cc*.9269999861717224))-f(bw*.375)),1);
const ce=f(f(bz*.9269999861717224)-f(bd*.375));
const cf=f(bq-f(f(f(bv*ca+bx*cb)/cd)*ce));
const cg=f(bu-f(f(f(f(cc*.375)+f(bw*.9269999861717224))/cd)*ce));
k=f(atan2(-cf,cg));
w=least(f(sqrt(cf*cf+cg*cg)),1);
}
const ch=S[o+8];
const cj=f(S[o+10]-floor(S[o+10]));
const ck=f(part(f(cj*127.62999725341797)));
const cm=f(part(f(cj*2309.429931640625)));
const cn=f(part(f(f(cj*41.16999816894531)+f(ck*3.0999999046325684))));
const cp=f(part(f(f(ck*53.709999084472656)+f(cm*11.300000190734863))));
const cq=unit(f(f(ch-f(f(.30000001192092896*f(1-f(pow(f(1-least(f(f(.029999999329447746+f(.9300000071525574*cj))/1.0800000429153442),.9990000128746033)),.4545454680919647))))+f(C[24]*f(.5+cm))))/.1599999964237213));
const cu=f(p*f(.699999988079071*(1-cp)+1.25*cp));
const cv=f(n*f(.8500000238418579*(1-cp)+1.1200000047683716*cp));
const cw=f(m*f(.699999988079071*(1-cp)+.8999999761581421*cp));
const cx=f(cu*.4000000059604645+cv*.4000000059604645+cw*.4000000059604645);
const cy=unit(f(f(f(ch-.949999988079071)-f(.07999999821186066*cn))/.2199999988079071));
const cz=f(f(cy*cy)*f(3-f(2*cy)));
const da=f(.8500000238418579*cz);
const db=C[8]>.0010000000474974513?C[8]:.0010000000474974513;
const dc=f(f(f(f(f(.6499999761581421+f(.699999988079071*cn))*cq)*f(1+f(f(.8999999761581421*f(1-cq))*cq)))*f(1*(1-cz)+.75*cz))*unit(f(f(S[o+7]-ch)*7)));
j=cq>0;
h=k;
g=f(cw*(1-da)+f(.3499999940395355*cx)*da);
e=f(cv*(1-da)+f(.8500000238418579*cx)*da);
d=f(cu*(1-da)+f(1.350000023841858*cx)*da);
c=f(f(ac/db)*dc);
b=f(f(f(ab/db)*dc)*f(.550000011920929*(1-w)+1*w));
a=f(f(aa/db)*dc);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[7]=h;
return j;
}
function spawn5(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=f(f(b*1-c*0)+f(0*d));
const g=f(f(c*0-a*1)+f(0*d));
const h=f(f(a*0-b*0)+f(1*d));
const j=R[i];
const k=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
const m=f(0+f(f(b*h-c*g)*2));
const n=f(0+f(f(c*e-a*h)*2));
const p=f(1+f(f(a*g-b*e)*2));
const q=f(f(f(f((k>>>22^k)>>>0)*2.3283064365386963e-10)*.9980000257492065)+.0010000000474974513);
const u=imul(j,747796405)+-1403630843|0;
S[o+0]=C[1];
S[o+1]=C[2];
S[o+2]=C[3];
S[o+4]=m;
S[o+5]=n;
S[o+6]=p;
S[o+3]=0;
S[o+8]=0;
S[o+9]=.10000000149011612;
S[o+10]=q;
R[i]=u;
return true;
}
function update5(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=false,ae=false,af=false,ag=false,ah=false,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0,ax=0,ay=0,az=0,ba=0,bb=0,bc=0,bd=0,be=0;
l0:{
const bf=S[o+0];
const bg=S[o+1];
const bh=S[o+2];
const bj=S[o+4];
const bk=S[o+5];
const bm=S[o+6];
const bn=S[o+7];
const bp=S[o+9];
const bq=S[o+10];
const bu=R[i];
const bv=C[0];
const bw=C[20];
const bx=f(f(S[o+8]-f(bp*bv))+f(bv*(bw>.05000000074505806?bw:.05000000074505806)));
{
if(bp===2){
ad=true;
ac=bu;
ab=bq;
aa=1;
w=bx;
v=bn;
u=0;
q=bm;
p=bk;
n=bj;
m=bh;
k=bg;
j=bf;
break l0;
}
}
{
if(bp===1){
const bz=bu-979107840|0;
const ca=imul((bu>>>(((bu>>>28)+4|0)&31)|0)^bu,277803737);
aj=imul(bu,747796405)+-1403630843|0;
ak=f(bq+(bz>>>0<4096>>>0?f(bz>>>0):floor(f(f(f((ca>>>22^ca)>>>0)*2.3283064365386963e-10)*4096))));
av=bn;
h=bf;
g=bg;
e=bh;
d=bj;
c=bk;
b=bm;
a=0;
}else{
aj=bu;
ak=bq;
av=bn;
h=bf;
g=bg;
e=bh;
d=bj;
c=bk;
b=bm;
a=bp;
}
}
l3:{
{
if(bv<=0){
ae=true;
am=a;
aq=bx;
aw=b;
ay=c;
ba=d;
bc=e;
bd=g;
be=h;
break l3;
}
}
const cb=a===.10000000149011612;
{
if(cb){
au=0;
}else{
au=bx;
}
}
const cc=C[1];
const cd=C[2];
const ce=C[3];
const cf=C[8];
const cg=C[19];
const ch=C[24];
const cj=f(sqrt(d*d+c*c+b*b));
const ck=cj>.000009999999747378752?cj:.000009999999747378752;
const cm=f(d/ck);
const cn=f(c/ck);
const cp=f(b/ck);
const cq=f(f(f((bw>.05000000074505806?bw:.05000000074505806)*f(ch+f(.5*C[28])))*cf)*cg);
const cu=unit(f(f(f(sqrt(d*d+c*c+b*b))*f(bx-f(bv*(bw>.05000000074505806?bw:.05000000074505806))))/cq));
const cv=f(cf*cg);
const cw=f(cc-f(f(h-f(d*bv))+(cb?0:f(f(f(cm*ch)*cu)*cv))));
const cx=f(cd-f(f(g-f(c*bv))+(cb?0:f(f(f(cn*ch)*cu)*cv))));
const cy=f(ce-f(f(e-f(b*bv))+(cb?0:f(f(f(cp*ch)*cu)*cv))));
const cz=f(sqrt(cw*cw+cx*cx+cy*cy));
const da=cz>.004999999888241291;
{
if(da){
const db=f(cw/cz);
const dc=f(cx/cz);
const dd=f(cy/cz);
const de=f(cm*0.5+db*.5);
const df=f(cn*0.5+dc*.5);
const dg=f(cp*0.5+dd*.5);
const dh=most(f(sqrt(de*de+df*df+dg*dg)),.000009999999747378752);
af=true;
an=0;
ax=cb?dd:f(dg/dh);
az=cb?dc:f(df/dh);
bb=cb?db:f(de/dh);
}else{
{
if(a!==.10000000149011612){
const dj=f(a-bv);
{
if(dj<-.07000000029802322){
ah=false;
}else{
ah=true;
}
}
ag=ah;
ap=dj;
}else{
ag=true;
ap=a;
}
}
af=ag;
an=ap;
ax=cp;
az=cn;
bb=cm;
}
}
const dk=da?f(cz/bv):cj>.009999999776482582?cj:.009999999776482582;
const dm=f(bb*dk);
const dn=f(az*dk);
const dp=f(ax*dk);
const dq=an===.10000000149011612;
const du=unit(f(f(f(sqrt(dm*dm+dn*dn+dp*dp))*au)/cq));
ae=af;
am=an;
aq=au;
aw=dp;
ay=dn;
ba=dm;
bc=f(ce-(dq?0:f(f(f(ax*ch)*du)*cv)));
bd=f(cd-(dq?0:f(f(f(az*ch)*du)*cv)));
be=f(cc-(dq?0:f(f(f(bb*ch)*du)*cv)));
}
const dv=C[27];
const dw=f(C[26]*(false?f(aq/av):aq));
ad=ae;
ac=aj;
ab=ak;
aa=am;
w=aq;
v=av;
u=least(f(f(f(f(C[25]+dw)-f(dv*floor(f(dw/dv))))+0)*.009999999776482582),f(.9900000095367432*av));
q=aw;
p=ay;
n=ba;
m=bc;
k=bd;
j=be;
}
S[o+0]=j;
S[o+1]=k;
S[o+2]=m;
S[o+4]=n;
S[o+5]=p;
S[o+6]=q;
S[o+3]=u;
S[o+7]=v;
S[o+8]=w;
S[o+9]=aa;
S[o+10]=ab;
R[i]=ac;
return ad;
}
function draw5(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=false,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,bb=0;
l0:{
const aa=L[0];
const ab=L[2];
const ac=L[4];
const ad=L[5];
const ae=L[6];
const af=L[7];
{
if(S[o+9]>.05000000074505806){
j=false;
h=af;
g=ae;
e=ad;
d=ac;
c=ab;
b=L[1];
a=aa;
break l0;
}
}
const ag=f(f(f(C[23]-5)*8)+.10000000149011612)|0;
const ah=(ag&2)!==0;
const aj=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ak=C[16]>.019999999552965164?C[16]:.019999999552965164;
const am=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(ah||(ag&4)!==0){
const an=ah?.20000000298023224:.5;
q=f(ac*f(f(1*(1-an)+aj*an)/aj));
p=f(ad*f(f(1*(1-an)+ak*an)/ak));
n=f(ae*f(f(1*(1-an)+am*an)/am));
}else{
q=ac;
p=ad;
n=ae;
}
}
{
if((ag&1)!==0){
const ap=f(q/aj);
const aq=f(p/ak);
const au=f(n/am);
const av=most(aj,most(ak,am));
const aw=f(f(f(ap*.3499999940395355+aq*.550000011920929+au*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(aj*.3499999940395355+ak*.550000011920929+am*.10000000149011612)/av),.07999999821186066,1),-.3799999952316284)));
const ax=unit(f(3*f(1-f(least(aj,least(ak,am))/av))));
m=f(au*(1-ax)+f(f(am*aw)/av)*ax);
u=f(aq*(1-ax)+f(f(ak*aw)/av)*ax);
v=f(ap*(1-ax)+f(f(aj*aw)/av)*ax);
}else{
m=n;
u=p;
v=q;
}
}
l4:{
const ay=S[o+4];
const az=S[o+5];
const ba=S[o+6];
bb=f(sqrt(ay*ay+az*az+ba*ba));
const bc=bb>.000009999999747378752?bb:.000009999999747378752;
const bd=f(az/bc);
const be=f(1-f(bd*bd));
const bf=f(cos(af));
const bg=f(bd*.9269999861717224);
const bh=f(bf*bf);
const bj=f(sin(af));
const bk=f(f(f(.140625*bj)*bj)+bh);
const bm=f(f(f(bf*bg)+f(sqrt(most(f(f(f(bh*bg)*bg)-f(bk*f(f(bg*bg)-f(f(be*.375)*.375)))),0))))/bk);
{
if(be<.019999999552965164||bm<.00009999999747378752){
k=af;
w=unit(bm);
break l4;
}
}
const bn=f(ay/bc);
const bp=f(ba/bc);
const bq=f(-bj*bm);
const bu=f(bf*bm);
const bv=f(S[o+0]-C[1]);
const bw=f(S[o+1]-C[2]);
const bx=f(S[o+2]-C[3]);
const bz=f(f(bu-bg)/.375);
const ca=f(f(f(bq*bn)+f(bz*bp))/be);
const cb=f(f(f(bq*bp)-f(bz*bn))/be);
const cc=f(bv*-cb+bx*ca);
const cd=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bv*bv+bw*bw+bx*bx))))+f(cc*.9269999861717224))-f(bw*.375)),1);
const ce=f(f(bz*.9269999861717224)-f(bd*.375));
const cf=f(bq-f(f(f(bv*ca+bx*cb)/cd)*ce));
const cg=f(bu-f(f(f(f(cc*.375)+f(bw*.9269999861717224))/cd)*ce));
k=f(atan2(-cf,cg));
w=least(f(sqrt(cf*cf+cg*cg)),1);
}
const ch=S[o+8];
const cj=C[8];
const ck=C[19];
const cm=C[28];
const cn=C[29];
const cp=f(sin(f(f(f(f(6.2831854820251465*C[26])*ch)/C[27])*2)));
const cq=unit(f(f(ch/.10000000149011612)+.15000000596046448));
const cu=f(f(cq*cq)*f(3-f(2*cq)));
const cv=unit(f(f(bb*ch)/f(f(f((C[20]>.05000000074505806?C[20]:.05000000074505806)*f(C[24]+f(.5*cm)))*cj)*ck)));
const cw=f(aa*f(f(1-f(.10000000149011612*cp))*least(cu,f(sqrt(cv)))));
j=cn===0||f(f(sin(k))*cn)<=0;
h=f(k+f(C[30]*f(sin(f(9*ch)))));
g=m;
e=u;
d=v;
c=ab;
b=f(f(cw*1.149999976158142)*(1-w)+f(f(f(f(cm*ck)*cj)*f(1+f(.12999999523162842*cp)))*least(cu,cv))*w);
a=cw;
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[7]=h;
return j;
}
function update6(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=false,ag=false,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0,ax=0,ay=0;
l0:{
const az=S[o+0];
const ba=S[o+1];
const bb=S[o+2];
const bc=S[o+4];
const bd=S[o+5];
const be=S[o+6];
const bf=S[o+7];
const bg=S[o+9];
const bh=S[o+10];
const bj=R[i];
const bk=C[0];
const bm=C[20];
const bn=f(f(S[o+8]-f(bg*bk))+f(bk*(bm>.05000000074505806?bm:.05000000074505806)));
{
if(bg===2){
af=true;
ae=bj;
ad=bh;
ac=1;
ab=bn;
aa=bf;
w=0;
v=be;
u=bd;
q=bc;
p=bb;
n=ba;
m=az;
break l0;
}
}
{
if(bg===1){
const bp=bj-979107840|0;
const bq=imul((bj>>>(((bj>>>28)+4|0)&31)|0)^bj,277803737);
ah=imul(bj,747796405)+-1403630843|0;
aj=f(bh+(bp>>>0<4096>>>0?f(bp>>>0):floor(f(f(f((bq>>>22^bq)>>>0)*2.3283064365386963e-10)*4096))));
j=bf;
h=az;
g=bc;
e=ba;
d=bd;
c=bb;
b=be;
a=0;
}else{
ah=bj;
aj=bh;
j=bf;
h=az;
g=bc;
e=ba;
d=bd;
c=bb;
b=be;
a=bg;
}
}
const bu=f(aj-floor(aj));
const bv=f(part(f(bu*127.62999725341797)));
const bw=f(part(f(bu*2309.429931640625)));
l3:{
{
if(bk<=0){
ak=a;
am=b;
ap=d;
au=g;
aw=c;
ax=e;
ay=h;
k=bn;
break l3;
}
}
const bx=C[1];
const bz=C[2];
const ca=C[3];
const cb=f(C[8]*C[19]);
{
if(a===.10000000149011612){
const cc=f(h-f(g*bk));
const cd=f(e-f(d*bk));
const ce=f(c-f(b*bk));
const cf=f(bx-cc);
const cg=f(bz-cd);
const ch=f(ca-ce);
const cj=f(sqrt(cf*cf+cg*cg+ch*ch));
{
if(cj<.009999999776482582){
ak=a;
am=b;
ap=d;
au=g;
aw=ce;
ax=cd;
ay=cc;
k=0;
break l3;
}
}
const ck=C[24];
const cm=C[27];
const cn=C[28];
const cp=f(.800000011920929+f(.4000000059604645*bw));
const cq=f(cf/cj);
const cu=f(cg/cj);
const cv=f(ch/cj);
const cw=f(cu*.019999999552965164-cv*1);
const cx=f(cv*.009999999776482582-cq*.019999999552965164);
const cy=f(cq*1-cu*.009999999776482582);
const cz=most(f(sqrt(cw*cw+cx*cx+cy*cy)),.000009999999747378752);
const da=f(cw/cz);
const db=f(cx/cz);
const dc=f(cy/cz);
const dd=f(6.2831854820251465*bv);
const de=f(cos(dd));
const df=f(sin(dd));
const dg=f(sqrt(f(part(f(f(bu*41.16999816894531)+f(bv*3.0999999046325684))))));
ak=0;
am=f(f(f(f(ch/bk)*ck)*cp)+f(f(f(f(f(dc*de)+f(f(da*cu-db*cq)*df))*cn)*cb)*dg));
ap=f(f(f(f(cg/bk)*ck)*cp)+f(f(f(f(f(db*de)+f(f(dc*cq-da*cv)*df))*cn)*cb)*dg));
au=f(f(f(f(cf/bk)*ck)*cp)+f(f(f(f(f(da*de)+f(f(db*cv-dc*cu)*df))*cn)*cb)*dg));
aw=f(f(ca-f(ch*bu))-f(f(cv*cm)*cb));
ax=f(f(bz-f(cg*bu))-f(f(cu*cm)*cb));
ay=f(f(bx-f(cf*bu))-f(f(cq*cm)*cb));
k=0;
break l3;
}
}
const dh=C[29];
const dj=f(bk*(bm>.05000000074505806?bm:.05000000074505806));
const dk=f(exp(f(-C[25]*dj)));
const dm=f(g*dk);
const dn=f(d*dk);
const dp=f(b*dk);
const dq=most(f(sqrt(dm*dm+dn*dn+dp*dp)),.000009999999747378752);
{
if(f(f(f(h+f(f(f(f(dm/dq)*.5)*dh)*cb))-bx)*dm+f(f(e+f(f(f(f(dn/dq)*.5)*dh)*cb))-bz)*dn+f(f(c+f(f(f(f(dp/dq)*.5)*dh)*cb))-ca)*dp)>0){
const du=f(exp(f(-25*dj)));
an=f(dp*du);
aq=dn;
av=f(dm*du);
}else{
an=dp;
aq=dn;
av=dm;
}
}
ak=a;
am=an;
ap=f(aq-f(C[26]*dj));
au=av;
aw=c;
ax=e;
ay=h;
k=bn;
}
{
if(true&&k>=j){
ag=false;
}else{
ag=true;
}
}
const dv=C[30];
af=ag;
ae=ah;
ad=aj;
ac=ak;
ab=k;
aa=j;
w=least(f(f((dv<0?f(f(-dv*.9990000128746033)*unit(true&&dv<0?f(k/j):k)):floor(f(dv*f(part(f(f(bv*53.709999084472656)+f(bw*11.300000190734863)))))))+0)*.009999999776482582),f(.9900000095367432*j));
v=am;
u=ap;
q=au;
p=aw;
n=ax;
m=ay;
}
S[o+0]=m;
S[o+1]=n;
S[o+2]=p;
S[o+4]=q;
S[o+5]=u;
S[o+6]=v;
S[o+3]=w;
S[o+7]=aa;
S[o+8]=ab;
S[o+9]=ac;
S[o+10]=ad;
R[i]=ae;
return af;
}
function draw6(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0;
l0:{
const aj=L[0];
const ak=L[1];
const am=L[2];
const an=L[4];
const ap=L[5];
const aq=L[6];
const au=L[3];
const av=L[7];
{
if(S[o+9]>.05000000074505806){
k=false;
j=av;
h=au;
g=aq;
e=ap;
d=an;
c=am;
b=ak;
a=aj;
break l0;
}
}
const aw=f(f(f(C[23]-6)*8)+.10000000149011612)|0;
const ax=(aw&2)!==0;
const ay=C[15]>.019999999552965164?C[15]:.019999999552965164;
const az=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ba=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(ax||(aw&4)!==0){
const bb=ax?.20000000298023224:.5;
aa=f(an*f(f(1*(1-bb)+ay*bb)/ay));
w=f(ap*f(f(1*(1-bb)+az*bb)/az));
v=f(aq*f(f(1*(1-bb)+ba*bb)/ba));
}else{
aa=an;
w=ap;
v=aq;
}
}
{
if((aw&1)!==0){
const bc=f(aa/ay);
const bd=f(w/az);
const be=f(v/ba);
const bf=most(ay,most(az,ba));
const bg=f(f(f(bc*.3499999940395355+bd*.550000011920929+be*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(ay*.3499999940395355+az*.550000011920929+ba*.10000000149011612)/bf),.07999999821186066,1),-.3799999952316284)));
const bh=unit(f(3*f(1-f(least(ay,least(az,ba))/bf))));
u=f(be*(1-bh)+f(f(ba*bg)/bf)*bh);
ab=f(bd*(1-bh)+f(f(az*bg)/bf)*bh);
ac=f(bc*(1-bh)+f(f(ay*bg)/bf)*bh);
}else{
u=v;
ab=w;
ac=aa;
}
}
const bj=S[o+8];
const bk=f(S[o+10]-floor(S[o+10]));
const bm=f(part(f(bk*127.62999725341797)));
const bn=f(part(f(f(bk*41.16999816894531)+f(bm*3.0999999046325684))));
const bp=C[29];
const bq=bp>0;
{
if(false||true&&bq){
l5:{
const bu=S[o+4];
const bv=S[o+5];
const bw=S[o+6];
const bx=most(f(sqrt(bu*bu+bv*bv+bw*bw)),.000009999999747378752);
const bz=f(bv/bx);
const ca=f(1-f(bz*bz));
const cb=f(cos(av));
const cc=f(bz*.9269999861717224);
const cd=f(cb*cb);
const ce=f(sin(av));
const cf=f(f(f(.140625*ce)*ce)+cd);
const cg=f(f(f(cb*cc)+f(sqrt(most(f(f(f(cd*cc)*cc)-f(cf*f(f(cc*cc)-f(f(ca*.375)*.375)))),0))))/cf);
{
if(ca<.019999999552965164||cg<.00009999999747378752){
p=av;
ag=unit(cg);
break l5;
}
}
const ch=f(bu/bx);
const cj=f(bw/bx);
const ck=f(-ce*cg);
const cm=f(cb*cg);
const cn=f(S[o+0]-C[1]);
const cp=f(S[o+1]-C[2]);
const cq=f(S[o+2]-C[3]);
const cu=f(f(cm-cc)/.375);
const cv=f(f(f(ck*ch)+f(cu*cj))/ca);
const cw=f(f(f(ck*cj)-f(cu*ch))/ca);
const cx=f(cn*-cw+cq*cv);
const cy=most(f(f(f(6+f(1.2000000476837158*f(sqrt(cn*cn+cp*cp+cq*cq))))+f(cx*.9269999861717224))-f(cp*.375)),1);
const cz=f(f(cu*.9269999861717224)-f(bz*.375));
const da=f(ck-f(f(f(cn*cv+cq*cw)/cy)*cz));
const db=f(cm-f(f(f(f(cx*.375)+f(cp*.9269999861717224))/cy)*cz));
p=f(atan2(-da,db));
ag=least(f(sqrt(da*da+db*db)),1);
}
n=p;
af=ag;
}else{
n=f(f(6.2831854820251465*bk)+f(f(f(bn-.5)*5)*bj));
af=1;
}
}
const dc=unit(f(bj/S[o+7]));
const dd=f(.6499999761581421+f(.699999988079071*bn));
const de=f(aj*dd);
const df=f(am*dd);
{
if(bq){
const dg=f(part(f(bk*2309.429931640625)));
m=f(n+f(f(.41999998688697815*f(sin(f(f(6.2831854820251465*dg)+f(11*bj)))))*f(1-f(.6000000238418579*dc))));
q=f(au*f(unit(f(bj*25))*unit(f(f(1-dc)*4))));
ad=df;
ae=f(f(f(f(f(bp*C[19])*C[8])*f(.6499999761581421+f(.699999988079071*f(part(f(f(bm*53.709999084472656)+f(dg*11.300000190734863)))))))*f(.44999998807907104*(1-f(sqrt(dc)))+1.25*f(sqrt(dc))))*f(.30000001192092896*(1-af)+1*af));
ah=f(de*f(1*(1-dc)+.3499999940395355*dc));
}else{
const dh=f(1-dc);
const dj=f(.3499999940395355*(1-f(1-f(dh*dh)))+1*f(1-f(dh*dh)));
m=n;
q=f(au*f(unit(f(dc*6))*dh));
ad=f(df*dj);
ae=f(f(ak*dd)*dj);
ah=f(de*dj);
}
}
k=true;
j=m;
h=q;
g=u;
e=ab;
d=ac;
c=ad;
b=ae;
a=ah;
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function update7(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=false,v=false,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0,ax=0,ay=0,be=0,fh=0,fj=0,fk=0,fm=0,fn=0,fp=0,fq=0;
l0:{
const az=S[o+7];
const ba=S[o+9];
const bb=S[o+10];
const bc=R[i];
const bd=C[0];
be=f(f(S[o+8]-f(ba*bd))+f(bd*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(ba===2){
u=true;
q=bc;
p=bb;
n=1;
m=az;
k=0;
j=S[o+6];
h=S[o+5];
g=S[o+4];
e=S[o+2];
d=S[o+1];
c=S[o+0];
break l0;
}
}
{
if(ba===1){
const bf=bc-979107840|0;
const bg=imul((bc>>>(((bc>>>28)+4|0)&31)|0)^bc,277803737);
w=imul(bc,747796405)+-1403630843|0;
aa=0;
b=f(bb+(bf>>>0<4096>>>0?f(bf>>>0):floor(f(f(f((bg>>>22^bg)>>>0)*2.3283064365386963e-10)*4096))));
a=az;
}else{
w=bc;
aa=ba;
b=bb;
a=az;
}
}
{
if(be>=a){
v=false;
}else{
v=true;
}
}
const bh=floor(b);
const bj=most(floor(f(f(C[25]*(C[22]<1?C[22]:1))+.009999999776482582)),4);
{
const bk=C[24];
const bm=bk<.5;
const bn=bk<1.5;
const bp=bm?.07000000029802322:bn?.4099999964237213:.7300000190734863;
const bq=bm?1.9500000476837158:bn?2.0999999046325684:1.850000023841858;
const bu=bm?0:bn?.18000000715255737:.4000000059604645;
const bv=bm?1.2400000095367432:bn?.6600000262260437:.949999988079071;
const bw=bn?1:-1;
const bx=most(f(f(f(be-bu)-f(3.450000047683716-bu))-.10000000149011612),0);
const bz=f(f(f(f(f(f(bh-f(bj*floor(f(bh/bj))))+.5)*f(f(sqrt(f(f(f(bq*bq)-.13689999282360077)+f(bv*bv))))+3.161698818206787))/bj)-.10000000149011612)-f(f(f(9*bx)+1.2000000476837158)*bx));
const ca=f(sqrt(f(f(f(bq*bq)-.13689999282360077)+f(bv*bv))));
const cb=f(be-bu);
const cc=f(cb-f(3.450000047683716-bu));
const cd=f(6.2831854820251465*bp);
const ce=f(cd+f(bw*f(acos(f(.3700000047683716/bq)))));
const cf=f(sin(ce));
const cg=f(cf*.3700000047683716);
const ch=f(cos(ce));
const cj=f(ch*.3700000047683716);
const ck=unit(f(f(cb-.3400000035762787)/.20000000298023224));
const cm=f(f(ck*ck)*f(3-f(2*ck)));
{
if(bz>ca){
const cn=f(bz-ca);
const cp=unit(f(cc*2.5));
const cq=f(f(.7400000095367432*(1-cm)+.3700000047683716*cm)+f(.30000001192092896*f(f(cp*cp)*f(3-f(2*cp)))));
const cu=f(ce+f(f(bw*cn)/cq));
const cv=f(.3700000047683716-cq);
aw=f(f(f(cos(cu))*cq)+f(ch*cv));
ax=f(f(f(bv+f(f(.17000000178813934*cn)/2.3247785568237305))+f(.05000000074505806*f(sin(f(cu+f(2*bp))))))+f(0*cv));
ay=f(f(f(sin(cu))*cq)+f(cf*cv));
}else{
const cw=f(6.2831854820251465*bp);
const cx=f(bz/ca);
const cy=f(cb-.5400000214576721);
const cz=f(.6000000238418579*bp);
const da=f(f(cb-1.149999976158142)-cz);
const db=f(f(cb-2)-cz);
const dc=f(f(cb-2.8499999046325684)-cz);
const dd=f((cb>.5400000214576721?f(f(exp(f(-6.5*cy)))*f(cos(f(40*cy)))):0)+f(f((da>0?f(f(.800000011920929*f(exp(f(-7*da))))*f(sin(f(34*da)))):0)+(db>0?f(f(.800000011920929*f(exp(f(-7*db))))*f(sin(f(34*db)))):0))+(dc>0?f(f(.800000011920929*f(exp(f(-7*dc))))*f(sin(f(34*dc)))):0)));
const de=unit(f(f(cb-.10000000149011612)/.46000000834465027));
const df=f(1-f(f(de*de)*f(3-f(2*de))));
const dg=f(f(.05000000074505806*dd)-f(.6499999761581421*df));
const dh=cx>0?f(f(4*cx)*f(1-cx)):0;
aw=f(f(f(f(cos(cw))*bq)*(1-cx)+cj*cx)+f(f(f(f(-f(sin(cd))*bw)*dg)+0)*dh));
ax=f(f(f(0*bq)*(1-cx)+bv*cx)+f(f(f(f(0*bw)*dg)+f(f(f(.75*df)+f(.12999999523162842*dd))-f(.05000000074505806*cm)))*dh));
ay=f(f(f(f(sin(cw))*bq)*(1-cx)+cg*cx)+f(f(f(f(f(cos(cd))*bw)*dg)+0)*dh));
}
}
const dj=cc>0;
{
if(dj){
av=aw;
au=least(ax,most(f(ax-f(f(4.900000095367432*cc)*cc)),f(.05000000074505806+f(.019999999552965164*f(sin(f(9*bz)))))));
aq=ay;
}else{
av=aw;
au=ax;
aq=ay;
}
}
const dk=f(f(.44999998807907104*f(f(sqrt(f(f(f(bq*bq)-.13689999282360077)+f(bv*bv))))+3.161698818206787))/bj);
const dm=f(bz+dk);
{
if(dm>ca){
const dn=f(dm-ca);
const dp=unit(f(cc*2.5));
const dq=f(f(.7400000095367432*(1-cm)+.3700000047683716*cm)+f(.30000001192092896*f(f(dp*dp)*f(3-f(2*dp)))));
const du=f(ce+f(f(bw*dn)/dq));
const dv=f(.3700000047683716-dq);
ah=f(f(f(cos(du))*dq)+f(ch*dv));
ak=f(f(f(bv+f(f(.17000000178813934*dn)/2.3247785568237305))+f(.05000000074505806*f(sin(f(du+f(2*bp))))))+f(0*dv));
an=f(f(f(sin(du))*dq)+f(cf*dv));
}else{
const dw=f(6.2831854820251465*bp);
const dx=f(dm/ca);
const dy=f(cb-.5400000214576721);
const dz=f(.6000000238418579*bp);
const ea=f(f(cb-1.149999976158142)-dz);
const eb=f(f(cb-2)-dz);
const ec=f(f(cb-2.8499999046325684)-dz);
const ed=f((cb>.5400000214576721?f(f(exp(f(-6.5*dy)))*f(cos(f(40*dy)))):0)+f(f((ea>0?f(f(.800000011920929*f(exp(f(-7*ea))))*f(sin(f(34*ea)))):0)+(eb>0?f(f(.800000011920929*f(exp(f(-7*eb))))*f(sin(f(34*eb)))):0))+(ec>0?f(f(.800000011920929*f(exp(f(-7*ec))))*f(sin(f(34*ec)))):0)));
const ee=unit(f(f(cb-.10000000149011612)/.46000000834465027));
const ef=f(1-f(f(ee*ee)*f(3-f(2*ee))));
const eg=f(f(.05000000074505806*ed)-f(.6499999761581421*ef));
const eh=dx>0?f(f(4*dx)*f(1-dx)):0;
ah=f(f(f(f(cos(dw))*bq)*(1-dx)+cj*dx)+f(f(f(f(-f(sin(cd))*bw)*eg)+0)*eh));
ak=f(f(f(0*bq)*(1-dx)+bv*dx)+f(f(f(f(0*bw)*eg)+f(f(f(.75*ef)+f(.12999999523162842*ed))-f(.05000000074505806*cm)))*eh));
an=f(f(f(f(sin(dw))*bq)*(1-dx)+cg*dx)+f(f(f(f(f(cos(cd))*bw)*eg)+0)*eh));
}
}
{
if(dj){
ag=ah;
ae=least(ak,most(f(ak-f(f(4.900000095367432*cc)*cc)),f(.05000000074505806+f(.019999999552965164*f(sin(f(9*dm)))))));
ac=an;
}else{
ag=ah;
ae=ak;
ac=an;
}
}
const ej=f(bz-dk);
{
if(ej>ca){
const ek=f(ej-ca);
const em=unit(f(cc*2.5));
const en=f(f(.7400000095367432*(1-cm)+.3700000047683716*cm)+f(.30000001192092896*f(f(em*em)*f(3-f(2*em)))));
const ep=f(ce+f(f(bw*ek)/en));
const eq=f(.3700000047683716-en);
aj=f(f(f(cos(ep))*en)+f(ch*eq));
am=f(f(f(bv+f(f(.17000000178813934*ek)/2.3247785568237305))+f(.05000000074505806*f(sin(f(ep+f(2*bp))))))+f(0*eq));
ap=f(f(f(sin(ep))*en)+f(cf*eq));
}else{
const eu=f(6.2831854820251465*bp);
const ev=f(ej/ca);
const ew=f(cb-.5400000214576721);
const ex=f(.6000000238418579*bp);
const ey=f(f(cb-1.149999976158142)-ex);
const ez=f(f(cb-2)-ex);
const fa=f(f(cb-2.8499999046325684)-ex);
const fb=f((cb>.5400000214576721?f(f(exp(f(-6.5*ew)))*f(cos(f(40*ew)))):0)+f(f((ey>0?f(f(.800000011920929*f(exp(f(-7*ey))))*f(sin(f(34*ey)))):0)+(ez>0?f(f(.800000011920929*f(exp(f(-7*ez))))*f(sin(f(34*ez)))):0))+(fa>0?f(f(.800000011920929*f(exp(f(-7*fa))))*f(sin(f(34*fa)))):0)));
const fc=unit(f(f(cb-.10000000149011612)/.46000000834465027));
const fd=f(1-f(f(fc*fc)*f(3-f(2*fc))));
const fe=f(f(.05000000074505806*fb)-f(.6499999761581421*fd));
const ff=ev>0?f(f(4*ev)*f(1-ev)):0;
aj=f(f(f(f(cos(eu))*bq)*(1-ev)+cj*ev)+f(f(f(f(-f(sin(cd))*bw)*fe)+0)*ff));
am=f(f(f(0*bq)*(1-ev)+bv*ev)+f(f(f(f(0*bw)*fe)+f(f(f(.75*fd)+f(.12999999523162842*fb))-f(.05000000074505806*cm)))*ff));
ap=f(f(f(f(sin(eu))*bq)*(1-ev)+cg*ev)+f(f(f(f(f(cos(cd))*bw)*fe)+0)*ff));
}
}
{
if(dj){
af=aj;
ad=least(am,most(f(am-f(f(4.900000095367432*cc)*cc)),f(.05000000074505806+f(.019999999552965164*f(sin(f(9*ej)))))));
ab=ap;
}else{
af=aj;
ad=am;
ab=ap;
}
}
const fg=f(C[19]*C[8]);
fh=f(f(ac-ab)*fg);
fj=f(f(ae-ad)*fg);
fk=f(f(ag-af)*fg);
fm=f(aq*fg);
fn=f(au*fg);
fp=f(av*fg);
}
{
fq=f(part(f(f(bh-f(bj*floor(f(bh/bj))))*.5)))>.25?1:0;
}
const fu=C[4];
const fv=C[5];
const fw=C[6];
const fx=C[7];
const fy=f(f(fv*fk-fw*fj)+f(fh*fx));
const fz=f(f(fw*fh-fu*fk)+f(fj*fx));
const ga=f(f(fu*fj-fv*fh)+f(fk*fx));
const gb=f(f(fv*fp-fw*fn)+f(fm*fx));
const gc=f(f(fw*fm-fu*fp)+f(fn*fx));
const gd=f(f(fu*fn-fv*fm)+f(fp*fx));
u=v;
q=w;
p=b;
n=aa;
m=a;
k=least(f(f(fq+.5)*.009999999776482582),f(.9900000095367432*a));
j=f(fk+f(f(fu*fz-fv*fy)*2));
h=f(fj+f(f(fw*fy-fu*ga)*2));
g=f(fh+f(f(fv*ga-fw*fz)*2));
e=f(C[3]+f(fp+f(f(fu*gc-fv*gb)*2)));
d=f(C[2]+f(fn+f(f(fw*gb-fu*gd)*2)));
c=f(C[1]+f(fm+f(f(fv*gd-fw*gc)*2)));
}
S[o+0]=c;
S[o+1]=d;
S[o+2]=e;
S[o+4]=g;
S[o+5]=h;
S[o+6]=j;
S[o+3]=k;
S[o+7]=m;
S[o+8]=be;
S[o+9]=n;
S[o+10]=p;
R[i]=q;
return u;
}
function draw7(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0;
l0:{
const af=L[2];
const ag=L[4];
const ah=L[5];
const aj=L[6];
const ak=L[3];
const am=L[7];
{
if(S[o+9]>.05000000074505806){
k=false;
j=am;
h=ak;
g=aj;
e=ah;
d=ag;
c=af;
b=L[1];
a=L[0];
break l0;
}
}
const an=f(f(f(C[23]-7)*8)+.10000000149011612)|0;
const ap=(an&2)!==0;
const aq=C[15]>.019999999552965164?C[15]:.019999999552965164;
const au=C[16]>.019999999552965164?C[16]:.019999999552965164;
const av=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(ap||(an&4)!==0){
const aw=ap?.20000000298023224:.5;
w=f(ag*f(f(1*(1-aw)+aq*aw)/aq));
v=f(ah*f(f(1*(1-aw)+au*aw)/au));
u=f(aj*f(f(1*(1-aw)+av*aw)/av));
}else{
w=ag;
v=ah;
u=aj;
}
}
{
if((an&1)!==0){
const ax=f(w/aq);
const ay=f(v/au);
const az=f(u/av);
const ba=most(aq,most(au,av));
const bb=f(f(f(ax*.3499999940395355+ay*.550000011920929+az*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(aq*.3499999940395355+au*.550000011920929+av*.10000000149011612)/ba),.07999999821186066,1),-.3799999952316284)));
const bc=unit(f(3*f(1-f(least(aq,least(au,av))/ba))));
q=f(az*(1-bc)+f(f(av*bb)/ba)*bc);
ab=f(ay*(1-bc)+f(f(au*bb)/ba)*bc);
ad=f(ax*(1-bc)+f(f(aq*bb)/ba)*bc);
}else{
q=u;
ab=v;
ad=w;
}
}
const bd=S[o+4];
const be=S[o+5];
const bf=S[o+6];
l4:{
const bg=most(f(sqrt(bd*bd+be*be+bf*bf)),.000009999999747378752);
const bh=f(be/bg);
const bj=f(1-f(bh*bh));
const bk=f(cos(am));
const bm=f(bh*.9269999861717224);
const bn=f(bk*bk);
const bp=f(sin(am));
const bq=f(f(f(.140625*bp)*bp)+bn);
const bu=f(f(f(bk*bm)+f(sqrt(most(f(f(f(bn*bm)*bm)-f(bq*f(f(bm*bm)-f(f(bj*.375)*.375)))),0))))/bq);
{
if(bj<.019999999552965164||bu<.00009999999747378752){
m=am;
ae=unit(bu);
break l4;
}
}
const bv=f(bd/bg);
const bw=f(bf/bg);
const bx=f(-bp*bu);
const bz=f(bk*bu);
const ca=f(S[o+0]-C[1]);
const cb=f(S[o+1]-C[2]);
const cc=f(S[o+2]-C[3]);
const cd=f(f(bz-bm)/.375);
const ce=f(f(f(bx*bv)+f(cd*bw))/bj);
const cf=f(f(f(bx*bw)-f(cd*bv))/bj);
const cg=f(ca*-cf+cc*ce);
const ch=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ca*ca+cb*cb+cc*cc))))+f(cg*.9269999861717224))-f(cb*.375)),1);
const cj=f(f(cd*.9269999861717224)-f(bh*.375));
const ck=f(bx-f(f(f(ca*ce+cc*cf)/ch)*cj));
const cm=f(bz-f(f(f(f(cg*.375)+f(cb*.9269999861717224))/ch)*cj));
m=f(atan2(-ck,cm));
ae=least(f(sqrt(ck*ck+cm*cm)),1);
}
const cn=S[o+8];
const cp=floor(S[o+10]);
const cq=C[24];
const cu=C[25];
const cv=most(floor(f(f(cu*(C[22]<1?C[22]:1))+.009999999776482582)),4);
const cw=cq<.5;
const cx=cq<1.5;
const cy=cw?1.9500000476837158:cx?2.0999999046325684:1.850000023841858;
const cz=cw?0:cx?.18000000715255737:.4000000059604645;
const da=cw?1.2400000095367432:cx?.6600000262260437:.949999988079071;
const db=f(cn-cz);
const dc=most(f(f(f(cn-cz)-f(3.450000047683716-cz))-.10000000149011612),0);
const dd=f(f(f(f(f(f(cp-f(cv*floor(f(cp/cv))))+.5)*f(f(sqrt(f(f(f(cy*cy)-.13689999282360077)+f(da*da))))+3.161698818206787))/cv)-.10000000149011612)-f(f(f(9*dc)+1.2000000476837158)*dc));
{
if(C[27]>.5){
const de=f(dd/f(f(sqrt(f(f(f(cy*cy)-.13689999282360077)+f(da*da))))+3.161698818206787));
const df=f(f(de-f(1-f(f(db-.5400000214576721)/.44999998807907104)))*5);
const dg=f(f(f(de-f(f(part(f(f(cn*.44999998807907104)+(cw?.07000000029802322:cx?.4099999964237213:.7300000190734863))))*1.600000023841858))+.30000001192092896)*5);
n=f(ak*least(f(f(.4000000059604645+(db>.5400000214576721?f(f(1*f(exp(f(-df*df))))+f(.44999998807907104*f(exp(f(-dg*dg))))):.4000000059604645))*f(pow(clamp(f(f(aq*.3499999940395355+au*.550000011920929+av*.10000000149011612)/most(aq,most(au,av))),.07999999821186066,1),-.3799999952316284))),2.200000047683716));
p=q;
aa=ab;
ac=ad;
}else{
const dh=f(.8500000238418579+f(.30000001192092896*f(part(f(f(cp-f(cv*floor(f(cp/cv))))*.6179999709129333)))));
n=ak;
p=f(q*dh);
aa=f(ab*dh);
ac=f(ad*dh);
}
}
const dj=f(f(f(C[26]*f(cu/cv))*C[19])*C[8]);
k=db>0&&dd<f(f(f(sqrt(f(f(f(cy*cy)-.13689999282360077)+f(da*da))))+3.161698818206787)*f(1-f(pow(f(1-unit(f(db/.5))),1.7999999523162842))))&&dd>-.30000001192092896&&cp<cv;
j=m;
h=n;
g=p;
e=aa;
d=ac;
c=af;
b=f(clamp(f(f(1.649999976158142*f(sqrt(bd*bd+be*be+bf*bf)))/.8999999761581421),dj,f(1.600000023841858*dj))*f(.44999998807907104*(1-ae)+1*ae));
a=f(.5*dj);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function update8(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ak=0;
l0:{
const ae=S[o+7];
const af=S[o+9];
const ag=S[o+10];
const ah=R[i];
const aj=C[0];
ak=f(f(S[o+8]-f(af*aj))+f(aj*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(af===2){
q=true;
p=ah;
n=ag;
m=1;
k=ae;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(af===1){
const am=ah-979107840|0;
const an=imul((ah>>>(((ah>>>28)+4|0)&31)|0)^ah,277803737);
v=imul(ah,747796405)+-1403630843|0;
w=f(ag+(am>>>0<4096>>>0?f(am>>>0):floor(f(f(f((an>>>22^an)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=ae;
}else{
v=ah;
w=ag;
aa=af;
a=ae;
}
}
{
if(ak>=a){
u=false;
}else{
u=true;
}
}
const ap=C[25];
const aq=f(w-floor(w));
const au=f(part(f(aq*127.62999725341797)));
const av=f(part(f(aq*2309.429931640625)));
const aw=C[24]===1;
const ax=aw?floor(f(3*f(part(f(f(aq*41.16999816894531)+f(au*3.0999999046325684)))))):ap;
const ay=ax<.5;
const az=ax<1.5;
const ba=ay?1.9500000476837158:az?2.0999999046325684:1.850000023841858;
const bb=f(6.2831854820251465*(ay?.07000000029802322:az?.4099999964237213:.7300000190734863));
const bc=f(f(f(sin(bb))*ba)+0);
const bd=f(f(0*ba)+C[26]);
const be=f(f(f(cos(bb))*ba)+0);
{
if(aw){
const bf=f(6.2831854820251465*aq);
const bg=unit(f(f(ak-(ay?0:az?.18000000715255737:.4000000059604645))/.23999999463558197));
const bh=f(f(C[27]*f(.8500000238418579+f(.44999998807907104*au)))*f(.4000000059604645*(1-bg)+1*bg));
const bj=unit(f(f(f(ak-3.450000047683716)-.3499999940395355)/.5));
ad=f(be+f(f(sin(bf))*bh));
ac=f(bd+f(f(f(f(1.2999999523162842*bg)*f(1-bg))*av)-f(.25*f(f(bj*bj)*f(3-f(2*bj))))));
ab=f(bc+f(f(cos(bf))*bh));
}else{
ad=be;
ac=bd;
ab=bc;
}
}
const bk=C[4];
const bm=C[5];
const bn=C[6];
const bp=C[7];
const bq=f(C[19]*C[8]);
const bu=f(0*bq);
const bv=f(0*bq);
const bw=f(1*bq);
const bx=f(f(bm*bw-bn*bv)+f(bu*bp));
const bz=f(f(bn*bu-bk*bw)+f(bv*bp));
const ca=f(f(bk*bv-bm*bu)+f(bw*bp));
const cb=f(ab*bq);
const cc=f(ac*bq);
const cd=f(ad*bq);
const ce=f(f(bm*cd-bn*cc)+f(cb*bp));
const cf=f(f(bn*cb-bk*cd)+f(cc*bp));
const cg=f(f(bk*cc-bm*cb)+f(cd*bp));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f((aw?f(64*f(part(f(f(au*53.709999084472656)+f(av*11.300000190734863))))):f(f(C[28]*.9990000128746033)*unit(f(f((false?f(ak/a):ak)-(ap<.5?0:ap<1.5?.18000000715255737:.4000000059604645))/(C[29]>.009999999776482582?C[29]:.009999999776482582)))))+0)*.009999999776482582),f(.9900000095367432*a));
h=f(bw+f(f(bk*bz-bm*bx)*2));
g=f(bv+f(f(bn*bx-bk*ca)*2));
e=f(bu+f(f(bm*ca-bn*bz)*2));
d=f(C[3]+f(cd+f(f(bk*cf-bm*ce)*2)));
c=f(C[2]+f(cc+f(f(bn*ce-bk*cg)*2)));
b=f(C[1]+f(cb+f(f(bm*cg-bn*cf)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ak;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw8(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=false,n=false,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0;
l0:{
const ax=L[0];
const ay=L[1];
const az=L[2];
const ba=L[4];
const bb=L[5];
const bc=L[6];
const bd=L[3];
{
if(S[o+9]>.05000000074505806){
k=false;
j=L[7];
h=bd;
g=bc;
e=bb;
d=ba;
c=az;
b=ay;
a=ax;
break l0;
}
}
const be=f(f(f(C[23]-8)*8)+.10000000149011612)|0;
const bf=(be&2)!==0;
const bg=C[15]>.019999999552965164?C[15]:.019999999552965164;
const bh=C[16]>.019999999552965164?C[16]:.019999999552965164;
const bj=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(bf||(be&4)!==0){
const bk=bf?.20000000298023224:.5;
ae=f(ba*f(f(1*(1-bk)+bg*bk)/bg));
ad=f(bb*f(f(1*(1-bk)+bh*bk)/bh));
ac=f(bc*f(f(1*(1-bk)+bj*bk)/bj));
}else{
ae=ba;
ad=bb;
ac=bc;
}
}
{
if((be&1)!==0){
const bm=f(ae/bg);
const bn=f(ad/bh);
const bp=f(ac/bj);
const bq=most(bg,most(bh,bj));
const bu=f(f(f(bm*.3499999940395355+bn*.550000011920929+bp*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(bg*.3499999940395355+bh*.550000011920929+bj*.10000000149011612)/bq),.07999999821186066,1),-.3799999952316284)));
const bv=unit(f(3*f(1-f(least(bg,least(bh,bj))/bq))));
aa=f(bp*(1-bv)+f(f(bj*bu)/bq)*bv);
ag=f(bn*(1-bv)+f(f(bh*bu)/bq)*bv);
ak=f(bm*(1-bv)+f(f(bg*bu)/bq)*bv);
}else{
aa=ac;
ag=ad;
ak=ae;
}
}
const bw=S[o+8];
const bx=f(S[o+10]-floor(S[o+10]));
const bz=f(part(f(bx*127.62999725341797)));
const ca=C[24];
const cb=ca===1;
const cc=cb?floor(f(3*f(part(f(f(bx*41.16999816894531)+f(bz*3.0999999046325684)))))):C[25];
const cd=f(bw-(cc<.5?0:cc<1.5?.18000000715255737:.4000000059604645));
const ce=cd>0;
const cf=f(S[o+7]-bw);
{
if(ca===0){
const cg=f(.30000001192092896*(1-f(1-f(pow(f(1-unit(f(cd/.18000000715255737))),3))))+1*f(1-f(pow(f(1-unit(f(cd/.18000000715255737))),3))));
m=ce;
p=0;
u=f(bd*f(unit(f(cd*14))*unit(f(cf*2.5))));
w=aa;
af=ag;
aj=ak;
an=f(az*cg);
aq=f(ay*cg);
av=f(ax*cg);
}else{
{
if(cb){
const ch=f(part(f(bx*2309.429931640625)));
const cj=f(.699999988079071+f(.550000011920929*ch));
const ck=f(f(f(.550000011920929+f(.8999999761581421*f(part(f(f(bz*53.709999084472656)+f(ch*11.300000190734863))))))*unit(f(cd*12)))*unit(f(cf*5)));
n=ce;
q=f(6.2831854820251465*bx);
v=bd;
ab=f(aa*cj);
ah=f(ag*cj);
am=f(ak*cj);
ap=f(az*ck);
au=f(ay*ck);
aw=f(ax*ck);
}else{
const cm=f(cd/C[29]);
n=cm>0&&cm<1;
q=0;
v=f(bd*unit(f(f(1-cm)*2.5)));
ab=aa;
ah=ag;
am=ak;
ap=az;
au=ay;
aw=ax;
}
}
m=n;
p=q;
u=v;
w=ab;
af=ah;
aj=am;
an=ap;
aq=au;
av=aw;
}
}
k=m;
j=p;
h=u;
g=w;
e=af;
d=aj;
c=an;
b=aq;
a=av;
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function update9(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ak=0;
l0:{
const ae=S[o+7];
const af=S[o+9];
const ag=S[o+10];
const ah=R[i];
const aj=C[0];
ak=f(f(S[o+8]-f(af*aj))+f(aj*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(af===2){
q=true;
p=ah;
n=ag;
m=1;
k=ae;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(af===1){
const am=ah-979107840|0;
const an=imul((ah>>>(((ah>>>28)+4|0)&31)|0)^ah,277803737);
v=imul(ah,747796405)+-1403630843|0;
w=f(ag+(am>>>0<4096>>>0?f(am>>>0):floor(f(f(f((an>>>22^an)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=ae;
}else{
v=ah;
w=ag;
aa=af;
a=ae;
}
}
{
if(ak>=a){
u=false;
}else{
u=true;
}
}
const ap=C[25];
const aq=f(w-floor(w));
const au=f(part(f(aq*127.62999725341797)));
const av=f(part(f(aq*2309.429931640625)));
const aw=f(part(f(f(au*53.709999084472656)+f(av*11.300000190734863))));
const ax=C[24]<.5;
const ay=floor(f(3*f(part(f(f(aq*41.16999816894531)+f(au*3.0999999046325684))))));
const az=ay<.5;
const ba=ay<1.5;
const bb=az?.07000000029802322:ba?.4099999964237213:.7300000190734863;
const bc=az?1.9500000476837158:ba?2.0999999046325684:1.850000023841858;
const bd=az?0:ba?.18000000715255737:.4000000059604645;
const be=f(6.2831854820251465*aq);
const bf=f(cos(be));
const bg=f(sin(be));
const bh=most(f(f(ak-bd)-f(.05000000074505806*aw)),0);
{
if(ax){
const bj=f(6.2831854820251465*bb);
const bk=f(f(sin(bj))*bc);
const bm=f(0*bc);
const bn=f(f(cos(bj))*bc);
const bp=f(.10000000149011612+f(.30000001192092896*au));
const bq=most(f(sqrt(bk*bk+bm*bm+bn*bn)),.000009999999747378752);
const bu=f(ap*f(.44999998807907104+f(.550000011920929*av)));
const bv=f(f(2*bu)/9.800000190734863);
const bw=least(bh,bv);
const bx=f(.2800000011920929*bu);
const bz=clamp(f(bh-bv),0,f(f(2*bx)/9.800000190734863));
const ca=f(bw+f(.5*bz));
ad=f(bn+f(f(f(f(bg*ap)*bp)-f(f(bn/bq)*.699999988079071))*ca));
ac=f(f(f(f(f(bu*bw)-f(f(4.900000095367432*bw)*bw))+f(bx*bz))-f(f(4.900000095367432*bz)*bz))+.029999999329447746);
ab=f(bk+f(f(f(f(bf*ap)*bp)-f(f(bk/bq)*.699999988079071))*ca));
}else{
const cb=f(6.2831854820251465*bb);
const cc=f(f(ap*f(1-f(exp(f(-2.5999999046325684*bh)))))/2.5999999046325684);
ad=f(f(f(f(cos(cb))*bc)+f(bg*cc))+0);
ac=f(f(f(0*bc)+f(0*cc))+f(f(C[29]+f(f(.3499999940395355*cc)*av))+f(.11999999731779099*bh)));
ab=f(f(f(f(sin(cb))*bc)+f(bf*cc))+0);
}
}
const cd=C[4];
const ce=C[5];
const cf=C[6];
const cg=C[7];
const ch=false?f(ak/a):ak;
const cj=f(C[19]*C[8]);
const ck=f(0*cj);
const cm=f(0*cj);
const cn=f(1*cj);
const cp=f(f(ce*cn-cf*cm)+f(ck*cg));
const cq=f(f(cf*ck-cd*cn)+f(cm*cg));
const cu=f(f(cd*cm-ce*ck)+f(cn*cg));
const cv=f(ab*cj);
const cw=f(ac*cj);
const cx=f(ad*cj);
const cy=f(f(ce*cx-cf*cw)+f(cv*cg));
const cz=f(f(cf*cv-cd*cx)+f(cw*cg));
const da=f(f(cd*cw-ce*cv)+f(cx*cg));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f((ax?f(f(64*aw)+f(45*(ch<.8999999761581421?ch:.8999999761581421))):f(f(C[27]*.9990000128746033)*unit(f(f(ch-bd)/C[28]))))+0)*.009999999776482582),f(.9900000095367432*a));
h=f(cn+f(f(cd*cq-ce*cp)*2));
g=f(cm+f(f(cf*cp-cd*cu)*2));
e=f(ck+f(f(ce*cu-cf*cq)*2));
d=f(C[3]+f(cx+f(f(cd*cz-ce*cy)*2)));
c=f(C[2]+f(cw+f(f(cf*cy-cd*da)*2)));
b=f(C[1]+f(cv+f(f(ce*da-cf*cz)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ak;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw9(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=false,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0;
l0:{
const aj=L[0];
const ak=L[1];
const am=L[2];
const an=L[4];
const ap=L[5];
const aq=L[6];
const au=L[3];
{
if(S[o+9]>.05000000074505806){
k=false;
j=L[7];
h=au;
g=aq;
e=ap;
d=an;
c=am;
b=ak;
a=aj;
break l0;
}
}
const av=f(f(f(C[23]-9)*8)+.10000000149011612)|0;
const aw=(av&2)!==0;
const ax=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ay=C[16]>.019999999552965164?C[16]:.019999999552965164;
const az=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(aw||(av&4)!==0){
const ba=aw?.20000000298023224:.5;
aa=f(an*f(f(1*(1-ba)+ax*ba)/ax));
w=f(ap*f(f(1*(1-ba)+ay*ba)/ay));
v=f(aq*f(f(1*(1-ba)+az*ba)/az));
}else{
aa=an;
w=ap;
v=aq;
}
}
{
if((av&1)!==0){
const bb=f(aa/ax);
const bc=f(w/ay);
const bd=f(v/az);
const be=most(ax,most(ay,az));
const bf=f(f(f(bb*.3499999940395355+bc*.550000011920929+bd*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(ax*.3499999940395355+ay*.550000011920929+az*.10000000149011612)/be),.07999999821186066,1),-.3799999952316284)));
const bg=unit(f(3*f(1-f(least(ax,least(ay,az))/be))));
u=f(bd*(1-bg)+f(f(az*bf)/be)*bg);
ac=f(bc*(1-bg)+f(f(ay*bf)/be)*bg);
ae=f(bb*(1-bg)+f(f(ax*bf)/be)*bg);
}else{
u=v;
ac=w;
ae=aa;
}
}
const bh=f(S[o+10]-floor(S[o+10]));
const bj=f(part(f(bh*127.62999725341797)));
const bk=f(part(f(bh*2309.429931640625)));
const bm=f(part(f(f(bj*53.709999084472656)+f(bk*11.300000190734863))));
const bn=floor(f(3*f(part(f(f(bh*41.16999816894531)+f(bj*3.0999999046325684))))));
const bp=f(S[o+8]-(bn<.5?0:bn<1.5?.18000000715255737:.4000000059604645));
{
if(C[24]<.5){
const bq=f(.75+f(.5*bj));
const bu=f(f(.5+f(f(1*bm)*bm))*unit(f(f(f(1.7000000476837158+f(.5*bk))-bp)*4)));
m=bp>0;
n=f(f(6.2831854820251465*bh)+f(f(f(bj-.5)*16)*(bp<.800000011920929?bp:.800000011920929)));
p=au;
q=f(u*bq);
ab=f(ac*bq);
ad=f(ae*bq);
af=f(am*bu);
ag=f(ak*bu);
ah=f(aj*bu);
}else{
const bv=f(bp/C[28]);
const bw=f(f(.6499999761581421+f(.699999988079071*bm))*f(.30000001192092896*(1-f(1-f(pow(f(1-unit(bv)),3))))+1*f(1-f(pow(f(1-unit(bv)),3)))));
m=bv>0&&bv<1;
n=f(f((bj<.5?.5:-.5)*3.1415927410125732)+f(1.2000000476837158*f(bk-.5)));
p=f(au*f(unit(f(bv*9))*f(1-bv)));
q=u;
ab=ac;
ad=ae;
af=f(am*bw);
ag=f(ak*bw);
ah=f(aj*bw);
}
}
k=m;
j=n;
h=p;
g=q;
e=ab;
d=ad;
c=af;
b=ag;
a=ah;
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
function update10(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=false,v=0,w=0,aa=0,ag=0;
l0:{
const ab=S[o+7];
const ac=S[o+9];
const ad=S[o+10];
const ae=R[i];
const af=C[0];
ag=f(f(S[o+8]-f(ac*af))+f(af*(C[20]>.05000000074505806?C[20]:.05000000074505806)));
{
if(ac===2){
q=true;
p=ae;
n=ad;
m=1;
k=ab;
j=0;
h=S[o+6];
g=S[o+5];
e=S[o+4];
d=S[o+2];
c=S[o+1];
b=S[o+0];
break l0;
}
}
{
if(ac===1){
const ah=ae-979107840|0;
const aj=imul((ae>>>(((ae>>>28)+4|0)&31)|0)^ae,277803737);
v=imul(ae,747796405)+-1403630843|0;
w=f(ad+(ah>>>0<4096>>>0?f(ah>>>0):floor(f(f(f((aj>>>22^aj)>>>0)*2.3283064365386963e-10)*4096))));
aa=0;
a=ab;
}else{
v=ae;
w=ad;
aa=ac;
a=ab;
}
}
{
if(ag>=a){
u=false;
}else{
u=true;
}
}
const ak=C[4];
const am=C[5];
const an=C[6];
const ap=C[7];
const aq=C[30];
const au=f(w-floor(w));
const av=f(part(f(au*127.62999725341797)));
const aw=f(C[19]*C[8]);
const ax=f(0*aw);
const ay=f(0*aw);
const az=f(1*aw);
const ba=f(f(am*az-an*ay)+f(ax*ap));
const bb=f(f(an*ax-ak*az)+f(ay*ap));
const bc=f(f(ak*ay-am*ax)+f(az*ap));
const bd=f(6.2831854820251465*au);
const be=floor(f(3*f(part(f(f(au*41.16999816894531)+f(av*3.0999999046325684))))));
const bf=f(f(f(f(sin(bd))*.3700000047683716)*1.149999976158142)*aw);
const bg=f(f(f((be<.5?1.2400000095367432:be<1.5?.6600000262260437:.949999988079071)+.05000000074505806)+f(.15000000596046448*av))*aw);
const bh=f(f(f(f(cos(bd))*.3700000047683716)*1.149999976158142)*aw);
const bj=f(f(am*bh-an*bg)+f(bf*ap));
const bk=f(f(an*bf-ak*bh)+f(bg*ap));
const bm=f(f(ak*bg-am*bf)+f(bh*ap));
q=u;
p=v;
n=w;
m=aa;
k=a;
j=least(f(f((aq<0?f(f(-aq*.9990000128746033)*unit(false?f(ag/a):ag)):floor(f(aq*f(part(f(f(av*53.709999084472656)+f(f(part(f(au*2309.429931640625)))*11.300000190734863)))))))+0)*.009999999776482582),f(.9900000095367432*a));
h=f(az+f(f(ak*bb-am*ba)*2));
g=f(ay+f(f(an*ba-ak*bc)*2));
e=f(ax+f(f(am*bc-an*bb)*2));
d=f(C[3]+f(bh+f(f(ak*bk-am*bj)*2)));
c=f(C[2]+f(bg+f(f(an*bj-ak*bm)*2)));
b=f(C[1]+f(bf+f(f(am*bm-an*bk)*2)));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=ag;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function draw10(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0;
l0:{
const w=L[0];
const aa=L[1];
const ab=L[2];
const ac=L[4];
const ad=L[5];
const ae=L[6];
const af=L[3];
{
if(S[o+9]>.05000000074505806){
k=false;
j=L[7];
h=af;
g=ae;
e=ad;
d=ac;
c=ab;
b=aa;
a=w;
break l0;
}
}
const ag=f(f(f(C[23]-10)*8)+.10000000149011612)|0;
const ah=(ag&2)!==0;
const aj=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ak=C[16]>.019999999552965164?C[16]:.019999999552965164;
const am=C[17]>.019999999552965164?C[17]:.019999999552965164;
{
if(ah||(ag&4)!==0){
const an=ah?.20000000298023224:.5;
q=f(ac*f(f(1*(1-an)+aj*an)/aj));
p=f(ad*f(f(1*(1-an)+ak*an)/ak));
n=f(ae*f(f(1*(1-an)+am*an)/am));
}else{
q=ac;
p=ad;
n=ae;
}
}
{
if((ag&1)!==0){
const ap=f(q/aj);
const aq=f(p/ak);
const au=f(n/am);
const av=most(aj,most(ak,am));
const aw=f(f(f(ap*.3499999940395355+aq*.550000011920929+au*.10000000149011612)*1.2999999523162842)*f(pow(clamp(f(f(aj*.3499999940395355+ak*.550000011920929+am*.10000000149011612)/av),.07999999821186066,1),-.3799999952316284)));
const ax=unit(f(3*f(1-f(least(aj,least(ak,am))/av))));
m=f(au*(1-ax)+f(f(am*aw)/av)*ax);
u=f(aq*(1-ax)+f(f(ak*aw)/av)*ax);
v=f(ap*(1-ax)+f(f(aj*aw)/av)*ax);
}else{
m=n;
u=p;
v=q;
}
}
const ay=S[o+8];
const az=f(S[o+10]-floor(S[o+10]));
const ba=f(part(f(az*127.62999725341797)));
const bb=f(part(f(f(az*41.16999816894531)+f(ba*3.0999999046325684))));
const bc=floor(f(3*bb));
const bd=f(f(f(f(f(ay-(bc<.5?0:bc<1.5?.18000000715255737:.4000000059604645))-.5400000214576721)+.03999999910593033)-f(.10000000149011612*f(part(f(f(ba*53.709999084472656)+f(f(part(f(az*2309.429931640625)))*11.300000190734863))))))/.20000000298023224);
const be=f(1-bd);
const bf=f(f(.6000000238418579+f(.800000011920929*ba))*f(1-f(.5*bd)));
k=bd>0&&bd<1;
j=f(f(6.2831854820251465*az)+f(f(f(bb-.5)*5)*ay));
h=f(af*f(f(unit(f(bd*8))*be)*be));
g=m;
e=u;
d=v;
c=f(ab*bf);
b=f(aa*bf);
a=f(w*bf);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return k;
}
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn0,update1,draw1],2:[spawn0,update2,draw2],3:[spawn3,update3,draw3],4:[spawn0,update4,draw4],5:[spawn5,update5,draw5],6:[spawn5,update6,draw6],7:[spawn3,update7,draw7],8:[spawn0,update8,draw8],9:[spawn0,update9,draw9],10:[spawn0,update10,draw10]};
