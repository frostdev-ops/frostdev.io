// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-zones.spv. Do not edit.
const f=Math.fround;
const sin=Math.sin;
const cos=Math.cos;
const atan2=Math.atan2;
const exp=Math.exp;
const pow=Math.pow;
const sqrt=Math.sqrt;
const floor=Math.floor;
const abs=Math.abs;
const imul=Math.imul;
const part=(x)=>x-Math.floor(x);
const unit=(x)=>x>0?x<1?x:1:0;
const most=(x,y)=>x>y||y!==y?x:y;
const least=(x,y)=>x<y||y!==y?x:y;
function spawn0(S,o,R,i,C,t){
const a=R[i];
const b=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const c=f(f((b>>>22^b)>>>0)*2.3283064365386963e-10);
const d=imul(a,747796405)+-1403630843|0;
S[o+10]=c;
R[i]=d;
return true;
}
function update0(S,o,R,i,C,t){
let u=0,v=0,ad=0,ae=0,ag=0,ah=0,aj=0,ak=0,ax=0,ay=0,az=0,bh=0,bj=0,bk=0;
const a=C[24];
const b=C[27];
const c=C[28];
const d=S[o+10];
const e=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const g=f(S[o+3]+e);
const h=f(part(f(d*127.62999725341797)));
const j=f(part(f(f(d*41.16999816894531)+f(h*3.0999999046325684))));
const k=g>0?g:0;
{
const m=C[26];
const n=f(k+0);
const p=f(f(6.2831854820251465*h)-f(f(b*n)*f(.75+f(.5*j))));
const q=f(f(2*d)-1);
u=f(f(f(.5*m)*f(1*(1-f(q*q))+C[29]*f(q*q)))*f(.550000011920929+f(.44999998807907104*f(part(f(d*2309.429931640625))))));
v=C[30]>.009999999776482582?C[30]:.009999999776482582;
const w=unit(f(f(n/v)+.25));
const aa=f(f(w*w)*f(3-f(2*w)));
const ab=f(u*aa);
const ac=f(a+f(f(f(f(f(cos(p))-.699999988079071)*ab)*c)*2));
ad=f(q*C[25]);
ae=f(9*j);
const af=f(ad+f(.05000000074505806*f(sin(f(ae+f(n*.6000000238418579))))));
ag=f(ac*f(sin(af)));
ah=f(.11999999731779099*m);
aj=f(f(ah*aa)+f(ab*f(1+f(sin(p)))));
ak=f(ac*f(cos(af)));
}
{
const am=f(k+1);
const an=f(f(6.2831854820251465*h)-f(f(b*am)*f(.75+f(.5*j))));
const ap=unit(f(f(am/v)+.25));
const aq=f(f(ap*ap)*f(3-f(2*ap)));
const au=f(u*aq);
const av=f(a+f(f(f(f(f(cos(an))-.699999988079071)*au)*c)*2));
const aw=f(ad+f(.05000000074505806*f(sin(f(ae+f(am*.6000000238418579))))));
ax=f(av*f(sin(aw)));
ay=f(f(ah*aq)+f(au*f(1+f(sin(an)))));
az=f(av*f(cos(aw)));
}
{
const ba=f(k+.009999999776482582);
const bb=f(f(6.2831854820251465*h)-f(f(b*ba)*f(.75+f(.5*j))));
const bc=unit(f(f(ba/v)+.25));
const bd=f(f(bc*bc)*f(3-f(2*bc)));
const be=f(u*bd);
const bf=f(a+f(f(f(f(f(cos(bb))-.699999988079071)*be)*c)*2));
const bg=f(ad+f(.05000000074505806*f(sin(f(ae+f(ba*.6000000238418579))))));
bh=f(bf*f(sin(bg)));
bj=f(f(ah*bd)+f(be*f(1+f(sin(bb)))));
bk=f(bf*f(cos(bg)));
}
const bm=C[4];
const bn=C[5];
const bp=C[6];
const bq=C[7];
const bu=f(f(bn*ak-bp*aj)+f(ag*bq));
const bv=f(f(bp*ag-bm*ak)+f(aj*bq));
const bw=f(f(bm*aj-bn*ag)+f(ak*bq));
const bx=f(C[8]*C[19]);
const bz=f(6.2831854820251465*a);
const ca=false?f(f(ax-ag)*2):false?-f(cos(bz)):f(f(bh-ag)*100);
const cb=false?f(f(ay-aj)*2):false?0:f(f(bj-aj)*100);
const cc=false?f(f(az-ak)*2):false?-f(sin(bz)):f(f(bk-ak)*100);
const cd=f(f(bn*cc-bp*cb)+f(ca*bq));
const ce=f(f(bp*ca-bm*cc)+f(cb*bq));
const cf=f(f(bm*cb-bn*ca)+f(cc*bq));
const cg=f(C[1]+f(f(ag+f(f(bn*bw-bp*bv)*2))*bx));
const ch=f(C[2]+f(f(aj+f(f(bp*bu-bm*bw)*2))*bx));
const cj=f(C[3]+f(f(ak+f(f(bm*bv-bn*bu)*2))*bx));
const ck=f(f(ca+f(f(bn*cf-bp*ce)*2))*bx);
const cm=f(f(cb+f(f(bp*cd-bm*cf)*2))*bx);
const cn=f(f(cc+f(f(bm*ce-bn*cd)*2))*bx);
const cp=f(S[o+8]+f(S[o+9]*e));
S[o+0]=cg;
S[o+1]=ch;
S[o+2]=cj;
S[o+4]=ck;
S[o+5]=cm;
S[o+6]=cn;
S[o+3]=g;
S[o+8]=cp;
return true;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-0)*4)+.10000000149011612)|0;
const j=(h&1)!==0;
{
if(j||(h&2)!==0){
const k=C[15]>.019999999552965164?C[15]:.019999999552965164;
const m=C[16]>.019999999552965164?C[16]:.019999999552965164;
const n=C[17]>.019999999552965164?C[17]:.019999999552965164;
const p=j?.20000000298023224:.5;
c=f(g*f(f(1*(1-p)+n*p)/n));
b=f(e*f(f(1*(1-p)+m*p)/m));
a=f(d*f(f(1*(1-p)+k*p)/k));
}else{
c=g;
b=e;
a=d;
}
}
const q=S[o+10];
const u=f(part(f(q*127.62999725341797)));
const v=f(part(f(f(q*41.16999816894531)+f(u*3.0999999046325684))));
const w=S[o+3]>0?S[o+3]:0;
const aa=C[27];
const ab=f(.699999988079071+f(.6000000238418579*v));
const ac=f(f(6.2831854820251465*u)-f(f(aa*w)*f(.75+f(.5*v))));
const ad=f(.5+f(.5*f(sin(ac))));
const ae=f(f(f(.41999998688697815+f(f(.75*ad)*ad))+f(.11999999731779099*unit(f(cos(ac)))))*f(.8500000238418579+f(.30000001192092896*f(part(f(q*2309.429931640625))))));
const af=unit(f(f(abs(f(f(2*q)-1))-.699999988079071)/.30000001192092896));
const ag=f(L[0]*ab);
const ah=f(L[1]*ab);
const aj=f(L[2]*ab);
const ak=f(a*ae);
const am=f(b*ae);
const an=f(c*ae);
const ap=f(L[3]*f(1-f(.75*f(f(af*af)*f(3-f(2*af))))));
const aq=f(L[7]-f(f(f(aa*w)*.3499999940395355)*(q>.5?1:-1)));
L[0]=ag;
L[1]=ah;
L[2]=aj;
L[4]=ak;
L[5]=am;
L[6]=an;
L[3]=ap;
L[7]=aq;
return true;
}
function update1(S,o,R,i,C,t){
let p=0,v=0,aa=0,ab=0,ac=0,ad=0,af=0,ag=0,am=0,ap=0,aq=0,ax=0,az=0,ba=0;
const a=C[24];
const b=C[26];
const c=C[28];
const d=C[29];
const e=C[30];
const g=S[o+10];
const h=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const j=f(S[o+3]+h);
const k=j>0?j:0;
const m=S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513;
{
const n=f(part(f(g*127.62999725341797)));
p=f(a*f(.7200000286102295+f(.2800000011920929*f(part(f(g*2309.429931640625))))));
const q=f(pow(unit(f(f(k+0)/m)),c));
const u=f(p*(1-q)+d*q);
v=f(.800000011920929+f(.4000000059604645*f(part(f(f(g*41.16999816894531)+f(n*3.0999999046325684))))));
const w=f(6.2831854820251465*f(g+f(f(b*q)*v)));
aa=f(u*f(cos(w)));
ab=f(C[27]*f(.25+f(.75*n)));
ac=f(C[25]+f(f(n-.5)*.4000000059604645));
ad=f(1-e);
const ae=unit(f(f(q-e)/ad));
af=f(ab*(1-f(ae*ae))+ac*f(ae*ae));
ag=f(u*f(sin(w)));
}
{
const ah=f(pow(unit(f(f(k+1)/m)),c));
const aj=f(p*(1-ah)+d*ah);
const ak=f(6.2831854820251465*f(g+f(f(b*ah)*v)));
am=f(aj*f(cos(ak)));
const an=unit(f(f(ah-e)/ad));
ap=f(ab*(1-f(an*an))+ac*f(an*an));
aq=f(aj*f(sin(ak)));
}
{
const au=f(pow(unit(f(f(k+.009999999776482582)/m)),c));
const av=f(p*(1-au)+d*au);
const aw=f(6.2831854820251465*f(g+f(f(b*au)*v)));
ax=f(av*f(cos(aw)));
const ay=unit(f(f(au-e)/ad));
az=f(ab*(1-f(ay*ay))+ac*f(ay*ay));
ba=f(av*f(sin(aw)));
}
const bb=C[4];
const bc=C[5];
const bd=C[6];
const be=C[7];
const bf=f(f(bc*ag-bd*af)+f(aa*be));
const bg=f(f(bd*aa-bb*ag)+f(af*be));
const bh=f(f(bb*af-bc*aa)+f(ag*be));
const bj=f(C[8]*C[19]);
const bk=f(6.2831854820251465*a);
const bm=false?f(f(am-aa)*2):false?-f(cos(bk)):f(f(ax-aa)*100);
const bn=false?f(f(ap-af)*2):false?0:f(f(az-af)*100);
const bp=false?f(f(aq-ag)*2):false?-f(sin(bk)):f(f(ba-ag)*100);
const bq=f(f(bc*bp-bd*bn)+f(bm*be));
const bu=f(f(bd*bm-bb*bp)+f(bn*be));
const bv=f(f(bb*bn-bc*bm)+f(bp*be));
const bw=f(C[1]+f(f(aa+f(f(bc*bh-bd*bg)*2))*bj));
const bx=f(C[2]+f(f(af+f(f(bd*bf-bb*bh)*2))*bj));
const bz=f(C[3]+f(f(ag+f(f(bb*bg-bc*bf)*2))*bj));
const ca=f(f(bm+f(f(bc*bv-bd*bu)*2))*bj);
const cb=f(f(bn+f(f(bd*bq-bb*bv)*2))*bj);
const cc=f(f(bp+f(f(bb*bu-bc*bq)*2))*bj);
const cd=f(S[o+8]+f(S[o+9]*h));
S[o+0]=bw;
S[o+1]=bx;
S[o+2]=bz;
S[o+4]=ca;
S[o+5]=cb;
S[o+6]=cc;
S[o+3]=j;
S[o+8]=cd;
return true;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-1)*4)+.10000000149011612)|0;
const j=(h&1)!==0;
{
if(j||(h&2)!==0){
const k=C[15]>.019999999552965164?C[15]:.019999999552965164;
const m=C[16]>.019999999552965164?C[16]:.019999999552965164;
const n=C[17]>.019999999552965164?C[17]:.019999999552965164;
const p=j?.20000000298023224:.5;
c=f(g*f(f(1*(1-p)+n*p)/n));
b=f(e*f(f(1*(1-p)+m*p)/m));
a=f(d*f(f(1*(1-p)+k*p)/k));
}else{
c=g;
b=e;
a=d;
}
}
const q=S[o+10];
const u=unit(f((S[o+3]>0?S[o+3]:0)/(S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513)));
const v=f(f(.6000000238418579+f(.800000011920929*f(part(f(f(q*41.16999816894531)+f(f(part(f(q*127.62999725341797)))*3.0999999046325684))))))*f(1*(1-f(u*u))+.3499999940395355*f(u*u)));
const w=f(.75+f(.5*f(part(f(q*2309.429931640625)))));
const aa=f(L[0]*v);
const ab=f(L[1]*v);
const ac=f(L[2]*v);
const ad=f(a*w);
const ae=f(b*w);
const af=f(c*w);
L[0]=aa;
L[1]=ab;
L[2]=ac;
L[4]=ad;
L[5]=ae;
L[6]=af;
return true;
}
function update2(S,o,R,i,C,t){
let w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0;
const a=C[24];
const b=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const c=f(S[o+3]+b);
{
const d=C[25];
const e=C[27];
const g=C[28];
const h=c>0?c:0;
const j=f(6.2831854820251465*a);
const k=f(cos(j));
const m=f(sin(j));
const n=f(k*d);
const p=f(m*d);
const q=unit(f(h/g));
const u=f(q*q);
const v=most(f(h-g),0);
w=f(f(n*(1-u)+f(k*e)*u)+0);
aa=f(f(0*(1-u)+C[26]*u)+f(f(.3499999940395355*f(sin(f(3.141590118408203*q))))+f(f(C[29]*f(exp(f(-7*v))))*f(sin(f(48*v))))));
ab=f(f(p*(1-u)+f(m*e)*u)+0);
ac=f(f(n+w)*.5);
ad=f(f(0+aa)*.5);
ae=f(f(p+ab)*.5);
af=false?w:ac;
ag=false?aa:ad;
ah=false?ab:ae;
}
{
aj=true?w:ac;
ak=true?aa:ad;
am=true?ab:ae;
}
const an=C[4];
const ap=C[5];
const aq=C[6];
const au=C[7];
const av=f(f(ap*ah-aq*ag)+f(af*au));
const aw=f(f(aq*af-an*ah)+f(ag*au));
const ax=f(f(an*ag-ap*af)+f(ah*au));
const ay=f(C[8]*C[19]);
const az=f(6.2831854820251465*a);
const ba=true?f(f(aj-af)*2):false?-f(cos(az)):f(f(af-af)*100);
const bb=true?f(f(ak-ag)*2):false?0:f(f(ag-ag)*100);
const bc=true?f(f(am-ah)*2):false?-f(sin(az)):f(f(ah-ah)*100);
const bd=f(f(ap*bc-aq*bb)+f(ba*au));
const be=f(f(aq*ba-an*bc)+f(bb*au));
const bf=f(f(an*bb-ap*ba)+f(bc*au));
const bg=f(C[1]+f(f(af+f(f(ap*ax-aq*aw)*2))*ay));
const bh=f(C[2]+f(f(ag+f(f(aq*av-an*ax)*2))*ay));
const bj=f(C[3]+f(f(ah+f(f(an*aw-ap*av)*2))*ay));
const bk=f(f(ba+f(f(ap*bf-aq*be)*2))*ay);
const bm=f(f(bb+f(f(aq*bd-an*bf)*2))*ay);
const bn=f(f(bc+f(f(an*be-ap*bd)*2))*ay);
const bp=f(S[o+8]+f(S[o+9]*b));
S[o+0]=bg;
S[o+1]=bh;
S[o+2]=bj;
S[o+4]=bk;
S[o+5]=bm;
S[o+6]=bn;
S[o+3]=c;
S[o+8]=bp;
return true;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0;
const m=L[4];
const n=L[5];
const p=L[6];
const q=f(f(f(C[23]-2)*4)+.10000000149011612)|0;
const u=(q&1)!==0;
{
if(u||(q&2)!==0){
const v=C[15]>.019999999552965164?C[15]:.019999999552965164;
const w=C[16]>.019999999552965164?C[16]:.019999999552965164;
const aa=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ab=u?.20000000298023224:.5;
g=f(p*f(f(1*(1-ab)+aa*ab)/aa));
e=f(n*f(f(1*(1-ab)+w*ab)/w));
d=f(m*f(f(1*(1-ab)+v*ab)/v));
}else{
g=p;
e=n;
d=m;
}
}
const ac=L[0];
const ad=L[1];
const ae=L[2];
const af=L[7];
{
if(ad>f(ac*1.0010000467300415)){
l2:{
const ag=S[o+4];
const ah=S[o+5];
const aj=S[o+6];
const ak=most(f(sqrt(ag*ag+ah*ah+aj*aj)),.00009999999747378752);
const am=f(ah/ak);
const an=f(1-f(am*am));
const ap=f(cos(af));
const aq=f(am*.9269999861717224);
const au=f(ap*ap);
const av=f(sin(af));
const aw=f(f(f(.140625*av)*av)+au);
const ax=f(f(f(ap*aq)+f(sqrt(most(f(f(f(au*aq)*aq)-f(aw*f(f(aq*aq)-f(f(an*.375)*.375)))),0))))/aw);
{
if(an<.019999999552965164||ax<.00009999999747378752){
j=af;
k=unit(ax);
break l2;
}
}
const ay=f(ag/ak);
const az=f(aj/ak);
const ba=f(-av*ax);
const bb=f(ap*ax);
const bc=f(S[o+0]-C[1]);
const bd=f(S[o+1]-C[2]);
const be=f(S[o+2]-C[3]);
const bf=f(f(bb-aq)/.375);
const bg=f(f(f(ba*ay)+f(bf*az))/an);
const bh=f(f(f(ba*az)-f(bf*ay))/an);
const bj=f(bc*-bh+be*bg);
const bk=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bc*bc+bd*bd+be*be))))+f(bj*.9269999861717224))-f(bd*.375)),1);
const bm=f(f(bf*.9269999861717224)-f(am*.375));
const bn=f(ba-f(f(f(bc*bg+be*bh)/bk)*bm));
const bp=f(bb-f(f(f(f(bj*.375)+f(bd*.9269999861717224))/bk)*bm));
j=f(atan2(-bn,bp));
k=least(f(sqrt(bn*bn+bp*bp)),1);
}
h=j;
c=ae;
b=f(ac+f(f(ad-ac)*k));
a=ac;
}else{
h=af;
c=ae;
b=ad;
a=ac;
}
}
const bq=S[o+3]>0?S[o+3]:0;
const bu=f(L[3]*f(unit(f(bq*40))*unit(f(f((S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513)-bq)*5))));
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=bu;
L[7]=h;
return true;
}
function update3(S,o,R,i,C,t){
let aa=0,ae=0,af=0,ah=0,ak=0,am=0,an=0,ap=0,ay=0,az=0,ba=0,bg=0,bh=0,bj=0;
const a=C[8];
const b=C[19];
const c=C[24];
const d=C[27];
const e=C[28];
const g=C[30];
const h=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const j=f(S[o+3]+h);
const k=j>0?j:0;
const m=S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513;
const n=f(f(10*a)/most(f(a*b),.0010000000474974513));
{
const p=C[25];
const q=C[26];
const u=S[o+10];
const v=f(part(f(u*127.62999725341797)));
const w=floor(f(u*p));
aa=f(c*f(.550000011920929+f(.44999998807907104*f(sin(f(f(4.099999904632568*w)+1))))));
const ab=f(k+0);
const ac=f(pow(unit(f(ab/m)),d));
const ad=f(1-ac);
ae=f(q*f(f(part(f(u*2309.429931640625)))-.5));
af=f(C[29]*f(f(part(f(f(u*41.16999816894531)+f(v*3.0999999046325684))))-.5));
const ag=f(f(f(aa*f(sin(f(3.141590118408203*f(pow(ad>0?ad:0,.699999988079071))))))+f(ae*f(1-f(.699999988079071*ac))))+f(af*ad));
ah=f(f(6.2831854820251465*f(w+f(.30000001192092896*f(sin(f(7*w))))))/p);
const aj=f(ah+f(e*ab));
ak=f(ag*f(cos(aj)));
am=f(f(.5*q)*f(v-.5));
an=f(f(abs(f(ag*f(sin(aj))))*g)+f(am*ad));
ap=f(ad*n);
}
{
const aq=f(k+1);
const au=f(pow(unit(f(aq/m)),d));
const av=f(1-au);
const aw=f(f(f(aa*f(sin(f(3.141590118408203*f(pow(av>0?av:0,.699999988079071))))))+f(ae*f(1-f(.699999988079071*au))))+f(af*av));
const ax=f(ah+f(e*aq));
ay=f(aw*f(cos(ax)));
az=f(f(abs(f(aw*f(sin(ax))))*g)+f(am*av));
ba=f(av*n);
}
{
const bb=f(k+.009999999776482582);
const bc=f(pow(unit(f(bb/m)),d));
const bd=f(1-bc);
const be=f(f(f(aa*f(sin(f(3.141590118408203*f(pow(bd>0?bd:0,.699999988079071))))))+f(ae*f(1-f(.699999988079071*bc))))+f(af*bd));
const bf=f(ah+f(e*bb));
bg=f(be*f(cos(bf)));
bh=f(f(abs(f(be*f(sin(bf))))*g)+f(am*bd));
bj=f(bd*n);
}
const bk=C[4];
const bm=C[5];
const bn=C[6];
const bp=C[7];
const bq=f(f(bm*ap-bn*an)+f(ak*bp));
const bu=f(f(bn*ak-bk*ap)+f(an*bp));
const bv=f(f(bk*an-bm*ak)+f(ap*bp));
const bw=f(a*b);
const bx=f(6.2831854820251465*c);
const bz=false?f(f(ay-ak)*2):false?-f(cos(bx)):f(f(bg-ak)*100);
const ca=false?f(f(az-an)*2):false?0:f(f(bh-an)*100);
const cb=false?f(f(ba-ap)*2):false?-f(sin(bx)):f(f(bj-ap)*100);
const cc=f(f(bm*cb-bn*ca)+f(bz*bp));
const cd=f(f(bn*bz-bk*cb)+f(ca*bp));
const ce=f(f(bk*ca-bm*bz)+f(cb*bp));
const cf=f(C[1]+f(f(ak+f(f(bm*bv-bn*bu)*2))*bw));
const cg=f(C[2]+f(f(an+f(f(bn*bq-bk*bv)*2))*bw));
const ch=f(C[3]+f(f(ap+f(f(bk*bu-bm*bq)*2))*bw));
const cj=f(f(bz+f(f(bm*ce-bn*cd)*2))*bw);
const ck=f(f(ca+f(f(bn*cc-bk*ce)*2))*bw);
const cm=f(f(cb+f(f(bk*cd-bm*cc)*2))*bw);
const cn=f(S[o+8]+f(S[o+9]*h));
S[o+0]=cf;
S[o+1]=cg;
S[o+2]=ch;
S[o+4]=cj;
S[o+5]=ck;
S[o+6]=cm;
S[o+3]=j;
S[o+8]=cn;
return true;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-3)*4)+.10000000149011612)|0;
const j=(h&1)!==0;
{
if(j||(h&2)!==0){
const k=C[15]>.019999999552965164?C[15]:.019999999552965164;
const m=C[16]>.019999999552965164?C[16]:.019999999552965164;
const n=C[17]>.019999999552965164?C[17]:.019999999552965164;
const p=j?.20000000298023224:.5;
c=f(g*f(f(1*(1-p)+n*p)/n));
b=f(e*f(f(1*(1-p)+m*p)/m));
a=f(d*f(f(1*(1-p)+k*p)/k));
}else{
c=g;
b=e;
a=d;
}
}
const q=S[o+10];
const u=f(f(.6000000238418579+f(.800000011920929*f(part(f(f(q*41.16999816894531)+f(f(part(f(q*127.62999725341797)))*3.0999999046325684))))))*f(1.149999976158142*(1-unit(f((S[o+3]>0?S[o+3]:0)/(S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513))))+.550000011920929*unit(f((S[o+3]>0?S[o+3]:0)/(S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513)))));
const v=f(.699999988079071+f(.6000000238418579*f(part(f(q*2309.429931640625)))));
const w=f(L[0]*u);
const aa=f(L[1]*u);
const ab=f(L[2]*u);
const ac=f(a*v);
const ad=f(b*v);
const ae=f(c*v);
L[0]=w;
L[1]=aa;
L[2]=ab;
L[4]=ac;
L[5]=ad;
L[6]=ae;
return true;
}
function update4(S,o,R,i,C,t){
let m=0,n=0,p=0,q=0,w=0,aa=0,ac=0,ad=0,ae=0,ah=0,ak=0,am=0,aq=0,av=0,aw=0;
const a=C[24];
const b=C[27];
const c=C[29];
const d=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const e=f(S[o+3]+d);
const g=e>0?e:0;
const h=S[o+7]>.0010000000474974513?S[o+7]:.0010000000474974513;
{
const j=S[o+10];
const k=f(part(f(j*127.62999725341797)));
m=f(a*f(C[28]*(1-f(sqrt(k)))+1*f(sqrt(k))));
n=f(6.2831854820251465*j);
p=f(C[26]*f(.75+f(.5*f(part(f(f(j*41.16999816894531)+f(k*3.0999999046325684)))))));
q=-b;
const u=f(g+0);
const v=f(n+f(f(p*f(1-f(exp(f(q*u)))))/b));
w=f(m*f(cos(v)));
aa=f(C[30]+f(C[25]*f(part(f(j*2309.429931640625)))));
const ab=unit(f(u/h));
ac=f(20*k);
ad=f(f(aa-f(f(c*ab)*ab))+f(.05000000074505806*f(sin(f(f(u*1.2999999523162842)+ac)))));
ae=f(m*f(sin(v)));
}
{
const af=f(g+1);
const ag=f(n+f(f(p*f(1-f(exp(f(q*af)))))/b));
ah=f(m*f(cos(ag)));
const aj=unit(f(af/h));
ak=f(f(aa-f(f(c*aj)*aj))+f(.05000000074505806*f(sin(f(f(af*1.2999999523162842)+ac)))));
am=f(m*f(sin(ag)));
}
{
const an=f(g+.009999999776482582);
const ap=f(n+f(f(p*f(1-f(exp(f(q*an)))))/b));
aq=f(m*f(cos(ap)));
const au=unit(f(an/h));
av=f(f(aa-f(f(c*au)*au))+f(.05000000074505806*f(sin(f(f(an*1.2999999523162842)+ac)))));
aw=f(m*f(sin(ap)));
}
const ax=C[4];
const ay=C[5];
const az=C[6];
const ba=C[7];
const bb=f(f(ay*ae-az*ad)+f(w*ba));
const bc=f(f(az*w-ax*ae)+f(ad*ba));
const bd=f(f(ax*ad-ay*w)+f(ae*ba));
const be=f(C[8]*C[19]);
const bf=f(6.2831854820251465*a);
const bg=false?f(f(ah-w)*2):false?-f(cos(bf)):f(f(aq-w)*100);
const bh=false?f(f(ak-ad)*2):false?0:f(f(av-ad)*100);
const bj=false?f(f(am-ae)*2):false?-f(sin(bf)):f(f(aw-ae)*100);
const bk=f(f(ay*bj-az*bh)+f(bg*ba));
const bm=f(f(az*bg-ax*bj)+f(bh*ba));
const bn=f(f(ax*bh-ay*bg)+f(bj*ba));
const bp=f(C[1]+f(f(w+f(f(ay*bd-az*bc)*2))*be));
const bq=f(C[2]+f(f(ad+f(f(az*bb-ax*bd)*2))*be));
const bu=f(C[3]+f(f(ae+f(f(ax*bc-ay*bb)*2))*be));
const bv=f(f(bg+f(f(ay*bn-az*bm)*2))*be);
const bw=f(f(bh+f(f(az*bk-ax*bn)*2))*be);
const bx=f(f(bj+f(f(ax*bm-ay*bk)*2))*be);
const bz=f(S[o+8]+f(S[o+9]*d));
S[o+0]=bp;
S[o+1]=bq;
S[o+2]=bu;
S[o+4]=bv;
S[o+5]=bw;
S[o+6]=bx;
S[o+3]=e;
S[o+8]=bz;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-4)*4)+.10000000149011612)|0;
const j=(h&1)!==0;
{
if(j||(h&2)!==0){
const k=C[15]>.019999999552965164?C[15]:.019999999552965164;
const m=C[16]>.019999999552965164?C[16]:.019999999552965164;
const n=C[17]>.019999999552965164?C[17]:.019999999552965164;
const p=j?.20000000298023224:.5;
c=f(g*f(f(1*(1-p)+n*p)/n));
b=f(e*f(f(1*(1-p)+m*p)/m));
a=f(d*f(f(1*(1-p)+k*p)/k));
}else{
c=g;
b=e;
a=d;
}
}
const q=S[o+10];
const u=f(.6000000238418579+f(.800000011920929*f(part(f(f(q*41.16999816894531)+f(f(part(f(q*127.62999725341797)))*3.0999999046325684))))));
const v=f(L[0]*u);
const w=f(L[1]*u);
const aa=f(L[2]*u);
const ab=f(L[3]*unit(f((S[o+3]>0?S[o+3]:0)*8)));
L[0]=v;
L[1]=w;
L[2]=aa;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=ab;
return true;
}
function update5(S,o,R,i,C,t){
let m=0,n=0,p=0;
const a=C[24];
{
const b=C[26];
const c=S[o+10];
const d=floor(f(c*b));
const e=f(C[25]*(1-f(f(d+.5)/b))+C[27]*f(f(d+.5)/b));
const g=f(6.2831854820251465*a);
const h=f(cos(g));
const j=f((f(part(f(d*.5)))>.25?1:-1)*C[29]);
const k=f(sin(g));
m=f(f(e*h)-f(j*k));
n=f(.05000000074505806+f(.009999999776482582*f(part(f(c*127.62999725341797)))));
p=f(f(e*k)+f(j*h));
}
const q=C[4];
const u=C[5];
const v=C[6];
const w=C[7];
const aa=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const ab=f(C[8]*C[19]);
const ac=f(n/(ab>.0010000000474974513?ab:.0010000000474974513));
const ad=f(f(u*p-v*ac)+f(m*w));
const ae=f(f(v*m-q*p)+f(ac*w));
const af=f(f(q*ac-u*m)+f(p*w));
const ag=f(m-m);
const ah=f(n-n);
const aj=f(p-p);
const ak=f(6.2831854820251465*a);
const am=false?f(ag*2):true?-f(cos(ak)):f(ag*100);
const an=false?f(ah*2):true?0:f(ah*100);
const ap=false?f(aj*2):true?-f(sin(ak)):f(aj*100);
const aq=f(f(u*ap-v*an)+f(am*w));
const au=f(f(v*am-q*ap)+f(an*w));
const av=f(f(q*an-u*am)+f(ap*w));
const aw=f(C[1]+f(f(m+f(f(u*af-v*ae)*2))*ab));
const ax=f(C[2]+f(f(ac+f(f(v*ad-q*af)*2))*ab));
const ay=f(C[3]+f(f(p+f(f(q*ae-u*ad)*2))*ab));
const az=f(f(am+f(f(u*av-v*au)*2))*ab);
const ba=f(f(an+f(f(v*aq-q*av)*2))*ab);
const bb=f(f(ap+f(f(q*au-u*aq)*2))*ab);
const bc=f(S[o+3]+aa);
const bd=f(S[o+8]+f(S[o+9]*aa));
S[o+0]=aw;
S[o+1]=ax;
S[o+2]=ay;
S[o+4]=az;
S[o+5]=ba;
S[o+6]=bb;
S[o+3]=bc;
S[o+8]=bd;
return true;
}
function draw5(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-5)*4)+.10000000149011612)|0;
const j=(h&1)!==0;
{
if(j||(h&2)!==0){
const k=C[15]>.019999999552965164?C[15]:.019999999552965164;
const m=C[16]>.019999999552965164?C[16]:.019999999552965164;
const n=C[17]>.019999999552965164?C[17]:.019999999552965164;
const p=j?.20000000298023224:.5;
c=f(g*f(f(1*(1-p)+n*p)/n));
b=f(e*f(f(1*(1-p)+m*p)/m));
a=f(d*f(f(1*(1-p)+k*p)/k));
}else{
c=g;
b=e;
a=d;
}
}
const q=C[26];
const u=f((S[o+3]>0?S[o+3]:0)-f(f(C[28]*f(floor(f(S[o+10]*q))+.5))/q));
const v=u>0?u:0;
const w=f(1+f(.3499999940395355*f(exp(f(-14*v)))));
const aa=f(L[0]*w);
const ab=f(L[1]*w);
const ac=f(L[2]*w);
const ad=f(L[3]*f(unit(f(u*30))*f(exp(f(f(-2*v)/(C[30]>.009999999776482582?C[30]:.009999999776482582))))));
const ae=f(atan2(-S[o+4],-S[o+6]));
const af=true&&u>0;
L[0]=aa;
L[1]=ab;
L[2]=ac;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=ad;
L[7]=ae;
return af;
}
function update6(S,o,R,i,C,t){
let p=0,u=0,v=0,w=0,aa=0,ae=0,af=0,ak=0,am=0;
const a=C[24];
const b=C[25];
const c=C[27];
const d=C[28];
const e=C[30];
const g=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const h=f(S[o+3]+g);
const j=h>0?h:0;
{
const k=unit(f(f(j+0)/d));
const m=f(b*(1-k)+c*k);
const n=f(6.2831854820251465*a);
p=f(cos(n));
const q=f(e*f(sin(f(3.141590118408203*k))));
u=f(sin(n));
v=f(f(m*p)-f(q*u));
w=f(.4699999988079071*abs(C[26]));
aa=f(f(m*u)+f(q*p));
}
{
const ab=unit(f(f(j+1)/d));
const ac=f(b*(1-ab)+c*ab);
const ad=f(e*f(sin(f(3.141590118408203*ab))));
ae=f(f(ac*p)-f(ad*u));
af=f(f(ac*u)+f(ad*p));
}
{
const ag=unit(f(f(j+.009999999776482582)/d));
const ah=f(b*(1-ag)+c*ag);
const aj=f(e*f(sin(f(3.141590118408203*ag))));
ak=f(f(ah*p)-f(aj*u));
am=f(f(ah*u)+f(aj*p));
}
const an=C[4];
const ap=C[5];
const aq=C[6];
const au=C[7];
const av=f(f(ap*aa-aq*w)+f(v*au));
const aw=f(f(aq*v-an*aa)+f(w*au));
const ax=f(f(an*w-ap*v)+f(aa*au));
const ay=f(C[8]*C[19]);
const az=f(6.2831854820251465*a);
const ba=false?f(f(ae-v)*2):true?-f(cos(az)):f(f(ak-v)*100);
const bb=false?f(f(w-w)*2):true?0:f(f(w-w)*100);
const bc=false?f(f(af-aa)*2):true?-f(sin(az)):f(f(am-aa)*100);
const bd=f(f(ap*bc-aq*bb)+f(ba*au));
const be=f(f(aq*ba-an*bc)+f(bb*au));
const bf=f(f(an*bb-ap*ba)+f(bc*au));
const bg=f(C[1]+f(f(v+f(f(ap*ax-aq*aw)*2))*ay));
const bh=f(C[2]+f(f(w+f(f(aq*av-an*ax)*2))*ay));
const bj=f(C[3]+f(f(aa+f(f(an*aw-ap*av)*2))*ay));
const bk=f(f(ba+f(f(ap*bf-aq*be)*2))*ay);
const bm=f(f(bb+f(f(aq*bd-an*bf)*2))*ay);
const bn=f(f(bc+f(f(an*be-ap*bd)*2))*ay);
const bp=f(S[o+8]+f(S[o+9]*g));
S[o+0]=bg;
S[o+1]=bh;
S[o+2]=bj;
S[o+4]=bk;
S[o+5]=bm;
S[o+6]=bn;
S[o+3]=h;
S[o+8]=bp;
return true;
}
function draw6(L,S,o,C,t){
let a=0,b=0,c=0;
const d=f(f(f(C[23]-6)*4)+.10000000149011612)|0;
const e=(d&1)!==0;
const g=L[4];
const h=L[5];
const j=L[6];
{
if(e||(d&2)!==0){
const k=C[15]>.019999999552965164?C[15]:.019999999552965164;
const m=C[16]>.019999999552965164?C[16]:.019999999552965164;
const n=C[17]>.019999999552965164?C[17]:.019999999552965164;
const p=e?.20000000298023224:.5;
c=f(j*f(f(1*(1-p)+n*p)/n));
b=f(h*f(f(1*(1-p)+m*p)/m));
a=f(g*f(f(1*(1-p)+k*p)/k));
}else{
c=j;
b=h;
a=g;
}
}
const q=S[o+3]>0?S[o+3]:0;
const u=C[26];
const v=L[7];
const w=unit(f(f(q-C[28])/(C[29]>.009999999776482582?C[29]:.009999999776482582)));
const aa=f(f(abs(u)*L[0])*f(1+f(.10000000149011612*w)));
const ab=-f(sin(v));
const ac=unit(w);
const ad=f(aa*f(2*f(.550000011920929+f(.44999998807907104*abs(ab)))));
const ae=f(L[3]*f(unit(f(q*12))*f(1-f(f(ac*ac)*f(3-f(2*ac))))));
const af=f(f(.3499999940395355*f(cos(v)))*ab);
const ag=true&&ab>=0===u>0;
L[0]=ad;
L[1]=aa;
L[2]=aa;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=ae;
L[7]=af;
return ag;
}
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn0,update1,draw1],2:[spawn0,update2,draw2],3:[spawn0,update3,draw3],4:[spawn0,update4,draw4],5:[spawn0,update5,draw5],6:[spawn0,update6,draw6]};
