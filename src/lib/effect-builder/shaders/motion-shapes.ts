// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-shapes.spv. Do not edit.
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
const clamp=(x,a,b)=>{const y=x>a?x:a;return y<b?y:b;};
const most=(x,y)=>x>y||y!==y?x:y;
const least=(x,y)=>x<y||y!==y?x:y;
function spawn0(S,o,R,i,C,t){
const a=R[i];
const b=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const c=f(f((b>>>22^b)>>>0)*2.3283064365386963e-10);
const d=C[30];
const e=d!==0?f(f((d<0?f(-1-d):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(c*0))+.5)/0):c)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(c*2309.429931640625))))*d)))+.019999999552965164)*100):0;
const g=f(S[o+7]+e);
const h=imul(a,747796405)+-1403630843|0;
S[o+3]=e;
S[o+7]=g;
S[o+10]=c;
R[i]=h;
return true;
}
function update0(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[20];
const g=C[26];
const h=C[27];
const j=C[30];
const k=S[o+10];
const m=e>.05000000074505806?e:.05000000074505806;
const n=false||true&&h>0?0:f(C[0]*f((false?f(most(floor(f(f(0*m)+.5)),1)/0):m)-1));
const p=f(S[o+3]+n);
const q=e>.05000000074505806?e:.05000000074505806;
const u=f(C[25]*C[19]);
const v=f(f(.5*f(10*C[8]))*(g>0?unit(f(most(f(f(p-(j!==0?f(f((j<0?f(-1-j):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(k*0))+.5)/0):k)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(k*2309.429931640625))))*j)))+.019999999552965164)*100):0))*(false||true&&h>0?false?f(most(floor(f(f(0*q)+.5)),1)/0):q:1)),0)/g)):1));
const w=f(f(b*v-c*u)+f(0*d));
const aa=f(f(c*0-a*v)+f(u*d));
const ab=f(f(a*u-b*0)+f(v*d));
const ac=f(f(b*0-c*0)+0);
const ad=f(f(c*0-a*0)+0);
const ae=f(f(a*0-b*0)+0);
const af=f(C[1]+f(0+f(f(b*ab-c*aa)*2)));
const ag=f(C[2]+f(u+f(f(c*w-a*ab)*2)));
const ah=f(C[3]+f(v+f(f(a*aa-b*w)*2)));
const aj=f(0+f(f(b*ae-c*ad)*2));
const ak=f(0+f(f(c*ac-a*ae)*2));
const am=f(0+f(f(a*ad-b*ac)*2));
const an=f(S[o+8]+f(S[o+9]*n));
S[o+0]=af;
S[o+1]=ag;
S[o+2]=ah;
S[o+4]=aj;
S[o+5]=ak;
S[o+6]=am;
S[o+3]=p;
S[o+8]=an;
return true;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0;
const e=L[4];
const g=L[5];
const h=L[6];
const j=f(f(f(C[23]-0)*8)+.10000000149011612)|0;
const k=(j&2)!==0;
const m=(j&1)!==0;
{
if(k||(j&4)!==0||m){
const n=C[15]>.019999999552965164?C[15]:.019999999552965164;
const p=C[16]>.019999999552965164?C[16]:.019999999552965164;
const q=C[17]>.019999999552965164?C[17]:.019999999552965164;
const u=k?.20000000298023224:.5;
c=f(h*(m?f(1/q):f(f(1*(1-u)+q*u)/q)));
b=f(g*(m?f(1/p):f(f(1*(1-u)+p*u)/p)));
a=f(e*(m?f(1/n):f(f(1*(1-u)+n*u)/n)));
}else{
c=h;
b=g;
a=e;
}
}
const v=L[3];
const w=S[o+10];
const aa=C[20];
const ab=C[27];
const ac=C[30];
const ad=ac!==0?f(f((ac<0?f(-1-ac):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(w*0))+.5)/0):w)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(w*2309.429931640625))))*ac)))+.019999999552965164)*100):0;
const ae=aa>.05000000074505806?aa:.05000000074505806;
const af=false||true&&ab>0?false?f(most(floor(f(f(0*ae)+.5)),1)/0):ae:1;
const ag=most(f(f(S[o+3]-ad)*af),0);
{
if(ab>0){
const ah=most(f(f(S[o+7]-ad)*af),.0010000000474974513);
const aj=aa>.05000000074505806?aa:.05000000074505806;
d=f(v*unit(f(least(ag,f(ah-ag))/most(f(ah-f(ab*(false?f(most(floor(f(f(0*aj)+.5)),1)/0):aj))),.009999999776482582))));
}else{
d=v;
}
}
const ak=C[8];
const am=C[19];
const an=C[26];
const ap=f(L[0]*f(am/most(f(ak*am),.00009999999747378752)));
const aq=f(f(10*ak)*(an>0?unit(f(ag/an)):1));
const au=f(6.2831854820251465*C[24]);
L[0]=ap;
L[2]=aq;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=d;
L[7]=au;
return true;
}
function update1(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[30];
const g=S[o+10];
const h=C[20]>.05000000074505806?C[20]:.05000000074505806;
const j=false?0:f(C[0]*f((false?f(most(floor(f(f(0*h)+.5)),1)/0):h)-1));
const k=f(S[o+3]+j);
const m=false?f(f(floor(f(g*0))+.5)/0):g;
const n=f(m*0);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const q=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const u=false?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(p*3.0999999046325684))));
const v=f(10*C[8]);
const w=f(6.2831854820251465*u);
const aa=f(f(C[26]*C[19])*f(q-.5));
const ab=f(f(cos(w))*aa);
const ac=f(f(sin(w))*aa);
const ad=f(f(.5*C[25])*f(.550000011920929+f(.8999999761581421*p)));
const ae=f(f(f(f(m-floor(m))*f(v+ad))-ad)+f(f(C[24]*f(.75+f(.5*u)))*most(f(f(k-(e!==0?f(f((e<0?f(-1-e):floor(f(q*e)))+.019999999552965164)*100):0))*1),0)));
const af=most(f(ae-ad),0);
const ag=least(f(ae+ad),v);
const ah=f(.5*f(af+ag));
const aj=f(f(b*ah-c*ac)+f(ab*d));
const ak=f(f(c*ab-a*ah)+f(ac*d));
const am=f(f(a*ac-b*ab)+f(ah*d));
const an=f(f(b*0-c*0)+0);
const ap=f(C[1]+f(ab+f(f(b*am-c*ak)*2)));
const aq=f(C[2]+f(ac+f(f(c*aj-a*am)*2)));
const au=f(C[3]+f(ah+f(f(a*ak-b*aj)*2)));
const av=most(f(ag-af),0);
const aw=f(0+f(f(c*an-a*f(f(a*0-b*0)+0))*2));
const ax=f(0+f(f(a*f(f(c*0-a*0)+0)-b*an)*2));
const ay=f(S[o+8]+f(S[o+9]*j));
const az=true&&ag>f(af-.0010000000474974513);
S[o+0]=ap;
S[o+1]=aq;
S[o+2]=au;
S[o+4]=av;
S[o+5]=aw;
S[o+6]=ax;
S[o+3]=k;
S[o+8]=ay;
S[o+9]=0;
return az;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-1)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=S[o+4];
const v=S[o+10];
const w=f((false?f(f(floor(f(v*0))+.5)/0):v)*0);
const aa=false?f(part(f(f(sin(f(f(f(w+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(v*127.62999725341797)));
const ab=false?f(part(f(f(sin(f(f(f(w+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(v*2309.429931640625)));
const ac=C[19];
const ad=C[30];
const ae=ad!==0?f(f((ad<0?f(-1-ad):floor(f(ab*ad)))+.019999999552965164)*100):0;
const af=f(.6000000238418579+f(.800000011920929*ab));
const ag=f(L[0]*f(f(ac/most(f(C[8]*ac),.00009999999747378752))*f(.6000000238418579+f(.800000011920929*aa))));
const ah=f(a*af);
const aj=f(b*af);
const ak=f(c*af);
const am=f(L[3]*f(f(sin(f(3.141590118408203*unit(f(most(f(f(S[o+3]-ae)*1),0)/most(f(f(S[o+7]-ae)*1),.0010000000474974513))))))*unit(f(u/most(f(.4000000059604645*C[25]),.009999999776482582)))));
const an=f(6.2831854820251465*(false?f(part(f(f(sin(f(f(f(w+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(v*41.16999816894531)+f(aa*3.0999999046325684))))));
L[0]=ag;
L[2]=u;
L[4]=ah;
L[5]=aj;
L[6]=ak;
L[3]=am;
L[7]=an;
return true;
}
function update2(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[30];
const g=S[o+10];
const h=C[20]>.05000000074505806?C[20]:.05000000074505806;
const j=false?0:f(C[0]*f((false?f(most(floor(f(f(0*h)+.5)),1)/0):h)-1));
const k=f(S[o+3]+j);
const m=false?f(f(floor(f(g*0))+.5)/0):g;
const n=f(m*0);
const p=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const q=most(f(f(k-(e!==0?f(f((e<0?f(-1-e):floor(f(p*e)))+.019999999552965164)*100):0))*1),0);
const u=f(10*C[8]);
const v=f(pow(m,C[27]));
const w=f(f(f(.5*f(C[24]*(1-v)+C[25]*v))*f(sqrt(false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797))))))*C[19]);
const aa=f(6.2831854820251465*p);
const ab=f(w*f(cos(aa)));
const ac=f(f(f(w*f(sin(aa)))-f(C[28]*q))-f(f(f(.5*(C[29]>0?C[29]:0))*q)*q));
const ad=least(f(f(v*u)+f(C[26]*q)),u);
const ae=f(f(b*ad-c*ac)+f(ab*d));
const af=f(f(c*ab-a*ad)+f(ac*d));
const ag=f(f(a*ac-b*ab)+f(ad*d));
const ah=f(f(b*0-c*0)+0);
const aj=f(f(c*0-a*0)+0);
const ak=f(f(a*0-b*0)+0);
const am=f(C[1]+f(ab+f(f(b*ag-c*af)*2)));
const an=f(C[2]+f(ac+f(f(c*ae-a*ag)*2)));
const ap=f(C[3]+f(ad+f(f(a*af-b*ae)*2)));
const aq=f(0+f(f(b*ak-c*aj)*2));
const au=f(0+f(f(c*ah-a*ak)*2));
const av=f(0+f(f(a*aj-b*ah)*2));
const aw=f(S[o+8]+f(S[o+9]*j));
S[o+0]=am;
S[o+1]=an;
S[o+2]=ap;
S[o+4]=aq;
S[o+5]=au;
S[o+6]=av;
S[o+3]=k;
S[o+8]=aw;
return true;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0;
const e=L[4];
const g=L[5];
const h=L[6];
const j=f(f(f(C[23]-2)*8)+.10000000149011612)|0;
const k=(j&2)!==0;
const m=(j&1)!==0;
{
if(k||(j&4)!==0||m){
const n=C[15]>.019999999552965164?C[15]:.019999999552965164;
const p=C[16]>.019999999552965164?C[16]:.019999999552965164;
const q=C[17]>.019999999552965164?C[17]:.019999999552965164;
const u=k?.20000000298023224:.5;
c=f(h*(m?f(1/q):f(f(1*(1-u)+q*u)/q)));
b=f(g*(m?f(1/p):f(f(1*(1-u)+p*u)/p)));
a=f(e*(m?f(1/n):f(f(1*(1-u)+n*u)/n)));
}else{
c=h;
b=g;
a=e;
}
}
const v=L[3];
const w=S[o+10];
const aa=f((false?f(f(floor(f(w*0))+.5)/0):w)*0);
const ab=false?f(part(f(f(sin(f(f(f(aa+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(w*127.62999725341797)));
{
if(C[29]===0){
const ac=false?f(part(f(f(sin(f(f(f(aa+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(w*2309.429931640625)));
const ad=C[30];
d=f(v*f(.25+f(.75*f(pow(f(.5+f(.5*f(sin(f(f(most(f(f(S[o+3]-(ad!==0?f(f((ad<0?f(-1-ad):floor(f(ac*ad)))+.019999999552965164)*100):0))*1),0)*f(7+f(9*ab)))+f(40*ac)))))),3)))));
}else{
d=v;
}
}
const ae=false?f(part(f(f(sin(f(f(f(aa+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(w*41.16999816894531)+f(ab*3.0999999046325684))));
const af=C[19];
const ag=f(f(af/most(f(C[8]*af),.00009999999747378752))*f(.44999998807907104+f(f(1.100000023841858*ae)*ae)));
const ah=f(L[0]*ag);
const aj=f(L[1]*ag);
const ak=f(L[2]*ag);
L[0]=ah;
L[1]=aj;
L[2]=ak;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=d;
return true;
}
function update3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,ae=0,ag=false,ak=0,am=0;
const h=C[26];
const j=C[27];
const k=C[28];
const m=C[30];
const n=S[o+10];
const p=C[20]>.05000000074505806?C[20]:.05000000074505806;
const q=false?0:f(C[0]*f((false?f(most(floor(f(f(0*p)+.5)),1)/0):p)-1));
const u=f(S[o+3]+q);
const v=false?f(f(floor(f(n*0))+.5)/0):n;
const w=f(v*0);
const aa=false?f(part(f(f(sin(f(f(f(w+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*127.62999725341797)));
const ab=false?f(part(f(f(sin(f(f(f(w+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*2309.429931640625)));
const ac=false?f(part(f(f(sin(f(f(f(w+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(n*41.16999816894531)+f(aa*3.0999999046325684))));
const ad=most(f(f(u-(m!==0?f(f((m<0?f(-1-m):floor(f(ab*m)))+.019999999552965164)*100):0))*1),0);
l0:{
ae=f(C[25]/h);
const af=f(ad-ae);
ag=af<0;
const ah=f(C[24]*f(sqrt(aa)));
const aj=f(6.2831854820251465*v);
ak=f(ah*f(cos(aj)));
am=f(ah*f(sin(aj)));
{
if(ag){
const an=f(-af*h);
c=f(ak+f(j*an));
b=f(am+f(f(.3499999940395355*j)*an));
a=f(.029999999329447746+f(1*an));
break l0;
}
}
const ap=f(k*f(.44999998807907104+f(.8999999761581421*ac)));
const aq=f(f(2*ap)/9.8100004196167);
const au=f(af-aq);
const av=f(ap*.3400000035762787);
const aw=f(f(2*av)/9.8100004196167);
const ax=f(least(af,aq)+f(.44999998807907104*clamp(au,0,f(aw+.10000000149011612))));
c=f(f(ak+f(f(f(f(-.800000011920929+f(1.100000023841858*f(ab-.5)))*ap)*.550000011920929)*ax))+0);
b=f(f(am+f(f(f(f(-.30000001192092896+f(1.5*f(f(part(f(ab*7.300000190734863)))-.5)))*ap)*.550000011920929)*ax))+0);
a=f(.029999999329447746+most(af<aq?f(f(ap*af)-f(f(4.90500020980835*af)*af)):af<f(aq+aw)?f(f(av*au)-f(f(4.90500020980835*au)*au)):0,0));
}
l2:{
const ay=f(f(ad+.004000000189989805)-ae);
{
if(ay<0){
const az=f(-ay*h);
g=f(ak+f(j*az));
e=f(am+f(f(.3499999940395355*j)*az));
d=f(.029999999329447746+f(1*az));
break l2;
}
}
const ba=f(k*f(.44999998807907104+f(.8999999761581421*ac)));
const bb=f(f(2*ba)/9.8100004196167);
const bc=f(ay-bb);
const bd=f(ba*.3400000035762787);
const be=f(f(2*bd)/9.8100004196167);
const bf=f(least(ay,bb)+f(.44999998807907104*clamp(bc,0,f(be+.10000000149011612))));
g=f(f(ak+f(f(f(f(-.800000011920929+f(1.100000023841858*f(ab-.5)))*ba)*.550000011920929)*bf))+0);
e=f(f(am+f(f(f(f(-.30000001192092896+f(1.5*f(f(part(f(ab*7.300000190734863)))-.5)))*ba)*.550000011920929)*bf))+0);
d=f(.029999999329447746+most(ay<bb?f(f(ba*ay)-f(f(4.90500020980835*ay)*ay)):ay<f(bb+be)?f(f(bd*bc)-f(f(4.90500020980835*bc)*bc)):0,0));
}
const bg=C[4];
const bh=C[5];
const bj=C[6];
const bk=C[7];
const bm=f(C[8]*C[19]);
const bn=f(c*bm);
const bp=f(a*bm);
const bq=f(b*bm);
const bu=f(f(bh*bq-bj*bp)+f(bn*bk));
const bv=f(f(bj*bn-bg*bq)+f(bp*bk));
const bw=f(f(bg*bp-bh*bn)+f(bq*bk));
const bx=ag?f(f(f(g-c)/.004000000189989805)*bm):0;
const bz=ag?f(f(f(d-a)/.004000000189989805)*bm):0;
const ca=ag?f(f(f(e-b)/.004000000189989805)*bm):0;
const cb=f(f(bh*ca-bj*bz)+f(bx*bk));
const cc=f(f(bj*bx-bg*ca)+f(bz*bk));
const cd=f(f(bg*bz-bh*bx)+f(ca*bk));
const ce=f(C[1]+f(bn+f(f(bh*bw-bj*bv)*2)));
const cf=f(C[2]+f(bp+f(f(bj*bu-bg*bw)*2)));
const cg=f(C[3]+f(bq+f(f(bg*bv-bh*bu)*2)));
const ch=f(bx+f(f(bh*cd-bj*cc)*2));
const cj=f(bz+f(f(bj*cb-bg*cd)*2));
const ck=f(ca+f(f(bg*cc-bh*cb)*2));
const cm=f(S[o+8]+f(S[o+9]*q));
S[o+0]=ce;
S[o+1]=cf;
S[o+2]=cg;
S[o+4]=ch;
S[o+5]=cj;
S[o+6]=ck;
S[o+3]=u;
S[o+8]=cm;
S[o+9]=0;
return true;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0;
const u=f(f(f(C[23]-3)*8)+.10000000149011612)|0;
const v=(u&2)!==0;
const w=(u&1)!==0;
const aa=L[4];
const ab=L[5];
const ac=L[6];
{
if(v||(u&4)!==0||w){
const ad=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ae=C[16]>.019999999552965164?C[16]:.019999999552965164;
const af=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ag=v?.20000000298023224:.5;
m=f(ac*(w?f(1/af):f(f(1*(1-ag)+af*ag)/af)));
n=f(ab*(w?f(1/ae):f(f(1*(1-ag)+ae*ag)/ae)));
p=f(aa*(w?f(1/ad):f(f(1*(1-ag)+ad*ag)/ad)));
}else{
m=ac;
n=ab;
p=aa;
}
}
const ah=S[o+10];
const aj=f((false?f(f(floor(f(ah*0))+.5)/0):ah)*0);
const ak=false?f(part(f(f(sin(f(f(f(aj+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ah*127.62999725341797)));
const am=false?f(part(f(f(sin(f(f(f(aj+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ah*2309.429931640625)));
const an=false?f(part(f(f(sin(f(f(f(aj+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ah*41.16999816894531)+f(ak*3.0999999046325684))));
const ap=C[30];
const aq=most(f(f(S[o+3]-(ap!==0?f(f((ap<0?f(-1-ap):floor(f(am*ap)))+.019999999552965164)*100):0))*1),0);
const au=f(aq-f(C[25]/C[26]));
const av=L[2];
const aw=L[3];
const ax=f(.550000011920929+f(f(.8999999761581421*an)*an));
const ay=f(L[0]*ax);
{
if(au<0){
l2:{
const az=S[o+4];
const ba=S[o+5];
const bb=S[o+6];
const bc=most(f(sqrt(az*az+ba*ba+bb*bb)),.00009999999747378752);
const bd=f(ba/bc);
const be=f(1-f(bd*bd));
const bf=L[7];
const bg=f(cos(bf));
const bh=f(bd*.9269999861717224);
const bj=f(bg*bg);
const bk=f(sin(bf));
const bm=f(f(f(.140625*bk)*bk)+bj);
const bn=f(f(f(bg*bh)+f(sqrt(most(f(f(f(bj*bh)*bh)-f(bm*f(f(bh*bh)-f(f(be*.375)*.375)))),0))))/bm);
{
if(be<.019999999552965164||bn<.00009999999747378752){
k=bf;
q=unit(bn);
break l2;
}
}
const bp=f(az/bc);
const bq=f(bb/bc);
const bu=f(-bk*bn);
const bv=f(bg*bn);
const bw=f(S[o+0]-C[1]);
const bx=f(S[o+1]-C[2]);
const bz=f(S[o+2]-C[3]);
const ca=f(f(bv-bh)/.375);
const cb=f(f(f(bu*bp)+f(ca*bq))/be);
const cc=f(f(f(bu*bq)-f(ca*bp))/be);
const cd=f(bw*-cc+bz*cb);
const ce=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bw*bw+bx*bx+bz*bz))))+f(cd*.9269999861717224))-f(bx*.375)),1);
const cf=f(f(ca*.9269999861717224)-f(bd*.375));
const cg=f(bu-f(f(f(bw*cb+bz*cc)/ce)*cf));
const ch=f(bv-f(f(f(f(cd*.375)+f(bx*.9269999861717224))/ce)*cf));
k=f(atan2(-cg,ch));
q=least(f(sqrt(cg*cg+ch*ch)),1);
}
j=k;
h=f(aw*f(unit(f(aq*12))*.75));
g=m;
e=n;
d=p;
c=av;
b=f(ay+f(f(L[1]-f(ay/ax))*q));
a=ay;
}else{
const cj=unit(f(f(au-f(C[29]*f(.5+f(.800000011920929*ak))))/.44999998807907104));
const ck=f(exp(f(-au*28)));
const cm=f(1+f(1.600000023841858*ck));
const cn=f(1+f(.5*ck));
const cp=f(1-f(.75*cj));
j=f(f(6.2831854820251465*ak)+f(f(f(am-.5)*30)*f(f(1-f(exp(f(-3*au))))/3)));
h=f(aw*f(1-cj));
g=f(m*cm);
e=f(n*cm);
d=f(p*cm);
c=f(f(av*cn)*cp);
b=f(f(ay*cn)*cp);
a=f(f(ay*cn)*cp);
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
function update4(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[27];
const g=C[30];
const h=S[o+10];
const j=C[20]>.05000000074505806?C[20]:.05000000074505806;
const k=false?0:f(C[0]*f((false?f(most(floor(f(f(0*j)+.5)),1)/0):j)-1));
const m=f(S[o+3]+k);
const n=false?f(f(floor(f(h*0))+.5)/0):h;
const p=f(n*0);
const q=false?f(part(f(f(sin(f(f(f(p+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*127.62999725341797)));
const u=false?f(part(f(f(sin(f(f(f(p+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*2309.429931640625)));
const v=most(f(f(m-(g!==0?f(f((g<0?f(-1-g):floor(f(u*g)))+.019999999552965164)*100):0))*1),0);
const w=f(C[8]*C[19]);
const aa=f(C[24]*f(sqrt(q)));
const ab=f(6.2831854820251465*n);
const ac=f(1-f(exp(f(-v/C[26]))));
const ad=f(f(C[25]*f(.550000011920929+f(.75*u)))*ac);
const ae=f(1+f(C[29]*ac));
const af=f(C[28]*ac);
const ag=f(f(ad*1.7000000476837158)-f(v*.550000011920929));
const ah=f(f(f(ad*1.100000023841858)-f(v*.3799999952316284))+2);
const aj=f(f(f(f(aa*f(cos(ab)))*ae)+f(f(f(e*ac)*ac)+f(af*f(f(sin(f(f(ag*2.0999999046325684)+f(.8999999761581421*n))))+f(.5*f(sin(f(f(ag*4.699999809265137)+f(5*q)))))))))*w);
const ak=f(f(f(f(f(g*0)+.05000000074505806)+ad)*1)*w);
const am=f(f(f(f(aa*f(sin(ab)))*ae)+f(f(f(f(.4000000059604645*e)*ac)*ac)+f(af*f(f(cos(f(f(ah*2.299999952316284)+f(.8999999761581421*q))))+f(.5*f(sin(f(f(ah*5.099999904632568)+f(4*n)))))))))*w);
const an=f(f(b*am-c*ak)+f(aj*d));
const ap=f(f(c*aj-a*am)+f(ak*d));
const aq=f(f(a*ak-b*aj)+f(am*d));
const au=f(f(b*0-c*0)+0);
const av=f(f(c*0-a*0)+0);
const aw=f(f(a*0-b*0)+0);
const ax=f(C[1]+f(aj+f(f(b*aq-c*ap)*2)));
const ay=f(C[2]+f(ak+f(f(c*an-a*aq)*2)));
const az=f(C[3]+f(am+f(f(a*ap-b*an)*2)));
const ba=f(0+f(f(b*aw-c*av)*2));
const bb=f(0+f(f(c*au-a*aw)*2));
const bc=f(0+f(f(a*av-b*au)*2));
const bd=f(S[o+8]+f(S[o+9]*k));
S[o+0]=ax;
S[o+1]=ay;
S[o+2]=az;
S[o+4]=ba;
S[o+5]=bb;
S[o+6]=bc;
S[o+3]=m;
S[o+8]=bd;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-4)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=S[o+10];
const v=false?f(f(floor(f(u*0))+.5)/0):u;
const w=f(v*0);
const aa=false?f(part(f(f(sin(f(f(f(w+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*127.62999725341797)));
const ab=C[30];
const ac=f(.699999988079071+f(.6000000238418579*(false?f(part(f(f(sin(f(f(f(w+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(u*41.16999816894531)+f(aa*3.0999999046325684)))))));
const ad=f(.75+f(.44999998807907104*aa));
const ae=f(L[0]*ac);
const af=f(L[1]*ac);
const ag=f(L[2]*ac);
const ah=f(a*ad);
const aj=f(b*ad);
const ak=f(c*ad);
const am=f(L[7]+f(f(f(v-.5)*most(f(f(S[o+3]-(ab!==0?f(f((ab<0?f(-1-ab):floor(f((false?f(part(f(f(sin(f(f(f(w+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*2309.429931640625))))*ab)))+.019999999552965164)*100):0))*1),0))*.699999988079071));
L[0]=ae;
L[1]=af;
L[2]=ag;
L[4]=ah;
L[5]=aj;
L[6]=ak;
L[7]=am;
return true;
}
function spawn5(S,o,R,i,C,t){
const a=R[i];
const b=C[30];
const c=false?36:true?C[24]:0;
const d=c>0;
const e=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const g=f(f((e>>>22^e)>>>0)*2.3283064365386963e-10);
const h=b!==0?f(f((b<0?f(-1-b):floor(f((d?f(part(f(f(sin(f(f(f(f((d?f(f(floor(f(g*c))+.5)/c):g)*c)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625))))*b)))+.019999999552965164)*100):0;
const j=f(S[o+7]+h);
const k=imul(a,747796405)+-1403630843|0;
S[o+3]=h;
S[o+7]=j;
S[o+10]=g;
R[i]=k;
return true;
}
function update5(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[19];
const g=C[30];
const h=false?36:true?C[24]:0;
const j=h>0;
const k=S[o+10];
const m=C[20]>.05000000074505806?C[20]:.05000000074505806;
const n=false?0:f(C[0]*f((false?f(most(floor(f(f(0*m)+.5)),1)/0):m)-1));
const p=f(S[o+3]+n);
const q=j?f(f(floor(f(k*h))+.5)/h):k;
const u=f(q*h);
const v=j?f(part(f(f(sin(f(f(f(u+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(k*127.62999725341797)));
const w=j?f(part(f(f(sin(f(f(f(u+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(k*2309.429931640625)));
const aa=j?f(part(f(f(sin(f(f(f(u+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(k*41.16999816894531)+f(v*3.0999999046325684))));
const ab=most(f(f(p-(g!==0?f(f((g<0?f(-1-g):floor(f(w*g)))+.019999999552965164)*100):0))*1),0);
const ac=f(10*C[8]);
const ad=f(.6200000047683716+f(.3400000035762787*v));
const ae=least(ab,ad);
const af=f(f(ae/.20000000298023224)*1.059999942779541);
const ag=f(q-af);
const ah=f(.20000000298023224+f(.05000000074505806*f(1-af)));
const aj=f(f(f(2*ah)*ah)*.3499999940395355);
const ak=f(exp(f(f(-ag*ag)/aj)));
const am=f(ae-.20000000298023224);
const an=unit(f(am/.05999999865889549));
const ap=f(f(.25*(1-unit(af))+.550000011920929*unit(af))*f(1-f(f(an*an)*f(3-f(2*an)))));
const aq=f(sin(f(af*5)));
const au=unit(f(q*6));
const av=f(f(au*au)*f(3-f(2*au)));
const aw=f(.05000000074505806*f(exp(f(-ae/.054999999701976776))));
const ax=f(ae*60);
const ay=f(f(q*26)-ax);
const az=f(f(f(f(f(f(.3499999940395355*ak)*ap)*aq)+f(f(.05000000074505806*f(cos(f(q*17))))*av))+f(aw*f(sin(ay))))*e);
const ba=f(.10000000149011612*f(exp(f(-9*(am>0?am:0)))));
const bb=f(ae*95);
const bc=ae<.20000000298023224?0:1;
const bd=unit(f(q*5));
const be=unit(f(f(1-q)*9));
const bf=most(f(ae-.5199999809265137),0);
const bg=f(f(f(5.395500183105469*bf)*bf)*.550000011920929);
const bh=f(f(f(f(f(f(ak*ap)+f(f(f(ba*f(sin(f(bb-f(q*14)))))*bc)*f(f(f(bd*bd)*f(3-f(2*bd)))*f(f(be*be)*f(3-f(2*be))))))+f(f(.05000000074505806*f(sin(f(q*23))))*av))+f(aw*f(cos(ay))))-f(bg*f(sin(f(3.141590118408203*q)))))*e);
const bj=f(q*ac);
const bk=f(aa-.5);
const bm=most(f(ab-ad),0);
const bn=f(az+f(f(f(f(f(f(w-.5)*.5)*2.5999999046325684)*bm)-0)*e));
const bp=f(bh+f(f(f(f(f(.6000000238418579*.5)*2.5999999046325684)*bm)-f(f(4.90500020980835*bm)*bm))*e));
const bq=f(bj+f(f(f(f(f(f(.6000000238418579*bk)*.5)*2.5999999046325684)*bm)-0)*e));
const bu=f(f(b*bq-c*bp)+f(bn*d));
const bv=f(f(c*bn-a*bq)+f(bp*d));
const bw=f(f(a*bp-b*bn)+f(bq*d));
const bx=f(q+.004000000189989805);
const bz=f(bx-af);
const ca=f(exp(f(f(-bz*bz)/aj)));
const cb=unit(f(bx*6));
const cc=f(f(cb*cb)*f(3-f(2*cb)));
const cd=f(f(bx*26)-ax);
const ce=unit(f(bx*5));
const cf=unit(f(f(1-bx)*9));
const cg=f(f(f(f(f(f(f(.3499999940395355*ca)*ap)*aq)+f(f(.05000000074505806*f(cos(f(bx*17))))*cc))+f(aw*f(sin(cd))))*e)-az);
const ch=f(f(f(f(f(f(f(ca*ap)+f(f(f(ba*f(sin(f(bb-f(bx*14)))))*bc)*f(f(f(ce*ce)*f(3-f(2*ce)))*f(f(cf*cf)*f(3-f(2*cf))))))+f(f(.05000000074505806*f(sin(f(bx*23))))*cc))+f(aw*f(cos(cd))))-f(bg*f(sin(f(3.141590118408203*bx)))))*e)-bh);
const cj=f(f(bx*ac)-bj);
const ck=sqrt(cg*cg+ch*ch+cj*cj);
const cm=f(cg/ck);
const cn=f(ch/ck);
const cp=f(cj/ck);
const cq=f(cn*0-cp*1);
const cu=f(cp*.05000000074505806-cm*0);
const cv=f(cm*1-cn*.05000000074505806);
const cw=sqrt(cq*cq+cu*cu+cv*cv);
const cx=f(cq/cw);
const cy=f(cu/cw);
const cz=f(cv/cw);
const da=f(6.2831854820251465*aa);
const db=f(cos(da));
const dc=f(sin(da));
const dd=f(3*bm);
const de=f(cm+f(f(v-.5)*dd));
const df=f(cn+f(f(w-.8999999761581421)*dd));
const dg=f(cp+f(bk*dd));
const dh=sqrt(de*de+df*df+dg*dg);
const dj=f(de/dh);
const dk=f(df/dh);
const dm=f(dg/dh);
const dn=f(f(f(cx*db)+f(f(cy*cp-cz*cn)*dc))+f(dj*.699999988079071));
const dp=f(f(f(cy*db)+f(f(cz*cm-cx*cp)*dc))+f(dk*.699999988079071));
const dq=f(f(f(cz*db)+f(f(cx*cn-cy*cm)*dc))+f(dm*.699999988079071));
const du=sqrt(dn*dn+dp*dp+dq*dq);
const dv=false?f(dn/du):dj;
const dw=false?f(dp/du):dk;
const dx=false?f(dq/du):dm;
const dy=f(f(b*dx-c*dw)+f(dv*d));
const dz=f(f(c*dv-a*dx)+f(dw*d));
const ea=f(f(a*dw-b*dv)+f(dx*d));
const eb=f(C[1]+f(bn+f(f(b*bw-c*bv)*2)));
const ec=f(C[2]+f(bp+f(f(c*bu-a*bw)*2)));
const ed=f(C[3]+f(bq+f(f(a*bv-b*bu)*2)));
const ee=f(dv+f(f(b*ea-c*dz)*2));
const ef=f(dw+f(f(c*dy-a*ea)*2));
const eg=f(dx+f(f(a*dz-b*dy)*2));
const eh=f(S[o+8]+f(S[o+9]*n));
S[o+0]=eb;
S[o+1]=ec;
S[o+2]=ed;
S[o+4]=ee;
S[o+5]=ef;
S[o+6]=eg;
S[o+3]=p;
S[o+8]=eh;
return true;
}
function draw5(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-5)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
}else{
c=d;
b=e;
a=g;
}
}
const u=C[8];
const v=C[19];
const w=C[24];
const aa=C[30];
const ab=false?36:true?w:0;
const ac=ab>0;
const ad=S[o+10];
const ae=ac?f(f(floor(f(ad*ab))+.5)/ab):ad;
const af=f(ae*ab);
const ag=ac?f(part(f(f(sin(f(f(f(af+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ad*127.62999725341797)));
const ah=ac?f(part(f(f(sin(f(f(f(af+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ad*2309.429931640625)));
const aj=ac?f(part(f(f(sin(f(f(f(af+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ad*41.16999816894531)+f(ag*3.0999999046325684))));
const ak=most(f(f(S[o+3]-(aa!==0?f(f((aa<0?f(-1-aa):floor(f(ah*aa)))+.019999999552965164)*100):0))*1),0);
const am=f(ak-f(.6200000047683716+f(.3400000035762787*ag)));
const an=unit(f(f(am+.07000000029802322)/.12999999523162842));
const ap=am>0?am:0;
const aq=f(c*.30000001192092896+b*.6000000238418579+a*.10000000149011612);
const au=unit(f(f(f(ak-.5199999809265137)+.11999999731779099)/.44999998807907104));
const av=f(f(au*au)*f(3-f(2*au)));
const aw=unit(f(ap/.41999998688697815));
const ax=unit(f(ap/.23999999463558197));
const ay=f(L[0]*f(f(f(v/most(f(u*v),.00009999999747378752))*f(1*(1-ae)+.3799999952316284*ae))*f(1*(1-f(f(an*an)*f(3-f(2*an))))+f(.25999999046325684+f(.1599999964237213*aj))*f(f(an*an)*f(3-f(2*an))))));
const az=f(f(f(f(10*u)/w)*f(1.5+f(1.2999999523162842*f(exp(f(-ak/.05000000074505806))))))*f(1*(1-unit(f(ap*4)))+.75*unit(f(ap*4))));
const ba=f(c*(1-av)+f(1.149999976158142*aq)*av);
const bb=f(b*(1-av)+f(.9200000166893005*aq)*av);
const bc=f(a*(1-av)+f(.6200000047683716*aq)*av);
const bd=f(f(L[3]*f(1-f(f(aw*aw)*f(3-f(2*aw)))))*f(1-f(f(ax*ax)*f(3-f(2*ax)))));
const be=f(f(6.2831854820251465*f(f(part(f(ad*w)))+aj))+f(f(ap*7)*f(ah-.5)));
const bf=true&&f(f(1-f(pow(f(1-unit(f(ak/.08500000089406967))),1.600000023841858)))-ae)>0;
L[0]=ay;
L[2]=az;
L[4]=ba;
L[5]=bb;
L[6]=bc;
L[3]=bd;
L[7]=be;
return bf;
}
function update6(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[19];
const g=C[24];
const h=C[30];
const j=S[o+10];
const k=C[20]>.05000000074505806?C[20]:.05000000074505806;
const m=false?0:f(C[0]*f((false?f(most(floor(f(f(0*k)+.5)),1)/0):k)-1));
const n=f(S[o+3]+m);
const p=false?f(f(floor(f(j*0))+.5)/0):j;
const q=f(p*0);
const u=false?f(part(f(f(sin(f(f(f(q+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*127.62999725341797)));
const v=false?f(part(f(f(sin(f(f(f(q+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*2309.429931640625)));
const w=false?f(part(f(f(sin(f(f(f(q+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(j*41.16999816894531)+f(u*3.0999999046325684))));
const aa=most(f(f(n-(h!==0?f(f((h<0?f(-1-h):floor(f(v*h)))+.019999999552965164)*100):0))*1),0);
const ab=f(10*C[8]);
const ac=f(.6200000047683716+f(.3400000035762787*u));
const ad=least(aa,ac);
const ae=f(f(ad/.20000000298023224)*1.059999942779541);
const af=f(p-ae);
const ag=f(.20000000298023224+f(.05000000074505806*f(1-ae)));
const ah=f(f(f(2*ag)*ag)*.3499999940395355);
const aj=f(exp(f(f(-af*af)/ah)));
const ak=f(ad-.20000000298023224);
const am=unit(f(ak/.05999999865889549));
const an=f(f(.25*(1-unit(ae))+.550000011920929*unit(ae))*f(1-f(f(am*am)*f(3-f(2*am)))));
const ap=f(sin(f(ae*5)));
const aq=unit(f(p*6));
const au=f(f(aq*aq)*f(3-f(2*aq)));
const av=f(.05000000074505806*f(exp(f(-ad/.054999999701976776))));
const aw=f(ad*60);
const ax=f(f(p*26)-aw);
const ay=f(f(f(f(f(f(.3499999940395355*aj)*an)*ap)+f(f(.05000000074505806*f(cos(f(p*17))))*au))+f(av*f(sin(ax))))*e);
const az=f(.10000000149011612*f(exp(f(-9*(ak>0?ak:0)))));
const ba=f(ad*95);
const bb=ad<.20000000298023224?0:1;
const bc=unit(f(p*5));
const bd=unit(f(f(1-p)*9));
const be=most(f(ad-.5199999809265137),0);
const bf=f(f(f(5.395500183105469*be)*be)*.550000011920929);
const bg=f(f(f(f(f(f(aj*an)+f(f(f(az*f(sin(f(ba-f(p*14)))))*bb)*f(f(f(bc*bc)*f(3-f(2*bc)))*f(f(bd*bd)*f(3-f(2*bd))))))+f(f(.05000000074505806*f(sin(f(p*23))))*au))+f(av*f(cos(ax))))-f(bf*f(sin(f(3.141590118408203*p)))))*e);
const bh=f(p*ab);
const bj=f(p+.004000000189989805);
const bk=f(bj-ae);
const bm=f(exp(f(f(-bk*bk)/ah)));
const bn=unit(f(bj*6));
const bp=f(f(bn*bn)*f(3-f(2*bn)));
const bq=f(f(bj*26)-aw);
const bu=unit(f(bj*5));
const bv=unit(f(f(1-bj)*9));
const bw=f(f(f(f(f(f(f(.3499999940395355*bm)*an)*ap)+f(f(.05000000074505806*f(cos(f(bj*17))))*bp))+f(av*f(sin(bq))))*e)-ay);
const bx=f(f(f(f(f(f(f(bm*an)+f(f(f(az*f(sin(f(ba-f(bj*14)))))*bb)*f(f(f(bu*bu)*f(3-f(2*bu)))*f(f(bv*bv)*f(3-f(2*bv))))))+f(f(.05000000074505806*f(sin(f(bj*23))))*bp))+f(av*f(cos(bq))))-f(bf*f(sin(f(3.141590118408203*bj)))))*e)-bg);
const bz=f(f(bj*ab)-bh);
const ca=sqrt(bw*bw+bx*bx+bz*bz);
const cb=f(bw/ca);
const cc=f(bx/ca);
const cd=f(bz/ca);
const ce=f(cc*0-cd*1);
const cf=f(cd*.05000000074505806-cb*0);
const cg=f(cb*1-cc*.05000000074505806);
const ch=sqrt(ce*ce+cf*cf+cg*cg);
const cj=f(ce/ch);
const ck=f(cf/ch);
const cm=f(cg/ch);
const cn=f(6.2831854820251465*w);
const cp=f(cos(cn));
const cq=f(sin(cn));
const cu=f(f(cj*cp)+f(f(ck*cd-cm*cc)*cq));
const cv=f(f(ck*cp)+f(f(cm*cb-cj*cd)*cq));
const cw=f(f(cm*cp)+f(f(cj*cc-ck*cb)*cq));
const cx=most(f(aa-ac),0);
const cy=f(f(ay+f(f(cu*g)*e))+f(f(f(f(f(f(v-.5)*.5)*2.5999999046325684)*cx)-0)*e));
const cz=f(f(bg+f(f(cv*g)*e))+f(f(f(f(f(.6000000238418579*.5)*2.5999999046325684)*cx)-f(f(4.90500020980835*cx)*cx))*e));
const da=f(f(bh+f(f(cw*g)*e))+f(f(f(f(f(f(.6000000238418579*f(w-.5))*.5)*2.5999999046325684)*cx)-0)*e));
const db=f(f(b*da-c*cz)+f(cy*d));
const dc=f(f(c*cy-a*da)+f(cz*d));
const dd=f(f(a*cz-b*cy)+f(da*d));
const de=f(cu+f(cb*.699999988079071));
const df=f(cv+f(cc*.699999988079071));
const dg=f(cw+f(cd*.699999988079071));
const dh=sqrt(de*de+df*df+dg*dg);
const dj=true?f(de/dh):cb;
const dk=true?f(df/dh):cc;
const dm=true?f(dg/dh):cd;
const dn=f(f(b*dm-c*dk)+f(dj*d));
const dp=f(f(c*dj-a*dm)+f(dk*d));
const dq=f(f(a*dk-b*dj)+f(dm*d));
const du=f(C[1]+f(cy+f(f(b*dd-c*dc)*2)));
const dv=f(C[2]+f(cz+f(f(c*db-a*dd)*2)));
const dw=f(C[3]+f(da+f(f(a*dc-b*db)*2)));
const dx=f(dj+f(f(b*dq-c*dp)*2));
const dy=f(dk+f(f(c*dn-a*dq)*2));
const dz=f(dm+f(f(a*dp-b*dn)*2));
const ea=f(S[o+8]+f(S[o+9]*m));
S[o+0]=du;
S[o+1]=dv;
S[o+2]=dw;
S[o+4]=dx;
S[o+5]=dy;
S[o+6]=dz;
S[o+3]=n;
S[o+8]=ea;
return true;
}
function draw6(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0;
const g=L[4];
const h=L[5];
const j=L[6];
const k=f(f(f(C[23]-6)*8)+.10000000149011612)|0;
const m=(k&2)!==0;
const n=(k&1)!==0;
{
if(m||(k&4)!==0||n){
const p=C[15]>.019999999552965164?C[15]:.019999999552965164;
const q=C[16]>.019999999552965164?C[16]:.019999999552965164;
const u=C[17]>.019999999552965164?C[17]:.019999999552965164;
const v=m?.20000000298023224:.5;
d=f(j*(n?f(1/u):f(f(1*(1-v)+u*v)/u)));
c=f(h*(n?f(1/q):f(f(1*(1-v)+q*v)/q)));
b=f(g*(n?f(1/p):f(f(1*(1-v)+p*v)/p)));
}else{
d=j;
c=h;
b=g;
}
}
l1:{
const w=L[7];
const aa=S[o+4];
const ab=S[o+5];
const ac=S[o+6];
const ad=most(f(sqrt(aa*aa+ab*ab+ac*ac)),.00009999999747378752);
const ae=f(ab/ad);
const af=f(1-f(ae*ae));
const ag=f(cos(w));
const ah=f(ae*.9900000095367432);
const aj=f(ag*ag);
const ak=f(sin(w));
const am=f(f(f(.019321000203490257*ak)*ak)+aj);
const an=f(f(f(ag*ah)+f(sqrt(most(f(f(f(aj*ah)*ah)-f(am*f(f(ah*ah)-f(f(af*.13899999856948853)*.13899999856948853)))),0))))/am);
{
if(af<.019999999552965164||an<.00009999999747378752){
e=w;
a=unit(an);
break l1;
}
}
const ap=f(aa/ad);
const aq=f(ac/ad);
const au=f(-ak*an);
const av=f(ag*an);
const aw=f(S[o+0]-C[1]);
const ax=f(S[o+1]-C[2]);
const ay=f(S[o+2]-C[3]);
const az=f(f(av-ah)/.13899999856948853);
const ba=f(f(f(au*ap)+f(az*aq))/af);
const bb=f(f(f(au*aq)-f(az*ap))/af);
const bc=f(aw*-bb+ay*ba);
const bd=most(f(f(f(6+f(1.2000000476837158*f(sqrt(aw*aw+ax*ax+ay*ay))))+f(bc*.9900000095367432))-f(ax*.13899999856948853)),1);
const be=f(f(az*.9900000095367432)-f(ae*.13899999856948853));
const bf=f(au-f(f(f(aw*ba+ay*bb)/bd)*be));
const bg=f(av-f(f(f(f(bc*.13899999856948853)+f(ax*.9900000095367432))/bd)*be));
e=f(atan2(-bf,bg));
a=least(f(sqrt(bf*bf+bg*bg)),1);
}
const bh=S[o+10];
const bj=false?f(f(floor(f(bh*0))+.5)/0):bh;
const bk=f(bj*0);
const bm=C[19];
const bn=C[30];
const bp=most(f(f(S[o+3]-(bn!==0?f(f((bn<0?f(-1-bn):floor(f((false?f(part(f(f(sin(f(f(f(bk+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bh*2309.429931640625))))*bn)))+.019999999552965164)*100):0))*1),0);
const bq=f(L[0]*f(f(bm/most(f(C[8]*bm),.00009999999747378752))*f(1*(1-bj)+.6000000238418579*bj)));
const bu=f(f(1-f(pow(f(1-unit(f(bp/.08500000089406967))),1.600000023841858)))-bj);
const bv=unit(f(f(bu*14)+.20000000298023224));
const bw=unit(f(most(f(bp-f(.6200000047683716+f(.3400000035762787*(false?f(part(f(f(sin(f(f(f(bk+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bh*127.62999725341797))))))),0)/.41999998688697815));
const bx=f(f(bq*f(1+f(1.600000023841858*a)))*f(f(bv*bv)*f(3-f(2*bv))));
const bz=f(L[3]*f(1-f(f(bw*bw)*f(3-f(2*bw)))));
const ca=true&&bu>0;
L[0]=bq;
L[1]=bx;
L[4]=b;
L[5]=c;
L[6]=d;
L[3]=bz;
L[7]=e;
return ca;
}
function update7(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[19];
const g=C[24];
const h=C[30];
const j=S[o+10];
const k=C[20]>.05000000074505806?C[20]:.05000000074505806;
const m=false?0:f(C[0]*f((false?f(most(floor(f(f(0*k)+.5)),1)/0):k)-1));
const n=f(S[o+3]+m);
const p=false?f(f(floor(f(j*0))+.5)/0):j;
const q=f(p*0);
const u=false?f(part(f(f(sin(f(f(f(q+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*127.62999725341797)));
const v=false?f(part(f(f(sin(f(f(f(q+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*2309.429931640625)));
const w=false?f(part(f(f(sin(f(f(f(q+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(j*41.16999816894531)+f(u*3.0999999046325684))));
const aa=most(f(f(n-(h!==0?f(f((h<0?f(-1-h):floor(f(v*h)))+.019999999552965164)*100):0))*1),0);
const ab=f(10*C[8]);
const ac=f(.6200000047683716+f(.3400000035762787*u));
const ad=least(aa,ac);
const ae=f(f(ad/.20000000298023224)*1.059999942779541);
const af=f(p-ae);
const ag=f(.20000000298023224+f(.05000000074505806*f(1-ae)));
const ah=f(f(f(2*ag)*ag)*.3499999940395355);
const aj=f(exp(f(f(-af*af)/ah)));
const ak=f(ad-.20000000298023224);
const am=unit(f(ak/.05999999865889549));
const an=f(f(.25*(1-unit(ae))+.550000011920929*unit(ae))*f(1-f(f(am*am)*f(3-f(2*am)))));
const ap=f(sin(f(ae*5)));
const aq=unit(f(p*6));
const au=f(f(aq*aq)*f(3-f(2*aq)));
const av=f(.05000000074505806*f(exp(f(-ad/.054999999701976776))));
const aw=f(ad*60);
const ax=f(f(p*26)-aw);
const ay=f(f(f(f(f(f(.3499999940395355*aj)*an)*ap)+f(f(.05000000074505806*f(cos(f(p*17))))*au))+f(av*f(sin(ax))))*e);
const az=f(.10000000149011612*f(exp(f(-9*(ak>0?ak:0)))));
const ba=f(ad*95);
const bb=ad<.20000000298023224?0:1;
const bc=unit(f(p*5));
const bd=unit(f(f(1-p)*9));
const be=most(f(ad-.5199999809265137),0);
const bf=f(f(f(5.395500183105469*be)*be)*.550000011920929);
const bg=f(f(f(f(f(f(aj*an)+f(f(f(az*f(sin(f(ba-f(p*14)))))*bb)*f(f(f(bc*bc)*f(3-f(2*bc)))*f(f(bd*bd)*f(3-f(2*bd))))))+f(f(.05000000074505806*f(sin(f(p*23))))*au))+f(av*f(cos(ax))))-f(bf*f(sin(f(3.141590118408203*p)))))*e);
const bh=f(p*ab);
const bj=f(p+.004000000189989805);
const bk=f(bj-ae);
const bm=f(exp(f(f(-bk*bk)/ah)));
const bn=unit(f(bj*6));
const bp=f(f(bn*bn)*f(3-f(2*bn)));
const bq=f(f(bj*26)-aw);
const bu=unit(f(bj*5));
const bv=unit(f(f(1-bj)*9));
const bw=f(f(f(f(f(f(f(.3499999940395355*bm)*an)*ap)+f(f(.05000000074505806*f(cos(f(bj*17))))*bp))+f(av*f(sin(bq))))*e)-ay);
const bx=f(f(f(f(f(f(f(bm*an)+f(f(f(az*f(sin(f(ba-f(bj*14)))))*bb)*f(f(f(bu*bu)*f(3-f(2*bu)))*f(f(bv*bv)*f(3-f(2*bv))))))+f(f(.05000000074505806*f(sin(f(bj*23))))*bp))+f(av*f(cos(bq))))-f(bf*f(sin(f(3.141590118408203*bj)))))*e)-bg);
const bz=f(f(bj*ab)-bh);
const ca=sqrt(bw*bw+bx*bx+bz*bz);
const cb=f(bw/ca);
const cc=f(bx/ca);
const cd=f(bz/ca);
const ce=f(cc*0-cd*1);
const cf=f(cd*.05000000074505806-cb*0);
const cg=f(cb*1-cc*.05000000074505806);
const ch=sqrt(ce*ce+cf*cf+cg*cg);
const cj=f(ce/ch);
const ck=f(cf/ch);
const cm=f(cg/ch);
const cn=f(6.2831854820251465*w);
const cp=f(cos(cn));
const cq=f(sin(cn));
const cu=f(f(cj*cp)+f(f(ck*cd-cm*cc)*cq));
const cv=f(f(ck*cp)+f(f(cm*cb-cj*cd)*cq));
const cw=f(f(cm*cp)+f(f(cj*cc-ck*cb)*cq));
const cx=most(f(aa-ac),0);
const cy=f(f(ay+f(f(cu*g)*e))+f(f(f(f(f(f(v-.5)*.5)*2.5999999046325684)*cx)-0)*e));
const cz=f(f(bg+f(f(cv*g)*e))+f(f(f(f(f(.6000000238418579*.5)*2.5999999046325684)*cx)-f(f(4.90500020980835*cx)*cx))*e));
const da=f(f(bh+f(f(cw*g)*e))+f(f(f(f(f(f(.6000000238418579*f(w-.5))*.5)*2.5999999046325684)*cx)-0)*e));
const db=f(f(b*da-c*cz)+f(cy*d));
const dc=f(f(c*cy-a*da)+f(cz*d));
const dd=f(f(a*cz-b*cy)+f(da*d));
const de=f(cu+f(cb*.699999988079071));
const df=f(cv+f(cc*.699999988079071));
const dg=f(cw+f(cd*.699999988079071));
const dh=sqrt(de*de+df*df+dg*dg);
const dj=false?f(de/dh):cb;
const dk=false?f(df/dh):cc;
const dm=false?f(dg/dh):cd;
const dn=f(f(b*dm-c*dk)+f(dj*d));
const dp=f(f(c*dj-a*dm)+f(dk*d));
const dq=f(f(a*dk-b*dj)+f(dm*d));
const du=f(C[1]+f(cy+f(f(b*dd-c*dc)*2)));
const dv=f(C[2]+f(cz+f(f(c*db-a*dd)*2)));
const dw=f(C[3]+f(da+f(f(a*dc-b*db)*2)));
const dx=f(dj+f(f(b*dq-c*dp)*2));
const dy=f(dk+f(f(c*dn-a*dq)*2));
const dz=f(dm+f(f(a*dp-b*dn)*2));
const ea=f(S[o+8]+f(S[o+9]*m));
S[o+0]=du;
S[o+1]=dv;
S[o+2]=dw;
S[o+4]=dx;
S[o+5]=dy;
S[o+6]=dz;
S[o+3]=n;
S[o+8]=ea;
return true;
}
function draw7(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-7)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
}else{
c=d;
b=e;
a=g;
}
}
const u=S[o+10];
const v=false?f(f(floor(f(u*0))+.5)/0):u;
const w=f(v*0);
const aa=false?f(part(f(f(sin(f(f(f(w+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*127.62999725341797)));
const ab=false?f(part(f(f(sin(f(f(f(w+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*2309.429931640625)));
const ac=C[19];
const ad=C[30];
const ae=most(f(f(S[o+3]-(ad!==0?f(f((ad<0?f(-1-ad):floor(f(ab*ad)))+.019999999552965164)*100):0))*1),0);
const af=unit(f(f(f(ae-.05000000074505806)-f(.25*ab))/.1599999964237213));
const ag=f(f(f(ac/most(f(C[8]*ac),.00009999999747378752))*f(.6000000238418579+f(.800000011920929*aa)))*f(f(af*af)*f(3-f(2*af))));
const ah=f(c*.30000001192092896+b*.6000000238418579+a*.10000000149011612);
const aj=unit(f(f(f(ae-.5199999809265137)+.11999999731779099)/.44999998807907104));
const ak=f(f(f(aj*aj)*f(3-f(2*aj)))*.800000011920929);
const am=most(f(ae-f(.6200000047683716+f(.3400000035762787*aa))),0);
const an=unit(f(am/.41999998688697815));
const ap=f(L[0]*ag);
const aq=f(L[1]*ag);
const au=f(L[2]*ag);
const av=f(c*(1-ak)+f(1.25*ah)*ak);
const aw=f(b*(1-ak)+f(.8500000238418579*ah)*ak);
const ax=f(a*(1-ak)+f(.4000000059604645*ah)*ak);
const ay=f(L[3]*f(1-f(f(an*an)*f(3-f(2*an)))));
const az=f(L[7]+f(f(am*6)*f(ab-.5)));
const ba=true&&f(f(1-f(pow(f(1-unit(f(ae/.08500000089406967))),1.600000023841858)))-v)>0;
L[0]=ap;
L[1]=aq;
L[2]=au;
L[4]=av;
L[5]=aw;
L[6]=ax;
L[3]=ay;
L[7]=az;
return ba;
}
function update8(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[25];
const g=C[29];
const h=C[30];
const j=S[o+10];
const k=C[20]>.05000000074505806?C[20]:.05000000074505806;
const m=false?0:f(C[0]*f((false?f(most(floor(f(f(0*k)+.5)),1)/0):k)-1));
const n=f(S[o+3]+m);
const p=h!==0?f(f((h<0?f(-1-h):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(j*0))+.5)/0):j)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*2309.429931640625))))*h)))+.019999999552965164)*100):0;
const q=most(f(f(n-p)*1),0);
const u=f(C[8]*C[19]);
const v=u>.0010000000474974513?u:.0010000000474974513;
const w=f(q-C[24]);
const aa=unit(f(f(f(q-most(f(f(S[o+7]-p)*1),.0010000000474974513))+C[27])/.44999998807907104));
const ab=f(0*u);
const ac=f(f(f((e>0&&e<.25?f(e/v):e)+f(f(.029999999329447746*f(exp(f(-8*(w>0?w:0)))))*f(sin(f(w*40)))))-f(f(C[28]*aa)*aa))*u);
const ad=f(-(g>0&&g<.25?f(g/v):g)*u);
const ae=f(f(b*ad-c*ac)+f(ab*d));
const af=f(f(c*ab-a*ad)+f(ac*d));
const ag=f(f(a*ac-b*ab)+f(ad*d));
const ah=f(f(b*0-c*0)+0);
const aj=f(f(c*0-a*0)+0);
const ak=f(f(a*0-b*0)+0);
const am=f(C[1]+f(ab+f(f(b*ag-c*af)*2)));
const an=f(C[2]+f(ac+f(f(c*ae-a*ag)*2)));
const ap=f(C[3]+f(ad+f(f(a*af-b*ae)*2)));
const aq=f(0+f(f(b*ak-c*aj)*2));
const au=f(0+f(f(c*ah-a*ak)*2));
const av=f(0+f(f(a*aj-b*ah)*2));
const aw=f(S[o+8]+f(S[o+9]*m));
S[o+0]=am;
S[o+1]=an;
S[o+2]=ap;
S[o+4]=aq;
S[o+5]=au;
S[o+6]=av;
S[o+3]=n;
S[o+8]=aw;
return true;
}
function draw8(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-8)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=S[o+10];
const v=C[30];
const w=v!==0?f(f((v<0?f(-1-v):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(u*0))+.5)/0):u)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*2309.429931640625))))*v)))+.019999999552965164)*100):0;
const aa=most(f(f(S[o+3]-w)*1),0);
const ab=f(aa-C[24]);
const ac=unit(f(ab/.10000000149011612));
const ad=f(f(ac*ac)*f(3-f(2*ac)));
const ae=unit(f(f(f(aa-most(f(f(S[o+7]-w)*1),.0010000000474974513))+C[27])/.44999998807907104));
const af=f(f(.8999999761581421+f(.10000000149011612*ad))*f(1-f(.05000000074505806*ae)));
const ag=f(1+f(2*f(exp(f(-(ab>0?ab:0)*9)))));
const ah=f(1-ae);
const aj=f(L[0]*af);
const ak=f(L[1]*af);
const am=f(L[2]*af);
const an=f(a*ag);
const ap=f(b*ag);
const aq=f(c*ag);
const au=f(L[3]*f(f(ad*ah)*ah));
const av=f(6.2831854820251465*C[26]);
L[0]=aj;
L[1]=ak;
L[2]=am;
L[4]=an;
L[5]=ap;
L[6]=aq;
L[3]=au;
L[7]=av;
return true;
}
function update9(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[26];
const h=C[30];
const j=S[o+10];
const k=C[20]>.05000000074505806?C[20]:.05000000074505806;
const m=false?0:f(C[0]*f((false?f(most(floor(f(f(0*k)+.5)),1)/0):k)-1));
const n=f(S[o+3]+m);
const p=false?f(f(floor(f(j*0))+.5)/0):j;
const q=f(p*0);
const u=false?f(part(f(f(sin(f(f(f(q+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*127.62999725341797)));
const v=false?f(part(f(f(sin(f(f(f(q+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*2309.429931640625)));
const w=h!==0?f(f((h<0?f(-1-h):floor(f(v*h)))+.019999999552965164)*100):0;
const aa=most(f(f(n-w)*1),0);
const ab=f(C[8]*C[19]);
const ac=f(6.2831854820251465*p);
const ad=f(e*f(cos(ac)));
const ae=f(C[25]*f(1+f(C[28]*f(u-.5))));
const af=f(e*f(sin(ac)));
const ag=unit(f(f(f(aa-most(f(f(S[o+7]-w)*1),.0010000000474974513))+.550000011920929)/.5));
const ah=f(ae*f(1-f(.6000000238418579*f(f(ag*ag)*f(3-f(2*ag))))));
const aj=f(ac+f(f(v-.5)*.5));
const ak=f(1-f(.18000000715255737*(false?f(part(f(f(sin(f(f(f(q+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(j*41.16999816894531)+f(u*3.0999999046325684)))))));
const am=unit(f(f(f(aa-C[27])-f(.07999999821186066*u))/.14000000059604645));
const an=f(f(am*am)*f(3-f(2*am)));
const ap=f(ad*(1-an)+f(f(g*f(cos(aj)))*ak)*an);
const aq=f(ae*(1-an)+f((true?f(.029999999329447746/(ab>.0010000000474974513?ab:.0010000000474974513)):.029999999329447746)*1)*an);
const au=f(af*(1-an)+f(f(g*f(sin(aj)))*ak)*an);
const av=f(f(f(ad+ap)*.5)*ab);
const aw=f(f(f(ah+aq)*.5)*ab);
const ax=f(f(f(af+au)*.5)*ab);
const ay=f(f(b*ax-c*aw)+f(av*d));
const az=f(f(c*av-a*ax)+f(aw*d));
const ba=f(f(a*aw-b*av)+f(ax*d));
const bb=f(f(ap-ad)*ab);
const bc=f(f(aq-ah)*ab);
const bd=f(f(au-af)*ab);
const be=f(f(b*bd-c*bc)+f(bb*d));
const bf=f(f(c*bb-a*bd)+f(bc*d));
const bg=f(f(a*bc-b*bb)+f(bd*d));
const bh=f(C[1]+f(av+f(f(b*ba-c*az)*2)));
const bj=f(C[2]+f(aw+f(f(c*ay-a*ba)*2)));
const bk=f(C[3]+f(ax+f(f(a*az-b*ay)*2)));
const bm=f(bb+f(f(b*bg-c*bf)*2));
const bn=f(bc+f(f(c*be-a*bg)*2));
const bp=f(bd+f(f(a*bf-b*be)*2));
const bq=f(S[o+8]+f(S[o+9]*m));
S[o+0]=bh;
S[o+1]=bj;
S[o+2]=bk;
S[o+4]=bm;
S[o+5]=bn;
S[o+6]=bp;
S[o+3]=n;
S[o+8]=bq;
return true;
}
function draw9(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0;
const g=L[4];
const h=L[5];
const j=L[6];
const k=f(f(f(C[23]-9)*8)+.10000000149011612)|0;
const m=(k&2)!==0;
const n=(k&1)!==0;
{
if(m||(k&4)!==0||n){
const p=C[15]>.019999999552965164?C[15]:.019999999552965164;
const q=C[16]>.019999999552965164?C[16]:.019999999552965164;
const u=C[17]>.019999999552965164?C[17]:.019999999552965164;
const v=m?.20000000298023224:.5;
d=f(j*(n?f(1/u):f(f(1*(1-v)+u*v)/u)));
c=f(h*(n?f(1/q):f(f(1*(1-v)+q*v)/q)));
b=f(g*(n?f(1/p):f(f(1*(1-v)+p*v)/p)));
}else{
d=j;
c=h;
b=g;
}
}
l1:{
const w=L[7];
const aa=S[o+4];
const ab=S[o+5];
const ac=S[o+6];
const ad=most(f(sqrt(aa*aa+ab*ab+ac*ac)),.00009999999747378752);
const ae=f(ab/ad);
const af=f(1-f(ae*ae));
const ag=f(cos(w));
const ah=f(ae*.9269999861717224);
const aj=f(ag*ag);
const ak=f(sin(w));
const am=f(f(f(.140625*ak)*ak)+aj);
const an=f(f(f(ag*ah)+f(sqrt(most(f(f(f(aj*ah)*ah)-f(am*f(f(ah*ah)-f(f(af*.375)*.375)))),0))))/am);
{
if(af<.019999999552965164||an<.00009999999747378752){
e=w;
a=unit(an);
break l1;
}
}
const ap=f(aa/ad);
const aq=f(ac/ad);
const au=f(-ak*an);
const av=f(ag*an);
const aw=f(S[o+0]-C[1]);
const ax=f(S[o+1]-C[2]);
const ay=f(S[o+2]-C[3]);
const az=f(f(av-ah)/.375);
const ba=f(f(f(au*ap)+f(az*aq))/af);
const bb=f(f(f(au*aq)-f(az*ap))/af);
const bc=f(aw*-bb+ay*ba);
const bd=most(f(f(f(6+f(1.2000000476837158*f(sqrt(aw*aw+ax*ax+ay*ay))))+f(bc*.9269999861717224))-f(ax*.375)),1);
const be=f(f(az*.9269999861717224)-f(ae*.375));
const bf=f(au-f(f(f(aw*ba+ay*bb)/bd)*be));
const bg=f(av-f(f(f(f(bc*.375)+f(ax*.9269999861717224))/bd)*be));
e=f(atan2(-bf,bg));
a=least(f(sqrt(bf*bf+bg*bg)),1);
}
const bh=L[0];
const bj=S[o+10];
const bk=f((false?f(f(floor(f(bj*0))+.5)/0):bj)*0);
const bm=C[30];
const bn=bm!==0?f(f((bm<0?f(-1-bm):floor(f((false?f(part(f(f(sin(f(f(f(bk+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bj*2309.429931640625))))*bm)))+.019999999552965164)*100):0;
const bp=most(f(f(S[o+3]-bn)*1),0);
const bq=unit(f(f(f(bp-most(f(f(S[o+7]-bn)*1),.0010000000474974513))+.44999998807907104)/.4000000059604645));
const bu=f(bh+f(f(L[1]-bh)*a));
const bv=f(L[3]*f(f(unit(f(f(bp-C[27])*20))*f(1-f(f(bq*bq)*f(3-f(2*bq)))))*f(.6000000238418579+f(.4000000059604645*(false?f(part(f(f(sin(f(f(f(bk+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(bj*41.16999816894531)+f((false?f(part(f(f(sin(f(f(f(bk+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bj*127.62999725341797))))*3.0999999046325684)))))))));
L[1]=bu;
L[4]=b;
L[5]=c;
L[6]=d;
L[3]=bv;
L[7]=e;
return true;
}
function spawn10(S,o,R,i,C,t){
const a=R[i];
const b=false?36:true?C[24]:0;
const c=b>0;
const d=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const e=f(f((d>>>22^d)>>>0)*2.3283064365386963e-10);
const g=f((c?f(f(floor(f(e*b))+.5)/b):e)*b);
const h=C[30]!==0?f(f(f(f(2*f(part(f(.5*floor(g)))))+f(2*((c?f(part(f(f(sin(f(f(f(g+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*2309.429931640625))))<.5?0:1)))+.019999999552965164)*100):0;
const j=f(S[o+7]+h);
const k=imul(a,747796405)+-1403630843|0;
S[o+3]=h;
S[o+7]=j;
S[o+10]=e;
R[i]=k;
return true;
}
function update10(S,o,R,i,C,t){
let a=0;
const b=C[26];
const c=false?36:true?C[24]:0;
const d=c>0;
const e=S[o+10];
const g=f(S[o+3]+0);
const h=d?f(f(floor(f(e*c))+.5)/c):e;
const j=f(h*c);
const k=C[20]>.05000000074505806?C[20]:.05000000074505806;
const m=most(f(f(g-(C[30]!==0?f(f(f(f(2*f(part(f(.5*floor(j)))))+f(2*((d?f(part(f(f(sin(f(f(f(j+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*2309.429931640625))))<.5?0:1)))+.019999999552965164)*100):0))*(true?false?f(most(floor(f(f(0*k)+.5)),1)/0):k:1)),0);
l0:{
const n=C[25];
{
if(b<=0){
a=n;
break l0;
}
}
const p=unit(f(m/(b>.0010000000474974513?b:.0010000000474974513)));
const q=most(f(m-b),0);
a=m<b?f(C[27]*(1-f(p*p))+f(n*.8999999761581421)*f(p*p)):f(n*f(1-f(f(.10000000149011612*f(exp(f(-q*16))))*f(cos(f(q*70))))));
}
const u=C[4];
const v=C[5];
const w=C[6];
const aa=C[7];
const ab=f(C[8]*C[19]);
const ac=f(6.2831854820251465*h);
const ad=f(cos(ac));
const ae=f(sin(ac));
const af=f(f(a*ad)*ab);
const ag=f(f(f(f(.03500000014901161*f(exp(f(-7*most(f(m-b),0)))))*(b>0?1:0))*f(sin(f(f(m*80)+f(3*ac)))))*ab);
const ah=f(f(f(a*ae)*.8600000143051147)*ab);
const aj=f(f(v*ah-w*ag)+f(af*aa));
const ak=f(f(w*af-u*ah)+f(ag*aa));
const am=f(f(u*ag-v*af)+f(ah*aa));
const an=-ae;
const ap=f(.8600000143051147*ad);
const aq=sqrt(an*an+0*0+ap*ap);
const au=f(an/aq);
const av=f(0/aq);
const aw=f(ap/aq);
const ax=f(f(v*aw-w*av)+f(au*aa));
const ay=f(f(w*au-u*aw)+f(av*aa));
const az=f(f(u*av-v*au)+f(aw*aa));
const ba=f(C[1]+f(af+f(f(v*am-w*ak)*2)));
const bb=f(C[2]+f(ag+f(f(w*aj-u*am)*2)));
const bc=f(C[3]+f(ah+f(f(u*ak-v*aj)*2)));
const bd=f(au+f(f(v*az-w*ay)*2));
const be=f(av+f(f(w*ax-u*az)*2));
const bf=f(aw+f(f(u*ay-v*ax)*2));
const bg=f(S[o+8]+f(S[o+9]*0));
S[o+0]=ba;
S[o+1]=bb;
S[o+2]=bc;
S[o+4]=bd;
S[o+5]=be;
S[o+6]=bf;
S[o+3]=g;
S[o+8]=bg;
return true;
}
function draw10(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0;
const h=L[4];
const j=L[5];
const k=L[6];
const m=f(f(f(C[23]-10)*8)+.10000000149011612)|0;
const n=(m&2)!==0;
const p=(m&1)!==0;
{
if(n||(m&4)!==0||p){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=n?.20000000298023224:.5;
e=f(k*(p?f(1/v):f(f(1*(1-w)+v*w)/v)));
d=f(j*(p?f(1/u):f(f(1*(1-w)+u*w)/u)));
c=f(h*(p?f(1/q):f(f(1*(1-w)+q*w)/q)));
}else{
e=k;
d=j;
c=h;
}
}
const aa=C[20];
const ab=C[24];
const ac=C[25];
const ad=C[26];
const ae=false?36:true?ab:0;
const af=ae>0;
const ag=S[o+10];
const ah=af?f(f(floor(f(ag*ae))+.5)/ae):ag;
const aj=f(ah*ae);
const ak=C[30]!==0?f(f(f(f(2*f(part(f(.5*floor(aj)))))+f(2*((af?f(part(f(f(sin(f(f(f(aj+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ag*2309.429931640625))))<.5?0:1)))+.019999999552965164)*100):0;
const am=aa>.05000000074505806?aa:.05000000074505806;
const an=true?false?f(most(floor(f(f(0*am)+.5)),1)/0):am:1;
const ap=most(f(f(S[o+3]-ak)*an),0);
l1:{
{
if(ad<=0){
a=ac;
break l1;
}
}
const aq=unit(f(ap/(ad>.0010000000474974513?ad:.0010000000474974513)));
const au=most(f(ap-ad),0);
a=ap<ad?f(C[27]*(1-f(aq*aq))+f(ac*.8999999761581421)*f(aq*aq)):f(ac*f(1-f(f(.10000000149011612*f(exp(f(-au*16))))*f(cos(f(au*70))))));
}
l3:{
const av=L[7];
const aw=S[o+4];
const ax=S[o+5];
const ay=S[o+6];
const az=most(f(sqrt(aw*aw+ax*ax+ay*ay)),.00009999999747378752);
const ba=f(ax/az);
const bb=f(1-f(ba*ba));
const bc=f(cos(av));
const bd=f(ba*.9900000095367432);
const be=f(bc*bc);
const bf=f(sin(av));
const bg=f(f(f(.019321000203490257*bf)*bf)+be);
const bh=f(f(f(bc*bd)+f(sqrt(most(f(f(f(be*bd)*bd)-f(bg*f(f(bd*bd)-f(f(bb*.13899999856948853)*.13899999856948853)))),0))))/bg);
{
if(bb<.019999999552965164||bh<.00009999999747378752){
g=av;
b=unit(bh);
break l3;
}
}
const bj=f(aw/az);
const bk=f(ay/az);
const bm=f(-bf*bh);
const bn=f(bc*bh);
const bp=f(S[o+0]-C[1]);
const bq=f(S[o+1]-C[2]);
const bu=f(S[o+2]-C[3]);
const bv=f(f(bn-bd)/.13899999856948853);
const bw=f(f(f(bm*bj)+f(bv*bk))/bb);
const bx=f(f(f(bm*bk)-f(bv*bj))/bb);
const bz=f(bp*-bx+bu*bw);
const ca=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bp*bp+bq*bq+bu*bu))))+f(bz*.9900000095367432))-f(bq*.13899999856948853)),1);
const cb=f(f(bv*.9900000095367432)-f(ba*.13899999856948853));
const cc=f(bm-f(f(f(bp*bw+bu*bx)/ca)*cb));
const cd=f(bn-f(f(f(f(bz*.13899999856948853)+f(bq*.9900000095367432))/ca)*cb));
g=f(atan2(-cc,cd));
b=least(f(sqrt(cc*cc+cd*cd)),1);
}
const ce=most(f(f(S[o+7]-ak)*an),.0010000000474974513);
const cf=f(f(f(f(6.2831854820251465*least(a,f(2.799999952316284*ac)))/ab)*1.4199999570846558)*f(C[8]*C[19]));
const cg=ad>0?1:0;
const ch=f(part(f(ah-f(ap/(C[29]>.10000000149011612?C[29]:.10000000149011612)))));
const cj=f(f(f(.8999999761581421+f(.20000000298023224*(af?f(part(f(f(sin(f(f(f(aj+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ag*127.62999725341797))))))*f(1+f(3*f(f(cg*f(exp(f(-5*most(f(ap-ad),0)))))*(ap<ad?0:1)))))*f(1+f(1.399999976158142*f(exp(f(f(-ch*ch)*160))))));
const ck=aa>.05000000074505806?aa:.05000000074505806;
const cm=f(C[28]*(false?f(most(floor(f(f(0*ck)+.5)),1)/0):ck));
const cn=f(.5*cf);
const cp=f(cf*f(.6200000047683716*(1-b)+1*b));
const cq=f(c*cj);
const cu=f(d*cj);
const cv=f(e*cj);
const cw=cg>.5?f(unit(f(ap*22))*f(1-f(pow(.029999999329447746,unit(f(f(ce-ap)/most(f(ce-cm),.009999999776482582))))))):f(1-f(pow(.029999971389770508,unit(f(least(ap,f(ce-ap))/most(f(ce-cm),.009999999776482582))))));
L[0]=cn;
L[1]=cp;
L[4]=cq;
L[5]=cu;
L[6]=cv;
L[3]=cw;
L[7]=g;
return true;
}
function update11(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0;
const k=C[30];
const m=S[o+10];
const n=C[20]>.05000000074505806?C[20]:.05000000074505806;
const p=f(S[o+3]+(false?0:f(C[0]*f((false?f(most(floor(f(f(0*n)+.5)),1)/0):n)-1))));
const q=most(f(f(p-(k!==0?f(f((k<0?f(-1-k):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(m*0))+.5)/0):m)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625))))*k)))+.019999999552965164)*100):0))*1),0);
l0:{
const u=f(q-0);
{
if(u<0){
j=0;
break l0;
}
}
const v=f(u-.05000000074505806);
j=u<.05000000074505806?f(f(u/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-v*26))))*f(cos(f(v*75)))));
}
l2:{
const w=f(q-.11999999731779099);
{
if(w<0){
h=0;
break l2;
}
}
const aa=f(w-.05000000074505806);
h=w<.05000000074505806?f(f(w/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-aa*26))))*f(cos(f(aa*75)))));
}
l4:{
const ab=f(q-.27000001072883606);
{
if(ab<0){
g=0;
break l4;
}
}
const ac=f(ab-.05000000074505806);
g=ab<.05000000074505806?f(f(ab/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-ac*26))))*f(cos(f(ac*75)))));
}
l6:{
const ad=f(q-.46000000834465027);
{
if(ad<0){
e=0;
break l6;
}
}
const ae=f(ad-.05000000074505806);
e=ad<.05000000074505806?f(f(ad/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-ae*26))))*f(cos(f(ae*75)))));
}
l8:{
const af=f(q-.7200000286102295);
{
if(af<0){
d=0;
break l8;
}
}
const ag=f(af-.05000000074505806);
d=af<.05000000074505806?f(f(af/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-ag*26))))*f(cos(f(ag*75)))));
}
l10:{
const ah=f(q-1.0800000429153442);
{
if(ah<0){
c=0;
break l10;
}
}
const aj=f(ah-.05000000074505806);
c=ah<.05000000074505806?f(f(ah/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-aj*26))))*f(cos(f(aj*75)))));
}
l12:{
const ak=f(q-1.600000023841858);
{
if(ak<0){
b=0;
break l12;
}
}
const am=f(ak-.05000000074505806);
b=ak<.05000000074505806?f(f(ak/.05000000074505806)*1.159999966621399):f(1+f(f(.1599999964237213*f(exp(f(-am*26))))*f(cos(f(am*75)))));
}
l14:{
const an=f(q-2.4000000953674316);
{
if(an<0){
a=0;
break l14;
}
}
a=f(f(.2199999988079071*f(exp(f(-an*7))))*f(sin(f(an*48))));
}
const ap=C[4];
const aq=C[5];
const au=C[6];
const av=C[7];
const aw=C[26];
const ax=f(C[8]*C[19]);
const ay=f(.5*C[24]);
const az=f(.017453299835324287*f(f(C[25]*f(f(f(f(f(f(f(j+h)+g)+e)+d)+c)+b)+a))-C[27]));
const ba=f(f(ay*f(sin(az)))*ax);
const bb=f(f(ay*f(cos(az)))*ax);
const bc=f(-(aw>0&&aw<.25?f(aw/(ax>.0010000000474974513?ax:.0010000000474974513)):aw)*ax);
const bd=f(f(aq*bc-au*bb)+f(ba*av));
const be=f(f(au*ba-ap*bc)+f(bb*av));
const bf=f(f(ap*bb-aq*ba)+f(bc*av));
const bg=f(f(aq*0-au*0)+0);
const bh=f(f(au*0-ap*0)+0);
const bj=f(f(ap*0-aq*0)+0);
const bk=f(C[1]+f(ba+f(f(aq*bf-au*be)*2)));
const bm=f(C[2]+f(bb+f(f(au*bd-ap*bf)*2)));
const bn=f(C[3]+f(bc+f(f(ap*be-aq*bd)*2)));
const bp=f(0+f(f(aq*bj-au*bh)*2));
const bq=f(0+f(f(au*bg-ap*bj)*2));
const bu=f(0+f(f(ap*bh-aq*bg)*2));
const bv=-az;
S[o+0]=bk;
S[o+1]=bm;
S[o+2]=bn;
S[o+4]=bp;
S[o+5]=bq;
S[o+6]=bu;
S[o+3]=p;
S[o+8]=bv;
S[o+9]=0;
return true;
}
function draw11(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0;
const p=f(f(f(C[23]-11)*8)+.10000000149011612)|0;
const q=(p&2)!==0;
const u=(p&1)!==0;
const v=L[4];
const w=L[5];
const aa=L[6];
{
if(q||(p&4)!==0||u){
const ab=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ac=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ad=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ae=q?.20000000298023224:.5;
d=f(aa*(u?f(1/ad):f(f(1*(1-ae)+ad*ae)/ad)));
c=f(w*(u?f(1/ac):f(f(1*(1-ae)+ac*ae)/ac)));
b=f(v*(u?f(1/ab):f(f(1*(1-ae)+ab*ae)/ab)));
}else{
d=aa;
c=w;
b=v;
}
}
const af=S[o+10];
const ag=C[30];
const ah=ag!==0?f(f((ag<0?f(-1-ag):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(af*0))+.5)/0):af)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(af*2309.429931640625))))*ag)))+.019999999552965164)*100):0;
const aj=most(f(f(S[o+3]-ah)*1),0);
l1:{
const ak=f(aj-0);
{
if(ak<0){
n=9;
break l1;
}
}
n=ak;
}
l3:{
const am=f(aj-.11999999731779099);
{
if(am<0){
m=n;
break l3;
}
}
m=am;
}
l5:{
const an=f(aj-.27000001072883606);
{
if(an<0){
k=m;
break l5;
}
}
k=an;
}
l7:{
const ap=f(aj-.46000000834465027);
{
if(ap<0){
j=k;
break l7;
}
}
j=ap;
}
l9:{
const aq=f(aj-.7200000286102295);
{
if(aq<0){
h=j;
break l9;
}
}
h=aq;
}
l11:{
const au=f(aj-1.0800000429153442);
{
if(au<0){
g=h;
break l11;
}
}
g=au;
}
l13:{
const av=f(aj-1.600000023841858);
{
if(av<0){
e=g;
break l13;
}
}
e=av;
}
l15:{
const aw=f(aj-2.4000000953674316);
{
if(aw<0){
a=e;
break l15;
}
}
a=aw;
}
const ax=C[24];
const ay=C[28];
const az=f(C[8]*C[19]);
const ba=-a;
const bb=f(1+f(f(1.600000023841858*f(exp(f(ba*14))))*f(1-unit(ay))));
const bc=unit(f(f(most(f(f(S[o+7]-ah)*1),.0010000000474974513)-aj)/.5));
const bd=f(f(.5*ax)*az);
const be=f(f(1*ax)*az);
const bf=f(f(1*ax)*az);
const bg=f(b*bb);
const bh=f(c*bb);
const bj=f(d*bb);
const bk=f(L[3]*f(f(unit(f(aj*9))*f(f(bc*bc)*f(3-f(2*bc))))*(ay>.5?f(f(exp(f(ba*8)))*unit(f(a*40))):1)));
L[0]=bd;
L[1]=be;
L[2]=bf;
L[4]=bg;
L[5]=bh;
L[6]=bj;
L[3]=bk;
L[7]=S[o+8];
return true;
}
function update12(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[30];
const g=S[o+10];
const h=C[20]>.05000000074505806?C[20]:.05000000074505806;
const j=false?0:f(C[0]*f((false?f(most(floor(f(f(0*h)+.5)),1)/0):h)-1));
const k=f(S[o+3]+j);
const m=false?f(f(floor(f(g*0))+.5)/0):g;
const n=f(m*0);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const q=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const u=most(f(f(k-(e!==0?f(f((e<0?f(-1-e):floor(f(q*e)))+.019999999552965164)*100):0))*1),0);
const v=f(C[8]*C[19]);
const w=f(C[24]*f(.44999998807907104*(1-p)+1*p));
const aa=f(6.2831854820251465*m);
const ab=f(f(C[27]*f(.699999988079071+f(.6000000238418579*(false?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(p*3.0999999046325684))))))))*unit(f(.4000000059604645+u)));
const ac=f(6.2831854820251465*f(u/C[28]));
const ad=f(ab*f(sin(ac)));
const ae=f(5*q);
const af=f(f(f(w*f(cos(aa)))+f(ad*f(cos(ae))))*v);
const ag=f(f(f(f(C[25]*f(.75+f(.5*q)))-f(C[26]*u))-f(f(.2199999988079071*ab)*f(cos(f(2*ac)))))*v);
const ah=f(f(f(w*f(sin(aa)))+f(ad*f(sin(ae))))*v);
const aj=f(f(b*ah-c*ag)+f(af*d));
const ak=f(f(c*af-a*ah)+f(ag*d));
const am=f(f(a*ag-b*af)+f(ah*d));
const an=f(f(b*0-c*0)+0);
const ap=f(f(c*0-a*0)+0);
const aq=f(f(a*0-b*0)+0);
const au=f(C[1]+f(af+f(f(b*am-c*ak)*2)));
const av=f(C[2]+f(ag+f(f(c*aj-a*am)*2)));
const aw=f(C[3]+f(ah+f(f(a*ak-b*aj)*2)));
const ax=f(0+f(f(b*aq-c*ap)*2));
const ay=f(0+f(f(c*an-a*aq)*2));
const az=f(0+f(f(a*ap-b*an)*2));
const ba=f(S[o+8]+f(S[o+9]*j));
S[o+0]=au;
S[o+1]=av;
S[o+2]=aw;
S[o+4]=ax;
S[o+5]=ay;
S[o+6]=az;
S[o+3]=k;
S[o+8]=ba;
return true;
}
function draw12(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-12)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=S[o+10];
const v=f((false?f(f(floor(f(u*0))+.5)/0):u)*0);
const w=false?f(part(f(f(sin(f(f(f(v+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*127.62999725341797)));
const aa=C[30];
const ab=aa!==0?f(f((aa<0?f(-1-aa):floor(f((false?f(part(f(f(sin(f(f(f(v+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*2309.429931640625))))*aa)))+.019999999552965164)*100):0;
const ac=most(f(f(S[o+3]-ab)*1),0);
const ad=f(.75+f(.5*(false?f(part(f(f(sin(f(f(f(v+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(u*41.16999816894531)+f(w*3.0999999046325684)))))));
const ae=unit(f(f(most(f(f(S[o+7]-ab)*1),.0010000000474974513)-ac)/.699999988079071));
const af=f(L[0]*ad);
const ag=f(L[1]*ad);
const ah=f(L[2]*ad);
const aj=f(L[3]*f(unit(f(ac*3))*f(f(ae*ae)*f(3-f(2*ae)))));
const ak=f(f(.5*f(sin(f(f(6.2831854820251465*ac)/C[28]))))+f(w-.5));
L[0]=af;
L[1]=ag;
L[2]=ah;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=aj;
L[7]=ak;
return true;
}
function update13(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[30];
const j=false?36:true?e:0;
const k=j>0;
const m=S[o+10];
const n=C[20]>.05000000074505806?C[20]:.05000000074505806;
const p=false?0:f(C[0]*f((false?f(most(floor(f(f(0*n)+.5)),1)/0):n)-1));
const q=f(S[o+3]+p);
const u=k?f(f(floor(f(m*j))+.5)/j):m;
const v=f(u*j);
const w=most(f(f(q-(h!==0?f(f((h<0?f(-1-h):floor(f((k?f(part(f(f(sin(f(f(f(v+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625))))*h)))+.019999999552965164)*100):0))*1),0);
const aa=f(C[8]*C[19]);
const ab=floor(f(u*e));
const ac=f(f(ab+.5)/e);
const ad=f(g*f(sqrt(ac)));
const ae=f(ab*2.4000000953674316);
const af=unit(f(f(f(w-.05999999865889549)-f(ab*C[27]))/.2199999988079071));
const ag=most(f(f(w-C[26])-f(.05000000074505806*(k?f(part(f(f(sin(f(f(f(v+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)))))),0);
const ah=f(f(ad*f(cos(ae)))*aa);
const aj=f(f(f(f(.05000000074505806+f(f(.6000000238418579*g)*f(1-ac)))-f(.02199999988079071*f(f(af*af)*f(3-f(2*af)))))-least(f(f(4.90500020980835*ag)*ag),C[28]))*aa);
const ak=f(f(ad*f(sin(ae)))*aa);
const am=f(f(b*ak-c*aj)+f(ah*d));
const an=f(f(c*ah-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ah)+f(ak*d));
const aq=f(f(b*0-c*0)+0);
const au=f(f(c*0-a*0)+0);
const av=f(f(a*0-b*0)+0);
const aw=f(C[1]+f(ah+f(f(b*ap-c*an)*2)));
const ax=f(C[2]+f(aj+f(f(c*am-a*ap)*2)));
const ay=f(C[3]+f(ak+f(f(a*an-b*am)*2)));
const az=f(0+f(f(b*av-c*au)*2));
const ba=f(0+f(f(c*aq-a*av)*2));
const bb=f(0+f(f(a*au-b*aq)*2));
const bc=f(S[o+8]+f(S[o+9]*p));
S[o+0]=aw;
S[o+1]=ax;
S[o+2]=ay;
S[o+4]=az;
S[o+5]=ba;
S[o+6]=bb;
S[o+3]=q;
S[o+8]=bc;
return true;
}
function draw13(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-13)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=C[24];
const v=C[30];
const w=false?36:true?u:0;
const aa=w>0;
const ab=S[o+10];
const ac=aa?f(f(floor(f(ab*w))+.5)/w):ab;
const ad=f(ac*w);
const ae=aa?f(part(f(f(sin(f(f(f(ad+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const af=aa?f(part(f(f(sin(f(f(f(ad+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625)));
const ag=v!==0?f(f((v<0?f(-1-v):floor(f(af*v)))+.019999999552965164)*100):0;
const ah=most(f(f(S[o+3]-ag)*1),0);
const aj=f(f(f(ah-.05999999865889549)-f(floor(f(ac*u))*C[27]))/.2199999988079071);
const ak=unit(aj);
const am=f(f(f(.800000011920929+f(.4000000059604645*(aa?f(part(f(f(sin(f(f(f(ad+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ae*3.0999999046325684)))))))*f(f(ak*ak)*f(3-f(2*ak))))*f(1+f(.18000000715255737*f(sin(f(3.141590118408203*unit(f(aj*.800000011920929))))))));
const an=unit(f(f(f(ah-most(f(f(S[o+7]-ag)*1),.0010000000474974513))+.1599999964237213)/.15000000596046448));
const ap=f(L[0]*am);
const aq=f(L[1]*am);
const au=f(L[2]*am);
const av=f(L[3]*f(unit(f(aj*6))*f(1-f(f(an*an)*f(3-f(2*an))))));
const aw=f(f(.699999988079071*f(ae-.5))+f(f(most(f(f(ah-C[26])-f(.05000000074505806*ae)),0)*3)*f(af-.5)));
L[0]=ap;
L[1]=aq;
L[2]=au;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=av;
L[7]=aw;
return true;
}
function spawn14(S,o,R,i,C,t){
const a=R[i];
const b=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const c=f(f((b>>>22^b)>>>0)*2.3283064365386963e-10);
const d=C[30];
const e=d!==0?f(f((d<0?f(-1-d):floor(f((true?f(part(f(f(sin(f(f(f(f((true?f(f(floor(f(c*36))+.5)/36):c)*36)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(c*2309.429931640625))))*d)))+.019999999552965164)*100):0;
const g=f(S[o+7]+e);
const h=imul(a,747796405)+-1403630843|0;
S[o+3]=e;
S[o+7]=g;
S[o+10]=c;
R[i]=h;
return true;
}
function update14(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[28];
const g=C[30];
const h=S[o+10];
const j=C[20]>.05000000074505806?C[20]:.05000000074505806;
const k=false?0:f(C[0]*f((false?f(most(floor(f(f(0*j)+.5)),1)/0):j)-1));
const m=f(S[o+3]+k);
const n=f((true?f(f(floor(f(h*36))+.5)/36):h)*36);
const p=floor(n);
const q=floor(f(f(p+.5)/6));
const u=true?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*127.62999725341797)));
const v=f(f(f(q+.5)+f(.5*f((true?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(h*41.16999816894531)+f(u*3.0999999046325684)))))-.5)))/6);
const w=f(C[8]*C[19]);
const aa=unit(f(f(most(f(f(m-(g!==0?f(f((g<0?f(-1-g):floor(f((true?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*2309.429931640625))))*g)))+.019999999552965164)*100):0))*1),0)-f(f(.6200000047683716*e)*v))/f(.3799999952316284*e)));
const ab=f(1-f(f(aa*aa)*f(3-f(2*aa))));
const ac=f(f(C[24]*f(.6200000047683716+f(.550000011920929*f(sin(f(3*unit(f(f(v*.9200000166893005)+.05999999865889549))))))))+f(f(C[26]*ab)*ab));
const ad=f(6.2831854820251465*f(part(f(f(f(f(f(p-f(6*q))+f(part(f(.5*q))))+f(.30000001192092896*f(u-.5)))/6)+.75))));
const ae=f(cos(ad));
const af=f(sin(ad));
const ag=f(f(ac*ae)*w);
const ah=f(f(C[27]+f(C[25]*v))*w);
const aj=f(f(ac*af)*w);
const ak=f(f(b*aj-c*ah)+f(ag*d));
const am=f(f(c*ag-a*aj)+f(ah*d));
const an=f(f(a*ah-b*ag)+f(aj*d));
const ap=f(.5*f(v-.44999998807907104));
const aq=f(f(b*af-c*ap)+f(ae*d));
const au=f(f(c*ae-a*af)+f(ap*d));
const av=f(f(a*ap-b*ae)+f(af*d));
const aw=f(C[1]+f(ag+f(f(b*an-c*am)*2)));
const ax=f(C[2]+f(ah+f(f(c*ak-a*an)*2)));
const ay=f(C[3]+f(aj+f(f(a*am-b*ak)*2)));
const az=f(ae+f(f(b*av-c*au)*2));
const ba=f(ap+f(f(c*aq-a*av)*2));
const bb=f(af+f(f(a*au-b*aq)*2));
const bc=f(S[o+8]+f(S[o+9]*k));
S[o+0]=aw;
S[o+1]=ax;
S[o+2]=ay;
S[o+4]=az;
S[o+5]=ba;
S[o+6]=bb;
S[o+3]=m;
S[o+8]=bc;
return true;
}
function draw14(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0;
const g=L[4];
const h=L[5];
const j=L[6];
const k=f(f(f(C[23]-14)*8)+.10000000149011612)|0;
const m=(k&2)!==0;
const n=(k&1)!==0;
{
if(m||(k&4)!==0||n){
const p=C[15]>.019999999552965164?C[15]:.019999999552965164;
const q=C[16]>.019999999552965164?C[16]:.019999999552965164;
const u=C[17]>.019999999552965164?C[17]:.019999999552965164;
const v=m?.20000000298023224:.5;
d=f(j*(n?f(1/u):f(f(1*(1-v)+u*v)/u)));
c=f(h*(n?f(1/q):f(f(1*(1-v)+q*v)/q)));
b=f(g*(n?f(1/p):f(f(1*(1-v)+p*v)/p)));
}else{
d=j;
c=h;
b=g;
}
}
l1:{
const w=L[7];
const aa=S[o+4];
const ab=S[o+5];
const ac=S[o+6];
const ad=most(f(sqrt(aa*aa+ab*ab+ac*ac)),.00009999999747378752);
const ae=f(ab/ad);
const af=f(1-f(ae*ae));
const ag=f(cos(w));
const ah=f(ae*.9900000095367432);
const aj=f(ag*ag);
const ak=f(sin(w));
const am=f(f(f(.019321000203490257*ak)*ak)+aj);
const an=f(f(f(ag*ah)+f(sqrt(most(f(f(f(aj*ah)*ah)-f(am*f(f(ah*ah)-f(f(af*.13899999856948853)*.13899999856948853)))),0))))/am);
{
if(af<.019999999552965164||an<.00009999999747378752){
e=w;
a=unit(an);
break l1;
}
}
const ap=f(aa/ad);
const aq=f(ac/ad);
const au=f(-ak*an);
const av=f(ag*an);
const aw=f(S[o+0]-C[1]);
const ax=f(S[o+1]-C[2]);
const ay=f(S[o+2]-C[3]);
const az=f(f(av-ah)/.13899999856948853);
const ba=f(f(f(au*ap)+f(az*aq))/af);
const bb=f(f(f(au*aq)-f(az*ap))/af);
const bc=f(aw*-bb+ay*ba);
const bd=most(f(f(f(6+f(1.2000000476837158*f(sqrt(aw*aw+ax*ax+ay*ay))))+f(bc*.9900000095367432))-f(ax*.13899999856948853)),1);
const be=f(f(az*.9900000095367432)-f(ae*.13899999856948853));
const bf=f(au-f(f(f(aw*ba+ay*bb)/bd)*be));
const bg=f(av-f(f(f(f(bc*.13899999856948853)+f(ax*.9900000095367432))/bd)*be));
e=f(atan2(-bf,bg));
a=least(f(sqrt(bf*bf+bg*bg)),1);
}
const bh=S[o+10];
const bj=f((true?f(f(floor(f(bh*36))+.5)/36):bh)*36);
const bk=true?f(part(f(f(sin(f(f(f(bj+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(bh*41.16999816894531)+f((true?f(part(f(f(sin(f(f(f(bj+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bh*127.62999725341797))))*3.0999999046325684))));
const bm=f(f(f(floor(f(f(floor(bj)+.5)/6))+.5)+f(.5*f(bk-.5)))/6);
const bn=true?f(part(f(f(sin(f(f(f(bj+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bh*2309.429931640625)));
const bp=C[28];
const bq=C[30];
const bu=most(f(f(S[o+3]-(bq!==0?f(f((bq<0?f(-1-bq):floor(f(bn*bq)))+.019999999552965164)*100):0))*1),0);
const bv=f(.699999988079071+f(.699999988079071*bk));
const bw=f(bu-f(bp*f(f(.6200000047683716*bm)+.3799999952316284)));
const bx=f(bu-bp);
const bz=f(f(bm-f(bx/.2199999988079071))*5);
const ca=f(f(.550000011920929+f(f(1.600000023841858*f(exp(f(-(bw>0?bw:0)*10))))*(bw<0?0:1)))+f(2.5999999046325684*f(f(exp(f(-bz*bz)))*(bu<f(bp*.8999999761581421)?0:1))));
const cb=unit(f(f(bu-f(f(.6200000047683716*bp)*bm))/f(.3799999952316284*bp)));
const cc=f(f(cb*cb)*f(3-f(2*cb)));
const cd=unit(f(f(bx-f(C[29]*f(.3499999940395355+f(1.5*bn))))/.2199999988079071));
const ce=f(f(L[0]*bv)*f(1+f(.25*a)));
const cf=f(f(L[1]*bv)*f(1*(1-f(a*a))+.1599999964237213*f(a*a)));
const cg=f(L[2]*bv);
const ch=f(b*ca);
const cj=f(c*ca);
const ck=f(d*ca);
const cm=f(L[3]*f(f(cc*cc)*f(1-f(f(cd*cd)*f(3-f(2*cd))))));
const cn=f(e+f(f(.8999999761581421*f(1-cc))*f(bn-.5)));
L[0]=ce;
L[1]=cf;
L[2]=cg;
L[4]=ch;
L[5]=cj;
L[6]=ck;
L[3]=cm;
L[7]=cn;
return true;
}
function update15(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[26];
const g=C[28];
const h=C[29];
const j=C[30];
const k=S[o+10];
const m=f(S[o+3]+0);
const n=false?f(f(floor(f(k*0))+.5)/0):k;
const p=f(n*0);
const q=false?f(part(f(f(sin(f(f(f(p+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(k*2309.429931640625)));
const u=true?f(f(3*h)/e):0;
const v=C[20]>.05000000074505806?C[20]:.05000000074505806;
const w=most(f(f(m-(j!==0?f(f((j<0?f(-1-j):floor(f(q*j)))+.019999999552965164)*100):0))*(true?u>0?f(most(floor(f(f(u*v)+.5)),1)/u):v:1)),0);
const aa=f(C[8]*C[19]);
const ab=g<.00009999999747378752?0:1;
const ac=f(f(part(f((false?f(part(f(f(sin(f(f(f(p+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(k*127.62999725341797))))+f(w/2.4000000953674316))))*ab);
const ad=f(C[24]+f(f(f(ab*.5)*ac)*f(sin(f(f(9*q)+f(2*w))))));
const ae=f(6.2831854820251465*f(f(f(C[27]+f(f(ab*floor(f(n*3)))/3))+f(w/e))-f(g*ac)));
const af=f(f(ad*f(cos(ae)))*aa);
const ag=f(f(f(C[25]+f(f(f(1-ab)*.05999999865889549)*f(sin(f(f(w*6.2831854820251465)/h)))))+f(f(f(ab*f(q-.6200000047683716))*1.7000000476837158)*f(1-f(.5*ac))))*aa);
const ah=f(f(ad*f(sin(ae)))*aa);
const aj=f(f(b*ah-c*ag)+f(af*d));
const ak=f(f(c*af-a*ah)+f(ag*d));
const am=f(f(a*ag-b*af)+f(ah*d));
const an=f(f(b*0-c*0)+0);
const ap=f(f(c*0-a*0)+0);
const aq=f(f(a*0-b*0)+0);
const au=f(C[1]+f(af+f(f(b*am-c*ak)*2)));
const av=f(C[2]+f(ag+f(f(c*aj-a*am)*2)));
const aw=f(C[3]+f(ah+f(f(a*ak-b*aj)*2)));
const ax=f(0+f(f(b*aq-c*ap)*2));
const ay=f(0+f(f(c*an-a*aq)*2));
const az=f(0+f(f(a*ap-b*an)*2));
const ba=f(S[o+8]+f(S[o+9]*0));
S[o+0]=au;
S[o+1]=av;
S[o+2]=aw;
S[o+4]=ax;
S[o+5]=ay;
S[o+6]=az;
S[o+3]=m;
S[o+8]=ba;
return true;
}
function draw15(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0;
const j=L[4];
const k=L[5];
const m=L[6];
const n=f(f(f(C[23]-15)*8)+.10000000149011612)|0;
const p=(n&2)!==0;
const q=(n&1)!==0;
{
if(p||(n&4)!==0||q){
const u=C[15]>.019999999552965164?C[15]:.019999999552965164;
const v=C[16]>.019999999552965164?C[16]:.019999999552965164;
const w=C[17]>.019999999552965164?C[17]:.019999999552965164;
const aa=p?.20000000298023224:.5;
g=f(m*(q?f(1/w):f(f(1*(1-aa)+w*aa)/w)));
e=f(k*(q?f(1/v):f(f(1*(1-aa)+v*aa)/v)));
d=f(j*(q?f(1/u):f(f(1*(1-aa)+u*aa)/u)));
}else{
g=m;
e=k;
d=j;
}
}
const ab=L[0];
const ac=L[1];
const ad=L[2];
const ae=L[3];
const af=S[o+10];
const ag=f((false?f(f(floor(f(af*0))+.5)/0):af)*0);
const ah=C[20];
const aj=C[26];
const ak=C[29];
const am=C[30];
const an=am!==0?f(f((am<0?f(-1-am):floor(f((false?f(part(f(f(sin(f(f(f(ag+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(af*2309.429931640625))))*am)))+.019999999552965164)*100):0;
const ap=true?f(f(3*ak)/aj):0;
const aq=ah>.05000000074505806?ah:.05000000074505806;
const au=true?ap>0?f(most(floor(f(f(ap*aq)+.5)),1)/ap):aq:1;
const av=most(f(f(S[o+3]-an)*au),0);
const aw=most(f(f(S[o+7]-an)*au),.0010000000474974513);
{
if(C[28]>0){
const ax=false?f(part(f(f(sin(f(f(f(ag+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(af*127.62999725341797)));
const ay=true?f(f(3*ak)/aj):0;
const az=ah>.05000000074505806?ah:.05000000074505806;
const ba=f(part(f(ax+f(av/2.4000000953674316))));
const bb=f(1-ba);
const bc=f(f(.550000011920929+f(.8999999761581421*ba))*f(.699999988079071+f(.6000000238418579*(false?f(part(f(f(sin(f(f(f(ag+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(af*41.16999816894531)+f(ax*3.0999999046325684))))))));
h=f(ae*f(f(f(unit(f(least(av,f(aw-av))/most(f(aw-f(ak*(ay>0?f(most(floor(f(f(ay*az)+.5)),1)/ay):az))),.009999999776482582)))*unit(f(ba*7)))*bb)*bb));
c=f(ad*bc);
b=f(ac*bc);
a=f(ab*bc);
}else{
const bd=true?f(f(3*ak)/aj):0;
const be=ah>.05000000074505806?ah:.05000000074505806;
h=f(1-f(pow(f(1-ae),unit(f(least(av,f(aw-av))/most(f(aw-f(ak*(bd>0?f(most(floor(f(f(bd*be)+.5)),1)/bd):be))),.009999999776482582))))));
c=ad;
b=ac;
a=f(ab*.5);
}
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
return true;
}
function update16(S,o,R,i,C,t){
const a=C[0];
const b=C[4];
const c=C[5];
const d=C[6];
const e=C[7];
const g=C[19];
const h=C[24];
const j=C[26];
const k=C[28];
const m=C[30];
const n=S[o+10];
const p=C[20]>.05000000074505806?C[20]:.05000000074505806;
const q=false?f(most(floor(f(f(0*p)+.5)),1)/0):p;
const u=false?0:f(a*f(q-1));
const v=f(S[o+3]+u);
const w=false?f(f(floor(f(n*0))+.5)/0):n;
const aa=f(w*0);
const ab=f(10*C[8]);
const ac=floor(f(w*h));
const ad=f(f(f(6.2831854820251465*ac)/h)+f(.699999988079071*ac));
const ae=f(cos(ad));
const af=f(ae*j);
const ag=f(f(.550000011920929*f(sin(ad)))*j);
const ah=f(1-unit(f(f(most(f(f(v-(m!==0?f(f((m<0?f(-1-m):floor(f((false?f(part(f(f(sin(f(f(f(aa+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*2309.429931640625))))*m)))+.019999999552965164)*100):0))*1),0)+f(f(f(part(f((false?f(part(f(f(sin(f(f(f(aa+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*127.62999725341797))))*17)))/60)*f(q*most(f(a*60),1))))/C[27])));
const aj=f(sin(f(3.141590118408203*unit(ah))));
const ak=f(.15000000596046448+f(.8500000238418579*aj));
const am=f(sin(f(ad+1)));
const an=f(5+ac);
const ap=f(2.0999999046325684*ac);
const aq=f(2*ac);
const au=f(11+aq);
const av=f(f(k*f(f(.6000000238418579*f(sin(f(f(ah*an)+ap))))+f(.4000000059604645*f(sin(f(f(ah*au)+ac))))))*aj);
const aw=f(f(af*ak)+f(am*av));
const ax=f(f(C[25]*f(.6000000238418579+f(.4000000059604645*f(cos(aq)))))*4);
const ay=f(f(f(ag*ak)+f(ae*av))-f(f(ax*ah)*f(1-ah)));
const az=f(aw*g);
const ba=f(ay*g);
const bb=f(ah*ab);
const bc=f(f(c*bb-d*ba)+f(az*e));
const bd=f(f(d*az-b*bb)+f(ba*e));
const be=f(f(b*ba-c*az)+f(bb*e));
const bf=f(ah+.009999999776482582);
const bg=f(sin(f(3.141590118408203*unit(bf))));
const bh=f(.15000000596046448+f(.8500000238418579*bg));
const bj=f(f(k*f(f(.6000000238418579*f(sin(f(f(bf*an)+ap))))+f(.4000000059604645*f(sin(f(f(bf*au)+ac))))))*bg);
const bk=f(f(f(f(f(af*bh)+f(am*bj))-aw)*g)/.009999999776482582);
const bm=f(f(f(f(f(f(ag*bh)+f(ae*bj))-f(f(ax*bf)*f(1-bf)))-ay)*g)/.009999999776482582);
const bn=f(f(f(bf-ah)*ab)/.009999999776482582);
const bp=f(f(c*bn-d*bm)+f(bk*e));
const bq=f(f(d*bk-b*bn)+f(bm*e));
const bu=f(f(b*bm-c*bk)+f(bn*e));
const bv=f(C[1]+f(az+f(f(c*be-d*bd)*2)));
const bw=f(C[2]+f(ba+f(f(d*bc-b*be)*2)));
const bx=f(C[3]+f(bb+f(f(b*bd-c*bc)*2)));
const bz=f(bk+f(f(c*bu-d*bq)*2));
const ca=f(bm+f(f(d*bp-b*bu)*2));
const cb=f(bn+f(f(b*bq-c*bp)*2));
const cc=f(S[o+8]+f(S[o+9]*u));
S[o+0]=bv;
S[o+1]=bw;
S[o+2]=bx;
S[o+4]=bz;
S[o+5]=ca;
S[o+6]=cb;
S[o+3]=v;
S[o+8]=cc;
return true;
}
function draw16(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0;
const j=L[4];
const k=L[5];
const m=L[6];
const n=f(f(f(C[23]-16)*8)+.10000000149011612)|0;
const p=(n&2)!==0;
const q=(n&1)!==0;
{
if(p||(n&4)!==0||q){
const u=C[15]>.019999999552965164?C[15]:.019999999552965164;
const v=C[16]>.019999999552965164?C[16]:.019999999552965164;
const w=C[17]>.019999999552965164?C[17]:.019999999552965164;
const aa=p?.20000000298023224:.5;
g=f(m*(q?f(1/w):f(f(1*(1-aa)+w*aa)/w)));
e=f(k*(q?f(1/v):f(f(1*(1-aa)+v*aa)/v)));
d=f(j*(q?f(1/u):f(f(1*(1-aa)+u*aa)/u)));
}else{
g=m;
e=k;
d=j;
}
}
const ab=S[o+10];
const ac=false?f(f(floor(f(ab*0))+.5)/0):ab;
const ad=f(ac*0);
const ae=false?f(part(f(f(sin(f(f(f(ad+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const af=C[8];
const ag=C[19];
const ah=C[29];
const aj=C[30];
const ak=C[20]>.05000000074505806?C[20]:.05000000074505806;
const am=f(1-unit(f(f(most(f(f(S[o+3]-(aj!==0?f(f((aj<0?f(-1-aj):floor(f((false?f(part(f(f(sin(f(f(f(ad+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625))))*aj)))+.019999999552965164)*100):0))*1),0)+f(f(f(part(f(ae*17)))/60)*f((false?f(most(floor(f(f(0*ak)+.5)),1)/0):ak)*most(f(C[0]*60),1))))/C[27])));
const an=floor(f(ac*C[24]));
const ap=f(f(f(f(f(L[0]*ag)/most(f(af*ag),.00009999999747378752))*f(.550000011920929+f(.6499999761581421*f(part(f(f(sin(f(f(f(an+3)*12.989800453186035)+4.14139986038208)))*43758.546875))))))*f(.550000011920929+f(.8999999761581421*f(part(f(f(sin(f(f(f(floor(f(ae*7))+an)*12.989800453186035)+4.14139986038208)))*43758.546875))))))*f(.5+f(.5*unit(f(5*am)))));
{
if(ah>0){
h=f(6.2831854820251465*(false?f(part(f(f(sin(f(f(f(ad+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ae*3.0999999046325684))))));
c=f(ah*f(10*af));
b=ap;
a=ap;
}else{
h=L[7];
c=ap;
b=ap;
a=ap;
}
}
const aq=f(L[3]*f(unit(f(am*9))*unit(f(f(1-am)*14))));
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=aq;
L[7]=h;
return true;
}
function update17(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[25];
const g=C[30];
const h=S[o+10];
const j=C[20]>.05000000074505806?C[20]:.05000000074505806;
const k=false?0:f(C[0]*f((false?f(most(floor(f(f(0*j)+.5)),1)/0):j)-1));
const m=f(S[o+3]+k);
const n=false?f(f(floor(f(h*0))+.5)/0):h;
const p=f(n*0);
const q=false?f(part(f(f(sin(f(f(f(p+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*2309.429931640625)));
const u=f(C[8]*C[19]);
const v=f(C[24]*f(sqrt(f(.05999999865889549+f(.9399999976158142*q)))));
const w=f(6.2831854820251465*f(n+f(f(C[26]*f(.6000000238418579+f(.800000011920929*(false?f(part(f(f(sin(f(f(f(p+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*127.62999725341797)))))))*most(f(f(m-(g!==0?f(f((g<0?f(-1-g):floor(f(q*g)))+.019999999552965164)*100):0))*1),0))));
const aa=f(cos(w));
const ab=f(sin(w));
const ac=f(f(v*aa)*u);
const ad=f(f(.5*e)*u);
const ae=f(f(v*ab)*u);
const af=f(f(b*ae-c*ad)+f(ac*d));
const ag=f(f(c*ac-a*ae)+f(ad*d));
const ah=f(f(a*ad-b*ac)+f(ae*d));
const aj=f(f(-C[27]*v)/e);
const ak=f(aj*aa);
const am=f(aj*ab);
const an=sqrt(ak*ak+1*1+am*am);
const ap=f(ak/an);
const aq=f(1/an);
const au=f(am/an);
const av=f(f(b*au-c*aq)+f(ap*d));
const aw=f(f(c*ap-a*au)+f(aq*d));
const ax=f(f(a*aq-b*ap)+f(au*d));
const ay=f(C[1]+f(ac+f(f(b*ah-c*ag)*2)));
const az=f(C[2]+f(ad+f(f(c*af-a*ah)*2)));
const ba=f(C[3]+f(ae+f(f(a*ag-b*af)*2)));
const bb=f(ap+f(f(b*ax-c*aw)*2));
const bc=f(aq+f(f(c*av-a*ax)*2));
const bd=f(au+f(f(a*aw-b*av)*2));
const be=f(S[o+8]+f(S[o+9]*k));
S[o+0]=ay;
S[o+1]=az;
S[o+2]=ba;
S[o+4]=bb;
S[o+5]=bc;
S[o+6]=bd;
S[o+3]=m;
S[o+8]=be;
return true;
}
function draw17(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-17)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=S[o+10];
const v=f((false?f(f(floor(f(u*0))+.5)/0):u)*0);
const w=false?f(part(f(f(sin(f(f(f(v+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*127.62999725341797)));
const aa=C[30];
const ab=aa!==0?f(f((aa<0?f(-1-aa):floor(f((false?f(part(f(f(sin(f(f(f(v+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*2309.429931640625))))*aa)))+.019999999552965164)*100):0;
const ac=f(sin(f(3.141590118408203*unit(f(most(f(f(S[o+3]-ab)*1),0)/most(f(f(S[o+7]-ab)*1),.0010000000474974513))))));
const ad=f(L[0]*f(.6499999761581421+f(.699999988079071*w)));
const ae=f(C[25]*f(C[8]*C[19]));
const af=f(L[3]*f(f(ac*ac)*f(.550000011920929+f(.8999999761581421*(false?f(part(f(f(sin(f(f(f(v+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(u*41.16999816894531)+f(w*3.0999999046325684)))))))));
L[0]=ad;
L[1]=ae;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=af;
return true;
}
function update18(S,o,R,i,C,t){
let a=0,b=0;
const c=C[30];
const d=S[o+9];
const e=S[o+10];
const g=C[20]>.05000000074505806?C[20]:.05000000074505806;
const h=false?0:f(C[0]*f((false?f(most(floor(f(f(0*g)+.5)),1)/0):g)-1));
const j=f(S[o+3]+h);
const k=false?f(f(floor(f(e*0))+.5)/0):e;
const m=f(k*0);
const n=false?f(part(f(f(sin(f(f(f(m+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*127.62999725341797)));
const p=false?f(part(f(f(sin(f(f(f(m+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*2309.429931640625)));
const q=most(f(f(j-(c!==0?f(f((c<0?f(-1-c):floor(f(p*c)))+.019999999552965164)*100):0))*1),0);
const u=most(f(C[24]*f(C[8]*C[19])),.009999999776482582);
const v=f(f(6.2831854820251465*k)+f(f(f(C[26]*(n<.5?1:-.6000000238418579))*q)/u));
{
if(C[27]>0){
b=0;
a=v;
}else{
b=d;
a=f(S[o+8]+f(d*h));
}
}
const w=C[4];
const aa=C[5];
const ab=C[6];
const ac=C[7];
const ad=f(u+f(C[28]*f(p-.5)));
const ae=f(ad*f(cos(v)));
const af=f(ad*f(sin(v)));
const ag=-f(f(C[25]*f(.6000000238418579+f(.800000011920929*(false?f(part(f(f(sin(f(f(f(m+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(e*41.16999816894531)+f(n*3.0999999046325684))))))))+f(C[29]*q));
const ah=f(f(aa*ag-ab*af)+f(ae*ac));
const aj=f(f(ab*ae-w*ag)+f(af*ac));
const ak=f(f(w*af-aa*ae)+f(ag*ac));
const am=f(f(aa*0-ab*0)+0);
const an=f(f(ab*0-w*0)+0);
const ap=f(f(w*0-aa*0)+0);
const aq=f(C[1]+f(ae+f(f(aa*ak-ab*aj)*2)));
const au=f(C[2]+f(af+f(f(ab*ah-w*ak)*2)));
const av=f(C[3]+f(ag+f(f(w*aj-aa*ah)*2)));
const aw=f(0+f(f(aa*ap-ab*an)*2));
const ax=f(0+f(f(ab*am-w*ap)*2));
const ay=f(0+f(f(w*an-aa*am)*2));
S[o+0]=aq;
S[o+1]=au;
S[o+2]=av;
S[o+4]=aw;
S[o+5]=ax;
S[o+6]=ay;
S[o+3]=j;
S[o+8]=a;
S[o+9]=b;
return true;
}
function draw18(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0;
const h=L[4];
const j=L[5];
const k=L[6];
const m=f(f(f(C[23]-18)*8)+.10000000149011612)|0;
const n=(m&2)!==0;
const p=(m&1)!==0;
{
if(n||(m&4)!==0||p){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=n?.20000000298023224:.5;
g=f(k*(p?f(1/v):f(f(1*(1-w)+v*w)/v)));
e=f(j*(p?f(1/u):f(f(1*(1-w)+u*w)/u)));
d=f(h*(p?f(1/q):f(f(1*(1-w)+q*w)/q)));
}else{
g=k;
e=j;
d=h;
}
}
const aa=S[o+10];
const ab=f((false?f(f(floor(f(aa*0))+.5)/0):aa)*0);
const ac=false?f(part(f(f(sin(f(f(f(ab+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(aa*127.62999725341797)));
const ad=C[8];
const ae=C[27];
const af=f(ad*C[19]);
const ag=f(f(f(L[0]/(af>.00009999999747378752?af:.00009999999747378752))*ad)*f(.6000000238418579+f(.800000011920929*ac)));
{
if(ae>0){
c=ag;
b=f(f(f(f(6.2831854820251465*C[24])*af)/ae)*f(.6000000238418579+f(.8999999761581421*(false?f(part(f(f(sin(f(f(f(ab+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(aa*41.16999816894531)+f(ac*3.0999999046325684))))))));
a=ag;
}else{
c=ag;
b=ag;
a=ag;
}
}
const ah=false?f(part(f(f(sin(f(f(f(ab+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(aa*2309.429931640625)));
const aj=C[30];
const ak=aj!==0?f(f((aj<0?f(-1-aj):floor(f(ah*aj)))+.019999999552965164)*100):0;
const am=f(sin(f(3.141590118408203*unit(f(most(f(f(S[o+3]-ak)*1),0)/most(f(f(S[o+7]-ak)*1),.0010000000474974513))))));
const an=f(L[3]*f(f(am*am)*f(.3499999940395355+f(.6499999761581421*ah))));
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=an;
return true;
}
function update19(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[26];
const j=C[29];
const k=C[30];
const m=false?36:true?e:0;
const n=m>0;
const p=S[o+10];
const q=f(S[o+3]+0);
const u=n?f(f(floor(f(p*m))+.5)/m):p;
const v=false?f(f(3*j)/h):true?f(f(e*C[28])/abs(h)):0;
const w=C[20]>.05000000074505806?C[20]:.05000000074505806;
const aa=f(C[8]*C[19]);
const ab=sign(h);
const ac=f(6.2831854820251465*f(f(u+f(most(f(f(q-(k!==0?f(f((k<0?f(-1-k):floor(f((n?f(part(f(f(sin(f(f(f(f(u*m)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(p*2309.429931640625))))*k)))+.019999999552965164)*100):0))*(true?v>0?f(most(floor(f(f(v*w)+.5)),1)/v):w:1)),0)/h))-f(ab*(j>0?f(f(f(f(floor(j)+.5)*f(j-floor(j)))*.8500000238418579)-f(.10999999940395355/g)):0))));
const ad=f(cos(ac));
const ae=f(sin(ac));
const af=f(g*f(1+f(.05000000074505806*f(sin(f(3*ac))))));
const ag=f(2*ac);
const ah=f(f(f(ad*af)+0)*aa);
const aj=f(f(f(0*af)+f(C[27]+f(.05000000074505806*f(sin(ag)))))*aa);
const ak=f(f(f(ae*af)+0)*aa);
const am=f(f(b*ak-c*aj)+f(ah*d));
const an=f(f(c*ah-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ah)+f(ak*d));
const aq=f(f(-ae*ab)+f(ad*.10000000149011612));
const au=f(f(f(.10000000149011612*f(cos(ag)))*ab)+f(0*.10000000149011612));
const av=f(f(ad*ab)+f(ae*.10000000149011612));
const aw=sqrt(aq*aq+au*au+av*av);
const ax=f(aq/aw);
const ay=f(au/aw);
const az=f(av/aw);
const ba=f(f(b*az-c*ay)+f(ax*d));
const bb=f(f(c*ax-a*az)+f(ay*d));
const bc=f(f(a*ay-b*ax)+f(az*d));
const bd=f(C[1]+f(ah+f(f(b*ap-c*an)*2)));
const be=f(C[2]+f(aj+f(f(c*am-a*ap)*2)));
const bf=f(C[3]+f(ak+f(f(a*an-b*am)*2)));
const bg=f(ax+f(f(b*bc-c*bb)*2));
const bh=f(ay+f(f(c*ba-a*bc)*2));
const bj=f(az+f(f(a*bb-b*ba)*2));
const bk=f(S[o+8]+f(S[o+9]*0));
S[o+0]=bd;
S[o+1]=be;
S[o+2]=bf;
S[o+4]=bg;
S[o+5]=bh;
S[o+6]=bj;
S[o+3]=q;
S[o+8]=bk;
return true;
}
function draw19(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0;
const p=L[4];
const q=L[5];
const u=L[6];
const v=f(f(f(C[23]-19)*8)+.10000000149011612)|0;
const w=(v&2)!==0;
const aa=(v&1)!==0;
{
if(w||(v&4)!==0||aa){
const ab=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ac=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ad=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ae=w?.20000000298023224:.5;
j=f(u*(aa?f(1/ad):f(f(1*(1-ae)+ad*ae)/ad)));
k=f(q*(aa?f(1/ac):f(f(1*(1-ae)+ac*ae)/ac)));
m=f(p*(aa?f(1/ab):f(f(1*(1-ae)+ab*ae)/ab)));
}else{
j=u;
k=q;
m=p;
}
}
l1:{
const af=L[7];
const ag=S[o+4];
const ah=S[o+5];
const aj=S[o+6];
const ak=most(f(sqrt(ag*ag+ah*ah+aj*aj)),.00009999999747378752);
const am=f(ah/ak);
const an=f(1-f(am*am));
const ap=f(cos(af));
const aq=f(am*.9900000095367432);
const au=f(ap*ap);
const av=f(sin(af));
const aw=f(f(f(.019321000203490257*av)*av)+au);
const ax=f(f(f(ap*aq)+f(sqrt(most(f(f(f(au*aq)*aq)-f(aw*f(f(aq*aq)-f(f(an*.13899999856948853)*.13899999856948853)))),0))))/aw);
{
if(an<.019999999552965164||ax<.00009999999747378752){
h=af;
n=unit(ax);
break l1;
}
}
const ay=f(ag/ak);
const az=f(aj/ak);
const ba=f(-av*ax);
const bb=f(ap*ax);
const bc=f(S[o+0]-C[1]);
const bd=f(S[o+1]-C[2]);
const be=f(S[o+2]-C[3]);
const bf=f(f(bb-aq)/.13899999856948853);
const bg=f(f(f(ba*ay)+f(bf*az))/an);
const bh=f(f(f(ba*az)-f(bf*ay))/an);
const bj=f(bc*-bh+be*bg);
const bk=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bc*bc+bd*bd+be*be))))+f(bj*.9900000095367432))-f(bd*.13899999856948853)),1);
const bm=f(f(bf*.9900000095367432)-f(am*.13899999856948853));
const bn=f(ba-f(f(f(bc*bg+be*bh)/bk)*bm));
const bp=f(bb-f(f(f(f(bj*.13899999856948853)+f(bd*.9900000095367432))/bk)*bm));
h=f(atan2(-bn,bp));
n=least(f(sqrt(bn*bn+bp*bp)),1);
}
const bq=L[0];
const bu=L[2];
const bv=C[20];
const bw=C[24];
const bx=C[25];
const bz=C[26];
const ca=C[28];
const cb=C[29];
const cc=C[30];
const cd=false?36:true?bw:0;
const ce=cd>0;
const cf=S[o+10];
const cg=ce?f(f(floor(f(cf*cd))+.5)/cd):cf;
const ch=cc!==0?f(f((cc<0?f(-1-cc):floor(f((ce?f(part(f(f(sin(f(f(f(f(cg*cd)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(cf*2309.429931640625))))*cc)))+.019999999552965164)*100):0;
const cj=false?f(f(3*cb)/bz):true?f(f(bw*ca)/abs(bz)):0;
const ck=bv>.05000000074505806?bv:.05000000074505806;
const cm=true?cj>0?f(most(floor(f(f(cj*ck)+.5)),1)/cj):ck:1;
const cn=most(f(f(S[o+3]-ch)*cm),0);
const cp=f(cg+f(cn/bz));
{
if(cb>0){
g=j;
e=k;
d=m;
c=bu;
b=f(f(f(f(f(6.2831854820251465*bx)*f(cb-floor(cb)))*1.350000023841858)*f(C[8]*C[19]))*n);
a=bq;
}else{
const cq=f(f(part(f(2*cp)))-.5);
const cu=f(1+f(2.200000047683716*f(exp(f(f(-cq*cq)*90)))));
g=f(j*cu);
e=f(k*cu);
d=f(m*cu);
c=bu;
b=f(L[1]*(n>.1599999964237213?n:.1599999964237213));
a=f(bq*.25);
}
}
const cv=unit(f(f(-f(sin(f(6.2831854820251465*f(cp-f(sign(bz)*(cb>0?f(f(f(f(floor(cb)+.5)*f(cb-floor(cb)))*.8500000238418579)-f(.10999999940395355/bx)):0))))))-.3499999940395355)/.5));
const cw=false?f(f(3*cb)/bz):true?f(f(bw*ca)/abs(bz)):0;
const cx=bv>.05000000074505806?bv:.05000000074505806;
const cy=f(ca*(cw>0?f(most(floor(f(f(cw*cx)+.5)),1)/cw):cx));
const cz=f(.5*cy);
const da=floor(f(cg*bw));
const db=f(da+f(sign(bz)*floor(f(f(f(bw*cy)/abs(bz))+.5))));
const dc=most(f(most(f(f(S[o+7]-ch)*cm),.0010000000474974513)-f(cy*1.5)),.009999999776482582);
const dd=f(1-f(pow(f(1-f(L[3]*f(1-f(.800000011920929*f(f(cv*cv)*f(3-f(2*cv))))))),unit(f(least(f(cn-f(cz*f(part(f(.6180340051651001*da))))),f(f(f(cy+f(cz*f(part(f(.6180340051651001*f(db-f(bw*floor(f(db/bw)))))))))+dc)-cn))/dc)))));
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=dd;
L[7]=h;
return true;
}
function update20(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[19];
const g=C[26];
const h=C[28];
const j=C[29];
const k=C[30];
const m=S[o+10];
const n=C[20]>.05000000074505806?C[20]:.05000000074505806;
const p=false?0:f(C[0]*f((false?f(most(floor(f(f(0*n)+.5)),1)/0):n)-1));
const q=f(S[o+3]+p);
const u=false?f(f(floor(f(m*0))+.5)/0):m;
const v=f(u*0);
const w=false?f(part(f(f(sin(f(f(f(v+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)));
const aa=false?f(part(f(f(sin(f(f(f(v+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const ab=most(f(f(q-(k!==0?f(f((k<0?f(-1-k):floor(f(aa*k)))+.019999999552965164)*100):0))*1),0);
const ac=f(6.2831854820251465*u);
const ad=f(cos(ac));
const ae=f(sin(ac));
const af=f(-C[24]*f(.3499999940395355+f(.8999999761581421*aa)));
const ag=f(f(abs(af)*C[25])*f(.25+f(.949999988079071*f(sqrt(w)))));
const ah=f(ag*ad);
const aj=f(ag*f(ae+.25));
const ak=f(exp(f(-h*ab)));
const am=f(f(1-ak)/h);
const an=f(f(f(f(f(f(ad*j)*w)+f(ah*am))-0)*e)+0);
const ap=f(f(f(f(f(f(ae*j)*w)+f(aj*am))-f(f(f(.5*g)*ab)*ab))*e)+0);
const aq=f(f(f(f(f(f(0*j)*w)+f(af*am))-0)*e)+f(C[27]*f(10*C[8])));
const au=f(f(b*aq-c*ap)+f(an*d));
const av=f(f(c*an-a*aq)+f(ap*d));
const aw=f(f(a*ap-b*an)+f(aq*d));
const ax=f(f(f(ah*ak)-0)*e);
const ay=f(f(f(aj*ak)-f(g*ab))*e);
const az=f(f(f(af*ak)-0)*e);
const ba=f(f(b*az-c*ay)+f(ax*d));
const bb=f(f(c*ax-a*az)+f(ay*d));
const bc=f(f(a*ay-b*ax)+f(az*d));
const bd=f(C[1]+f(an+f(f(b*aw-c*av)*2)));
const be=f(C[2]+f(ap+f(f(c*au-a*aw)*2)));
const bf=f(C[3]+f(aq+f(f(a*av-b*au)*2)));
const bg=f(ax+f(f(b*bc-c*bb)*2));
const bh=f(ay+f(f(c*ba-a*bc)*2));
const bj=f(az+f(f(a*bb-b*ba)*2));
const bk=f(S[o+8]+f(S[o+9]*p));
S[o+0]=bd;
S[o+1]=be;
S[o+2]=bf;
S[o+4]=bg;
S[o+5]=bh;
S[o+6]=bj;
S[o+3]=q;
S[o+8]=bk;
return true;
}
function draw20(L,S,o,C,t){
let a=0,b=0,c=0;
const d=L[4];
const e=L[5];
const g=L[6];
const h=f(f(f(C[23]-20)*8)+.10000000149011612)|0;
const j=(h&2)!==0;
const k=(h&1)!==0;
{
if(j||(h&4)!==0||k){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=j?.20000000298023224:.5;
c=f(g*(k?f(1/p):f(f(1*(1-q)+p*q)/p)));
b=f(e*(k?f(1/n):f(f(1*(1-q)+n*q)/n)));
a=f(d*(k?f(1/m):f(f(1*(1-q)+m*q)/m)));
}else{
c=g;
b=e;
a=d;
}
}
const u=S[o+10];
const v=f((false?f(f(floor(f(u*0))+.5)/0):u)*0);
const w=C[19];
const aa=f(f(w/most(f(C[8]*w),.00009999999747378752))*f(.6000000238418579+f(.800000011920929*(false?f(part(f(f(sin(f(f(f(v+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(u*41.16999816894531)+f((false?f(part(f(f(sin(f(f(f(v+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(u*127.62999725341797))))*3.0999999046325684))))))));
const ab=f(L[0]*aa);
const ac=f(L[1]*aa);
const ad=f(L[2]*aa);
L[0]=ab;
L[1]=ac;
L[2]=ad;
L[4]=a;
L[5]=b;
L[6]=c;
return true;
}
function spawn21(S,o,R,i,C,t){
let a=0;
const b=R[i];
const c=imul((b>>>(((b>>>28)+4|0)&31)|0)^b,277803737);
const d=f(f((c>>>22^c)>>>0)*2.3283064365386963e-10);
const e=C[28];
const g=C[30];
{
if(true&&e>0){
const h=C[20]>.05000000074505806?C[20]:.05000000074505806;
const j=true?f(most(floor(f(f(1*h)+.5)),1)/1):h;
a=clamp(floor(f(f(f(1-abs(f(f(2*f(part(f(f(f(j*C[27])+f(f(j*C[26])/e))+.25))))-1)))*g)+.009999999776482582)),0,f(g-1));
}else{
a=g<0?f(-1-g):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(d*0))+.5)/0):d)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(d*2309.429931640625))))*g));
}
}
const k=g!==0?f(f(a+.019999999552965164)*100):0;
const m=f(S[o+7]+k);
const n=imul(b,747796405)+-1403630843|0;
S[o+3]=k;
S[o+7]=m;
S[o+10]=d;
R[i]=n;
return true;
}
function update21(S,o,R,i,C,t){
let a=0;
const b=C[20];
const c=C[26];
const d=C[27];
const e=C[28];
const g=C[30];
const h=S[o+10];
{
if(true&&e>0){
const j=b>.05000000074505806?b:.05000000074505806;
const k=true?f(most(floor(f(f(1*j)+.5)),1)/1):j;
a=clamp(floor(f(f(f(1-abs(f(f(2*f(part(f(f(f(k*d)+f(f(k*c)/e))+.25))))-1)))*g)+.009999999776482582)),0,f(g-1));
}else{
a=g<0?f(-1-g):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(h*0))+.5)/0):h)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(h*2309.429931640625))))*g));
}
}
const m=C[4];
const n=C[5];
const p=C[6];
const q=C[7];
const u=f(S[o+3]+0);
const v=b>.05000000074505806?b:.05000000074505806;
const w=f(C[8]*C[19]);
const aa=b>.05000000074505806?b:.05000000074505806;
const ab=f(0*w);
const ac=f(f(C[24]+f(f(1-(0<e?0:1))*f(f(.05000000074505806*f(sin(f(f(12.566370964050293*(e>0?f(f((true?f(most(floor(f(f(1*aa)+.5)),1)/1):aa)*d)+f(most(f(f(u-(g!==0?f(f(a+.019999999552965164)*100):0))*(true?true?f(most(floor(f(f(1*v)+.5)),1)/1):v:1)),0)/e)):0))+.8999999761581421))))+f(.006000000052154064*f((f(part(f(f(.5*floor(f(f(d*e)/c)))+.10000000149011612)))<.5?0:1)-.5)))))*w);
const ad=f(0*w);
const ae=f(f(n*ad-p*ac)+f(ab*q));
const af=f(f(p*ab-m*ad)+f(ac*q));
const ag=f(f(m*ac-n*ab)+f(ad*q));
const ah=f(f(n*0-p*0)+0);
const aj=f(f(p*0-m*0)+0);
const ak=f(f(m*0-n*0)+0);
const am=f(C[1]+f(ab+f(f(n*ag-p*af)*2)));
const an=f(C[2]+f(ac+f(f(p*ae-m*ag)*2)));
const ap=f(C[3]+f(ad+f(f(m*af-n*ae)*2)));
const aq=f(0+f(f(n*ak-p*aj)*2));
const au=f(0+f(f(p*ah-m*ak)*2));
const av=f(0+f(f(m*aj-n*ah)*2));
const aw=f(S[o+8]+f(S[o+9]*0));
S[o+0]=am;
S[o+1]=an;
S[o+2]=ap;
S[o+4]=aq;
S[o+5]=au;
S[o+6]=av;
S[o+3]=u;
S[o+8]=aw;
S[o+9]=0;
return true;
}
function draw21(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0;
const m=C[20];
const n=C[26];
const p=C[27];
const q=C[28];
const u=C[30];
const v=S[o+10];
{
if(true&&q>0){
const w=m>.05000000074505806?m:.05000000074505806;
const aa=true?f(most(floor(f(f(1*w)+.5)),1)/1):w;
k=clamp(floor(f(f(f(1-abs(f(f(2*f(part(f(f(f(aa*p)+f(f(aa*n)/q))+.25))))-1)))*u)+.009999999776482582)),0,f(u-1));
}else{
k=u<0?f(-1-u):floor(f((false?f(part(f(f(sin(f(f(f(f((false?f(f(floor(f(v*0))+.5)/0):v)*0)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(v*2309.429931640625))))*u));
}
}
const ab=f(f(f(C[23]-21)*8)+.10000000149011612)|0;
const ac=(ab&2)!==0;
const ad=(ab&1)!==0;
const ae=L[4];
const af=L[5];
const ag=L[6];
{
if(ac||(ab&4)!==0||ad){
const ah=C[15]>.019999999552965164?C[15]:.019999999552965164;
const aj=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ak=C[17]>.019999999552965164?C[17]:.019999999552965164;
const am=ac?.20000000298023224:.5;
g=f(ag*(ad?f(1/ak):f(f(1*(1-am)+ak*am)/ak)));
e=f(af*(ad?f(1/aj):f(f(1*(1-am)+aj*am)/aj)));
d=f(ae*(ad?f(1/ah):f(f(1*(1-am)+ah*am)/ah)));
}else{
g=ag;
e=af;
d=ae;
}
}
const an=u!==0?f(f(k+.019999999552965164)*100):0;
const ap=m>.05000000074505806?m:.05000000074505806;
const aq=true?true?f(most(floor(f(f(1*ap)+.5)),1)/1):ap:1;
const au=most(f(f(S[o+3]-an)*aq),0);
const av=most(f(f(S[o+7]-an)*aq),.0010000000474974513);
const aw=m>.05000000074505806?m:.05000000074505806;
const ax=true?f(most(floor(f(f(1*aw)+.5)),1)/1):aw;
const ay=L[1];
const az=L[2];
const ba=L[3];
const bb=unit(f(least(au,f(av-au))/most(f(av-f(n*ax)),.009999999776482582)));
const bc=f(L[0]*C[25]);
{
if(q>0){
const bd=f(6.2831854820251465*f(f(ax*p)+f(au/q)));
const be=unit(f(6*bb));
const bf=f(.017453299835324287*C[29]);
j=f(.029999999329447746*f(cos(bd)));
h=f(ba*f(f(pow(bb,.47999998927116394))*f(f(be*be)*f(3-f(2*be)))));
c=az;
b=ay;
a=f(bc*f(f(cos(f(bf*f(sin(bd)))))/f(cos(f(bf*f(sin(f(3.141590118408203*f(f(f(clamp(floor(f(f(f(1-abs(f(f(2*f(part(f(f(f(ax*p)+f(f(ax*n)/q))+.25))))-1)))*u)+.009999999776482582)),0,f(u-1))+.5)/u)-.5)))))))));
}else{
j=L[7];
h=f(ba*bb);
c=az;
b=ay;
a=bc;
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
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn0,update1,draw1],2:[spawn0,update2,draw2],3:[spawn0,update3,draw3],4:[spawn0,update4,draw4],5:[spawn5,update5,draw5],6:[spawn0,update6,draw6],7:[spawn0,update7,draw7],8:[spawn0,update8,draw8],9:[spawn0,update9,draw9],10:[spawn10,update10,draw10],11:[spawn0,update11,draw11],12:[spawn0,update12,draw12],13:[spawn5,update13,draw13],14:[spawn14,update14,draw14],15:[spawn0,update15,draw15],16:[spawn0,update16,draw16],17:[spawn0,update17,draw17],18:[spawn0,update18,draw18],19:[spawn5,update19,draw19],20:[spawn0,update20,draw20],21:[spawn21,update21,draw21]};
