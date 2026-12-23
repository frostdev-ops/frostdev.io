// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion.spv. Do not edit.
const f=Math.fround;
const sin=Math.sin;
const cos=Math.cos;
const atan2=Math.atan2;
const exp=Math.exp;
const pow=Math.pow;
const sqrt=Math.sqrt;
const floor=Math.floor;
const abs=Math.abs;
const sign=Math.sign;
const imul=Math.imul;
const part=(x)=>x-Math.floor(x);
const unit=(x)=>x>0?x<1?x:1:0;
const most=(x,y)=>x>y||y!==y?x:y;
const least=(x,y)=>x<y||y!==y?x:y;
function spawn0(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-0)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update0(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[26];
const g=S[o+10];
const h=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const j=f(S[o+3]+h);
const k=f(part(f(g*2309.429931640625)));
const m=((f(f(f(C[23]-0)*32)+.10000000149011612)|0)&4)!==0?f(8*k):0;
const n=most(f(j-m),0);
const p=most(f(S[o+7]-m),.0010000000474974513);
const q=f(f(2*f(part(f(g*127.62999725341797))))-1);
const u=f(sqrt(f(1-f(q*q))));
const v=f(6.2831854820251465*g);
const w=f(6.2831854820251465*C[25]);
const aa=unit(f(f(n+0)/p));
const ab=f(aa*aa);
const ac=f(v+f(w*ab));
const ad=f(q*f(1-C[27]));
const ae=f(1-ab);
const af=f(C[24]*f(.44999998807907104+f(.550000011920929*k)));
const ag=f(af*ae);
const ah=f(f(u*f(cos(ac)))*ag);
const aj=f(f(ad+f(e*ae))*ag);
const ak=f(f(u*f(sin(ac)))*ag);
const am=f(f(b*ak-c*aj)+f(ah*d));
const an=f(f(c*ah-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ah)+f(ak*d));
const aq=f(C[8]*C[19]);
const au=unit(f(f(n+.00800000037997961)/p));
const av=f(au*au);
const aw=f(v+f(w*av));
const ax=f(1-av);
const ay=f(af*ax);
const az=f(f(f(f(u*f(cos(aw)))*ay)-ah)/.00800000037997961);
const ba=f(f(f(f(ad+f(e*ax))*ay)-aj)/.00800000037997961);
const bb=f(f(f(f(u*f(sin(aw)))*ay)-ak)/.00800000037997961);
const bc=f(f(b*bb-c*ba)+f(az*d));
const bd=f(f(c*az-a*bb)+f(ba*d));
const be=f(f(a*ba-b*az)+f(bb*d));
const bf=f(C[1]+f((false?ah:f(ah+f(f(b*ap-c*an)*2)))*aq));
const bg=f(C[2]+f((false?aj:f(aj+f(f(c*am-a*ap)*2)))*aq));
const bh=f(C[3]+f((false?ak:f(ak+f(f(a*an-b*am)*2)))*aq));
const bj=f((false?az:f(az+f(f(b*be-c*bd)*2)))*aq);
const bk=f((false?ba:f(ba+f(f(c*bc-a*be)*2)))*aq);
const bm=f((false?bb:f(bb+f(f(a*bd-b*bc)*2)))*aq);
const bn=f(S[o+8]+f(S[o+9]*h));
S[o+0]=bf;
S[o+1]=bg;
S[o+2]=bh;
S[o+4]=bj;
S[o+5]=bk;
S[o+6]=bm;
S[o+3]=j;
S[o+8]=bn;
return true;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(part(f(bj*2309.429931640625)));
const bm=f(f(f(C[23]-0)*32)+.10000000149011612)|0;
const bn=(bm&4)!==0;
const bp=L[3];
{
if(bn){
const bq=bn?f(8*bk):0;
const bu=most(f(S[o+3]-bq),0);
const bv=most(f(S[o+7]-bq),.0010000000474974513);
const bw=unit(f(bu/bv));
h=f(bp*f((false?1:unit(most(f(bw*7),bv>8?f(6*bu):0)))*unit(f(f(1-bw)*3.5))));
}else{
h=bp;
}
}
const bx=C[15];
const bz=C[16];
const ca=C[17];
const cb=(bm&8)!==0;
const cc=L[4];
const cd=L[5];
const ce=L[6];
{
if(cb||(bm&16)!==0){
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb?.20000000298023224:.5;
m=f(ce*f(f(1*(1-cj)+ch*cj)/ch));
n=f(cd*f(f(1*(1-cj)+cg*cj)/cg));
p=f(cc*f(f(1*(1-cj)+cf*cj)/cf));
}else{
m=ce;
n=cd;
p=cc;
}
}
{
if((bm&2)!==0){
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
g=f(m*f(f(pow(f(cn/.027000000700354576),.6000000238418579))/cn));
e=f(n*f(f(pow(f(cm/.19499999284744263),.6000000238418579))/cm));
d=f(p*f(f(pow(f(ck/1),.6000000238418579))/ck));
}else{
g=m;
e=n;
d=p;
}
}
const cp=f(part(f(f(bj*41.16999816894531)+f(f(part(f(bj*127.62999725341797)))*3.0999999046325684))));
const cq=f(.550000011920929+f(f(.8999999761581421*cp)*cp));
const cu=f(.800000011920929+f(.4000000059604645*bk));
const cv=f(a*cq);
const cw=f(b*cq);
const cx=f(c*cq);
const cy=f(d*cu);
const cz=f(e*cu);
const da=f(g*cu);
L[0]=cv;
L[1]=cw;
L[2]=cx;
L[4]=cy;
L[5]=cz;
L[6]=da;
L[3]=h;
L[7]=j;
return true;
}
function spawn1(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-1)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update1(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0;
const h=C[26];
const j=C[27];
const k=C[28];
const m=C[30];
const n=S[o+10];
const p=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const q=f(S[o+3]+p);
const u=f(part(f(n*127.62999725341797)));
const v=most(f(q-(((f(f(f(C[23]-1)*32)+.10000000149011612)|0)&4)!==0?f(8*f(part(f(n*2309.429931640625)))):0)),0);
const w=m>0;
const aa=f(C[25]*(1-u)+1*u);
const ab=f(sqrt(unit(f(1-f(aa*aa)))));
const ac=f(6.2831854820251465*n);
const ad=f(ab*f(cos(ac)));
const ae=f(aa*C[29]);
const af=f(ab*f(sin(ac)));
const ag=f(C[24]*f(.25+f(.75*f(part(f(f(n*41.16999816894531)+f(u*3.0999999046325684)))))));
const ah=-j;
const aj=f(v+0);
const ak=f(f(1-f(exp(f(ah*aj))))/j);
const am=f(k+f(ag*ak));
const an=f(ad*am);
const ap=f(af*am);
const aq=f(f(ae*am)-f(f(h*f(aj-ak))/j));
{
if(w){
c=an;
b=ap;
a=most(aq,f(.03999999910593033-m));
}else{
c=an;
b=ap;
a=aq;
}
}
const au=f(v+.00800000037997961);
const av=f(f(1-f(exp(f(ah*au))))/j);
const aw=f(k+f(ag*av));
const ax=f(ad*aw);
const ay=f(af*aw);
const az=f(f(ae*aw)-f(f(h*f(au-av))/j));
{
if(w){
g=ax;
e=ay;
d=most(az,f(.03999999910593033-m));
}else{
g=ax;
e=ay;
d=az;
}
}
const ba=C[4];
const bb=C[5];
const bc=C[6];
const bd=C[7];
const be=f(f(bb*b-bc*a)+f(c*bd));
const bf=f(f(bc*c-ba*b)+f(a*bd));
const bg=f(f(ba*a-bb*c)+f(b*bd));
const bh=f(C[8]*C[19]);
const bj=f(f(g-c)/.00800000037997961);
const bk=f(f(d-a)/.00800000037997961);
const bm=f(f(e-b)/.00800000037997961);
const bn=f(f(bb*bm-bc*bk)+f(bj*bd));
const bp=f(f(bc*bj-ba*bm)+f(bk*bd));
const bq=f(f(ba*bk-bb*bj)+f(bm*bd));
const bu=f(C[1]+f((false?c:f(c+f(f(bb*bg-bc*bf)*2)))*bh));
const bv=f(C[2]+f((false?a:f(a+f(f(bc*be-ba*bg)*2)))*bh));
const bw=f(C[3]+f((false?b:f(b+f(f(ba*bf-bb*be)*2)))*bh));
const bx=f((false?bj:f(bj+f(f(bb*bq-bc*bp)*2)))*bh);
const bz=f((false?bk:f(bk+f(f(bc*bn-ba*bq)*2)))*bh);
const ca=f((false?bm:f(bm+f(f(ba*bp-bb*bn)*2)))*bh);
const cb=f(S[o+8]+f(S[o+9]*p));
S[o+0]=bu;
S[o+1]=bv;
S[o+2]=bw;
S[o+4]=bx;
S[o+5]=bz;
S[o+6]=ca;
S[o+3]=q;
S[o+8]=cb;
return true;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0;
const aa=L[0];
const ab=L[1];
const ac=L[2];
const ad=L[7];
{
if(ab>f(aa*1.0010000467300415)){
l1:{
const ae=S[o+4];
const af=S[o+5];
const ag=S[o+6];
const ah=most(f(sqrt(ae*ae+af*af+ag*ag)),.00009999999747378752);
const aj=f(af/ah);
const ak=f(1-f(aj*aj));
const am=f(cos(ad));
const an=f(aj*.9269999861717224);
const ap=f(am*am);
const aq=f(sin(ad));
const au=f(f(f(.140625*aq)*aq)+ap);
const av=f(f(f(am*an)+f(sqrt(most(f(f(f(ap*an)*an)-f(au*f(f(an*an)-f(f(ak*.375)*.375)))),0))))/au);
{
if(ak<.019999999552965164||av<.00009999999747378752){
k=ad;
v=unit(av);
break l1;
}
}
const aw=f(ae/ah);
const ax=f(ag/ah);
const ay=f(-aq*av);
const az=f(am*av);
const ba=f(S[o+0]-C[1]);
const bb=f(S[o+1]-C[2]);
const bc=f(S[o+2]-C[3]);
const bd=f(f(az-an)/.375);
const be=f(f(f(ay*aw)+f(bd*ax))/ak);
const bf=f(f(f(ay*ax)-f(bd*aw))/ak);
const bg=f(ba*-bf+bc*be);
const bh=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ba*ba+bb*bb+bc*bc))))+f(bg*.9269999861717224))-f(bb*.375)),1);
const bj=f(f(bd*.9269999861717224)-f(aj*.375));
const bk=f(ay-f(f(f(ba*be+bc*bf)/bh)*bj));
const bm=f(az-f(f(f(f(bg*.375)+f(bb*.9269999861717224))/bh)*bj));
k=f(atan2(-bk,bm));
v=least(f(sqrt(bk*bk+bm*bm)),1);
}
j=k;
q=ac;
u=f(aa+f(f(ab-aa)*v));
w=aa;
}else{
j=ad;
q=ac;
u=ab;
w=aa;
}
}
const bn=S[o+10];
const bp=f(part(f(bn*2309.429931640625)));
const bq=f(f(f(C[23]-1)*32)+.10000000149011612)|0;
const bu=(bq&4)!==0;
const bv=bu?f(8*bp):0;
const bw=most(f(S[o+3]-bv),0);
const bx=most(f(S[o+7]-bv),.0010000000474974513);
const bz=unit(f(bw/bx));
const ca=L[3];
{
if(bu){
h=f(ca*f((false?1:unit(most(f(bz*7),bx>8?f(6*bw):0)))*unit(f(f(1-bz)*3.5))));
}else{
h=ca;
}
}
const cb=C[15];
const cc=C[16];
const cd=C[17];
const ce=(bq&8)!==0;
const cf=L[4];
const cg=L[5];
const ch=L[6];
{
if(ce||(bq&16)!==0){
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc>.019999999552965164?cc:.019999999552965164;
const cm=cd>.019999999552965164?cd:.019999999552965164;
const cn=ce?.20000000298023224:.5;
m=f(ch*f(f(1*(1-cn)+cm*cn)/cm));
n=f(cg*f(f(1*(1-cn)+ck*cn)/ck));
p=f(cf*f(f(1*(1-cn)+cj*cn)/cj));
}else{
m=ch;
n=cg;
p=cf;
}
}
const cp=(bq&2)!==0;
{
if(bu&&(cp||(bq&1)!==0)&&true){
const cq=f(.4000000059604645*(1-f(sqrt(bz)))+1*f(sqrt(bz)));
c=f(q*cq);
b=f(u*cq);
a=f(w*cq);
}else{
c=q;
b=u;
a=w;
}
}
{
if(cp){
const cu=cb>.0020000000949949026?cb:.0020000000949949026;
const cv=cc>.0020000000949949026?cc:.0020000000949949026;
const cw=cd>.0020000000949949026?cd:.0020000000949949026;
g=f(m*f(f(pow(f(cw/.027000000700354576),.6000000238418579))/cw));
e=f(n*f(f(pow(f(cv/.19499999284744263),.6000000238418579))/cv));
d=f(p*f(f(pow(f(cu/1),.6000000238418579))/cu));
}else{
g=m;
e=n;
d=p;
}
}
const cx=f(part(f(f(bn*41.16999816894531)+f(f(part(f(bn*127.62999725341797)))*3.0999999046325684))));
const cy=f(.550000011920929+f(f(.8999999761581421*cx)*cx));
const cz=f(.800000011920929+f(.4000000059604645*bp));
const da=f(a*cy);
const db=f(b*cy);
const dc=f(c*cy);
const dd=f(d*cz);
const de=f(e*cz);
const df=f(g*cz);
L[0]=da;
L[1]=db;
L[2]=dc;
L[4]=dd;
L[5]=de;
L[6]=df;
L[3]=h;
L[7]=j;
return true;
}
function spawn2(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=false,u=0,v=0,w=0,aa=0,ab=0;
l0:{
const ac=S[o+3];
const ad=S[o+7];
const ae=S[o+8];
const af=S[o+9];
const ag=R[i];
const ah=imul(ag,747796405)+-1403630843|0;
const aj=imul((ag>>>(((ag>>>28)+4|0)&31)|0)^ag,277803737);
const ak=f(f((aj>>>22^aj)>>>0)*2.3283064365386963e-10);
const am=C[15];
const an=C[16];
const ap=C[17];
const aq=f(f(f(C[23]-2)*32)+.10000000149011612)|0;
const au=am>an&&an>ap&&am>f(2.5*ap);
{
if((aq&2)!==0&&!au||(aq&1)!==0&&au){
q=false;
p=ah;
n=ak;
m=af;
k=ae;
j=ad;
h=ac;
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const av=f(part(f(ak*2309.429931640625)));
const aw=(aq&4)!==0;
{
if(aw){
const ax=aw?f(8*av):0;
u=f(ad+ax);
v=ax;
}else{
u=ad;
v=ac;
}
}
const ay=C[1];
const az=C[2];
const ba=C[3];
const bb=C[4];
const bc=C[5];
const bd=C[6];
const be=C[7];
const bf=C[26];
const bg=C[27];
const bh=bg<.5;
const bj=f(C[8]*C[19]);
const bk=f(f(bc*1-bd*0)+f(0*be));
const bm=f(f(bd*0-bb*1)+f(0*be));
const bn=f(f(bb*0-bc*0)+f(1*be));
const bp=f(0+f(f(bc*bn-bd*bm)*2));
const bq=f(0+f(f(bd*bk-bb*bn)*2));
const bu=f(1+f(f(bb*bm-bc*bk)*2));
const bv=f(f(C[25]*(bh?f(sqrt(av)):1))*bj);
const bw=f(f(f(part(f(ak*127.62999725341797)))*C[24])/60);
const bx=f(f(6.2831854820251465*f(f(floor(f(ak*bg))/(bg>1?bg:1))+f(f(f(ay*bp+az*bq+ba*bu)-bw)*bf)))+(bh?f(6.2831854820251465*ak):0));
const bz=f(bv*f(cos(bx)));
const ca=f(bv*f(sin(bx)));
const cb=f(-bw-f(C[30]*bj));
const cc=f(f(bc*cb-bd*ca)+f(bz*be));
const cd=f(f(bd*bz-bb*cb)+f(ca*be));
const ce=f(f(bb*ca-bc*bz)+f(cb*be));
const cf=f(ay+f(bz+f(f(bc*ce-bd*cd)*2)));
const cg=f(az+f(ca+f(f(bd*cc-bb*ce)*2)));
const ch=f(ba+f(cb+f(f(bb*cd-bc*cc)*2)));
{
if(bh){
w=ch;
aa=f(cg+f(bf*bj));
ab=cf;
}else{
w=ch;
aa=cg;
ab=cf;
}
}
const cj=C[28];
const ck=C[29];
const cm=imul(ah,747796405)+-1403630843|0;
const cn=imul((ah>>>(((ah>>>28)+4|0)&31)|0)^ah,277803737);
const cp=f(-1+f(f(f((cn>>>22^cn)>>>0)*2.3283064365386963e-10)*2));
const cq=f(sqrt(unit(f(1-f(cp*cp)))));
const cu=imul((cm>>>(((cm>>>28)+4|0)&31)|0)^cm,277803737);
const cv=f(0+f(f(f((cu>>>22^cu)>>>0)*2.3283064365386963e-10)*6.2831854820251465));
q=true;
p=imul(cm,747796405)+-1403630843|0;
n=ak;
m=af;
k=ae;
j=u;
h=v;
g=f(f(f(f(cq*f(sin(cv)))*cj)*bj)-f(bu*ck));
e=f(f(f(cp*cj)*bj)-f(bq*ck));
d=f(f(f(f(cq*f(cos(cv)))*cj)*bj)-f(bp*ck));
c=w;
b=aa;
a=ab;
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=d;
S[o+5]=e;
S[o+6]=g;
S[o+3]=h;
S[o+7]=j;
S[o+8]=k;
S[o+9]=m;
S[o+10]=n;
R[i]=p;
return q;
}
function update2(S,o,R,i,C,t){
const a=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const b=f(S[o+3]+a);
const c=f(S[o+8]+f(S[o+9]*a));
S[o+3]=b;
S[o+8]=c;
return true;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9900000095367432);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.019321000203490257*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.13899999856948853)*.13899999856948853)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.13899999856948853);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9900000095367432))-f(ay*.13899999856948853)),1);
const bf=f(f(ba*.9900000095367432)-f(af*.13899999856948853));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.13899999856948853)+f(ay*.9900000095367432))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=f(part(f(S[o+10]*2309.429931640625)));
const bk=f(f(f(C[23]-2)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=L[3];
{
if(bm){
const bp=bm?f(8*bj):0;
const bq=most(f(S[o+3]-bp),0);
const bu=most(f(S[o+7]-bp),.0010000000474974513);
const bv=unit(f(bq/bu));
h=f(bn*f((false?1:unit(most(f(bv*7),bu>8?f(6*bq):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bn;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=true?f(.699999988079071+f(.6000000238418579*bj)):1;
const cp=f(a*cn);
const cq=f(b*cn);
const cu=f(c*cn);
L[0]=cp;
L[1]=cq;
L[2]=cu;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return true;
}
function spawn3(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-3)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0;
const h=C[24];
const j=C[25];
const k=C[26];
const m=C[27];
const n=C[28];
const p=C[29];
const q=C[30];
const u=S[o+10];
const v=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const w=f(S[o+3]+v);
const aa=f(part(f(u*127.62999725341797)));
const ab=f(part(f(u*2309.429931640625)));
const ac=f(part(f(f(u*41.16999816894531)+f(aa*3.0999999046325684))));
const ad=most(f(w-(((f(f(f(C[23]-3)*32)+.10000000149011612)|0)&4)!==0?f(8*ab):0)),0);
const ae=n>.5;
const af=floor(f(u*n));
const ag=f(6.2831854820251465*u);
const ah=f(ad+0);
{
if(ae){
const aj=f(f(f(f(f(af+f(.30000001192092896*af))*6.2831854820251465)/n)+f(k*ah))-f(f(f(aa-0)*2.5999999046325684)*sign(k)));
c=f(h*f(1+f(.07000000029802322*f(sin(f(f(3*aj)+af))))));
b=aj;
a=f(f(j+f(m*f(f(f(af+.5)/n)-.5)))+f(p*f(sin(f(f(aj*2)+f(af*1.899999976158142))))));
}else{
const ak=f(ag+f(f(k*ah)*f(.6000000238418579+f(.800000011920929*ac))));
const am=m>.009999999776482582?m:.009999999776482582;
c=f(h*f(.75+f(.5*ac)));
b=ak;
a=f(f(j+f(m*f(f(f(part(f(ab+f(f(ad*q)/am))))+f(f(0*q)/am))-.5)))+f(p*f(sin(f(ak*2)))));
}
}
const an=false||true&&n>.5||false;
const ap=an?.009999999776482582:.00800000037997961;
const aq=an?0:ap;
const au=f(ad+aq);
{
if(ae){
const av=f(f(f(f(f(af+f(.30000001192092896*af))*6.2831854820251465)/n)+f(k*au))-f(f(f(aa-(an?ap:0))*2.5999999046325684)*sign(k)));
g=f(h*f(1+f(.07000000029802322*f(sin(f(f(3*av)+af))))));
e=av;
d=f(f(j+f(m*f(f(f(af+.5)/n)-.5)))+f(p*f(sin(f(f(av*2)+f(af*1.899999976158142))))));
}else{
const aw=f(ag+f(f(k*au)*f(.6000000238418579+f(.800000011920929*ac))));
const ax=m>.009999999776482582?m:.009999999776482582;
g=f(h*f(.75+f(.5*ac)));
e=aw;
d=f(f(j+f(m*f(f(f(part(f(ab+f(f(ad*q)/ax))))+f(f(aq*q)/ax))-.5)))+f(p*f(sin(f(aw*2)))));
}
}
const ay=C[4];
const az=C[5];
const ba=C[6];
const bb=C[7];
const bc=f(c*f(cos(b)));
const bd=f(c*f(sin(b)));
const be=f(f(az*bd-ba*a)+f(bc*bb));
const bf=f(f(ba*bc-ay*bd)+f(a*bb));
const bg=f(f(ay*a-az*bc)+f(bd*bb));
const bh=f(C[8]*C[19]);
const bj=f(f(f(g*f(cos(e)))-bc)/ap);
const bk=f(f(d-a)/ap);
const bm=f(f(f(g*f(sin(e)))-bd)/ap);
const bn=f(f(az*bm-ba*bk)+f(bj*bb));
const bp=f(f(ba*bj-ay*bm)+f(bk*bb));
const bq=f(f(ay*bk-az*bj)+f(bm*bb));
const bu=f(C[1]+f((true?bc:f(bc+f(f(az*bg-ba*bf)*2)))*bh));
const bv=f(C[2]+f((true?a:f(a+f(f(ba*be-ay*bg)*2)))*bh));
const bw=f(C[3]+f((true?bd:f(bd+f(f(ay*bf-az*be)*2)))*bh));
const bx=f((true?bj:f(bj+f(f(az*bq-ba*bp)*2)))*bh);
const bz=f((true?bk:f(bk+f(f(ba*bn-ay*bq)*2)))*bh);
const ca=f((true?bm:f(bm+f(f(ay*bp-az*bn)*2)))*bh);
const cb=f(S[o+8]+f(S[o+9]*v));
S[o+0]=bu;
S[o+1]=bv;
S[o+2]=bw;
S[o+4]=bx;
S[o+5]=bz;
S[o+6]=ca;
S[o+3]=w;
S[o+8]=cb;
return true;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0;
const ae=L[0];
const af=L[1];
const ag=L[2];
const ah=L[7];
const aj=C[28];
{
if(af>f(ae*1.0010000467300415)){
l1:{
const ak=S[o+4];
const am=S[o+5];
const an=S[o+6];
const ap=most(f(sqrt(ak*ak+am*am+an*an)),.00009999999747378752);
const aq=f(am/ap);
const au=f(1-f(aq*aq));
const av=f(cos(ah));
const aw=true&&C[24]<1||false||false||false;
const ax=aw?.9900000095367432:.9269999861717224;
const ay=aw?.13899999856948853:.375;
const az=f(aq*ax);
const ba=f(av*av);
const bb=f(sin(ah));
const bc=f(f(f(f(ay*ay)*bb)*bb)+ba);
const bd=f(f(f(av*az)+f(sqrt(most(f(f(f(ba*az)*az)-f(bc*f(f(az*az)-f(f(au*ay)*ay)))),0))))/bc);
{
if(au<.019999999552965164||bd<.00009999999747378752){
k=ah;
w=unit(bd);
break l1;
}
}
const be=f(ak/ap);
const bf=f(an/ap);
const bg=f(-bb*bd);
const bh=f(av*bd);
const bj=f(S[o+0]-C[1]);
const bk=f(S[o+1]-C[2]);
const bm=f(S[o+2]-C[3]);
const bn=f(f(bh-az)/ay);
const bp=f(f(f(bg*be)+f(bn*bf))/au);
const bq=f(f(f(bg*bf)-f(bn*be))/au);
const bu=f(bj*-bq+bm*bp);
const bv=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bj*bj+bk*bk+bm*bm))))+f(bu*ax))-f(bk*ay)),1);
const bw=f(f(bn*ax)-f(aq*ay));
const bx=f(bg-f(f(f(bj*bp+bm*bq)/bv)*bw));
const bz=f(bh-f(f(f(f(bu*ay)+f(bk*ax))/bv)*bw));
k=f(atan2(-bx,bz));
w=least(f(sqrt(bx*bx+bz*bz)),1);
}
const ca=f(ae+f(f(af-ae)*w));
{
if(true&&aj>.5){
const cb=f(.44999998807907104*(1-w)+1*w);
v=f(ag*cb);
ab=f(ca*cb);
ad=f(ae*cb);
}else{
v=ag;
ab=ca;
ad=ae;
}
}
j=k;
u=v;
aa=ab;
ac=ad;
}else{
j=ah;
u=ag;
aa=af;
ac=ae;
}
}
const cc=L[3];
const cd=S[o+10];
const ce=f(part(f(cd*2309.429931640625)));
const cf=f(f(f(C[23]-3)*32)+.10000000149011612)|0;
const cg=(cf&4)!==0;
const ch=cg?f(8*ce):0;
const cj=most(f(S[o+3]-ch),0);
{
if(cg){
const ck=most(f(S[o+7]-ch),.0010000000474974513);
const cm=unit(f(cj/ck));
m=f(cc*f((false?1:unit(most(f(cm*7),ck>8?f(6*cj):0)))*unit(f(f(1-cm)*3.5))));
}else{
m=cc;
}
}
const cn=L[4];
const cp=L[5];
const cq=L[6];
const cu=C[15];
const cv=C[16];
const cw=C[17];
const cx=(cf&8)!==0;
{
if(cx||(cf&16)!==0){
const cy=cu>.019999999552965164?cu:.019999999552965164;
const cz=cv>.019999999552965164?cv:.019999999552965164;
const da=cw>.019999999552965164?cw:.019999999552965164;
const db=cx?.20000000298023224:.5;
n=f(cq*f(f(1*(1-db)+da*db)/da));
p=f(cp*f(f(1*(1-db)+cz*db)/cz));
q=f(cn*f(f(1*(1-db)+cy*db)/cy));
}else{
n=cq;
p=cp;
q=cn;
}
}
{
if((cf&2)!==0){
const dc=cu>.0020000000949949026?cu:.0020000000949949026;
const dd=cv>.0020000000949949026?cv:.0020000000949949026;
const de=cw>.0020000000949949026?cw:.0020000000949949026;
g=f(n*f(f(pow(f(de/.027000000700354576),.6000000238418579))/de));
e=f(p*f(f(pow(f(dd/.19499999284744263),.6000000238418579))/dd));
d=f(q*f(f(pow(f(dc/1),.6000000238418579))/dc));
}else{
g=n;
e=p;
d=q;
}
}
const df=f(part(f(cd*127.62999725341797)));
{
if(aj>.5){
h=f(m*f(f(1-df)*unit(f(f(df*14)+.30000001192092896))));
c=u;
b=aa;
a=f(ac*f(1-f(.6000000238418579*df)));
}else{
const dg=f(part(f(ce+f(f(cj*C[30])/(C[27]>.009999999776482582?C[27]:.009999999776482582)))));
const dh=f(.6000000238418579+f(.800000011920929*f(part(f(f(cd*41.16999816894531)+f(df*3.0999999046325684))))));
h=f(m*f(unit(f(6*least(dg,f(1-dg))))*f(.6499999761581421+f(.3499999940395355*f(sin(f(f(cj*5)+f(40*cd))))))));
c=f(u*dh);
b=f(aa*dh);
a=f(ac*dh);
}
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return true;
}
function spawn4(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-4)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update4(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[8];
const g=C[19];
const h=C[24];
const j=C[25];
const k=C[28];
const m=C[29];
const n=C[30];
const p=S[o+10];
const q=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const u=f(S[o+3]+q);
const v=f(part(f(p*127.62999725341797)));
const w=f(part(f(p*2309.429931640625)));
const aa=f(part(f(f(p*41.16999816894531)+f(v*3.0999999046325684))));
const ab=f(f(10*e)/most(f(e*g),.0010000000474974513));
const ac=C[26]>1?C[26]:1;
const ad=f(f(floor(f(p*ac))*6.2831854820251465)/ac);
const ae=f(most(f(u-(((f(f(f(C[23]-4)*32)+.10000000149011612)|0)&4)!==0?f(8*w):0)),0)+0);
const af=f(part(f(v+f(C[27]*ae))));
const ag=f(af+0);
const ah=f(f(2*ae)*j);
const aj=f(f(ad+f(f(ag*j)*6.2831854820251465))+ah);
const ak=f(h*f(1-f(m*ag)));
const am=f(f(f(w-.5)*k)*2);
const an=f(f(f(aa-.5)*k)*2);
const ap=f(f(f(cos(aj))*ak)+am);
const aq=most(f(ae-f(n*f(.699999988079071+f(.6000000238418579*aa)))),0);
const au=n>0?f(f(4.900000095367432*aq)*aq):0;
const av=f(f(f(f(sin(aj))*ak)+an)-au);
const aw=f(ag*ab);
const ax=f(f(b*aw-c*av)+f(ap*d));
const ay=f(f(c*ap-a*aw)+f(av*d));
const az=f(f(a*av-b*ap)+f(aw*d));
const ba=f(e*g);
const bb=f(af+.009999999776482582);
const bc=f(f(ad+f(f(bb*j)*6.2831854820251465))+ah);
const bd=f(h*f(1-f(m*bb)));
const be=f(f(f(f(f(cos(bc))*bd)+am)-ap)/.009999999776482582);
const bf=f(f(f(f(f(f(sin(bc))*bd)+an)-au)-av)/.009999999776482582);
const bg=f(f(f(bb*ab)-aw)/.009999999776482582);
const bh=f(f(b*bg-c*bf)+f(be*d));
const bj=f(f(c*be-a*bg)+f(bf*d));
const bk=f(f(a*bf-b*be)+f(bg*d));
const bm=f(C[1]+f((false?ap:f(ap+f(f(b*az-c*ay)*2)))*ba));
const bn=f(C[2]+f((false?av:f(av+f(f(c*ax-a*az)*2)))*ba));
const bp=f(C[3]+f((false?aw:f(aw+f(f(a*ay-b*ax)*2)))*ba));
const bq=f((false?be:f(be+f(f(b*bk-c*bj)*2)))*ba);
const bu=f((false?bf:f(bf+f(f(c*bh-a*bk)*2)))*ba);
const bv=f((false?bg:f(bg+f(f(a*bj-b*bh)*2)))*ba);
const bw=f(S[o+8]+f(S[o+9]*q));
S[o+0]=bm;
S[o+1]=bn;
S[o+2]=bp;
S[o+4]=bq;
S[o+5]=bu;
S[o+6]=bv;
S[o+3]=u;
S[o+8]=bw;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(f(f(C[23]-4)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=bm?f(8*f(part(f(bj*2309.429931640625)))):0;
const bp=most(f(S[o+3]-bn),0);
const bq=L[3];
{
if(bm){
const bu=most(f(S[o+7]-bn),.0010000000474974513);
const bv=unit(f(bp/bu));
h=f(bq*f((false?1:unit(most(f(bv*7),bu>8?f(6*bp):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bq;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=C[8]>.0010000000474974513?C[8]:.0010000000474974513;
const cp=f(part(f(f(part(f(bj*127.62999725341797)))+f(C[27]*bp))));
const cq=f(.800000011920929+f(.3499999940395355*f(sin(f(f(43*cp)-f(26*bp))))));
const cu=f(a/cn);
const cv=f(b/cn);
const cw=f(c/cn);
const cx=f(d*cq);
const cy=f(e*cq);
const cz=f(g*cq);
const da=f(h*f(unit(f(f(f(f(bp*14)-cp)*8)+.5))*unit(f(12*least(f(cp+.019999999552965164),f(1.0199999809265137-cp))))));
L[0]=cu;
L[1]=cv;
L[2]=cw;
L[4]=cx;
L[5]=cy;
L[6]=cz;
L[3]=da;
L[7]=j;
return true;
}
function spawn5(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,g=0,j=0,m=0;
l0:{
const h=R[i];
j=imul(h,747796405)+-1403630843|0;
const k=imul((h>>>(((h>>>28)+4|0)&31)|0)^h,277803737);
m=f(f((k>>>22^k)>>>0)*2.3283064365386963e-10);
const n=C[25];
const p=f(f(f(C[23]-5)*32)+.10000000149011612)|0;
const q=(p&4)!==0;
const u=q?f(8*f(part(f(m*2309.429931640625)))):0;
{
if(true&&n>0){
e=f(floor(f(u*n))/n);
}else{
e=u;
}
}
const v=S[o+3];
const w=S[o+7];
const aa=C[15];
const ab=C[16];
const ac=C[17];
const ad=aa>ab&&ab>ac&&aa>f(2.5*ac);
{
if((p&2)!==0&&!ad||(p&1)!==0&&ad){
c=false;
b=w;
a=v;
break l0;
}
}
{
if(q){
d=f(w+e);
g=e;
}else{
d=w;
g=v;
}
}
c=true;
b=d;
a=g;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=m;
R[i]=j;
return c;
}
function update5(S,o,R,i,C,t){
let a=0;
const b=C[25];
const c=((f(f(f(C[23]-5)*32)+.10000000149011612)|0)&4)!==0?f(8*f(part(f(S[o+10]*2309.429931640625)))):0;
{
if(true&&b>0){
a=f(floor(f(c*b))/b);
}else{
a=c;
}
}
const d=C[4];
const e=C[5];
const g=C[6];
const h=C[7];
const j=C[8];
const k=C[19];
const m=C[26];
const n=C[28];
const p=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const q=f(S[o+3]+p);
const u=f(f(.5*(m>0?unit(f(most(f(q-a),0)/m)):1))*f(f(10*j)/most(f(j*k),.0010000000474974513)));
const v=f(f(e*u-g*n)+f(0*h));
const w=f(f(g*0-d*u)+f(n*h));
const aa=f(f(d*n-e*0)+f(u*h));
const ab=f(j*k);
const ac=f(f(e*0-g*0)+0);
const ad=f(f(g*0-d*0)+0);
const ae=f(f(d*0-e*0)+0);
const af=f(C[1]+f((false?0:f(0+f(f(e*aa-g*w)*2)))*ab));
const ag=f(C[2]+f((false?n:f(n+f(f(g*v-d*aa)*2)))*ab));
const ah=f(C[3]+f((false?u:f(u+f(f(d*w-e*v)*2)))*ab));
const aj=f((false?0:f(0+f(f(e*ae-g*ad)*2)))*ab);
const ak=f((false?0:f(0+f(f(g*ac-d*ae)*2)))*ab);
const am=f((false?0:f(0+f(f(d*ad-e*ac)*2)))*ab);
const an=f(S[o+8]+f(S[o+9]*p));
S[o+0]=af;
S[o+1]=ag;
S[o+2]=ah;
S[o+4]=aj;
S[o+5]=ak;
S[o+6]=am;
S[o+3]=q;
S[o+8]=an;
return true;
}
function draw5(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=C[25];
const v=f(f(f(C[23]-5)*32)+.10000000149011612)|0;
const w=(v&4)!==0;
const aa=w?f(8*f(part(f(S[o+10]*2309.429931640625)))):0;
{
if(true&&u>0){
a=f(floor(f(aa*u))/u);
}else{
a=aa;
}
}
const ab=L[0];
const ac=L[1];
{
if(ac>f(ab*1.0010000467300415)){
l2:{
const ad=S[o+4];
const ae=S[o+5];
const af=S[o+6];
const ag=L[7];
const ah=most(f(sqrt(ad*ad+ae*ae+af*af)),.00009999999747378752);
const aj=f(ae/ah);
const ak=f(1-f(aj*aj));
const am=f(cos(ag));
const an=f(aj*.9269999861717224);
const ap=f(am*am);
const aq=f(sin(ag));
const au=f(f(f(.140625*aq)*aq)+ap);
const av=f(f(f(am*an)+f(sqrt(most(f(f(f(ap*an)*an)-f(au*f(f(an*an)-f(f(ak*.375)*.375)))),0))))/au);
{
if(ak<.019999999552965164||av<.00009999999747378752){
q=unit(av);
break l2;
}
}
const aw=f(ad/ah);
const ax=f(af/ah);
const ay=f(-aq*av);
const az=f(am*av);
const ba=f(S[o+0]-C[1]);
const bb=f(S[o+1]-C[2]);
const bc=f(S[o+2]-C[3]);
const bd=f(f(az-an)/.375);
const be=f(f(f(ay*aw)+f(bd*ax))/ak);
const bf=f(f(f(ay*ax)-f(bd*aw))/ak);
const bg=f(ba*-bf+bc*be);
const bh=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ba*ba+bb*bb+bc*bc))))+f(bg*.9269999861717224))-f(bb*.375)),1);
const bj=f(f(bd*.9269999861717224)-f(aj*.375));
const bk=f(ay-f(f(f(ba*be+bc*bf)/bh)*bj));
const bm=f(az-f(f(f(f(bg*.375)+f(bb*.9269999861717224))/bh)*bj));
q=least(f(sqrt(bk*bk+bm*bm)),1);
}
c=f(ab+f(f(ac-ab)*q));
b=ab;
}else{
c=ac;
b=ab;
}
}
const bn=S[o+3];
const bp=most(f(bn-a),0);
const bq=most(f(S[o+7]-a),.0010000000474974513);
const bu=L[3];
{
if(w){
k=f(bu*f(1*unit(f(f(1-unit(f(bp/bq)))*3.5))));
}else{
k=bu;
}
}
const bv=C[15];
const bw=C[16];
const bx=C[17];
const bz=(v&8)!==0;
const ca=L[4];
const cb=L[5];
const cc=L[6];
{
if(bz||(v&16)!==0){
const cd=bv>.019999999552965164?bv:.019999999552965164;
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz?.20000000298023224:.5;
m=f(cc*f(f(1*(1-cg)+cf*cg)/cf));
n=f(cb*f(f(1*(1-cg)+ce*cg)/ce));
p=f(ca*f(f(1*(1-cg)+cd*cg)/cd));
}else{
m=cc;
n=cb;
p=ca;
}
}
{
if((v&2)!==0){
const ch=bv>.0020000000949949026?bv:.0020000000949949026;
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
g=f(m*f(f(pow(f(ck/.027000000700354576),.6000000238418579))/ck));
e=f(n*f(f(pow(f(cj/.19499999284744263),.6000000238418579))/cj));
d=f(p*f(f(pow(f(ch/1),.6000000238418579))/ch));
}else{
g=m;
e=n;
d=p;
}
}
const cm=C[29];
{
if(cm>0&&bp>cm){
j=f(k*f(C[30]*f(exp(f(f(-2*f(bp-cm))/most(f(bq-cm),.009999999776482582))))));
}else{
j=k;
}
}
const cn=f(f(most(f(bn-a),0)*u)+.0010000000474974513);
{
if(u>2){
const cp=f(f(cn-floor(cn))/(u>.009999999776482582?u:.009999999776482582));
h=f(j*f(f(.550000011920929+f(.44999998807907104*f(sin(f(f(cp*110)+1.5)))))*f(exp(f(-3*cp)))));
}else{
h=j;
}
}
const cq=C[8];
const cu=C[26];
const cv=f(floor(cn)+1);
const cw=f(b/(cq>.0010000000474974513?cq:.0010000000474974513));
const cx=f(f(10*cq)*(cu>0?unit(f(bp/cu)):1));
const cy=f(6.2831854820251465*f(f(C[24]+f(C[27]*bp))+(u>0?f(part(f(f(f(cv*.7548999786376953)+1.7094000577926636)+f(part(f(f(cv*3)*.6179999709129333)))))):0)));
L[0]=cw;
L[1]=c;
L[2]=cx;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=cy;
return true;
}
function spawn6(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-6)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update6(S,o,R,i,C,t){
let a=0,b=0;
const c=C[24];
const d=C[25];
const e=C[27];
const g=C[30];
const h=S[o+10];
const j=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const k=f(S[o+3]+j);
const m=f(part(f(h*127.62999725341797)));
const n=f(part(f(h*2309.429931640625)));
const p=f(part(f(f(h*41.16999816894531)+f(m*3.0999999046325684))));
const q=((f(f(f(C[23]-6)*32)+.10000000149011612)|0)&4)!==0?f(8*n):0;
const u=most(f(k-q),0);
const v=most(f(S[o+7]-q),.0010000000474974513);
const w=f(C[28]*n);
const aa=f(1-unit(f(f(u+0)/v)));
const ab=f(1-f(aa*aa));
const ac=f(.6200000047683716+f(.3799999952316284*n));
const ad=f(w+f(f(c*ab)*ac));
const ae=f(f(d*C[29])*f(f(2*m)-1));
const af=g>0;
const ag=f(sin(ae));
const ah=f(f(ad*ag)+f(f(f(e*ab)*ab)*p));
{
if(af){
a=most(ah,f(.11999999731779099-g));
}else{
a=ah;
}
}
const aj=f(1-unit(f(f(u+.00800000037997961)/v)));
const ak=f(1-f(aj*aj));
const am=f(w+f(f(c*ak)*ac));
const an=f(f(am*ag)+f(f(f(e*ak)*ak)*p));
{
if(af){
b=most(an,f(.11999999731779099-g));
}else{
b=an;
}
}
const ap=C[4];
const aq=C[5];
const au=C[6];
const av=C[7];
const aw=C[26];
const ax=f(d*f(f(2*h)-1));
const ay=f(5*p);
const az=f(ax+f(f(aw*ab)*f(sin(f(ay+f(4*ab))))));
const ba=f(cos(ae));
const bb=f(f(ad*f(sin(az)))*ba);
const bc=f(f(ad*f(cos(az)))*ba);
const bd=f(f(aq*bc-au*a)+f(bb*av));
const be=f(f(au*bb-ap*bc)+f(a*av));
const bf=f(f(ap*a-aq*bb)+f(bc*av));
const bg=f(C[8]*C[19]);
const bh=f(ax+f(f(aw*ak)*f(sin(f(ay+f(4*ak))))));
const bj=f(f(f(f(am*f(sin(bh)))*ba)-bb)/.00800000037997961);
const bk=f(f(b-a)/.00800000037997961);
const bm=f(f(f(f(am*f(cos(bh)))*ba)-bc)/.00800000037997961);
const bn=f(f(aq*bm-au*bk)+f(bj*av));
const bp=f(f(au*bj-ap*bm)+f(bk*av));
const bq=f(f(ap*bk-aq*bj)+f(bm*av));
const bu=f(C[1]+f((false?bb:f(bb+f(f(aq*bf-au*be)*2)))*bg));
const bv=f(C[2]+f((false?a:f(a+f(f(au*bd-ap*bf)*2)))*bg));
const bw=f(C[3]+f((false?bc:f(bc+f(f(ap*be-aq*bd)*2)))*bg));
const bx=f((false?bj:f(bj+f(f(aq*bq-au*bp)*2)))*bg);
const bz=f((false?bk:f(bk+f(f(au*bn-ap*bq)*2)))*bg);
const ca=f((false?bm:f(bm+f(f(ap*bp-aq*bn)*2)))*bg);
const cb=f(S[o+8]+f(S[o+9]*j));
S[o+0]=bu;
S[o+1]=bv;
S[o+2]=bw;
S[o+4]=bx;
S[o+5]=bz;
S[o+6]=ca;
S[o+3]=k;
S[o+8]=cb;
return true;
}
function draw6(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0;
const ad=f(f(f(C[23]-6)*32)+.10000000149011612)|0;
const ae=(ad&4)!==0;
const af=L[0];
const ag=L[1];
const ah=L[2];
const aj=L[7];
{
if(ag>f(af*1.0010000467300415)){
l1:{
const ak=S[o+4];
const am=S[o+5];
const an=S[o+6];
const ap=most(f(sqrt(ak*ak+am*am+an*an)),.00009999999747378752);
const aq=f(am/ap);
const au=f(1-f(aq*aq));
const av=f(cos(aj));
const aw=f(aq*.9269999861717224);
const ax=f(av*av);
const ay=f(sin(aj));
const az=f(f(f(.140625*ay)*ay)+ax);
const ba=f(f(f(av*aw)+f(sqrt(most(f(f(f(ax*aw)*aw)-f(az*f(f(aw*aw)-f(f(au*.375)*.375)))),0))))/az);
{
if(au<.019999999552965164||ba<.00009999999747378752){
k=aj;
aa=unit(ba);
break l1;
}
}
const bb=f(ak/ap);
const bc=f(an/ap);
const bd=f(-ay*ba);
const be=f(av*ba);
const bf=f(S[o+0]-C[1]);
const bg=f(S[o+1]-C[2]);
const bh=f(S[o+2]-C[3]);
const bj=f(f(be-aw)/.375);
const bk=f(f(f(bd*bb)+f(bj*bc))/au);
const bm=f(f(f(bd*bc)-f(bj*bb))/au);
const bn=f(bf*-bm+bh*bk);
const bp=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bf*bf+bg*bg+bh*bh))))+f(bn*.9269999861717224))-f(bg*.375)),1);
const bq=f(f(bj*.9269999861717224)-f(aq*.375));
const bu=f(bd-f(f(f(bf*bk+bh*bm)/bp)*bq));
const bv=f(be-f(f(f(f(bn*.375)+f(bg*.9269999861717224))/bp)*bq));
k=f(atan2(-bu,bv));
aa=least(f(sqrt(bu*bu+bv*bv)),1);
}
const bw=f(af+f(f(ag-af)*aa));
{
if(true&&ae){
u=ah;
w=f(bw*f(.5*(1-aa)+1*aa));
ac=af;
}else{
u=ah;
w=bw;
ac=af;
}
}
j=k;
q=u;
v=w;
ab=ac;
}else{
j=aj;
q=ah;
v=ag;
ab=af;
}
}
const bx=S[o+10];
const bz=ae?f(8*f(part(f(bx*2309.429931640625)))):0;
const ca=most(f(S[o+3]-bz),0);
const cb=most(f(S[o+7]-bz),.0010000000474974513);
const cc=unit(f(ca/cb));
const cd=L[3];
{
if(ae){
h=f(cd*f((false?1:unit(most(f(cc*7),cb>8?f(6*ca):0)))*unit(f(f(1-cc)*3.5))));
}else{
h=cd;
}
}
const ce=C[15];
const cf=C[16];
const cg=C[17];
const ch=(ad&8)!==0;
const cj=L[4];
const ck=L[5];
const cm=L[6];
{
if(ch||(ad&16)!==0){
const cn=ce>.019999999552965164?ce:.019999999552965164;
const cp=cf>.019999999552965164?cf:.019999999552965164;
const cq=cg>.019999999552965164?cg:.019999999552965164;
const cu=ch?.20000000298023224:.5;
m=f(cm*f(f(1*(1-cu)+cq*cu)/cq));
n=f(ck*f(f(1*(1-cu)+cp*cu)/cp));
p=f(cj*f(f(1*(1-cu)+cn*cu)/cn));
}else{
m=cm;
n=ck;
p=cj;
}
}
const cv=(ad&2)!==0;
{
if(ae&&(cv||(ad&1)!==0)&&true){
const cw=f(.4000000059604645*(1-f(sqrt(cc)))+1*f(sqrt(cc)));
c=f(q*cw);
b=f(v*cw);
a=f(ab*cw);
}else{
c=q;
b=v;
a=ab;
}
}
{
if(cv){
const cx=ce>.0020000000949949026?ce:.0020000000949949026;
const cy=cf>.0020000000949949026?cf:.0020000000949949026;
const cz=cg>.0020000000949949026?cg:.0020000000949949026;
g=f(m*f(f(pow(f(cz/.027000000700354576),.6000000238418579))/cz));
e=f(n*f(f(pow(f(cy/.19499999284744263),.6000000238418579))/cy));
d=f(p*f(f(pow(f(cx/1),.6000000238418579))/cx));
}else{
g=m;
e=n;
d=p;
}
}
const da=f(part(f(bx*127.62999725341797)));
const db=f(.6000000238418579+f(.800000011920929*f(part(f(f(bx*41.16999816894531)+f(da*3.0999999046325684))))));
const dc=f(.75+f(.5*da));
const dd=f(a*db);
const de=f(b*db);
const df=f(c*db);
const dg=f(d*dc);
const dh=f(e*dc);
const dj=f(g*dc);
L[0]=dd;
L[1]=de;
L[2]=df;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=h;
L[7]=j;
return true;
}
function spawn7(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-7)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update7(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,af=false,ag=0,ah=0,aj=0,ak=0;
const h=C[24];
const j=C[25];
const k=C[26];
const m=C[27];
const n=C[29];
const p=C[30];
const q=S[o+10];
const u=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const v=f(S[o+3]+u);
const w=f(part(f(q*127.62999725341797)));
const aa=f(part(f(q*2309.429931640625)));
const ab=f(part(f(f(q*41.16999816894531)+f(w*3.0999999046325684))));
const ac=((f(f(f(C[23]-7)*32)+.10000000149011612)|0)&4)!==0?f(8*aa):0;
const ad=most(f(v-ac),0);
const ae=most(f(S[o+7]-ac),.0010000000474974513);
l0:{
af=p>0;
ag=f(aa*aa);
ah=f(1-f(C[28]*ag));
aj=f(6.2831854820251465*q);
ak=f(f(.03999999910593033*j)*f(sin(f(7*aj))));
const am=f(ad+0);
const an=unit(f(am/ae));
const ap=f(f(m+f(f(j*f(1-f(exp(f(f(-am*h)/j)))))*ah))+f(ak*an));
{
if(af){
const aq=unit(f(f(am*8)+.20000000298023224));
const au=f(f(f(f(k*f(.4000000059604645+f(.6000000238418579*ab)))*f(f(aq*aq)*f(3-f(2*aq))))*f(1-f(f(.5*an)*an)))*.46000000834465027);
const av=f(ap-f(p*au));
c=f(av*f(cos(aj)));
b=f(av*f(sin(aj)));
a=au;
break l0;
}
}
const aw=f(f(6.2831854820251465*w)+f(n*am));
const ax=unit(f(am*3));
const ay=f(f(f(ax*ax)*f(3-f(2*ax)))*f(.3499999940395355+f(.6499999761581421*ag)));
const az=f(ap+f(f(f(f(cos(aw))*k)*.4000000059604645)*ay));
c=f(az*f(cos(aj)));
b=f(az*f(sin(aj)));
a=f(f(f(k*ay)*f(.550000011920929+f(.44999998807907104*f(sin(aw)))))+f(.10000000149011612*k));
}
const ba=false||true&&p>0;
const bb=ba?.009999999776482582:.00800000037997961;
l2:{
const bc=f(ad+(ba?0:bb));
const bd=unit(f(bc/ae));
const be=f(f(m+f(f(j*f(1-f(exp(f(f(-bc*h)/j)))))*ah))+f(ak*bd));
{
if(af){
const bf=unit(f(f(bc*8)+.20000000298023224));
const bg=f(f(f(f(k*f(.4000000059604645+f(.6000000238418579*ab)))*f(f(bf*bf)*f(3-f(2*bf))))*f(1-f(f(.5*bd)*bd)))*f(.46000000834465027+(ba?bb:0)));
const bh=f(be-f(p*bg));
g=f(bh*f(cos(aj)));
e=f(bh*f(sin(aj)));
d=bg;
break l2;
}
}
const bj=f(f(6.2831854820251465*w)+f(n*bc));
const bk=unit(f(bc*3));
const bm=f(f(f(bk*bk)*f(3-f(2*bk)))*f(.3499999940395355+f(.6499999761581421*ag)));
const bn=f(be+f(f(f(f(cos(bj))*k)*.4000000059604645)*bm));
g=f(bn*f(cos(aj)));
e=f(bn*f(sin(aj)));
d=f(f(f(k*bm)*f(.550000011920929+f(.44999998807907104*f(sin(bj)))))+f(.10000000149011612*k));
}
const bp=C[4];
const bq=C[5];
const bu=C[6];
const bv=C[7];
const bw=f(f(bq*b-bu*a)+f(c*bv));
const bx=f(f(bu*c-bp*b)+f(a*bv));
const bz=f(f(bp*a-bq*c)+f(b*bv));
const ca=f(C[8]*C[19]);
const cb=f(f(g-c)/bb);
const cc=f(f(d-a)/bb);
const cd=f(f(e-b)/bb);
const ce=f(f(bq*cd-bu*cc)+f(cb*bv));
const cf=f(f(bu*cb-bp*cd)+f(cc*bv));
const cg=f(f(bp*cc-bq*cb)+f(cd*bv));
const ch=f(C[1]+f((false?c:f(c+f(f(bq*bz-bu*bx)*2)))*ca));
const cj=f(C[2]+f((false?a:f(a+f(f(bu*bw-bp*bz)*2)))*ca));
const ck=f(C[3]+f((false?b:f(b+f(f(bp*bx-bq*bw)*2)))*ca));
const cm=f((false?cb:f(cb+f(f(bq*cg-bu*cf)*2)))*ca);
const cn=f((false?cc:f(cc+f(f(bu*ce-bp*cg)*2)))*ca);
const cp=f((false?cd:f(cd+f(f(bp*cf-bq*ce)*2)))*ca);
const cq=f(S[o+8]+f(S[o+9]*u));
S[o+0]=ch;
S[o+1]=cj;
S[o+2]=ck;
S[o+4]=cm;
S[o+5]=cn;
S[o+6]=cp;
S[o+3]=v;
S[o+8]=cq;
return true;
}
function draw7(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(f(f(C[23]-7)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=L[3];
{
if(bm){
const bp=bm?f(8*f(part(f(bj*2309.429931640625)))):0;
const bq=most(f(S[o+3]-bp),0);
const bu=most(f(S[o+7]-bp),.0010000000474974513);
const bv=unit(f(bq/bu));
h=f(bn*f((false?1:unit(most(f(bv*7),bu>8?f(6*bq):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bn;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=f(part(f(bj*127.62999725341797)));
const cp=f(.699999988079071+f(.6000000238418579*cn));
const cq=f(.800000011920929+f(.4000000059604645*f(part(f(f(bj*41.16999816894531)+f(cn*3.0999999046325684))))));
const cu=f(a*cp);
const cv=f(b*cp);
const cw=f(c*cp);
const cx=f(d*cq);
const cy=f(e*cq);
const cz=f(g*cq);
L[0]=cu;
L[1]=cv;
L[2]=cw;
L[4]=cx;
L[5]=cy;
L[6]=cz;
L[3]=h;
L[7]=j;
return true;
}
function spawn8(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=false,n=0,p=0,w=0,ab=0;
l0:{
const q=S[o+3];
const u=S[o+7];
const v=R[i];
w=imul(v,747796405)+-1403630843|0;
const aa=imul((v>>>(((v>>>28)+4|0)&31)|0)^v,277803737);
ab=f(f((aa>>>22^aa)>>>0)*2.3283064365386963e-10);
const ac=C[15];
const ad=C[16];
const ae=C[17];
const af=f(f(f(C[23]-8)*32)+.10000000149011612)|0;
const ag=ac>ad&&ad>ae&&ac>f(2.5*ae);
{
if((af&2)!==0&&!ag||(af&1)!==0&&ag){
m=false;
k=S[o+9];
j=u;
h=q;
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const ah=(af&4)!==0;
const aj=ah?f(8*f(part(f(ab*2309.429931640625)))):0;
{
if(ah){
n=f(u+aj);
p=aj;
}else{
n=u;
p=q;
}
}
const ak=f(part(f(ab*127.62999725341797)));
const am=C[4];
const an=C[5];
const ap=C[6];
const aq=C[7];
const au=C[8];
const av=C[19];
const aw=C[24];
const ax=C[25];
const ay=C[28];
const az=C[30];
const ba=most(f(u-aj),.0010000000474974513);
const bb=f(f(an*-1-ap*0)+f(0*aq));
const bc=f(f(ap*0-am*-1)+f(0*aq));
const bd=f(f(am*0-an*0)+f(-1*aq));
const be=f(0+f(f(an*bd-ap*bc)*2));
const bf=f(0+f(f(ap*bb-am*bd)*2));
const bg=f(-1+f(f(am*bc-an*bb)*2));
const bh=f(au*av);
const bj=-be;
const bk=-bf;
const bm=-bg;
const bn=abs(bk)>.949999988079071;
const bp=-bj;
const bq=bn?bk:bm;
const bu=bn?bp:0;
const bv=bn?0:bp;
const bw=sqrt(bq*bq+bu*bu+bv*bv);
const bx=f(bq/bw);
const bz=f(bu/bw);
const ca=f(bv/bw);
const cb=ay>1.5?ak:unit(f(0/ba));
const cc=ay>1.5;
const cd=ay>.5;
const ce=f(6.2831854820251465*f(f(C[27]+f(C[26]*cb))+(cc?f(az*0):cd?ab:0)));
const cf=f(cos(ce));
const cg=f(sin(ce));
const ch=cc?f(ax*(cb<.36000001430511475?f(.05000000074505806*(1-f(cb/.36000001430511475))+1*f(cb/.36000001430511475)):f(1*(1-f(f(cb-.36000001430511475)/.6399999856948853))+.10000000149011612*f(f(cb-.36000001430511475)/.6399999856948853)))):f(f(C[29]*(1-cb)+ax*cb)*(cd?f(sqrt(ak)):1));
const cj=ay>1.5?ak:unit(f(0/ba));
m=true;
k=.10000000149011612;
j=n;
h=p;
g=f(bg*bh);
e=f(bf*bh);
d=f(be*bh);
c=f(C[3]+f(f(f(f(f(f(f(ca*cf)+f(f(bx*bk-bz*bj)*cg))*ch)+0)-f(f(bm*aw)*cj))*au)*av));
b=f(C[2]+f(f(f(f(f(f(f(bz*cf)+f(f(ca*bj-bx*bm)*cg))*ch)+(cc?0:f(f(az*cb)*cb)))-f(f(bk*aw)*cj))*au)*av));
a=f(C[1]+f(f(f(f(f(f(f(bx*cf)+f(f(bz*bm-ca*bk)*cg))*ch)+0)-f(f(bj*aw)*cj))*au)*av));
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=d;
S[o+5]=e;
S[o+6]=g;
S[o+3]=h;
S[o+7]=j;
S[o+9]=k;
S[o+10]=ab;
R[i]=w;
return m;
}
function update8(S,o,R,i,C,t){
let a=0,b=0,c=0,d=false,ag=0,ah=0,dj=0,dk=0,dm=0,dn=0,dp=0,dq=0,du=0;
{
const e=C[0];
const g=C[1];
const h=C[2];
const j=C[3];
const k=C[20];
const m=C[24];
const n=C[25];
const p=C[26];
const q=C[27];
const u=C[28];
const v=C[29];
const w=C[30];
const aa=S[o+4];
const ab=S[o+5];
const ac=S[o+6];
const ad=S[o+9];
const ae=S[o+10];
const af=f(e*f((k>.05000000074505806?k:.05000000074505806)-1));
ag=f(S[o+3]+af);
ah=f(S[o+8]+f(ad*af));
const aj=f(part(f(ae*127.62999725341797)));
const ak=((f(f(f(C[23]-8)*32)+.10000000149011612)|0)&4)!==0?f(8*f(part(f(ae*2309.429931640625)))):0;
const am=most(f(ag-ak),0);
const an=most(f(S[o+7]-ak),.0010000000474974513);
const ap=u>1.5;
const aq=f(C[8]*C[19]);
const au=sqrt(aa*aa+ab*ab+ac*ac);
const av=-f(aa/au);
const aw=-f(ab/au);
const ax=-f(ac/au);
const ay=abs(aw)>.949999988079071;
const az=-av;
const ba=ay?aw:ax;
const bb=ay?az:0;
const bc=ay?0:az;
const bd=sqrt(ba*ba+bb*bb+bc*bc);
const be=f(ba/bd);
const bf=f(bb/bd);
const bg=f(bc/bd);
const bh=most(f(am-f(e*(k>.05000000074505806?k:.05000000074505806))),0);
const bj=ap?aj:unit(f(bh/an));
const bk=u>1.5;
const bm=u>.5;
const bn=f(6.2831854820251465*f(f(q+f(p*bj))+(bk?f(w*bh):bm?ae:0)));
const bp=f(cos(bn));
const bq=f(sin(bn));
const bu=bk?f(n*(bj<.36000001430511475?f(.05000000074505806*(1-f(bj/.36000001430511475))+1*f(bj/.36000001430511475)):f(1*(1-f(f(bj-.36000001430511475)/.6399999856948853))+.10000000149011612*f(f(bj-.36000001430511475)/.6399999856948853)))):f(f(v*(1-bj)+n*bj)*(bm?f(sqrt(aj)):1));
const bv=f(g-f(f(S[o+0]-f(aa*e))-f(f(f(f(f(be*bp)+f(f(bf*ax-bg*aw)*bq))*bu)+0)*aq)));
const bw=f(h-f(f(S[o+1]-f(ab*e))-f(f(f(f(f(bf*bp)+f(f(bg*av-be*ax)*bq))*bu)+(bk?0:f(f(w*bj)*bj)))*aq)));
const bx=f(j-f(f(S[o+2]-f(ac*e))-f(f(f(f(f(bg*bp)+f(f(be*aw-bf*av)*bq))*bu)+0)*aq)));
const bz=u>1.5?aj:unit(f(bh/an));
const ca=f(bv-f(f(f(av*m)*bz)*aq));
const cb=f(bw-f(f(f(aw*m)*bz)*aq));
const cc=f(bx-f(f(f(ax*m)*bz)*aq));
const cd=f(sqrt(ca*ca+cb*cb+cc*cc));
const ce=cd>.009999999776482582;
{
if(ce){
const cf=ad>.05000000074505806;
const cg=u>1.5;
const ch=cf?ca:cg?f(av*0.5+f(ca/cd)*.5):bv;
const cj=cf?cb:cg?f(aw*0.5+f(cb/cd)*.5):bw;
const ck=cf?cc:cg?f(ax*0.5+f(cc/cd)*.5):bx;
const cm=sqrt(ch*ch+cj*cj+ck*ck);
c=f(ck/cm);
b=f(cj/cm);
a=f(ch/cm);
}else{
c=ax;
b=aw;
a=av;
}
}
{
if(u>1.5&&ad>.5){
d=false;
}else{
d=true;
}
}
const cn=abs(b)>.949999988079071;
const cp=-a;
const cq=cn?b:c;
const cu=cn?cp:0;
const cv=cn?0:cp;
const cw=sqrt(cq*cq+cu*cu+cv*cv);
const cx=f(cq/cw);
const cy=f(cu/cw);
const cz=f(cv/cw);
const da=u>1.5?aj:unit(f(am/an));
const db=u>1.5;
const dc=u>.5;
const dd=f(6.2831854820251465*f(f(q+f(p*da))+(db?f(w*am):dc?ae:0)));
const de=f(cos(dd));
const df=f(sin(dd));
const dg=db?f(n*(da<.36000001430511475?f(.05000000074505806*(1-f(da/.36000001430511475))+1*f(da/.36000001430511475)):f(1*(1-f(f(da-.36000001430511475)/.6399999856948853))+.10000000149011612*f(f(da-.36000001430511475)/.6399999856948853)))):f(f(v*(1-da)+n*da)*(dc?f(sqrt(aj)):1));
const dh=ap?aj:unit(f(am/an));
dj=f(g+f(f(f(f(f(f(cx*de)+f(f(cy*c-cz*b)*df))*dg)+0)-f(f(a*m)*dh))*aq));
dk=f(h+f(f(f(f(f(f(cy*de)+f(f(cz*a-cx*c)*df))*dg)+(db?0:f(f(w*da)*da)))-f(f(b*m)*dh))*aq));
dm=f(j+f(f(f(f(f(f(cz*de)+f(f(cx*b-cy*a)*df))*dg)+0)-f(f(c*m)*dh))*aq));
dn=f(-a*aq);
dp=f(-b*aq);
dq=f(-c*aq);
du=ce||e<=0?0:f(ad+e);
}
S[o+0]=dj;
S[o+1]=dk;
S[o+2]=dm;
S[o+4]=dn;
S[o+5]=dp;
S[o+6]=dq;
S[o+3]=ag;
S[o+8]=ah;
S[o+9]=du;
return d;
}
function draw8(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0;
const ad=L[0];
const ae=L[1];
const af=L[2];
const ag=L[7];
{
if(ae>f(ad*1.0010000467300415)){
l1:{
const ah=S[o+4];
const aj=S[o+5];
const ak=S[o+6];
const am=most(f(sqrt(ah*ah+aj*aj+ak*ak)),.00009999999747378752);
const an=f(aj/am);
const ap=f(1-f(an*an));
const aq=f(cos(ag));
const au=f(an*.9900000095367432);
const av=f(aq*aq);
const aw=f(sin(ag));
const ax=f(f(f(.019321000203490257*aw)*aw)+av);
const ay=f(f(f(aq*au)+f(sqrt(most(f(f(f(av*au)*au)-f(ax*f(f(au*au)-f(f(ap*.13899999856948853)*.13899999856948853)))),0))))/ax);
{
if(ap<.019999999552965164||ay<.00009999999747378752){
k=ag;
ab=unit(ay);
break l1;
}
}
const az=f(ah/am);
const ba=f(ak/am);
const bb=f(-aw*ay);
const bc=f(aq*ay);
const bd=f(S[o+0]-C[1]);
const be=f(S[o+1]-C[2]);
const bf=f(S[o+2]-C[3]);
const bg=f(f(bc-au)/.13899999856948853);
const bh=f(f(f(bb*az)+f(bg*ba))/ap);
const bj=f(f(f(bb*ba)-f(bg*az))/ap);
const bk=f(bd*-bj+bf*bh);
const bm=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bd*bd+be*be+bf*bf))))+f(bk*.9900000095367432))-f(be*.13899999856948853)),1);
const bn=f(f(bg*.9900000095367432)-f(an*.13899999856948853));
const bp=f(bb-f(f(f(bd*bh+bf*bj)/bm)*bn));
const bq=f(bc-f(f(f(f(bk*.13899999856948853)+f(be*.9900000095367432))/bm)*bn));
k=f(atan2(-bp,bq));
ab=least(f(sqrt(bp*bp+bq*bq)),1);
}
j=k;
w=af;
aa=f(ad+f(f(ae-ad)*ab));
ac=ad;
}else{
j=ag;
w=af;
aa=ae;
ac=ad;
}
}
const bu=S[o+10];
const bv=L[3];
const bw=f(part(f(bu*2309.429931640625)));
const bx=f(f(f(C[23]-8)*32)+.10000000149011612)|0;
const bz=(bx&4)!==0;
const ca=bz?f(8*bw):0;
const cb=most(f(S[o+3]-ca),0);
{
if(bz){
const cc=most(f(S[o+7]-ca),.0010000000474974513);
const cd=unit(f(cb/cc));
h=f(bv*f((false?1:unit(most(f(cd*7),cc>8?f(6*cb):0)))*unit(f(f(1-cd)*3.5))));
}else{
h=bv;
}
}
const ce=L[4];
const cf=L[5];
const cg=L[6];
const ch=C[15];
const cj=C[16];
const ck=C[17];
const cm=(bx&8)!==0;
{
if(cm||(bx&16)!==0){
const cn=ch>.019999999552965164?ch:.019999999552965164;
const cp=cj>.019999999552965164?cj:.019999999552965164;
const cq=ck>.019999999552965164?ck:.019999999552965164;
const cu=cm?.20000000298023224:.5;
n=f(cg*f(f(1*(1-cu)+cq*cu)/cq));
q=f(cf*f(f(1*(1-cu)+cp*cu)/cp));
v=f(ce*f(f(1*(1-cu)+cn*cu)/cn));
}else{
n=cg;
q=cf;
v=ce;
}
}
{
if((bx&2)!==0){
const cv=ch>.0020000000949949026?ch:.0020000000949949026;
const cw=cj>.0020000000949949026?cj:.0020000000949949026;
const cx=ck>.0020000000949949026?ck:.0020000000949949026;
m=f(n*f(f(pow(f(cx/.027000000700354576),.6000000238418579))/cx));
p=f(q*f(f(pow(f(cw/.19499999284744263),.6000000238418579))/cw));
u=f(v*f(f(pow(f(cv/1),.6000000238418579))/cv));
}else{
m=n;
p=q;
u=v;
}
}
const cy=C[28];
{
if(true&&cy>1.5){
const cz=f(part(f(bu*127.62999725341797)));
const da=f(f(f(cz-f(1.2999999523162842*f(part(f(cb*1.399999976158142)))))+.10000000149011612)*9);
const db=f(1+f(C[29]*f(exp(f(-da*da)))));
const dc=cz<.36000001430511475?f(.05000000074505806*(1-f(cz/.36000001430511475))+1*f(cz/.36000001430511475)):f(1*(1-f(f(cz-.36000001430511475)/.6399999856948853))+.10000000149011612*f(f(cz-.36000001430511475)/.6399999856948853));
g=f(m*db);
e=f(p*db);
d=f(u*db);
c=f(w*dc);
b=f(aa*dc);
a=f(ac*dc);
}else{
const dd=false||cy>.5?f(.699999988079071+f(.6000000238418579*bw)):1;
g=m;
e=p;
d=u;
c=f(w*dd);
b=f(aa*dd);
a=f(ac*dd);
}
}
const de=true&&S[o+9]<.10000000149011612;
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return de;
}
function spawn9(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,g=0,j=0,m=0;
l0:{
const h=R[i];
j=imul(h,747796405)+-1403630843|0;
const k=imul((h>>>(((h>>>28)+4|0)&31)|0)^h,277803737);
m=f(f((k>>>22^k)>>>0)*2.3283064365386963e-10);
const n=f(f(f(C[23]-9)*32)+.10000000149011612)|0;
const p=(n&4)!==0;
const q=f(part(f(m*2309.429931640625)));
{
if(p&&true&&C[25]<0){
e=f(40*floor(f(4*f(part(f(q*57))))));
}else{
e=p?f(8*q):0;
}
}
const u=S[o+3];
const v=S[o+7];
const w=C[15];
const aa=C[16];
const ab=C[17];
const ac=w>aa&&aa>ab&&w>f(2.5*ab);
{
if((n&2)!==0&&!ac||(n&1)!==0&&ac){
c=false;
b=v;
a=u;
break l0;
}
}
{
if(p){
d=f(v+e);
g=e;
}else{
d=v;
g=u;
}
}
c=true;
b=d;
a=g;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=m;
R[i]=j;
return c;
}
function update9(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ax=false,ay=0,az=0,ba=0,be=false;
const ad=C[25];
const ae=S[o+10];
const af=((f(f(f(C[23]-9)*32)+.10000000149011612)|0)&4)!==0;
const ag=f(part(f(ae*2309.429931640625)));
{
if(af&&true&&ad<0){
h=f(40*floor(f(4*f(part(f(ag*57))))));
}else{
h=af?f(8*ag):0;
}
}
const ah=C[24];
const aj=C[26];
const ak=C[27];
const am=C[28];
const an=C[29];
const ap=C[30];
const aq=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const au=f(S[o+3]+aq);
const av=f(part(f(ae*127.62999725341797)));
const aw=f(part(f(f(ae*41.16999816894531)+f(av*3.0999999046325684))));
l1:{
ax=am>0;
ay=f(6.2831854820251465*ae);
az=f(most(f(au-h),0)+0);
ba=f(aj*f(.4000000059604645+f(.6000000238418579*aw)));
{
if(ax){
const bb=f(f(f(2*ae)-1)*ah);
aa=bb;
w=ba;
v=f(az-f(abs(bb)/ad));
u=0;
ab=f(f(av-.5)*am);
ac=0;
}else{
const bc=an>0?an:0;
const bd=f(ah*f(f(sqrt(av))*(1-bc)+1*bc));
aa=f(bd*f(cos(ay)));
w=f(ba*f(1-f(f(.44999998807907104*av)*f(1-bc))));
v=f(az-f(bd/ad));
u=bd;
ab=f(bd*f(sin(ay)));
ac=0;
}
}
be=ad<0;
{
if(be){
const bf=f(ay+f(f((aw<.5?-.44999998807907104:.44999998807907104)*f(.6000000238418579+f(.800000011920929*av)))*az));
const bg=f(1-unit(f(f(az/-ad)-f(.6000000238418579*av))));
c=f(u*f(cos(bf)));
b=f(u*f(sin(bf)));
a=f(f(aj*f(.8799999952316284+f(.11999999731779099*aw)))*f(f(.5+f(f(.8999999761581421*bg)*bg))+0));
break l1;
}
}
const bh=f(.4000000059604645+f(.8999999761581421*ag));
const bj=unit(f(v*7));
const bk=f(1-bj);
const bm=f(1-f(f(bk*bk)*f(cos(f(bj*5)))));
c=f(aa+f(f(f(f(f(f(f(cos(ay))*ak)*bh)+f(f(sin(f(f(az*2.0999999046325684)+f(9*ae))))*ap))*w)*bm)*.46000000834465027));
b=f(ab+f(f(f(f(f(f(f(sin(ay))*ak)*bh)+f(f(cos(f(f(az*1.7000000476837158)+f(5*av))))*ap))*w)*bm)*.46000000834465027));
a=f(ac+f(f(f(1*w)*bm)*.46000000834465027));
}
l4:{
{
if(ax){
const bn=f(f(f(2*ae)-1)*ah);
n=bn;
m=ba;
k=f(az-f(abs(bn)/ad));
j=0;
p=f(f(av-.5)*am);
q=0;
}else{
const bp=an>0?an:0;
const bq=f(ah*f(f(sqrt(av))*(1-bp)+1*bp));
n=f(bq*f(cos(ay)));
m=f(ba*f(1-f(f(.44999998807907104*av)*f(1-bp))));
k=f(az-f(bq/ad));
j=bq;
p=f(bq*f(sin(ay)));
q=0;
}
}
{
if(be){
const bu=f(ay+f(f((aw<.5?-.44999998807907104:.44999998807907104)*f(.6000000238418579+f(.800000011920929*av)))*az));
const bv=f(1-unit(f(f(az/-ad)-f(.6000000238418579*av))));
g=f(j*f(cos(bu)));
e=f(j*f(sin(bu)));
d=f(f(aj*f(.8799999952316284+f(.11999999731779099*aw)))*f(f(.5+f(f(.8999999761581421*bv)*bv))+.009999999776482582));
break l4;
}
}
const bw=f(.4000000059604645+f(.8999999761581421*ag));
const bx=unit(f(k*7));
const bz=f(1-bx);
const ca=f(1-f(f(bz*bz)*f(cos(f(bx*5)))));
g=f(n+f(f(f(f(f(f(f(cos(ay))*ak)*bw)+f(f(sin(f(f(az*2.0999999046325684)+f(9*ae))))*ap))*m)*ca)*.4699999988079071));
e=f(p+f(f(f(f(f(f(f(sin(ay))*ak)*bw)+f(f(cos(f(f(az*1.7000000476837158)+f(5*av))))*ap))*m)*ca)*.4699999988079071));
d=f(q+f(f(f(1*m)*ca)*.4699999988079071));
}
const cb=C[4];
const cc=C[5];
const cd=C[6];
const ce=C[7];
const cf=f(f(cc*b-cd*a)+f(c*ce));
const cg=f(f(cd*c-cb*b)+f(a*ce));
const ch=f(f(cb*a-cc*c)+f(b*ce));
const cj=f(C[8]*C[19]);
const ck=f(f(g-c)/.009999999776482582);
const cm=f(f(d-a)/.009999999776482582);
const cn=f(f(e-b)/.009999999776482582);
const cp=f(f(cc*cn-cd*cm)+f(ck*ce));
const cq=f(f(cd*ck-cb*cn)+f(cm*ce));
const cu=f(f(cb*cm-cc*ck)+f(cn*ce));
const cv=f(C[1]+f((false?c:f(c+f(f(cc*ch-cd*cg)*2)))*cj));
const cw=f(C[2]+f((false?a:f(a+f(f(cd*cf-cb*ch)*2)))*cj));
const cx=f(C[3]+f((false?b:f(b+f(f(cb*cg-cc*cf)*2)))*cj));
const cy=f((false?ck:f(ck+f(f(cc*cu-cd*cq)*2)))*cj);
const cz=f((false?cm:f(cm+f(f(cd*cp-cb*cu)*2)))*cj);
const da=f((false?cn:f(cn+f(f(cb*cq-cc*cp)*2)))*cj);
const db=f(S[o+8]+f(S[o+9]*aq));
S[o+0]=cv;
S[o+1]=cw;
S[o+2]=cx;
S[o+4]=cy;
S[o+5]=cz;
S[o+6]=da;
S[o+3]=au;
S[o+8]=db;
return true;
}
function draw9(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0;
const ab=S[o+10];
const ac=f(part(f(ab*2309.429931640625)));
const ad=f(f(f(C[23]-9)*32)+.10000000149011612)|0;
const ae=(ad&4)!==0;
{
if(ae&&true&&C[25]<0){
m=f(40*floor(f(4*f(part(f(ac*57))))));
}else{
m=ae?f(8*ac):0;
}
}
const af=S[o+4];
const ag=S[o+5];
const ah=S[o+6];
const aj=L[0];
const ak=L[1];
const am=L[2];
const an=L[7];
{
if(ak>f(aj*1.0010000467300415)){
l2:{
const ap=most(f(sqrt(af*af+ag*ag+ah*ah)),.00009999999747378752);
const aq=f(ag/ap);
const au=f(1-f(aq*aq));
const av=f(cos(an));
const aw=f(aq*.9269999861717224);
const ax=f(av*av);
const ay=f(sin(an));
const az=f(f(f(.140625*ay)*ay)+ax);
const ba=f(f(f(av*aw)+f(sqrt(most(f(f(f(ax*aw)*aw)-f(az*f(f(aw*aw)-f(f(au*.375)*.375)))),0))))/az);
{
if(au<.019999999552965164||ba<.00009999999747378752){
k=an;
w=unit(ba);
break l2;
}
}
const bb=f(af/ap);
const bc=f(ah/ap);
const bd=f(-ay*ba);
const be=f(av*ba);
const bf=f(S[o+0]-C[1]);
const bg=f(S[o+1]-C[2]);
const bh=f(S[o+2]-C[3]);
const bj=f(f(be-aw)/.375);
const bk=f(f(f(bd*bb)+f(bj*bc))/au);
const bm=f(f(f(bd*bc)-f(bj*bb))/au);
const bn=f(bf*-bm+bh*bk);
const bp=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bf*bf+bg*bg+bh*bh))))+f(bn*.9269999861717224))-f(bg*.375)),1);
const bq=f(f(bj*.9269999861717224)-f(aq*.375));
const bu=f(bd-f(f(f(bf*bk+bh*bm)/bp)*bq));
const bv=f(be-f(f(f(f(bn*.375)+f(bg*.9269999861717224))/bp)*bq));
k=f(atan2(-bu,bv));
w=least(f(sqrt(bu*bu+bv*bv)),1);
}
j=k;
u=am;
v=f(aj+f(f(ak-aj)*w));
aa=aj;
}else{
j=an;
u=am;
v=ak;
aa=aj;
}
}
const bw=L[3];
{
if(ae){
const bx=most(f(S[o+3]-m),0);
const bz=most(f(S[o+7]-m),.0010000000474974513);
const ca=unit(f(bx/bz));
h=f(bw*f((false?1:unit(most(f(ca*7),bz>8?f(6*bx):0)))*unit(f(f(1-ca)*3.5))));
}else{
h=bw;
}
}
const cb=C[15];
const cc=C[16];
const cd=C[17];
const ce=(ad&8)!==0;
const cf=L[4];
const cg=L[5];
const ch=L[6];
{
if(ce||(ad&16)!==0){
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc>.019999999552965164?cc:.019999999552965164;
const cm=cd>.019999999552965164?cd:.019999999552965164;
const cn=ce?.20000000298023224:.5;
n=f(ch*f(f(1*(1-cn)+cm*cn)/cm));
p=f(cg*f(f(1*(1-cn)+ck*cn)/ck));
q=f(cf*f(f(1*(1-cn)+cj*cn)/cj));
}else{
n=ch;
p=cg;
q=cf;
}
}
{
if((ad&2)!==0){
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
const cq=cc>.0020000000949949026?cc:.0020000000949949026;
const cu=cd>.0020000000949949026?cd:.0020000000949949026;
g=f(n*f(f(pow(f(cu/.027000000700354576),.6000000238418579))/cu));
e=f(p*f(f(pow(f(cq/.19499999284744263),.6000000238418579))/cq));
d=f(q*f(f(pow(f(cp/1),.6000000238418579))/cp));
}else{
g=n;
e=p;
d=q;
}
}
const cv=C[29];
{
if(C[28]>0&&cv>0){
c=u;
b=v;
a=f(cv*v);
}else{
c=u;
b=v;
a=aa;
}
}
const cw=f(.699999988079071+f(.6000000238418579*f(part(f(ab*127.62999725341797)))));
const cx=f(a*f(.6000000238418579+f(.800000011920929*ac)));
const cy=f(b*f(1+(cv<0?cv:0)));
const cz=f(d*cw);
const da=f(e*cw);
const db=f(g*cw);
const dc=true&&f(af*af+ag*ag+ah*ah)>9.999999974752427e-7;
L[0]=cx;
L[1]=cy;
L[2]=c;
L[4]=cz;
L[5]=da;
L[6]=db;
L[3]=h;
L[7]=j;
return dc;
}
function spawn10(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-10)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update10(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[25];
const g=C[26];
const h=C[27];
const j=C[28];
const k=C[29];
const m=S[o+10];
const n=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const p=f(S[o+3]+n);
const q=f(part(f(m*127.62999725341797)));
const u=f(part(f(m*2309.429931640625)));
const v=most(f(p-(((f(f(f(C[23]-10)*32)+.10000000149011612)|0)&4)!==0?f(8*u):0)),0);
const w=f(C[24]*f(sqrt(q)));
const aa=f(6.2831854820251465*m);
const ab=f(w*f(cos(aa)));
const ac=f(part(f(u+f(f(v*g)/e))));
const ad=f(e*f(1-f(ac+f(f(0*g)/e))));
const ae=f(v+0);
const af=f(30*m);
const ag=f(f(ab-f(h*ad))+f(j*f(sin(f(f(ae*1.7000000476837158)+af)))));
const ah=f(ad+k);
const aj=f(w*f(sin(aa)));
const ak=f(50*q);
const am=f(aj+f(j*f(cos(f(f(ae*1.2999999523162842)+ak)))));
const an=f(f(b*am-c*ah)+f(ag*d));
const ap=f(f(c*ag-a*am)+f(ah*d));
const aq=f(f(a*ah-b*ag)+f(am*d));
const au=f(C[8]*C[19]);
const av=f(e*f(1-f(ac+f(f(.00800000037997961*g)/e))));
const aw=f(v+.00800000037997961);
const ax=f(f(f(f(ab-f(h*av))+f(j*f(sin(f(f(aw*1.7000000476837158)+af)))))-ag)/.00800000037997961);
const ay=f(f(f(av+k)-ah)/.00800000037997961);
const az=f(f(f(aj+f(j*f(cos(f(f(aw*1.2999999523162842)+ak)))))-am)/.00800000037997961);
const ba=f(f(b*az-c*ay)+f(ax*d));
const bb=f(f(c*ax-a*az)+f(ay*d));
const bc=f(f(a*ay-b*ax)+f(az*d));
const bd=f(C[1]+f((false?ag:f(ag+f(f(b*aq-c*ap)*2)))*au));
const be=f(C[2]+f((false?ah:f(ah+f(f(c*an-a*aq)*2)))*au));
const bf=f(C[3]+f((false?am:f(am+f(f(a*ap-b*an)*2)))*au));
const bg=f((false?ax:f(ax+f(f(b*bc-c*bb)*2)))*au);
const bh=f((false?ay:f(ay+f(f(c*ba-a*bc)*2)))*au);
const bj=f((false?az:f(az+f(f(a*bb-b*ba)*2)))*au);
const bk=f(S[o+8]+f(S[o+9]*n));
S[o+0]=bd;
S[o+1]=be;
S[o+2]=bf;
S[o+4]=bg;
S[o+5]=bh;
S[o+6]=bj;
S[o+3]=p;
S[o+8]=bk;
return true;
}
function draw10(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(part(f(bj*2309.429931640625)));
const bm=f(f(f(C[23]-10)*32)+.10000000149011612)|0;
const bn=(bm&4)!==0;
const bp=bn?f(8*bk):0;
const bq=most(f(S[o+3]-bp),0);
const bu=L[3];
{
if(bn){
const bv=most(f(S[o+7]-bp),.0010000000474974513);
const bw=unit(f(bq/bv));
h=f(bu*f((false?1:unit(most(f(bw*7),bv>8?f(6*bq):0)))*unit(f(f(1-bw)*3.5))));
}else{
h=bu;
}
}
const bx=C[15];
const bz=C[16];
const ca=C[17];
const cb=(bm&8)!==0;
const cc=L[4];
const cd=L[5];
const ce=L[6];
{
if(cb||(bm&16)!==0){
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb?.20000000298023224:.5;
m=f(ce*f(f(1*(1-cj)+ch*cj)/ch));
n=f(cd*f(f(1*(1-cj)+cg*cj)/cg));
p=f(cc*f(f(1*(1-cj)+cf*cj)/cf));
}else{
m=ce;
n=cd;
p=cc;
}
}
{
if((bm&2)!==0){
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
g=f(m*f(f(pow(f(cn/.027000000700354576),.6000000238418579))/cn));
e=f(n*f(f(pow(f(cm/.19499999284744263),.6000000238418579))/cm));
d=f(p*f(f(pow(f(ck/1),.6000000238418579))/ck));
}else{
g=m;
e=n;
d=p;
}
}
const cp=f(.699999988079071+f(.6000000238418579*f(part(f(f(bj*41.16999816894531)+f(f(part(f(bj*127.62999725341797)))*3.0999999046325684))))));
const cq=f(part(f(bk+f(f(bq*C[26])/C[25]))));
const cu=f(a*cp);
const cv=f(b*cp);
const cw=f(c*cp);
const cx=f(h*f(unit(f(8*cq))*unit(f(20*f(1-cq)))));
L[0]=cu;
L[1]=cv;
L[2]=cw;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=cx;
L[7]=j;
return true;
}
function spawn11(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-11)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update11(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[27];
const g=C[28];
const h=C[30];
const j=S[o+10];
const k=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const m=f(S[o+3]+k);
const n=f(part(f(j*127.62999725341797)));
const p=f(part(f(j*2309.429931640625)));
const q=((f(f(f(C[23]-11)*32)+.10000000149011612)|0)&4)!==0?f(8*p):0;
const u=most(f(m-q),0);
const v=most(f(S[o+7]-q),.0010000000474974513);
const w=f(C[24]*f(f(sqrt(n))*(1-C[29])+f(.8500000238418579+f(.30000001192092896*n))*C[29]));
const aa=unit(f(f(u+0)/v));
const ab=f(aa*(1-h)+f(aa*aa)*h);
const ac=f(w*f(1-f(e*ab)));
const ad=f(6.2831854820251465*j);
const ae=f(6.2831854820251465*C[26]);
const af=f(ad+f(ae*ab));
const ag=f(ac*f(cos(af)));
const ah=f(C[25]*f(.30000001192092896+f(.699999988079071*p)));
const aj=f(g+f(ah*ab));
const ak=f(ac*f(sin(af)));
const am=f(f(b*ak-c*aj)+f(ag*d));
const an=f(f(c*ag-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ag)+f(ak*d));
const aq=f(C[8]*C[19]);
const au=unit(f(f(u+.00800000037997961)/v));
const av=f(au*(1-h)+f(au*au)*h);
const aw=f(w*f(1-f(e*av)));
const ax=f(ad+f(ae*av));
const ay=f(f(f(aw*f(cos(ax)))-ag)/.00800000037997961);
const az=f(f(f(g+f(ah*av))-aj)/.00800000037997961);
const ba=f(f(f(aw*f(sin(ax)))-ak)/.00800000037997961);
const bb=f(f(b*ba-c*az)+f(ay*d));
const bc=f(f(c*ay-a*ba)+f(az*d));
const bd=f(f(a*az-b*ay)+f(ba*d));
const be=f(C[1]+f((false?ag:f(ag+f(f(b*ap-c*an)*2)))*aq));
const bf=f(C[2]+f((false?aj:f(aj+f(f(c*am-a*ap)*2)))*aq));
const bg=f(C[3]+f((false?ak:f(ak+f(f(a*an-b*am)*2)))*aq));
const bh=f((false?ay:f(ay+f(f(b*bd-c*bc)*2)))*aq);
const bj=f((false?az:f(az+f(f(c*bb-a*bd)*2)))*aq);
const bk=f((false?ba:f(ba+f(f(a*bc-b*bb)*2)))*aq);
const bm=f(S[o+8]+f(S[o+9]*k));
S[o+0]=be;
S[o+1]=bf;
S[o+2]=bg;
S[o+4]=bh;
S[o+5]=bj;
S[o+6]=bk;
S[o+3]=m;
S[o+8]=bm;
return true;
}
function draw11(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(f(f(C[23]-11)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=L[3];
{
if(bm){
const bp=bm?f(8*f(part(f(bj*2309.429931640625)))):0;
const bq=most(f(S[o+3]-bp),0);
const bu=most(f(S[o+7]-bp),.0010000000474974513);
const bv=unit(f(bq/bu));
h=f(bn*f((false?1:unit(most(f(bv*7),bu>8?f(6*bq):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bn;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=f(.550000011920929+f(.8999999761581421*f(part(f(f(bj*41.16999816894531)+f(f(part(f(bj*127.62999725341797)))*3.0999999046325684))))));
const cp=f(a*cn);
const cq=f(b*cn);
const cu=f(c*cn);
L[0]=cp;
L[1]=cq;
L[2]=cu;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return true;
}
function spawn12(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-12)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update12(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0;
const h=C[24];
const j=C[26];
const k=C[27];
const m=C[28];
const n=S[o+10];
const p=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const q=f(S[o+3]+p);
const u=f(part(f(n*127.62999725341797)));
const v=m<.5;
const w=f(most(f(q-(((f(f(f(C[23]-12)*32)+.10000000149011612)|0)&4)!==0?f(8*f(part(f(n*2309.429931640625)))):0)),0)+0);
{
if(v){
const aa=f(f(f(f(f(floor(f(n*j))+.5)+f(0*j))*6.2831854820251465)/j)+f(k*w));
c=f(f(cos(aa))*h);
b=f(f(sin(aa))*h);
a=f(0*h);
}else{
const ab=f(f(f(f(floor(f(n*j))*6.2831854820251465)/j)+f(k*w))+1.5707999467849731);
const ac=f(ab+f(f(m*6.2831854820251465)/j));
const ad=f(f(.07999999821186066+f(.8399999737739563*u))+0);
c=f(f(f(cos(ab))*(1-ad)+f(cos(ac))*ad)*h);
b=f(f(f(sin(ab))*(1-ad)+f(sin(ac))*ad)*h);
a=f(f(0*(1-ad)+0*ad)*h);
}
}
{
if(v){
const ae=f(f(f(f(f(floor(f(n*j))+.5)+f(.009999999776482582*j))*6.2831854820251465)/j)+f(k*w));
g=f(f(cos(ae))*h);
e=f(f(sin(ae))*h);
d=f(0*h);
}else{
const af=f(f(f(f(floor(f(n*j))*6.2831854820251465)/j)+f(k*w))+1.5707999467849731);
const ag=f(af+f(f(m*6.2831854820251465)/j));
const ah=f(f(.07999999821186066+f(.8399999737739563*u))+.009999999776482582);
g=f(f(f(cos(af))*(1-ah)+f(cos(ag))*ah)*h);
e=f(f(f(sin(af))*(1-ah)+f(sin(ag))*ah)*h);
d=f(f(0*(1-ah)+0*ah)*h);
}
}
const aj=C[4];
const ak=C[5];
const am=C[6];
const an=C[7];
const ap=C[29];
const aq=C[30]>.5;
const au=aq?c:f(c+0);
const av=aq?f(b+ap):f(a+ap);
const aw=aq?0:f(b+0);
const ax=f(f(ak*aw-am*av)+f(au*an));
const ay=f(f(am*au-aj*aw)+f(av*an));
const az=f(f(aj*av-ak*au)+f(aw*an));
const ba=f(C[8]*C[19]);
const bb=f(f((aq?g:f(g+0))-au)/.009999999776482582);
const bc=f(f((aq?f(e+ap):f(d+ap))-av)/.009999999776482582);
const bd=f(f((aq?0:f(e+0))-aw)/.009999999776482582);
const be=f(f(ak*bd-am*bc)+f(bb*an));
const bf=f(f(am*bb-aj*bd)+f(bc*an));
const bg=f(f(aj*bc-ak*bb)+f(bd*an));
const bh=f(C[1]+f((false?au:f(au+f(f(ak*az-am*ay)*2)))*ba));
const bj=f(C[2]+f((false?av:f(av+f(f(am*ax-aj*az)*2)))*ba));
const bk=f(C[3]+f((false?aw:f(aw+f(f(aj*ay-ak*ax)*2)))*ba));
const bm=f((false?bb:f(bb+f(f(ak*bg-am*bf)*2)))*ba);
const bn=f((false?bc:f(bc+f(f(am*be-aj*bg)*2)))*ba);
const bp=f((false?bd:f(bd+f(f(aj*bf-ak*be)*2)))*ba);
const bq=f(S[o+8]+f(S[o+9]*p));
S[o+0]=bh;
S[o+1]=bj;
S[o+2]=bk;
S[o+4]=bm;
S[o+5]=bn;
S[o+6]=bp;
S[o+3]=q;
S[o+8]=bq;
return true;
}
function draw12(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=true&&C[24]<1||false||false||false;
const ak=aj?.9900000095367432:.9269999861717224;
const am=aj?.13899999856948853:.375;
const an=f(af*ak);
const ap=f(ah*ah);
const aq=f(sin(aa));
const au=f(f(f(f(am*am)*aq)*aq)+ap);
const av=f(f(f(ah*an)+f(sqrt(most(f(f(f(ap*an)*an)-f(au*f(f(an*an)-f(f(ag*am)*am)))),0))))/au);
{
if(ag<.019999999552965164||av<.00009999999747378752){
k=aa;
q=unit(av);
break l1;
}
}
const aw=f(ab/ae);
const ax=f(ad/ae);
const ay=f(-aq*av);
const az=f(ah*av);
const ba=f(S[o+0]-C[1]);
const bb=f(S[o+1]-C[2]);
const bc=f(S[o+2]-C[3]);
const bd=f(f(az-an)/am);
const be=f(f(f(ay*aw)+f(bd*ax))/ag);
const bf=f(f(f(ay*ax)-f(bd*aw))/ag);
const bg=f(ba*-bf+bc*be);
const bh=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ba*ba+bb*bb+bc*bc))))+f(bg*ak))-f(bb*am)),1);
const bj=f(f(bd*ak)-f(af*am));
const bk=f(ay-f(f(f(ba*be+bc*bf)/bh)*bj));
const bm=f(az-f(f(f(f(bg*am)+f(bb*ak))/bh)*bj));
k=f(atan2(-bk,bm));
q=least(f(sqrt(bk*bk+bm*bm)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bn=S[o+10];
const bp=f(f(f(C[23]-12)*32)+.10000000149011612)|0;
const bq=(bp&4)!==0;
const bu=bq?f(8*f(part(f(bn*2309.429931640625)))):0;
const bv=most(f(S[o+3]-bu),0);
const bw=L[3];
{
if(bq){
const bx=most(f(S[o+7]-bu),.0010000000474974513);
const bz=unit(f(bv/bx));
h=f(bw*f((false?1:unit(most(f(bz*7),bx>8?f(6*bv):0)))*unit(f(f(1-bz)*3.5))));
}else{
h=bw;
}
}
const ca=C[15];
const cb=C[16];
const cc=C[17];
const cd=(bp&8)!==0;
const ce=L[4];
const cf=L[5];
const cg=L[6];
{
if(cd||(bp&16)!==0){
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc>.019999999552965164?cc:.019999999552965164;
const cm=cd?.20000000298023224:.5;
m=f(cg*f(f(1*(1-cm)+ck*cm)/ck));
n=f(cf*f(f(1*(1-cm)+cj*cm)/cj));
p=f(ce*f(f(1*(1-cm)+ch*cm)/ch));
}else{
m=cg;
n=cf;
p=ce;
}
}
{
if((bp&2)!==0){
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
const cq=cc>.0020000000949949026?cc:.0020000000949949026;
g=f(m*f(f(pow(f(cq/.027000000700354576),.6000000238418579))/cq));
e=f(n*f(f(pow(f(cp/.19499999284744263),.6000000238418579))/cp));
d=f(p*f(f(pow(f(cn/1),.6000000238418579))/cn));
}else{
g=m;
e=n;
d=p;
}
}
const cu=C[26];
const cv=f(bv-f(C[25]*(C[28]<.5?f(part(f(f(floor(f(bn*cu))/cu)*3))):f(part(f(bn*127.62999725341797))))));
const cw=f(1+f(4*f(exp(f(-7*(cv>0?cv:0))))));
const cx=f(d*cw);
const cy=f(e*cw);
const cz=f(g*cw);
const da=f(h*(cv<0?0:1));
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=cx;
L[5]=cy;
L[6]=cz;
L[3]=da;
L[7]=j;
return true;
}
function spawn13(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-13)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update13(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[26];
const j=C[27];
const k=C[30];
const m=S[o+10];
const n=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const p=f(S[o+3]+n);
const q=f(part(f(m*127.62999725341797)));
const u=f(part(f(m*2309.429931640625)));
const v=most(f(p-(((f(f(f(C[23]-13)*32)+.10000000149011612)|0)&4)!==0?f(8*u):0)),0);
const w=f(e*f(f(sqrt(q))*(1-C[29])+1*C[29]));
const aa=f(v+0);
const ab=C[28]>.009999999776482582?C[28]:.009999999776482582;
const ac=unit(f(f(aa/ab)+.15000000596046448));
const ad=f(f(ac*ac)*f(3-f(2*ac)));
const ae=f(w*f(.3499999940395355+f(.6499999761581421*ad)));
const af=f(6.2831854820251465*m);
const ag=f(af+f(f(h*aa)*f(1.2999999523162842-f(ae/e))));
const ah=f(ae*f(cos(ag)));
const aj=f(20*m);
const ak=f(.5+f(part(f(f(m*41.16999816894531)+f(q*3.0999999046325684)))));
const am=f(f(k+f(g*f(f(u*ad)+f(.10000000149011612*f(sin(f(f(aa*1.100000023841858)+aj)))))))+f(f(j*aa)*ak));
const an=f(ae*f(sin(ag)));
const ap=f(f(b*an-c*am)+f(ah*d));
const aq=f(f(c*ah-a*an)+f(am*d));
const au=f(f(a*am-b*ah)+f(an*d));
const av=f(C[8]*C[19]);
const aw=f(v+.00800000037997961);
const ax=unit(f(f(aw/ab)+.15000000596046448));
const ay=f(f(ax*ax)*f(3-f(2*ax)));
const az=f(w*f(.3499999940395355+f(.6499999761581421*ay)));
const ba=f(af+f(f(h*aw)*f(1.2999999523162842-f(az/e))));
const bb=f(f(f(az*f(cos(ba)))-ah)/.00800000037997961);
const bc=f(f(f(f(k+f(g*f(f(u*ay)+f(.10000000149011612*f(sin(f(f(aw*1.100000023841858)+aj)))))))+f(f(j*aw)*ak))-am)/.00800000037997961);
const bd=f(f(f(az*f(sin(ba)))-an)/.00800000037997961);
const be=f(f(b*bd-c*bc)+f(bb*d));
const bf=f(f(c*bb-a*bd)+f(bc*d));
const bg=f(f(a*bc-b*bb)+f(bd*d));
const bh=f(C[1]+f((false?ah:f(ah+f(f(b*au-c*aq)*2)))*av));
const bj=f(C[2]+f((false?am:f(am+f(f(c*ap-a*au)*2)))*av));
const bk=f(C[3]+f((false?an:f(an+f(f(a*aq-b*ap)*2)))*av));
const bm=f((false?bb:f(bb+f(f(b*bg-c*bf)*2)))*av);
const bn=f((false?bc:f(bc+f(f(c*be-a*bg)*2)))*av);
const bp=f((false?bd:f(bd+f(f(a*bf-b*be)*2)))*av);
const bq=f(S[o+8]+f(S[o+9]*n));
S[o+0]=bh;
S[o+1]=bj;
S[o+2]=bk;
S[o+4]=bm;
S[o+5]=bn;
S[o+6]=bp;
S[o+3]=p;
S[o+8]=bq;
return true;
}
function draw13(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(part(f(bj*2309.429931640625)));
const bm=f(f(f(C[23]-13)*32)+.10000000149011612)|0;
const bn=(bm&4)!==0;
const bp=bn?f(8*bk):0;
const bq=most(f(S[o+3]-bp),0);
const bu=L[3];
{
if(bn){
const bv=most(f(S[o+7]-bp),.0010000000474974513);
const bw=unit(f(bq/bv));
h=f(bu*f((false?1:unit(most(f(bw*7),bv>8?f(6*bq):0)))*unit(f(f(1-bw)*3.5))));
}else{
h=bu;
}
}
const bx=C[15];
const bz=C[16];
const ca=C[17];
const cb=(bm&8)!==0;
const cc=L[4];
const cd=L[5];
const ce=L[6];
{
if(cb||(bm&16)!==0){
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb?.20000000298023224:.5;
m=f(ce*f(f(1*(1-cj)+ch*cj)/ch));
n=f(cd*f(f(1*(1-cj)+cg*cj)/cg));
p=f(cc*f(f(1*(1-cj)+cf*cj)/cf));
}else{
m=ce;
n=cd;
p=cc;
}
}
{
if((bm&2)!==0){
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
g=f(m*f(f(pow(f(cn/.027000000700354576),.6000000238418579))/cn));
e=f(n*f(f(pow(f(cm/.19499999284744263),.6000000238418579))/cm));
d=f(p*f(f(pow(f(ck/1),.6000000238418579))/ck));
}else{
g=m;
e=n;
d=p;
}
}
const cp=f(part(f(f(bj*41.16999816894531)+f(f(part(f(bj*127.62999725341797)))*3.0999999046325684))));
const cq=f(.6499999761581421+f(.699999988079071*cp));
const cu=f(f(.6499999761581421+f(.5*bk))+f(.20000000298023224*cp));
const cv=f(a*cq);
const cw=f(b*cq);
const cx=f(c*cq);
const cy=f(d*cu);
const cz=f(e*cu);
const da=f(g*cu);
const db=f(j+f(f(f(bj-.5)*bq)*.5));
L[0]=cv;
L[1]=cw;
L[2]=cx;
L[4]=cy;
L[5]=cz;
L[6]=da;
L[3]=h;
L[7]=db;
return true;
}
function spawn14(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-14)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update14(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[27];
const h=C[29];
const j=S[o+10];
const k=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const m=f(S[o+3]+k);
const n=f(part(f(j*2309.429931640625)));
const p=most(f(m-(((f(f(f(C[23]-14)*32)+.10000000149011612)|0)&4)!==0?f(8*n):0)),0);
const q=f(e*(1-f(part(f(j*127.62999725341797))))+C[25]*f(part(f(j*127.62999725341797))));
const u=f(p+0);
const v=unit(f(u/.8999999761581421));
const w=f(q*f(.550000011920929+f(.44999998807907104*f(f(v*v)*f(3-f(2*v))))));
const aa=f(n-.5);
const ab=f(f(f(f(floor(f(j*h))+f(.949999988079071*aa))+f(.11999999731779099*f(sin(f(37*j)))))*6.2831854820251465)/h);
const ac=f(C[30]*2);
const ad=f(w-e);
const ae=f(.6000000238418579*e);
const af=f(f(ab-f(f(ac*ad)/f(w+e)))+f(f(g*f(.30000001192092896+u))*f(.4000000059604645+f(ae/w))));
const ag=f(w*f(cos(af)));
const ah=f(C[26]+f(aa*C[28]));
const aj=f(ah+f(ad*.10000000149011612));
const ak=f(w*f(sin(af)));
const am=f(f(b*ak-c*aj)+f(ag*d));
const an=f(f(c*ag-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ag)+f(ak*d));
const aq=f(C[8]*C[19]);
const au=f(p+.00800000037997961);
const av=unit(f(au/.8999999761581421));
const aw=f(q*f(.550000011920929+f(.44999998807907104*f(f(av*av)*f(3-f(2*av))))));
const ax=f(aw-e);
const ay=f(f(ab-f(f(ac*ax)/f(aw+e)))+f(f(g*f(.30000001192092896+au))*f(.4000000059604645+f(ae/aw))));
const az=f(f(f(aw*f(cos(ay)))-ag)/.00800000037997961);
const ba=f(f(f(ah+f(ax*.10000000149011612))-aj)/.00800000037997961);
const bb=f(f(f(aw*f(sin(ay)))-ak)/.00800000037997961);
const bc=f(f(b*bb-c*ba)+f(az*d));
const bd=f(f(c*az-a*bb)+f(ba*d));
const be=f(f(a*ba-b*az)+f(bb*d));
const bf=f(C[1]+f((false?ag:f(ag+f(f(b*ap-c*an)*2)))*aq));
const bg=f(C[2]+f((false?aj:f(aj+f(f(c*am-a*ap)*2)))*aq));
const bh=f(C[3]+f((false?ak:f(ak+f(f(a*an-b*am)*2)))*aq));
const bj=f((false?az:f(az+f(f(b*be-c*bd)*2)))*aq);
const bk=f((false?ba:f(ba+f(f(c*bc-a*be)*2)))*aq);
const bm=f((false?bb:f(bb+f(f(a*bd-b*bc)*2)))*aq);
const bn=f(S[o+8]+f(S[o+9]*k));
S[o+0]=bf;
S[o+1]=bg;
S[o+2]=bh;
S[o+4]=bj;
S[o+5]=bk;
S[o+6]=bm;
S[o+3]=m;
S[o+8]=bn;
return true;
}
function draw14(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(f(f(C[23]-14)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=L[3];
{
if(bm){
const bp=bm?f(8*f(part(f(bj*2309.429931640625)))):0;
const bq=most(f(S[o+3]-bp),0);
const bu=most(f(S[o+7]-bp),.0010000000474974513);
const bv=unit(f(bq/bu));
h=f(bn*f((false?1:unit(most(f(bv*7),bu>8?f(6*bq):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bn;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.33000001311302185:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=f(part(f(bj*127.62999725341797)));
const cp=f(.6000000238418579+f(.8999999761581421*f(part(f(f(bj*41.16999816894531)+f(cn*3.0999999046325684))))));
const cq=f(.550000011920929+f(1.399999976158142*f(exp(f(-5*cn)))));
const cu=f(a*cp);
const cv=f(f(b*cp)*1.5);
const cw=f(c*cp);
const cx=f(d*cq);
const cy=f(e*cq);
const cz=f(g*cq);
const da=f(h*f(1-f(.44999998807907104*cn)));
L[0]=cu;
L[1]=cv;
L[2]=cw;
L[4]=cx;
L[5]=cy;
L[6]=cz;
L[3]=da;
L[7]=j;
return true;
}
function spawn15(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-15)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update15(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[8];
const g=C[19];
const h=C[25];
const j=C[27];
const k=S[o+10];
const m=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const n=f(S[o+3]+m);
const p=f(part(f(k*127.62999725341797)));
const q=f(part(f(k*2309.429931640625)));
const u=((f(f(f(C[23]-15)*32)+.10000000149011612)|0)&4)!==0?f(8*q):0;
const v=most(f(n-u),0);
const w=most(f(S[o+7]-u),.0010000000474974513);
const aa=f(f(10*e)/most(f(e*g),.0010000000474974513));
const ab=h<1.5;
const ac=f(C[24]*(ab?1:f(.6000000238418579+f(.6000000238418579*q))));
const ad=f(j*p);
const ae=most(f(1-j),.05000000074505806);
const af=unit(f(f(unit(f(f(v+0)/w))-ad)/ae));
const ag=f(f(af*af)*f(3-f(2*af)));
const ah=f(C[26]*f(f(part(f(f(k*41.16999816894531)+f(p*3.0999999046325684))))-.5));
const aj=f(f(ac*f(sin(f(3.141590118408203*ag))))+ah);
const ak=f(f(f(floor(f(k*h))*6.2831854820251465)/h)+.699999988079071);
const am=f(ak+(ab?0:f(2.200000047683716*ag)));
const an=f(aj*f(cos(am)));
const ap=abs(f(aj*f(sin(am))));
const aq=f(ag*aa);
const au=f(f(b*aq-c*ap)+f(an*d));
const av=f(f(c*an-a*aq)+f(ap*d));
const aw=f(f(a*ap-b*an)+f(aq*d));
const ax=f(e*g);
const ay=unit(f(f(unit(f(f(v+.00800000037997961)/w))-ad)/ae));
const az=f(f(ay*ay)*f(3-f(2*ay)));
const ba=f(f(ac*f(sin(f(3.141590118408203*az))))+ah);
const bb=f(ak+(ab?0:f(2.200000047683716*az)));
const bc=f(f(f(ba*f(cos(bb)))-an)/.00800000037997961);
const bd=f(f(abs(f(ba*f(sin(bb))))-ap)/.00800000037997961);
const be=f(f(f(az*aa)-aq)/.00800000037997961);
const bf=f(f(b*be-c*bd)+f(bc*d));
const bg=f(f(c*bc-a*be)+f(bd*d));
const bh=f(f(a*bd-b*bc)+f(be*d));
const bj=f(C[1]+f((false?an:f(an+f(f(b*aw-c*av)*2)))*ax));
const bk=f(C[2]+f((false?ap:f(ap+f(f(c*au-a*aw)*2)))*ax));
const bm=f(C[3]+f((false?aq:f(aq+f(f(a*av-b*au)*2)))*ax));
const bn=f((false?bc:f(bc+f(f(b*bh-c*bg)*2)))*ax);
const bp=f((false?bd:f(bd+f(f(c*bf-a*bh)*2)))*ax);
const bq=f((false?be:f(be+f(f(a*bg-b*bf)*2)))*ax);
const bu=f(S[o+8]+f(S[o+9]*m));
S[o+0]=bj;
S[o+1]=bk;
S[o+2]=bm;
S[o+4]=bn;
S[o+5]=bp;
S[o+6]=bq;
S[o+3]=n;
S[o+8]=bu;
return true;
}
function draw15(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(f(f(C[23]-15)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=bm?f(8*f(part(f(bj*2309.429931640625)))):0;
const bp=most(f(S[o+3]-bn),0);
const bq=most(f(S[o+7]-bn),.0010000000474974513);
const bu=unit(f(bp/bq));
const bv=L[3];
{
if(bm){
h=f(bv*f((false?1:unit(most(f(bu*7),bq>8?f(6*bp):0)))*unit(f(f(1-bu)*3.5))));
}else{
h=bv;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=C[27];
const cp=C[8]>.0010000000474974513?C[8]:.0010000000474974513;
const cq=f(part(f(bj*127.62999725341797)));
const cu=f(.5+f(.8999999761581421*f(part(f(f(bj*41.16999816894531)+f(cq*3.0999999046325684))))));
const cv=f(f(bu-f(cn*cq))/most(f(1-cn),.05000000074505806));
const cw=f(f(a/cp)*cu);
const cx=f(f(b/cp)*cu);
const cy=f(f(c/cp)*cu);
const cz=f(h*unit(f(9*least(cv,f(1-cv)))));
const da=cv>0&&cv<1;
L[0]=cw;
L[1]=cx;
L[2]=cy;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=cz;
L[7]=j;
return da;
}
function spawn16(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-16)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update16(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[27];
const j=S[o+10];
const k=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const m=f(part(f(j*127.62999725341797)));
const n=f(part(f(j*2309.429931640625)));
const p=f(f(C[28]*n)*n);
const q=f(m+0);
const u=f(e-f(p*f(sin(f(3.141590118408203*unit(q))))));
const v=f(f(q-.5)*g);
const w=f(u*f(sin(v)));
const aa=f(cos(h));
const ab=f(w*aa);
const ac=f(sin(h));
const ad=f(w*ac);
const ae=f(.3499999940395355*e);
const af=f(f(u*f(cos(v)))-ae);
const ag=f(f(b*af-c*ad)+f(ab*d));
const ah=f(f(c*ab-a*af)+f(ad*d));
const aj=f(f(a*ad-b*ab)+f(af*d));
const ak=f(C[8]*C[19]);
const am=f(m+.009999999776482582);
const an=f(e-f(p*f(sin(f(3.141590118408203*unit(am))))));
const ap=f(f(am-.5)*g);
const aq=f(an*f(sin(ap)));
const au=f(f(f(aq*aa)-ab)/.009999999776482582);
const av=f(f(f(aq*ac)-ad)/.009999999776482582);
const aw=f(f(f(f(an*f(cos(ap)))-ae)-af)/.009999999776482582);
const ax=f(f(b*aw-c*av)+f(au*d));
const ay=f(f(c*au-a*aw)+f(av*d));
const az=f(f(a*av-b*au)+f(aw*d));
const ba=f(C[1]+f((false?ab:f(ab+f(f(b*aj-c*ah)*2)))*ak));
const bb=f(C[2]+f((false?ad:f(ad+f(f(c*ag-a*aj)*2)))*ak));
const bc=f(C[3]+f((false?af:f(af+f(f(a*ah-b*ag)*2)))*ak));
const bd=f((false?au:f(au+f(f(b*az-c*ay)*2)))*ak);
const be=f((false?av:f(av+f(f(c*ax-a*az)*2)))*ak);
const bf=f((false?aw:f(aw+f(f(a*ay-b*ax)*2)))*ak);
const bg=f(S[o+3]+k);
const bh=f(S[o+8]+f(S[o+9]*k));
S[o+0]=ba;
S[o+1]=bb;
S[o+2]=bc;
S[o+4]=bd;
S[o+5]=be;
S[o+6]=bf;
S[o+3]=bg;
S[o+8]=bh;
return true;
}
function draw16(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(part(f(bj*2309.429931640625)));
const bm=f(f(f(C[23]-16)*32)+.10000000149011612)|0;
const bn=(bm&4)!==0;
const bp=bn?f(8*bk):0;
const bq=most(f(S[o+3]-bp),0);
const bu=L[3];
{
if(bn){
const bv=most(f(S[o+7]-bp),.0010000000474974513);
const bw=unit(f(bq/bv));
h=f(bu*f((false?1:unit(most(f(bw*7),bv>8?f(6*bq):0)))*unit(f(f(1-bw)*3.5))));
}else{
h=bu;
}
}
const bx=C[15];
const bz=C[16];
const ca=C[17];
const cb=(bm&8)!==0;
const cc=L[4];
const cd=L[5];
const ce=L[6];
{
if(cb||(bm&16)!==0){
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb?.20000000298023224:.5;
m=f(ce*f(f(1*(1-cj)+ch*cj)/ch));
n=f(cd*f(f(1*(1-cj)+cg*cj)/cg));
p=f(cc*f(f(1*(1-cj)+cf*cj)/cf));
}else{
m=ce;
n=cd;
p=cc;
}
}
{
if((bm&2)!==0){
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
g=f(m*f(f(pow(f(cn/.027000000700354576),.6000000238418579))/cn));
e=f(n*f(f(pow(f(cm/.19499999284744263),.6000000238418579))/cm));
d=f(p*f(f(pow(f(ck/1),.6000000238418579))/ck));
}else{
g=m;
e=n;
d=p;
}
}
const cp=f(part(f(bj*127.62999725341797)));
const cq=f(bq-f(f(.5+f(.5*f(f(2*cp)-1)))*C[26]));
const cu=cq>0?cq:0;
const cv=f(1+f(3*f(exp(f(-14*cu)))));
const cw=f(a*f(.25+f(.75*f(sin(f(3.141590118408203*cp))))));
const cx=f(d*cv);
const cy=f(e*cv);
const cz=f(g*cv);
const da=f(h*f(f(f((cq<0?0:1)*f(exp(f(-4.5*cu))))*unit(f(7*least(f(cp+.019999999552965164),f(1.0199999809265137-cp)))))*f(1-f(.699999988079071*bk))));
L[0]=cw;
L[1]=b;
L[2]=c;
L[4]=cx;
L[5]=cy;
L[6]=cz;
L[3]=da;
L[7]=j;
return true;
}
function spawn17(S,o,R,i,C,t){
let a=0,b=0,c=0,d=false,e=0,g=0,m=0,p=0;
l0:{
const h=S[o+3];
const j=S[o+7];
const k=R[i];
m=imul(k,747796405)+-1403630843|0;
const n=imul((k>>>(((k>>>28)+4|0)&31)|0)^k,277803737);
p=f(f((n>>>22^n)>>>0)*2.3283064365386963e-10);
const q=C[15];
const u=C[16];
const v=C[17];
const w=f(f(f(C[23]-17)*32)+.10000000149011612)|0;
const aa=q>u&&u>v&&q>f(2.5*v);
{
if((w&2)!==0&&!aa||(w&1)!==0&&aa){
d=false;
c=S[o+9];
b=j;
a=h;
break l0;
}
}
const ab=(w&4)!==0;
{
if(ab){
const ac=ab?f(8*f(part(f(p*2309.429931640625)))):0;
e=f(j+ac);
g=ac;
}else{
e=j;
g=h;
}
}
d=true;
c=0;
b=e;
a=g;
}
S[o+3]=a;
S[o+7]=b;
S[o+9]=c;
S[o+10]=p;
R[i]=m;
return d;
}
function update17(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=false,g=false,n=0,p=0,q=0,af=0,ag=0,ah=0,ay=0,az=0,ba=0;
{
const h=C[0];
const j=C[24];
const k=S[o+9];
const m=f(h*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
n=f(S[o+3]+m);
p=f(S[o+8]+f(k*m));
{
q=f(j+f(.009999999776482582*S[o+10]));
}
const u=f(C[8]*C[19]);
{
if(true&&(j>0&&j<.25)){
c=0;
b=f(q/(u>.0010000000474974513?u:.0010000000474974513));
a=0;
}else{
c=0;
b=q;
a=0;
}
}
const v=C[4];
const w=C[5];
const aa=C[6];
const ab=C[7];
const ac=f(f(w*c-aa*b)+f(a*ab));
const ad=f(f(aa*a-v*c)+f(b*ab));
const ae=f(f(v*b-w*a)+f(c*ab));
af=f(C[1]+f((true?a:f(a+f(f(w*ae-aa*ad)*2)))*u));
ag=f(C[2]+f((true?b:f(b+f(f(aa*ac-v*ae)*2)))*u));
ah=f(C[3]+f((true?c:f(c+f(f(v*ad-w*ac)*2)))*u));
{
if(true&&C[25]>.5&&h>0){
const aj=f(af-S[o+0]);
const ak=f(ag-S[o+1]);
const am=f(ah-S[o+2]);
const an=f(sqrt(aj*aj+ak*ak+am*am))<.0020000000949949026?f(k+h):0;
{
if(an>1){
g=false;
}else{
g=true;
}
}
e=g;
d=an;
}else{
e=true;
d=k;
}
}
const ap=f(f(0-0)/.00800000037997961);
const aq=f(f(q-q)/.00800000037997961);
const au=f(f(0-0)/.00800000037997961);
const av=f(f(w*au-aa*aq)+f(ap*ab));
const aw=f(f(aa*ap-v*au)+f(aq*ab));
const ax=f(f(v*aq-w*ap)+f(au*ab));
ay=f((false?ap:f(ap+f(f(w*ax-aa*aw)*2)))*u);
az=f((false?aq:f(aq+f(f(aa*av-v*ax)*2)))*u);
ba=f((false?au:f(au+f(f(v*aw-w*av)*2)))*u);
}
S[o+0]=af;
S[o+1]=ag;
S[o+2]=ah;
S[o+4]=ay;
S[o+5]=az;
S[o+6]=ba;
S[o+3]=n;
S[o+8]=p;
S[o+9]=d;
return e;
}
function draw17(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0;
{
if(false||true&&C[25]>.5){
k=true&&S[o+9]<.10000000149011612;
}else{
k=true;
}
}
const v=L[0];
const w=L[1];
const aa=L[2];
const ab=L[7];
{
if(w>f(v*1.0010000467300415)){
l2:{
const ac=S[o+4];
const ad=S[o+5];
const ae=S[o+6];
const af=most(f(sqrt(ac*ac+ad*ad+ae*ae)),.00009999999747378752);
const ag=f(ad/af);
const ah=f(1-f(ag*ag));
const aj=f(cos(ab));
const ak=f(ag*.9269999861717224);
const am=f(aj*aj);
const an=f(sin(ab));
const ap=f(f(f(.140625*an)*an)+am);
const aq=f(f(f(aj*ak)+f(sqrt(most(f(f(f(am*ak)*ak)-f(ap*f(f(ak*ak)-f(f(ah*.375)*.375)))),0))))/ap);
{
if(ah<.019999999552965164||aq<.00009999999747378752){
m=ab;
u=unit(aq);
break l2;
}
}
const au=f(ac/af);
const av=f(ae/af);
const aw=f(-an*aq);
const ax=f(aj*aq);
const ay=f(S[o+0]-C[1]);
const az=f(S[o+1]-C[2]);
const ba=f(S[o+2]-C[3]);
const bb=f(f(ax-ak)/.375);
const bc=f(f(f(aw*au)+f(bb*av))/ah);
const bd=f(f(f(aw*av)-f(bb*au))/ah);
const be=f(ay*-bd+ba*bc);
const bf=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ay*ay+az*az+ba*ba))))+f(be*.9269999861717224))-f(az*.375)),1);
const bg=f(f(bb*.9269999861717224)-f(ag*.375));
const bh=f(aw-f(f(f(ay*bc+ba*bd)/bf)*bg));
const bj=f(ax-f(f(f(f(be*.375)+f(az*.9269999861717224))/bf)*bg));
m=f(atan2(-bh,bj));
u=least(f(sqrt(bh*bh+bj*bj)),1);
}
j=m;
c=aa;
b=f(v+f(f(w-v)*u));
a=v;
}else{
j=ab;
c=aa;
b=w;
a=v;
}
}
const bk=f(f(f(C[23]-17)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=bm?f(8*f(part(f(S[o+10]*2309.429931640625)))):0;
const bp=most(f(S[o+3]-bn),0);
const bq=L[3];
{
if(bm){
const bu=most(f(S[o+7]-bn),.0010000000474974513);
const bv=unit(f(bp/bu));
h=f(bq*f((false?1:unit(most(f(bv*7),bu>8?f(6*bp):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bq;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
n=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
p=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
q=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
n=cd;
p=cc;
q=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(n*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(p*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(q*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=n;
e=p;
d=q;
}
}
const cn=C[26];
const cp=f(1-(cn>0?unit(f(f(bp+.019999999552965164)/cn)):1));
const cq=f(1-f(f(cp*cp)*cp));
const cu=f(a*cq);
const cv=f(b*cq);
const cw=f(c*cq);
const cx=f(j+f(C[27]*bp));
L[0]=cu;
L[1]=cv;
L[2]=cw;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=cx;
return k;
}
function spawn18(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-18)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update18(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[27];
const g=C[29];
const h=S[o+10];
const j=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const k=f(S[o+3]+j);
const m=f(part(f(h*127.62999725341797)));
const n=f(C[25]*(1-m)+1*m);
const p=f(sqrt(unit(f(1-f(n*n)))));
const q=f(6.2831854820251465*h);
const u=f(p*f(cos(q)));
const v=f(n*C[28]);
const w=f(p*f(sin(q)));
const aa=f(most(f(k-(((f(f(f(C[23]-18)*32)+.10000000149011612)|0)&4)!==0?f(8*f(part(f(h*2309.429931640625)))):0)),0)+0);
const ab=unit(f(f(aa-g)*4));
const ac=f(1-unit(f(aa/C[26])));
const ad=f(f(f(1-f(f(ac*ac)*ac))*f(.44999998807907104+f(.550000011920929*f(part(f(f(h*41.16999816894531)+f(m*3.0999999046325684)))))))*C[24]);
const ae=f(e+(g>0?f(f(f(ab*ab)*f(3-f(2*ab)))*ad):0));
const af=f(e+ad);
const ag=f(ae*0.5+af*.5);
const ah=f(u*ag);
const aj=f(v*ag);
const ak=f(w*ag);
const am=f(f(b*ak-c*aj)+f(ah*d));
const an=f(f(c*ah-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ah)+f(ak*d));
const aq=f(C[8]*C[19]);
const au=f(ae*0.49000000953674316+af*.5099999904632568);
const av=f(f(f(u*au)-ah)/.009999999776482582);
const aw=f(f(f(v*au)-aj)/.009999999776482582);
const ax=f(f(f(w*au)-ak)/.009999999776482582);
const ay=f(f(b*ax-c*aw)+f(av*d));
const az=f(f(c*av-a*ax)+f(aw*d));
const ba=f(f(a*aw-b*av)+f(ax*d));
const bb=f(C[1]+f((false?ah:f(ah+f(f(b*ap-c*an)*2)))*aq));
const bc=f(C[2]+f((false?aj:f(aj+f(f(c*am-a*ap)*2)))*aq));
const bd=f(C[3]+f((false?ak:f(ak+f(f(a*an-b*am)*2)))*aq));
const be=f((false?av:f(av+f(f(b*ba-c*az)*2)))*aq);
const bf=f((false?aw:f(aw+f(f(c*ay-a*ba)*2)))*aq);
const bg=f((false?ax:f(ax+f(f(a*az-b*ay)*2)))*aq);
const bh=f(S[o+8]+f(S[o+9]*j));
S[o+0]=bb;
S[o+1]=bc;
S[o+2]=bd;
S[o+4]=be;
S[o+5]=bf;
S[o+6]=bg;
S[o+3]=k;
S[o+8]=bh;
return true;
}
function draw18(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=f(part(f(S[o+10]*2309.429931640625)));
const bk=f(f(f(C[23]-18)*32)+.10000000149011612)|0;
const bm=(bk&4)!==0;
const bn=bm?f(8*bj):0;
const bp=most(f(S[o+3]-bn),0);
const bq=L[3];
{
if(bm){
const bu=most(f(S[o+7]-bn),.0010000000474974513);
const bv=unit(f(bp/bu));
h=f(bq*f((false?1:unit(most(f(bv*7),bu>8?f(6*bp):0)))*unit(f(f(1-bv)*3.5))));
}else{
h=bq;
}
}
const bw=C[15];
const bx=C[16];
const bz=C[17];
const ca=(bk&8)!==0;
const cb=L[4];
const cc=L[5];
const cd=L[6];
{
if(ca||(bk&16)!==0){
const ce=bw>.019999999552965164?bw:.019999999552965164;
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca?.20000000298023224:.5;
m=f(cd*f(f(1*(1-ch)+cg*ch)/cg));
n=f(cc*f(f(1*(1-ch)+cf*ch)/cf));
p=f(cb*f(f(1*(1-ch)+ce*ch)/ce));
}else{
m=cd;
n=cc;
p=cb;
}
}
{
if((bk&2)!==0){
const cj=bw>.0020000000949949026?bw:.0020000000949949026;
const ck=bx>.0020000000949949026?bx:.0020000000949949026;
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
g=f(m*f(f(pow(f(cm/.027000000700354576),.6000000238418579))/cm));
e=f(n*f(f(pow(f(ck/.19499999284744263),.6000000238418579))/ck));
d=f(p*f(f(pow(f(cj/1),.6000000238418579))/cj));
}else{
g=m;
e=n;
d=p;
}
}
const cn=C[29];
const cp=unit(f(f(bp-cn)*4));
const cq=f(a*f(.6000000238418579+f(.800000011920929*bj)));
const cu=f(h*(cn>0?f(1-f(.8999999761581421*f(f(cp*cp)*f(3-f(2*cp))))):1));
L[0]=cq;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=cu;
L[7]=j;
return true;
}
function spawn19(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-19)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update19(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[27];
const j=C[30];
const k=S[o+10];
const m=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const n=f(S[o+3]+m);
const p=f(part(f(k*127.62999725341797)));
const q=f(part(f(k*2309.429931640625)));
const u=((f(f(f(C[23]-19)*32)+.10000000149011612)|0)&4)!==0?f(8*q):0;
const v=most(f(n-u),0);
const w=f(v+0);
const aa=f(1-f(C[28]*f(q*q)));
const ab=f(f(h+f(f(g*f(1-f(exp(f(f(-w*e)/g)))))*aa))+f(j*w));
const ac=f(6.2831854820251465*f(k+f(.019999999552965164*f(sin(f(41*p))))));
const ad=f(cos(ac));
const ae=f(ab*ad);
const af=f(.44999998807907104*f(f(abs(C[26])*f(.6499999761581421+f(.699999988079071*f(part(f(f(k*41.16999816894531)+f(p*3.0999999046325684)))))))*f(C[29]*(1-f(sqrt(unit(f(v/most(f(S[o+7]-u),.0010000000474974513))))))+1*f(sqrt(unit(f(v/most(f(S[o+7]-u),.0010000000474974513))))))));
const ag=f(sin(ac));
const ah=f(ab*ag);
const aj=f(f(b*ah-c*af)+f(ae*d));
const ak=f(f(c*ae-a*ah)+f(af*d));
const am=f(f(a*af-b*ae)+f(ah*d));
const an=f(C[8]*C[19]);
const ap=f(v+.00800000037997961);
const aq=f(f(h+f(f(g*f(1-f(exp(f(f(-ap*e)/g)))))*aa))+f(j*ap));
const au=f(f(f(aq*ad)-ae)/.00800000037997961);
const av=f(f(af-af)/.00800000037997961);
const aw=f(f(f(aq*ag)-ah)/.00800000037997961);
const ax=f(f(b*aw-c*av)+f(au*d));
const ay=f(f(c*au-a*aw)+f(av*d));
const az=f(f(a*av-b*au)+f(aw*d));
const ba=f(C[1]+f((false?ae:f(ae+f(f(b*am-c*ak)*2)))*an));
const bb=f(C[2]+f((false?af:f(af+f(f(c*aj-a*am)*2)))*an));
const bc=f(C[3]+f((false?ah:f(ah+f(f(a*ak-b*aj)*2)))*an));
const bd=f((false?au:f(au+f(f(b*az-c*ay)*2)))*an);
const be=f((false?av:f(av+f(f(c*ax-a*az)*2)))*an);
const bf=f((false?aw:f(aw+f(f(a*ay-b*ax)*2)))*an);
const bg=f(S[o+8]+f(S[o+9]*m));
S[o+0]=ba;
S[o+1]=bb;
S[o+2]=bc;
S[o+4]=bd;
S[o+5]=be;
S[o+6]=bf;
S[o+3]=n;
S[o+8]=bg;
return true;
}
function draw19(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0;
const n=L[0];
const p=L[7];
{
if(L[1]>f(n*1.0010000467300415)){
l1:{
const q=S[o+4];
const u=S[o+5];
const v=S[o+6];
const w=most(f(sqrt(q*q+u*u+v*v)),.00009999999747378752);
const aa=f(u/w);
const ab=f(1-f(aa*aa));
const ac=f(cos(p));
const ad=f(aa*.9269999861717224);
const ae=f(ac*ac);
const af=f(sin(p));
const ag=f(f(f(.140625*af)*af)+ae);
const ah=f(f(f(ac*ad)+f(sqrt(most(f(f(f(ae*ad)*ad)-f(ag*f(f(ad*ad)-f(f(ab*.375)*.375)))),0))))/ag);
{
if(ab<.019999999552965164||ah<.00009999999747378752){
m=p;
break l1;
}
}
const aj=f(q/w);
const ak=f(v/w);
const am=f(-af*ah);
const an=f(ac*ah);
const ap=f(S[o+0]-C[1]);
const aq=f(S[o+1]-C[2]);
const au=f(S[o+2]-C[3]);
const av=f(f(an-ad)/.375);
const aw=f(f(f(am*aj)+f(av*ak))/ab);
const ax=f(f(f(am*ak)-f(av*aj))/ab);
const ay=f(ap*-ax+au*aw);
const az=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ap*ap+aq*aq+au*au))))+f(ay*.9269999861717224))-f(aq*.375)),1);
const ba=f(f(av*.9269999861717224)-f(aa*.375));
m=f(atan2(-f(am-f(f(f(ap*aw+au*ax)/az)*ba)),f(an-f(f(f(f(ay*.375)+f(aq*.9269999861717224))/az)*ba))));
}
b=n;
a=m;
}else{
b=n;
a=p;
}
}
const bb=S[o+10];
const bc=f(f(f(C[23]-19)*32)+.10000000149011612)|0;
const bd=(bc&4)!==0;
const be=bd?f(8*f(part(f(bb*2309.429931640625)))):0;
const bf=most(f(S[o+3]-be),0);
const bg=most(f(S[o+7]-be),.0010000000474974513);
const bh=unit(f(bf/bg));
const bj=L[3];
{
if(bd){
g=f(bj*f((false?1:unit(most(f(bh*7),bg>8?f(6*bf):0)))*unit(f(f(1-bh)*3.5))));
}else{
g=bj;
}
}
const bk=C[15];
const bm=C[16];
const bn=C[17];
const bp=(bc&8)!==0;
const bq=L[4];
const bu=L[5];
const bv=L[6];
{
if(bp||(bc&16)!==0){
const bw=bk>.019999999552965164?bk:.019999999552965164;
const bx=bm>.019999999552965164?bm:.019999999552965164;
const bz=bn>.019999999552965164?bn:.019999999552965164;
const ca=bp?.20000000298023224:.5;
h=f(bv*f(f(1*(1-ca)+bz*ca)/bz));
j=f(bu*f(f(1*(1-ca)+bx*ca)/bx));
k=f(bq*f(f(1*(1-ca)+bw*ca)/bw));
}else{
h=bv;
j=bu;
k=bq;
}
}
{
if((bc&2)!==0){
const cb=bk>.0020000000949949026?bk:.0020000000949949026;
const cc=bm>.0020000000949949026?bm:.0020000000949949026;
const cd=bn>.0020000000949949026?bn:.0020000000949949026;
e=f(h*f(f(pow(f(cd/.027000000700354576),.6000000238418579))/cd));
d=f(j*f(f(pow(f(cc/.19499999284744263),.6000000238418579))/cc));
c=f(k*f(f(pow(f(cb/1),.6000000238418579))/cb));
}else{
e=h;
d=j;
c=k;
}
}
const ce=f(part(f(bb*127.62999725341797)));
const cf=f(part(f(f(bb*41.16999816894531)+f(ce*3.0999999046325684))));
const cg=C[26];
const ch=f(f(f(abs(cg)*f(.6499999761581421+f(.699999988079071*cf)))*f(C[29]*(1-f(sqrt(bh)))+1*f(sqrt(bh))))*b);
const cj=-f(sin(a));
const ck=f(.8500000238418579+f(.30000001192092896*cf));
const cm=f(ch*f(f(2+f(.800000011920929*ce))*f(.550000011920929+f(.44999998807907104*abs(cj)))));
const cn=f(c*ck);
const cp=f(d*ck);
const cq=f(e*ck);
const cu=f(f(.550000011920929*f(cos(a)))*cj);
const cv=true&&cj>=0===cg>0;
L[0]=cm;
L[1]=ch;
L[2]=ch;
L[4]=cn;
L[5]=cp;
L[6]=cq;
L[3]=g;
L[7]=cu;
return cv;
}
function spawn20(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=false,n=0,p=0,w=0,ab=0;
l0:{
const q=S[o+3];
const u=S[o+7];
const v=R[i];
w=imul(v,747796405)+-1403630843|0;
const aa=imul((v>>>(((v>>>28)+4|0)&31)|0)^v,277803737);
ab=f(f((aa>>>22^aa)>>>0)*2.3283064365386963e-10);
const ac=C[15];
const ad=C[16];
const ae=C[17];
const af=f(f(f(C[23]-20)*32)+.10000000149011612)|0;
const ag=ac>ad&&ad>ae&&ac>f(2.5*ae);
{
if((af&2)!==0&&!ag||(af&1)!==0&&ag){
m=false;
k=S[o+9];
j=u;
h=q;
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const ah=(af&4)!==0;
{
if(ah){
const aj=ah?f(8*f(part(f(ab*2309.429931640625)))):0;
n=f(u+aj);
p=aj;
}else{
n=u;
p=q;
}
}
m=true;
k=.10000000149011612;
j=n;
h=p;
g=0;
e=0;
d=0;
c=C[3];
b=C[2];
a=C[1];
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=d;
S[o+5]=e;
S[o+6]=g;
S[o+3]=h;
S[o+7]=j;
S[o+9]=k;
S[o+10]=ab;
R[i]=w;
return m;
}
function update20(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,w=0,aa=0;
l0:{
const j=S[o+0];
const k=S[o+1];
const m=S[o+2];
const n=S[o+9];
const p=S[o+10];
const q=C[0];
const u=C[20];
const v=f(q*f((u>.05000000074505806?u:.05000000074505806)-1));
w=f(S[o+3]+v);
aa=f(S[o+8]+f(n*v));
const ab=f(part(f(p*2309.429931640625)));
const ac=f(C[8]*C[19]);
{
if(n>.05000000074505806){
const ad=f(C[1]-j);
const ae=f(C[2]-k);
const af=f(C[3]-m);
const ag=f(sqrt(ad*ad+ae*ae+af*af));
{
if(ag<.009999999776482582||q<=0){
h=n;
g=0;
e=0;
d=0;
c=m;
b=k;
a=j;
break l0;
}
}
const ah=C[24];
const aj=C[25];
const ak=C[29];
const am=f(part(f(p*127.62999725341797)));
const an=f(.75+f(.5*ab));
const ap=f(ad/ag);
const aq=f(ae/ag);
const au=f(af/ag);
const av=abs(aq)>.949999988079071;
const aw=-ap;
const ax=av?aq:au;
const ay=av?aw:0;
const az=av?0:aw;
const ba=sqrt(ax*ax+ay*ay+az*az);
const bb=f(ax/ba);
const bc=f(ay/ba);
const bd=f(az/ba);
const be=f(6.2831854820251465*f(part(f(f(p*41.16999816894531)+f(am*3.0999999046325684)))));
const bf=f(cos(be));
const bg=f(sin(be));
const bh=f(sqrt(ab));
h=0;
g=f(f(f(af/q)*ah)*an);
e=f(f(f(ae/q)*ah)*an);
d=f(f(f(ad/q)*ah)*an);
c=f(m+f(f(af*am)+f(f(f(f(f(f(bd*bf)+f(f(bb*aq-bc*ap)*bg))*aj)*bh)-f(au*ak))*ac)));
b=f(k+f(f(ae*am)+f(f(f(f(f(f(bc*bf)+f(f(bd*ap-bb*au)*bg))*aj)*bh)-f(aq*ak))*ac)));
a=f(j+f(f(ad*am)+f(f(f(f(f(f(bb*bf)+f(f(bc*au-bd*aq)*bg))*aj)*bh)-f(ap*ak))*ac)));
break l0;
}
}
const bj=C[26];
const bk=C[27];
const bm=((f(f(f(C[23]-20)*32)+.10000000149011612)|0)&4)!==0?f(8*ab):0;
const bn=most(f(w-bm),0);
const bp=unit(f(bn/most(f(S[o+7]-bm),.0010000000474974513)));
const bq=f(f(f(j/ac)*bk)+0);
const bu=f(f(f(k/ac)*bk)+f(f(bn*6)*.30000001192092896));
const bv=f(f(f(m/ac)*bk)+0);
const bw=f(bq+0);
const bx=f(bu+0);
const bz=f(bv+13.699999809265137);
const ca=f(bq+0);
const cb=f(bu+47.20000076293945);
const cc=f(bv+0);
const cd=f(bq+31.399999618530273);
const ce=f(bu+0);
const cf=f(bv+0);
const cg=unit(f(bp*2.5));
const ch=f(f(cg*cg)*f(3-f(2*cg)));
const cj=unit(f(bp*1.5));
const ck=f(f(cj*cj)*f(3-f(2*cj)));
const cm=u>.05000000074505806?u:.05000000074505806;
h=n;
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=f(m+f(f(f(f(f(f(f(f(f(noise(f(ca+.10000000149011612),f(cb+0),f(cc+0))-noise(f(ca-.10000000149011612),f(cb-0),f(cc-0)))-f(noise(f(cd+0),f(ce+.10000000149011612),f(cf+0))-noise(f(cd-0),f(ce-.10000000149011612),f(cf-0))))/.20000000298023224)*bj)*ch)+f(0*ck))*ac)*cm)*q));
b=f(k+f(f(f(f(f(f(f(f(f(noise(f(cd+0),f(ce+0),f(cf+.10000000149011612))-noise(f(cd-0),f(ce-0),f(cf-.10000000149011612)))-f(noise(f(bw+.10000000149011612),f(bx+0),f(bz+0))-noise(f(bw-.10000000149011612),f(bx-0),f(bz-0))))/.20000000298023224)*bj)*ch)+f(C[28]*ck))*ac)*cm)*q));
a=f(j+f(f(f(f(f(f(f(f(f(noise(f(bw+0),f(bx+.10000000149011612),f(bz+0))-noise(f(bw-0),f(bx-.10000000149011612),f(bz-0)))-f(noise(f(ca+0),f(cb+0),f(cc+.10000000149011612))-noise(f(ca-0),f(cb-0),f(cc-.10000000149011612))))/.20000000298023224)*bj)*ch)+f(0*ck))*ac)*cm)*q));
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=d;
S[o+5]=e;
S[o+6]=g;
S[o+3]=w;
S[o+8]=aa;
S[o+9]=h;
return true;
}
function draw20(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=L[0];
const v=L[1];
const w=L[2];
const aa=L[7];
{
if(v>f(u*1.0010000467300415)){
l1:{
const ab=S[o+4];
const ac=S[o+5];
const ad=S[o+6];
const ae=most(f(sqrt(ab*ab+ac*ac+ad*ad)),.00009999999747378752);
const af=f(ac/ae);
const ag=f(1-f(af*af));
const ah=f(cos(aa));
const aj=f(af*.9269999861717224);
const ak=f(ah*ah);
const am=f(sin(aa));
const an=f(f(f(.140625*am)*am)+ak);
const ap=f(f(f(ah*aj)+f(sqrt(most(f(f(f(ak*aj)*aj)-f(an*f(f(aj*aj)-f(f(ag*.375)*.375)))),0))))/an);
{
if(ag<.019999999552965164||ap<.00009999999747378752){
k=aa;
q=unit(ap);
break l1;
}
}
const aq=f(ab/ae);
const au=f(ad/ae);
const av=f(-am*ap);
const aw=f(ah*ap);
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=f(f(aw-aj)/.375);
const bb=f(f(f(av*aq)+f(ba*au))/ag);
const bc=f(f(f(av*au)-f(ba*aq))/ag);
const bd=f(ax*-bc+az*bb);
const be=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ax*ax+ay*ay+az*az))))+f(bd*.9269999861717224))-f(ay*.375)),1);
const bf=f(f(ba*.9269999861717224)-f(af*.375));
const bg=f(av-f(f(f(ax*bb+az*bc)/be)*bf));
const bh=f(aw-f(f(f(f(bd*.375)+f(ay*.9269999861717224))/be)*bf));
k=f(atan2(-bg,bh));
q=least(f(sqrt(bg*bg+bh*bh)),1);
}
j=k;
c=w;
b=f(u+f(f(v-u)*q));
a=u;
}else{
j=aa;
c=w;
b=v;
a=u;
}
}
const bj=S[o+10];
const bk=f(part(f(bj*2309.429931640625)));
const bm=f(f(f(C[23]-20)*32)+.10000000149011612)|0;
const bn=(bm&4)!==0;
const bp=bn?f(8*bk):0;
const bq=most(f(S[o+3]-bp),0);
const bu=most(f(S[o+7]-bp),.0010000000474974513);
const bv=unit(f(bq/bu));
const bw=L[3];
{
if(bn){
h=f(bw*f((false?1:unit(most(f(bv*30),bu>8?f(6*bq):0)))*unit(f(f(1-bv)*1.2999999523162842))));
}else{
h=bw;
}
}
const bx=C[15];
const bz=C[16];
const ca=C[17];
const cb=(bm&8)!==0;
const cc=L[4];
const cd=L[5];
const ce=L[6];
{
if(cb||(bm&16)!==0){
const cf=bx>.019999999552965164?bx:.019999999552965164;
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb?.20000000298023224:.5;
m=f(ce*f(f(1*(1-cj)+ch*cj)/ch));
n=f(cd*f(f(1*(1-cj)+cg*cj)/cg));
p=f(cc*f(f(1*(1-cj)+cf*cj)/cf));
}else{
m=ce;
n=cd;
p=cc;
}
}
const ck=(bm&2)!==0;
{
if(ck){
const cm=bx>.0020000000949949026?bx:.0020000000949949026;
const cn=bz>.0020000000949949026?bz:.0020000000949949026;
const cp=ca>.0020000000949949026?ca:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=f(1-f(.5*bv));
const cu=f(f(.6499999761581421+f(f(.699999988079071*bk)*bk))*cq);
const cv=f(.800000011920929+f(.4000000059604645*f(part(f(f(bj*41.16999816894531)+f(f(part(f(bj*127.62999725341797)))*3.0999999046325684))))));
const cw=f(a*cu);
const cx=f(b*cu);
const cy=f(c*cu);
const cz=f(d*f((ck?f(1*(1-bv)+.75*bv):cq)*cv));
const da=f(e*f((ck?f(1*(1-bv)+.41999998688697815*bv):cq)*cv));
const db=f(g*f((ck?f(1*(1-bv)+.2800000011920929*bv):cq)*cv));
const dc=true&&S[o+9]<.10000000149011612;
L[0]=cw;
L[1]=cx;
L[2]=cy;
L[4]=cz;
L[5]=da;
L[6]=db;
L[3]=h;
L[7]=j;
return dc;
}
function spawn21(S,o,R,i,C,t){
let a=0,b=0,c=false,d=0,e=0,k=0,n=0;
l0:{
const g=S[o+3];
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-21)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
c=false;
b=h;
a=g;
break l0;
}
}
const aa=(v&4)!==0;
{
if(aa){
const ab=aa?f(8*f(part(f(n*2309.429931640625)))):0;
d=f(h+ab);
e=ab;
}else{
d=h;
e=g;
}
}
c=true;
b=d;
a=e;
}
S[o+3]=a;
S[o+7]=b;
S[o+10]=n;
R[i]=k;
return c;
}
function update21(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=S[o+10];
const g=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const h=f(S[o+3]+g);
const j=f(6.2831854820251465*e);
const k=f(cos(j));
const m=f(C[24]*f(.75+f(.3499999940395355*f(part(f(e*127.62999725341797))))));
const n=f(m+0);
const p=f(k*n);
const q=f(C[25]+f(C[27]*f(most(f(h-(((f(f(f(C[23]-21)*32)+.10000000149011612)|0)&4)!==0?f(8*f(part(f(e*2309.429931640625)))):0)),0)+0)));
const u=f(sin(j));
const v=f(u*n);
const w=f(f(b*v-c*q)+f(p*d));
const aa=f(f(c*p-a*v)+f(q*d));
const ab=f(f(a*q-b*p)+f(v*d));
const ac=f(C[8]*C[19]);
const ad=f(m+.009999999776482582);
const ae=f(f(f(k*ad)-p)/.009999999776482582);
const af=f(f(q-q)/.009999999776482582);
const ag=f(f(f(u*ad)-v)/.009999999776482582);
const ah=f(f(b*ag-c*af)+f(ae*d));
const aj=f(f(c*ae-a*ag)+f(af*d));
const ak=f(f(a*af-b*ae)+f(ag*d));
const am=f(C[1]+f((true?p:f(p+f(f(b*ab-c*aa)*2)))*ac));
const an=f(C[2]+f((true?q:f(q+f(f(c*w-a*ab)*2)))*ac));
const ap=f(C[3]+f((true?v:f(v+f(f(a*aa-b*w)*2)))*ac));
const aq=f((true?ae:f(ae+f(f(b*ak-c*aj)*2)))*ac);
const au=f((true?af:f(af+f(f(c*ah-a*ak)*2)))*ac);
const av=f((true?ag:f(ag+f(f(a*aj-b*ah)*2)))*ac);
const aw=f(S[o+8]+f(S[o+9]*g));
S[o+0]=am;
S[o+1]=an;
S[o+2]=ap;
S[o+4]=aq;
S[o+5]=au;
S[o+6]=av;
S[o+3]=h;
S[o+8]=aw;
return true;
}
function draw21(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0;
const v=S[o+10];
const w=f(part(f(v*127.62999725341797)));
const aa=L[0];
const ab=L[1];
const ac=L[2];
const ad=L[3];
const ae=L[7];
{
if(ab>f(aa*1.0010000467300415)){
const af=S[o+4];
const ag=S[o+6];
l1:{
const ah=S[o+5];
const aj=most(f(sqrt(af*af+ah*ah+ag*ag)),.00009999999747378752);
const ak=f(ah/aj);
const am=f(1-f(ak*ak));
const an=f(cos(ae));
const ap=f(ak*.9900000095367432);
const aq=f(an*an);
const au=f(sin(ae));
const av=f(f(f(.019321000203490257*au)*au)+aq);
const aw=f(f(f(an*ap)+f(sqrt(most(f(f(f(aq*ap)*ap)-f(av*f(f(ap*ap)-f(f(am*.13899999856948853)*.13899999856948853)))),0))))/av);
{
if(am<.019999999552965164||aw<.00009999999747378752){
m=0;
k=0;
break l1;
}
}
const ax=f(af/aj);
const ay=f(ag/aj);
const az=f(-au*aw);
const ba=f(f(f(an*aw)-ap)/.13899999856948853);
m=f(f(f(az*ax)+f(ba*ay))/am);
k=f(f(f(az*ay)-f(ba*ax))/am);
}
const bb=sqrt(af*af+ag*ag);
const bc=f(af/bb);
const bd=f(ag/bb);
const be=unit(f(f(bc*-k+bd*m)*3));
j=f(f(-C[26]*f(bc*m+bd*k))+f(.30000001192092896*f(w-.5)));
n=f(ad*f(f(be*be)*f(3-f(2*be))));
c=ac;
b=aa;
a=aa;
}else{
j=ae;
n=ad;
c=ac;
b=ab;
a=aa;
}
}
const bf=f(part(f(v*2309.429931640625)));
const bg=f(f(f(C[23]-21)*32)+.10000000149011612)|0;
const bh=(bg&4)!==0;
{
if(bh){
const bj=bh?f(8*bf):0;
const bk=most(f(S[o+3]-bj),0);
const bm=most(f(S[o+7]-bj),.0010000000474974513);
const bn=unit(f(bk/bm));
h=f(n*f((false?1:unit(most(f(bn*7),bm>8?f(6*bk):0)))*unit(f(f(1-bn)*3.5))));
}else{
h=n;
}
}
const bp=C[15];
const bq=C[16];
const bu=C[17];
const bv=(bg&8)!==0;
const bw=L[4];
const bx=L[5];
const bz=L[6];
{
if(bv||(bg&16)!==0){
const ca=bp>.019999999552965164?bp:.019999999552965164;
const cb=bq>.019999999552965164?bq:.019999999552965164;
const cc=bu>.019999999552965164?bu:.019999999552965164;
const cd=bv?.20000000298023224:.5;
p=f(bz*f(f(1*(1-cd)+cc*cd)/cc));
q=f(bx*f(f(1*(1-cd)+cb*cd)/cb));
u=f(bw*f(f(1*(1-cd)+ca*cd)/ca));
}else{
p=bz;
q=bx;
u=bw;
}
}
{
if((bg&2)!==0){
const ce=bp>.0020000000949949026?bp:.0020000000949949026;
const cf=bq>.0020000000949949026?bq:.0020000000949949026;
const cg=bu>.0020000000949949026?bu:.0020000000949949026;
g=f(p*f(f(pow(f(cg/.027000000700354576),.6000000238418579))/cg));
e=f(q*f(f(pow(f(cf/.19499999284744263),.6000000238418579))/cf));
d=f(u*f(f(pow(f(ce/1),.6000000238418579))/ce));
}else{
g=p;
e=q;
d=u;
}
}
const ch=f(.699999988079071+f(.6000000238418579*f(part(f(f(v*41.16999816894531)+f(w*3.0999999046325684))))));
const cj=f(.800000011920929+f(.4000000059604645*bf));
const ck=f(a*ch);
const cm=f(b*ch);
const cn=f(c*ch);
const cp=f(d*cj);
const cq=f(e*cj);
const cu=f(g*cj);
L[0]=ck;
L[1]=cm;
L[2]=cn;
L[4]=cp;
L[5]=cq;
L[6]=cu;
L[3]=h;
L[7]=j;
return true;
}
function noise(x,y,z){
const a=x;
const b=y;
const c=z;
const d=floor(a);
const e=floor(b);
const g=floor(c);
const h=f(f(part(f(f(d*.3183099031448364)+.10000000149011612)))*17);
const j=f(f(part(f(f(e*.3183099031448364)+.10000000149011612)))*17);
const k=f(f(part(f(f(g*.3183099031448364)+.10000000149011612)))*17);
const m=f(f(part(f(f(f(d+1)*.3183099031448364)+.10000000149011612)))*17);
const n=f(f(part(f(f(f(e+0)*.3183099031448364)+.10000000149011612)))*17);
const p=f(f(part(f(f(f(g+0)*.3183099031448364)+.10000000149011612)))*17);
const q=f(a-d);
const u=f(b-e);
const v=f(c-g);
const w=f(f(q*q)*f(3-f(q*2)));
const aa=f(f(u*u)*f(3-f(u*2)));
const ab=f(f(part(f(f(f(d+0)*.3183099031448364)+.10000000149011612)))*17);
const ac=f(f(part(f(f(f(e+1)*.3183099031448364)+.10000000149011612)))*17);
const ad=f(f(part(f(f(f(g+0)*.3183099031448364)+.10000000149011612)))*17);
const ae=f(f(part(f(f(f(d+1)*.3183099031448364)+.10000000149011612)))*17);
const af=f(f(part(f(f(f(e+1)*.3183099031448364)+.10000000149011612)))*17);
const ag=f(f(part(f(f(f(g+0)*.3183099031448364)+.10000000149011612)))*17);
const ah=f(f(part(f(f(f(d+0)*.3183099031448364)+.10000000149011612)))*17);
const aj=f(f(part(f(f(f(e+0)*.3183099031448364)+.10000000149011612)))*17);
const ak=f(f(part(f(f(f(g+1)*.3183099031448364)+.10000000149011612)))*17);
const am=f(f(part(f(f(f(d+1)*.3183099031448364)+.10000000149011612)))*17);
const an=f(f(part(f(f(f(e+0)*.3183099031448364)+.10000000149011612)))*17);
const ap=f(f(part(f(f(f(g+1)*.3183099031448364)+.10000000149011612)))*17);
const aq=f(f(part(f(f(f(d+0)*.3183099031448364)+.10000000149011612)))*17);
const au=f(f(part(f(f(f(e+1)*.3183099031448364)+.10000000149011612)))*17);
const av=f(f(part(f(f(f(g+1)*.3183099031448364)+.10000000149011612)))*17);
const aw=f(f(part(f(f(f(d+1)*.3183099031448364)+.10000000149011612)))*17);
const ax=f(f(part(f(f(f(e+1)*.3183099031448364)+.10000000149011612)))*17);
const ay=f(f(part(f(f(f(g+1)*.3183099031448364)+.10000000149011612)))*17);
const az=f(f(f(f(f(f(part(f(f(f(h*j)*k)*f(f(h+j)+k))))*2)-1)*(1-w)+f(f(f(part(f(f(f(m*n)*p)*f(f(m+n)+p))))*2)-1)*w)*(1-aa)+f(f(f(f(part(f(f(f(ab*ac)*ad)*f(f(ab+ac)+ad))))*2)-1)*(1-w)+f(f(f(part(f(f(f(ae*af)*ag)*f(f(ae+af)+ag))))*2)-1)*w)*aa)*(1-f(f(v*v)*f(3-f(v*2))))+f(f(f(f(f(part(f(f(f(ah*aj)*ak)*f(f(ah+aj)+ak))))*2)-1)*(1-w)+f(f(f(part(f(f(f(am*an)*ap)*f(f(am+an)+ap))))*2)-1)*w)*(1-aa)+f(f(f(f(part(f(f(f(aq*au)*av)*f(f(aq+au)+av))))*2)-1)*(1-w)+f(f(f(part(f(f(f(aw*ax)*ay)*f(f(aw+ax)+ay))))*2)-1)*w)*aa)*f(f(v*v)*f(3-f(v*2))));
return az;
}
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn1,update1,draw1],2:[spawn2,update2,draw2],3:[spawn3,update3,draw3],4:[spawn4,update4,draw4],5:[spawn5,update5,draw5],6:[spawn6,update6,draw6],7:[spawn7,update7,draw7],8:[spawn8,update8,draw8],9:[spawn9,update9,draw9],10:[spawn10,update10,draw10],11:[spawn11,update11,draw11],12:[spawn12,update12,draw12],13:[spawn13,update13,draw13],14:[spawn14,update14,draw14],15:[spawn15,update15,draw15],16:[spawn16,update16,draw16],17:[spawn17,update17,draw17],18:[spawn18,update18,draw18],19:[spawn19,update19,draw19],20:[spawn20,update20,draw20],21:[spawn21,update21,draw21]};
