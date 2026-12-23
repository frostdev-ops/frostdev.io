// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-fields.spv. Do not edit.
const f=Math.fround;
const sin=Math.sin;
const cos=Math.cos;
const atan2=Math.atan2;
const exp=Math.exp;
const log=Math.log;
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
const c=f(C[1]+0);
const d=f(C[2]+0);
const e=f(C[3]+0);
const g=f(S[o+7]+1000);
const h=f(f((b>>>22^b)>>>0)*2.3283064365386963e-10);
const j=imul(a,747796405)+-1403630843|0;
S[o+0]=c;
S[o+1]=d;
S[o+2]=e;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+7]=g;
S[o+8]=0;
S[o+9]=0;
S[o+10]=h;
R[i]=j;
return true;
}
function update0(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=false,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=false,ag=false,ah=false,aj=0,ak=0,am=0,an=0,ap=0,aq=0,ay=0;
l0:{
const au=S[o+10];
const av=C[0];
const aw=C[24];
const ax=f(av*(C[20]>.05000000074505806?C[20]:.05000000074505806));
ay=f(S[o+8]+ax);
const az=true?f(f(floor(f(au*17))+.5)/17):au;
const ba=f(az*17);
const bb=true?f(part(f(f(sin(f(f(f(ba+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(az*127.62999725341797)));
const bc=true?f(part(f(f(sin(f(f(f(ba+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(az*2309.429931640625)));
const bd=true?f(part(f(f(sin(f(f(f(ba+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(az*41.16999816894531)+f(bb*3.0999999046325684))));
const be=f(C[8]*C[19]);
const bf=true&&f(part(f(bb*7.300000190734863)))<.18000000715255737;
const bg=f(6.2831854820251465*az);
const bh=f(C[25]*(1-bb)+C[26]*bb);
const bj=f(C[27]*(1-bd)+C[28]*bd);
const bk=f(bg+f(1.5*f(bc-.5)));
const bm=f(cos(bk));
{
if(bf){
c=f(f(-1.350000023841858*aw)*bm);
b=f(bh*f(.44999998807907104+f(.5*bd)));
a=f(aw*(bc<.5?-1.2999999523162842:1.2999999523162842));
}else{
c=f(bj*bm);
b=f(.029999999329447746/(be>.0010000000474974513?be:.0010000000474974513));
a=f(bj*f(sin(bk)));
}
}
const bn=S[o+0];
const bp=S[o+1];
const bq=S[o+2];
const bu=S[o+4];
const bv=S[o+5];
const bw=S[o+6];
const bx=S[o+7];
const bz=f(most(f(bx-1000),.009999999776482582)-ay);
{
if(bz<=0){
v=false;
u=bx;
q=S[o+3];
p=bw;
n=bv;
m=bu;
k=bq;
j=bp;
h=bn;
break l0;
}
}
const ca=C[1];
const cb=C[2];
const cc=C[3];
const cd=C[4];
const ce=C[5];
const cf=C[6];
const cg=C[7];
const ch=true?f(part(f(au*6151.7001953125))):f(part(f(f(bb*53.709999084472656)+f(bc*11.300000190734863))));
const cj=f(aw*f(cos(bg)));
const ck=f(f(.699999988079071*aw)*f(sin(bg)));
const cm=f(f(ce*ck-cf*bh)+f(cj*cg));
const cn=f(f(cf*cj-cd*ck)+f(bh*cg));
const cp=f(f(cd*bh-ce*cj)+f(ck*cg));
const cq=f(ca+f(f(cj+f(f(ce*cp-cf*cn)*2))*be));
const cu=f(cb+f(f(bh+f(f(cf*cm-cd*cp)*2))*be));
const cv=f(cc+f(f(ck+f(f(cd*cn-ce*cm)*2))*be));
const cw=f(cj-c);
const cx=f(bh-b);
const cy=f(ck-a);
const cz=f(f(f(sqrt(cw*cw+cx*cx+cy*cy))*f(1.059999942779541+f(C[29]*f(.25+f(.75*f(part(f(ch*3.700000047683716))))))))*be);
const da=bz<.6000000238418579&&!bf;
const db=f(f(ce*a-cf*b)+f(c*cg));
const dc=f(f(cf*c-cd*a)+f(b*cg));
const dd=f(f(cd*b-ce*c)+f(a*cg));
const de=f(ca+f(f(c+f(f(ce*dd-cf*dc)*2))*be));
const df=f(cb+f(f(b+f(f(cf*db-cd*dd)*2))*be));
const dg=f(cc+f(f(a+f(f(cd*dc-ce*db)*2))*be));
{
if(ay<.3400000035762787){
const dh=unit(f(ay/.3400000035762787));
const dj=f(f(dh*dh)*f(3-f(2*dh)));
w=bx;
af=da;
ae=f(f(cq*(1-dj)+de*dj)+0);
ad=f(f(cu*(1-dj)+df*dj)+f(f(.2199999988079071*f(sin(f(3.1415927410125732*dj))))*cz));
ac=f(f(cv*(1-dj)+dg*dj)+0);
}else{
const dk=f(cb+.019999999552965164);
const dm=f(av+.5);
const dn=f(bn-f(bu*dm));
const dp=f(bp-f(bv*dm));
const dq=f(bq-f(bw*dm));
{
if(bz>.6000000238418579){
{
if(bf){
g=de;
e=df;
d=dg;
}else{
g=dn;
e=dp;
d=dq;
}
}
const du=f(g-cq);
const dv=f(e-cu);
const dw=f(d-cv);
const dx=f(sqrt(du*du+dv*dv+dw*dw));
{
if(dx>cz){
const dy=f(cz/dx);
ab=f(bx-f(1.600000023841858*ax));
ah=true;
ak=f(cq+f(du*dy));
an=f(cu+f(dv*dy));
aq=f(cv+f(dw*dy));
}else{
ab=bx;
ah=da;
ak=g;
an=e;
aq=d;
}
}
aa=ab;
ag=ah;
aj=ak;
am=most(an,dk);
ap=aq;
}else{
const dz=f(.44999998807907104+f(f(.3499999940395355*f(sin(f(5*f(.6000000238418579-bz)))))*f(ch-.5)));
const ea=f(1-f(exp(f(-7*ax))));
aa=bx;
ag=da;
aj=f(dn*(1-ea)+f(f(cq*(1-dz)+de*dz)-0)*ea);
am=most(f(dp*(1-ea)+f(f(cu*(1-dz)+df*dz)-f(.30000001192092896*cz))*ea),dk);
ap=f(dq*(1-ea)+f(f(cv*(1-dz)+dg*dz)-0)*ea);
}
}
w=aa;
af=ag;
ae=aj;
ad=am;
ac=ap;
}
}
const eb=f(cq-ae);
const ec=f(cu-ad);
const ed=f(cv-ac);
const ee=f(sqrt(eb*eb+ec*ec+ed*ed));
const ef=ee>.0010000000474974513?ee:.0010000000474974513;
const eg=f(f(.43299999833106995*f(sqrt(most(f(f(cz*cz)-f(ee*ee)),0))))*f(.44999998807907104*(1-f(f(sqrt(eb*eb+ed*ed))/ef))+1*f(f(sqrt(eb*eb+ed*ed))/ef)));
const eh=f(f((bf?eg:least(eg,f(f(.07999999821186066*ee)+f(.44999998807907104*abs(ec)))))*f(f(1+f(.2199999988079071*f(sin(f(f(1.899999976158142*ay)+f(40*ch))))))+f(.11999999731779099*f(sin(f(f(4.300000190734863*ay)+f(17*ch)))))))/ef);
v=true;
u=w;
q=f(f((false?f((C[30]>0?0:3)+(ch<.5?0:4)):af?7:eh<.01600000075995922?0:eh<.05000000074505806?1:eh<.0949999988079071?2:eh<.14499999582767487?3:eh<.1899999976158142?4:eh<.30000001192092896?5:6)+.5)*100);
p=ed;
n=ec;
m=eb;
k=f(f(cv+ac)*.5);
j=f(f(cu+ad)*.5);
h=f(f(cq+ae)*.5);
}
S[o+0]=h;
S[o+1]=j;
S[o+2]=k;
S[o+4]=m;
S[o+5]=n;
S[o+6]=p;
S[o+3]=q;
S[o+7]=u;
S[o+8]=ay;
S[o+9]=0;
return v;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,dg=0;
{
const v=S[o+8];
const w=f(f(f(C[23]-0)*8)+.10000000149011612)|0;
{
if((w&1)!==0){
k=true&&v>0;
}else{
k=true;
}
}
const aa=L[4];
const ab=L[5];
const ac=L[6];
const ad=(w&2)!==0;
{
if(ad||(w&4)!==0){
const ae=C[15]>.019999999552965164?C[15]:.019999999552965164;
const af=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ag=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ah=ad?.4000000059604645:.5;
h=f(ac*f(f(1*(1-ah)+ag*ah)/ag));
g=f(ab*f(f(1*(1-ah)+af*ah)/af));
e=f(aa*f(f(1*(1-ah)+ae*ah)/ae));
}else{
h=ac;
g=ab;
e=aa;
}
}
const aj=S[o+10];
const ak=true?f(f(floor(f(aj*17))+.5)/17):aj;
const am=f(ak*17);
const an=true?f(part(f(f(sin(f(f(f(am+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ak*127.62999725341797)));
const ap=true?f(part(f(f(sin(f(f(f(am+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ak*2309.429931640625)));
const aq=true?f(part(f(f(sin(f(f(f(am+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ak*41.16999816894531)+f(an*3.0999999046325684))));
const au=C[24];
const av=f(C[8]*C[19]);
const aw=true&&f(part(f(an*7.300000190734863)))<.18000000715255737;
const ax=f(6.2831854820251465*ak);
const ay=f(C[25]*(1-an)+C[26]*an);
const az=f(C[27]*(1-aq)+C[28]*aq);
const ba=f(ax+f(1.5*f(ap-.5)));
const bb=f(cos(ba));
{
if(aw){
u=f(f(-1.350000023841858*au)*bb);
q=f(ay*f(.44999998807907104+f(.5*aq)));
p=f(au*(ap<.5?-1.2999999523162842:1.2999999523162842));
}else{
u=f(az*bb);
q=f(.029999999329447746/(av>.0010000000474974513?av:.0010000000474974513));
p=f(az*f(sin(ba)));
}
}
const bc=S[o+4];
const bd=S[o+5];
const be=S[o+6];
l4:{
const bf=L[7];
const bg=most(f(sqrt(bc*bc+bd*bd+be*be)),.00009999999747378752);
const bh=f(bd/bg);
const bj=f(1-f(bh*bh));
const bk=f(cos(bf));
const bm=f(bh*.9779999852180481);
const bn=f(bk*bk);
const bp=f(sin(bf));
const bq=f(f(f(.0432640016078949*bp)*bp)+bn);
const bu=f(f(f(bk*bm)+f(sqrt(most(f(f(f(bn*bm)*bm)-f(bq*f(f(bm*bm)-f(f(bj*.20800000429153442)*.20800000429153442)))),0))))/bq);
{
if(bj<.019999999552965164||bu<.00009999999747378752){
n=unit(bu);
a=bf;
break l4;
}
}
const bv=f(bc/bg);
const bw=f(be/bg);
const bx=f(-bp*bu);
const bz=f(bk*bu);
const ca=f(S[o+0]-C[1]);
const cb=f(S[o+1]-C[2]);
const cc=f(S[o+2]-C[3]);
const cd=f(f(bz-bm)/.20800000429153442);
const ce=f(f(f(bx*bv)+f(cd*bw))/bj);
const cf=f(f(f(bx*bw)-f(cd*bv))/bj);
const cg=f(ca*-cf+cc*ce);
const ch=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ca*ca+cb*cb+cc*cc))))+f(cg*.9779999852180481))-f(cb*.20800000429153442)),1);
const cj=f(f(cd*.9779999852180481)-f(bh*.20800000429153442));
const ck=f(bx-f(f(f(ca*ce+cc*cf)/ch)*cj));
const cm=f(bz-f(f(f(f(cg*.20800000429153442)+f(cb*.9779999852180481))/ch)*cj));
n=least(f(sqrt(ck*ck+cm*cm)),1);
a=f(atan2(-ck,cm));
}
const cn=L[2];
const cp=true?f(part(f(aj*6151.7001953125))):f(part(f(f(an*53.709999084472656)+f(ap*11.300000190734863))));
const cq=f(v*9);
const cu=floor(f(S[o+3]/100));
const cv=f(sqrt(bc*bc+bd*bd+be*be));
const cw=f(f(cv*(n>.11999999731779099?n:.11999999731779099))*1.0640000104904175);
const cx=f(f(au*f(cos(ax)))-u);
const cy=f(ay-q);
const cz=f(f(f(.699999988079071*au)*f(sin(ax)))-p);
const da=f(f(f(sqrt(cx*cx+cy*cy+cz*cz))*f(1.059999942779541+f(C[29]*f(.25+f(.75*f(part(f(cp*3.700000047683716))))))))*av);
{
if(cu>6.5){
j=f(a+f(.09000000357627869*f(sin(f(f(7*v)+f(20*cp))))));
d=cn;
c=cw;
b=f(f(.5*da)*f(1+f(.5*f(sin(f(cq+f(30*cp)))))));
}else{
const db=f(sin(a));
{
if(db>0){
m=f(a+3.1415927410125732);
}else{
m=a;
}
}
const dc=cu<.5;
const dd=f(f(.43299999833106995*f(sqrt(most(f(f(da*da)-f(cv*cv)),0))))*f(.44999998807907104*(1-f(f(sqrt(bc*bc+be*be))/(cv>.0010000000474974513?cv:.0010000000474974513)))+1*f(f(sqrt(bc*bc+be*be))/(cv>.0010000000474974513?cv:.0010000000474974513))));
j=m;
d=cn;
c=cw;
b=dc?f(.5299999713897705*cv):f(f(f((aw?dd:least(dd,f(f(.07999999821186066*cv)+f(.44999998807907104*abs(bd)))))*f(f(1+f(.2199999988079071*f(sin(f(f(1.899999976158142*v)+f(40*cp))))))+f(.11999999731779099*f(sin(f(f(4.300000190734863*v)+f(17*cp)))))))/f((dc?0:cu<1.5?.029999999329447746:cu<2.5?.07000000029802322:cu<3.5?.11999999731779099:cu<4.5?.17000000178813934:cu<5.5?.20999999344348907:.41999998688697815)*(cu>5.5?.9399999976158142:1.8799999952316284)))*f(.4000000059604645*(1-abs(db))+1*abs(db)));
}
}
const de=unit(f(f(most(f(S[o+7]-1000),.009999999776482582)-v)/.41999998688697815));
const df=unit(f(abs(f(sin(j)))*1.2000000476837158));
dg=f(L[3]*f(f(f(unit(cq)*f(f(de*de)*f(3-f(2*de))))*f(.6499999761581421+f(.3499999940395355*aq)))*f(.11999999731779099*(1-f(f(df*df)*f(3-f(2*df))))+1*f(f(df*df)*f(3-f(2*df))))));
}
L[0]=b;
L[1]=c;
L[2]=d;
L[4]=e;
L[5]=g;
L[6]=h;
L[3]=dg;
L[7]=j;
return k;
}
function update1(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,m=0,n=0,p=0,q=0,u=0,v=0,w=false,aa=false,ab=false,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,ax=0;
l0:{
const aj=S[o+0];
const ak=S[o+1];
const am=S[o+2];
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=S[o+7];
const av=C[0];
const aw=f(av*(C[20]>.05000000074505806?C[20]:.05000000074505806));
ax=f(S[o+8]+aw);
const ay=f(most(f(au-1000),.009999999776482582)-ax);
{
if(ay<=0){
k=false;
j=au;
h=S[o+3];
g=aq;
e=ap;
d=an;
c=am;
b=ak;
a=aj;
break l0;
}
}
const az=S[o+10];
const ba=C[1];
const bb=C[2];
const bc=C[3];
const bd=C[4];
const be=C[5];
const bf=C[6];
const bg=C[7];
const bh=C[24];
const bj=true?f(f(floor(f(az*17))+.5)/17):az;
const bk=f(bj*17);
const bm=true?f(part(f(f(sin(f(f(f(bk+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bj*127.62999725341797)));
const bn=true?f(part(f(f(sin(f(f(f(bk+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(bj*2309.429931640625)));
const bp=true?f(part(f(az*6151.7001953125))):f(part(f(f(bm*53.709999084472656)+f(bn*11.300000190734863))));
const bq=f(C[8]*C[19]);
const bu=f(6.2831854820251465*bj);
const bv=f(bh*f(cos(bu)));
const bw=f(C[25]*(1-bm)+C[26]*bm);
const bx=f(f(.699999988079071*bh)*f(sin(bu)));
const bz=f(f(be*bx-bf*bw)+f(bv*bg));
const ca=f(f(bf*bv-bd*bx)+f(bw*bg));
const cb=f(f(bd*bw-be*bv)+f(bx*bg));
const cc=f(ba+f(f(bv+f(f(be*cb-bf*ca)*2))*bq));
const cd=f(bb+f(f(bw+f(f(bf*bz-bd*cb)*2))*bq));
const ce=f(bc+f(f(bx+f(f(bd*ca-be*bz)*2))*bq));
const cf=f(C[27]*(1-(true?f(part(f(f(sin(f(f(f(bk+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(bj*41.16999816894531)+f(bm*3.0999999046325684))))))+C[28]*(true?f(part(f(f(sin(f(f(f(bk+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(bj*41.16999816894531)+f(bm*3.0999999046325684))))));
const cg=f(bu+f(1.5*f(bn-.5)));
const ch=f(cf*f(cos(cg)));
const cj=f(.029999999329447746/(bq>.0010000000474974513?bq:.0010000000474974513));
const ck=f(cf*f(sin(cg)));
const cm=f(bv-ch);
const cn=f(bw-cj);
const cp=f(bx-ck);
const cq=f(f(f(sqrt(cm*cm+cn*cn+cp*cp))*f(1.059999942779541+f(C[29]*f(.25+f(.75*f(part(f(bp*3.700000047683716))))))))*bq);
const cu=ay<.6000000238418579&&true;
const cv=f(f(be*ck-bf*cj)+f(ch*bg));
const cw=f(f(bf*ch-bd*ck)+f(cj*bg));
const cx=f(f(bd*cj-be*ch)+f(ck*bg));
const cy=f(ba+f(f(ch+f(f(be*cx-bf*cw)*2))*bq));
const cz=f(bb+f(f(cj+f(f(bf*cv-bd*cx)*2))*bq));
const da=f(bc+f(f(ck+f(f(bd*cw-be*cv)*2))*bq));
{
if(ax<.3400000035762787){
const db=unit(f(ax/.3400000035762787));
const dc=f(f(db*db)*f(3-f(2*db)));
m=au;
w=cu;
v=f(f(cc*(1-dc)+cy*dc)+0);
u=f(f(cd*(1-dc)+cz*dc)+f(f(.2199999988079071*f(sin(f(3.1415927410125732*dc))))*cq));
q=f(f(ce*(1-dc)+da*dc)+0);
}else{
const dd=f(av+.5);
const de=f(aj-f(an*dd));
const df=f(ak-f(ap*dd));
const dg=f(am-f(aq*dd));
const dh=f(bb+.019999999552965164);
{
if(ay>.6000000238418579){
const dj=f(de-cc);
const dk=f(df-cd);
const dm=f(dg-ce);
const dn=f(sqrt(dj*dj+dk*dk+dm*dm));
{
if(dn>cq){
const dp=f(cq/dn);
p=f(au-f(1.600000023841858*aw));
ab=true;
ad=f(cc+f(dj*dp));
af=f(cd+f(dk*dp));
ah=f(ce+f(dm*dp));
}else{
p=au;
ab=cu;
ad=de;
af=df;
ah=dg;
}
}
n=p;
aa=ab;
ac=ad;
ae=most(af,dh);
ag=ah;
}else{
const dq=f(.44999998807907104+f(f(.3499999940395355*f(sin(f(5*f(.6000000238418579-ay)))))*f(bp-.5)));
const du=f(1-f(exp(f(-7*aw))));
n=au;
aa=cu;
ac=f(de*(1-du)+f(f(cc*(1-dq)+cy*dq)-0)*du);
ae=most(f(df*(1-du)+f(f(cd*(1-dq)+cz*dq)-f(.30000001192092896*cq))*du),dh);
ag=f(dg*(1-du)+f(f(ce*(1-dq)+da*dq)-0)*du);
}
}
m=n;
w=aa;
v=ac;
u=ae;
q=ag;
}
}
const dv=f(cc-v);
const dw=f(cd-u);
const dx=f(ce-q);
const dy=f(sqrt(dv*dv+dw*dw+dx*dx));
const dz=dy>.0010000000474974513?dy:.0010000000474974513;
const ea=f(f(.43299999833106995*f(sqrt(most(f(f(cq*cq)-f(dy*dy)),0))))*f(.44999998807907104*(1-f(f(sqrt(dv*dv+dx*dx))/dz))+1*f(f(sqrt(dv*dv+dx*dx))/dz)));
const eb=f(f((false?ea:least(ea,f(f(.07999999821186066*dy)+f(.44999998807907104*abs(dw)))))*f(f(1+f(.2199999988079071*f(sin(f(f(1.899999976158142*ax)+f(40*bp))))))+f(.11999999731779099*f(sin(f(f(4.300000190734863*ax)+f(17*bp)))))))/dz);
k=true;
j=m;
h=f(f((true?f((C[30]>0?0:3)+(bp<.5?0:4)):w?7:eb<.01600000075995922?0:eb<.05000000074505806?1:eb<.0949999988079071?2:eb<.14499999582767487?3:eb<.1899999976158142?4:eb<.30000001192092896?5:6)+.5)*100);
g=dx;
e=dw;
d=dv;
c=f(f(ce+q)*.5);
b=f(f(cd+u)*.5);
a=f(f(cc+v)*.5);
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=d;
S[o+5]=e;
S[o+6]=g;
S[o+3]=h;
S[o+7]=j;
S[o+8]=ax;
S[o+9]=0;
return k;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0,d=false,an=0,ap=0,av=0,aw=0,ax=false;
{
const e=S[o+8];
const g=f(f(f(C[23]-1)*8)+.10000000149011612)|0;
{
if((g&1)!==0){
d=true&&e>0;
}else{
d=true;
}
}
const h=L[4];
const j=L[5];
const k=L[6];
const m=(g&2)!==0;
{
if(m||(g&4)!==0){
const n=C[15]>.019999999552965164?C[15]:.019999999552965164;
const p=C[16]>.019999999552965164?C[16]:.019999999552965164;
const q=C[17]>.019999999552965164?C[17]:.019999999552965164;
const u=m?.4000000059604645:.5;
c=f(k*f(f(1*(1-u)+q*u)/q));
b=f(j*f(f(1*(1-u)+p*u)/p));
a=f(h*f(f(1*(1-u)+n*u)/n));
}else{
c=k;
b=j;
a=h;
}
}
const v=L[7];
const w=f(sin(v));
const aa=S[o+4];
const ab=S[o+6];
const ac=S[o+10];
const ad=abs(S[o+5]);
const ae=f(sqrt(aa*aa+ab*ab));
const af=least(f(f(abs(w)/most(abs(f(cos(v))),.05000000074505806))*ad),ae);
const ag=true?f(f(floor(f(ac*17))+.5)/17):ac;
const ah=f(ag*17);
const aj=true?f(part(f(ac*6151.7001953125))):f(part(f(f((true?f(part(f(f(sin(f(f(f(ah+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ag*127.62999725341797))))*53.709999084472656)+f((true?f(part(f(f(sin(f(f(f(ah+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ag*2309.429931640625))))*11.300000190734863))));
const ak=unit(f(f(e/.6000000238418579)+.10000000149011612));
const am=f(f(ak*ak)*f(3-f(2*ak)));
an=f(f(f(1.4299999475479126*af)*am)*f(1+f(.03999999910593033*f(sin(f(f(2.200000047683716*e)+f(30*aj)))))));
ap=f(f(1.2699999809265137*most(ad,f(.11999999731779099*f(C[8]*C[19]))))*am);
const aq=unit(f(f(most(f(S[o+7]-1000),.009999999776482582)-e)/.41999998688697815));
const au=unit(f(f(f(af/(ae>.009999999776482582?ae:.009999999776482582))-.30000001192092896)/.44999998807907104));
av=f(L[3]*f(f(unit(f(e*9))*f(f(aq*aq)*f(3-f(2*aq))))*f(f(au*au)*f(3-f(2*au)))));
aw=f(.05000000074505806*f(sin(f(f(1.7000000476837158*e)+f(20*aj)))));
ax=d&&f(w*C[30])>0;
}
L[0]=an;
L[1]=ap;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=av;
L[7]=aw;
return ax;
}
function spawn2(S,o,R,i,C,t){
let b=0,c=0,d=0,g=0;
{
const a=R[i];
b=imul(a,747796405)+-1403630843|0;
c=f(S[o+3]+0);
d=f(S[o+7]+0);
const e=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
g=f(f((e>>>22^e)>>>0)*2.3283064365386963e-10);
}
S[o+3]=c;
S[o+7]=d;
S[o+9]=0;
S[o+10]=g;
R[i]=b;
return true;
}
function update2(S,o,R,i,C,t){
let a=0,b=0,c=0;
const d=C[24];
const e=S[o+10];
const g=true?f(f(floor(f(e*17))+.5)/17):e;
const h=f(g*17);
const j=true?f(part(f(f(sin(f(f(f(h+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const k=true?f(part(f(f(sin(f(f(f(h+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const m=true?f(part(f(f(sin(f(f(f(h+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(j*3.0999999046325684))));
const n=f(C[8]*C[19]);
const p=f(6.2831854820251465*g);
const q=f(C[25]*(1-j)+C[26]*j);
const u=true&&f(part(f(j*7.300000190734863)))<.18000000715255737;
const v=f(C[27]*(1-m)+C[28]*m);
const w=f(p+f(1.5*f(k-.5)));
const aa=f(cos(w));
{
if(u){
c=f(f(-1.350000023841858*d)*aa);
b=f(d*(k<.5?-1.2999999523162842:1.2999999523162842));
a=f(q*f(.44999998807907104+f(.5*m)));
}else{
c=f(v*aa);
b=f(v*f(sin(w)));
a=f(.029999999329447746/(n>.0010000000474974513?n:.0010000000474974513));
}
}
const ab=C[4];
const ac=C[5];
const ad=C[6];
const ae=C[7];
const af=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const ag=((f(f(f(C[23]-2)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0;
const ah=f(d*f(cos(p)));
const aj=f(f(.699999988079071*d)*f(sin(p)));
const ak=f(.03999999910593033*(1-unit(f(most(f(f(af-0)-ag),0)/most(f(f(S[o+7]-0)-ag),.009999999776482582))))+.9700000286102295*unit(f(most(f(f(af-0)-ag),0)/most(f(f(S[o+7]-0)-ag),.009999999776482582))));
const am=f(ah-c);
const an=f(q-a);
const ap=f(aj-b);
const aq=f(sqrt(am*am+an*an+ap*ap));
const au=f(aq*f(1.059999942779541+f(C[29]*f(.25+f(.75*f(part(f((true?f(part(f(e*6151.7001953125))):f(part(f(f(j*53.709999084472656)+f(k*11.300000190734863)))))*3.700000047683716))))))));
const av=f(f(.43299999833106995*f(sqrt(most(f(f(au*au)-f(aq*aq)),0))))*f(.44999998807907104*(1-f(f(sqrt(am*am+ap*ap))/(aq>.0010000000474974513?aq:.0010000000474974513)))+1*f(f(sqrt(am*am+ap*ap))/(aq>.0010000000474974513?aq:.0010000000474974513))));
const aw=f(f(ah*(1-ak)+c*ak)-0);
const ax=f(f(q*(1-ak)+a*ak)-f(f(f(f(4*ak)*f(1-ak))*(u?av:least(av,f(f(.07999999821186066*aq)+f(.44999998807907104*abs(an))))))*.8500000238418579));
const ay=f(f(aj*(1-ak)+b*ak)-0);
const az=f(f(ac*ay-ad*ax)+f(aw*ae));
const ba=f(f(ad*aw-ab*ay)+f(ax*ae));
const bb=f(f(ab*ax-ac*aw)+f(ay*ae));
const bc=f(6.2831854820251465*g);
const bd=f(cos(bc));
const be=f(sin(bc));
const bf=f(f(ac*be-ad*0)+f(bd*ae));
const bg=f(f(ad*bd-ab*be)+f(0*ae));
const bh=f(f(ab*0-ac*bd)+f(be*ae));
const bj=f(C[1]+f(f(aw+f(f(ac*bb-ad*ba)*2))*n));
const bk=f(C[2]+f(f(ax+f(f(ad*az-ab*bb)*2))*n));
const bm=f(C[3]+f(f(ay+f(f(ab*ba-ac*az)*2))*n));
const bn=f(f(bd+f(f(ac*bh-ad*bg)*2))*n);
const bp=f(f(0+f(f(ad*bf-ab*bh)*2))*n);
const bq=f(f(be+f(f(ab*bg-ac*bf)*2))*n);
S[o+0]=bj;
S[o+1]=bk;
S[o+2]=bm;
S[o+4]=bn;
S[o+5]=bp;
S[o+6]=bq;
S[o+3]=af;
return true;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=false,ag=0,ah=0,aj=0,ak=0;
{
const e=f(f(f(C[23]-2)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=S[o+10];
const ab=true?f(f(floor(f(aa*17))+.5)/17):aa;
const ac=f(ab*17);
const ad=true?f(part(f(aa*6151.7001953125))):f(part(f(f((true?f(part(f(f(sin(f(f(f(ac+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797))))*53.709999084472656)+f((true?f(part(f(f(sin(f(f(f(ac+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625))))*11.300000190734863))));
const ae=unit(f(j/most(f(f(S[o+7]-0)-h),.009999999776482582)));
const af=f(.6000000238418579+f(.800000011920929*ad));
ag=f(L[0]*af);
ah=f(L[1]*af);
aj=f(L[2]*af);
ak=f(L[3]*f(f(unit(f(ae*8))*unit(f(f(1-ae)*6)))*f(.6499999761581421+f(.3499999940395355*f(sin(f(f(37*ae)+f(20*ad))))))));
}
L[0]=ag;
L[1]=ah;
L[2]=aj;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=ak;
return d;
}
function spawn3(S,o,R,i,C,t){
let b=0,d=0,j=0,k=0;
{
const a=R[i];
b=imul(a,747796405)+-1403630843|0;
const c=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
d=f(f((c>>>22^c)>>>0)*2.3283064365386963e-10);
const e=false?f(f(floor(f(d*17))+.5)/17):d;
const g=false?f(part(f(f(sin(f(f(f(f(e*17)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*2309.429931640625)));
const h=false?f(g*C[25]):true?f(.6000000238418579*g):0;
j=f(S[o+3]+h);
k=f(S[o+7]+h);
}
S[o+3]=j;
S[o+7]=k;
S[o+9]=0;
S[o+10]=d;
R[i]=b;
return true;
}
function update3(S,o,R,i,C,t){
const a=C[1];
const b=C[3];
const c=C[4];
const d=C[5];
const e=C[6];
const g=C[7];
const h=C[25];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const q=most(f(f(k-(false?f(p*h):true?f(.6000000238418579*p):0))-(((f(f(f(C[23]-3)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const u=f(C[8]*C[19]);
const v=f(40*f(part(f(f(sin(f(f(f(f(floor(f(a*3))*.3700000047683716)+f(floor(f(b*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const w=f(6.2831854820251465*m);
const aa=f(cos(w));
const ab=f(sin(w));
const ac=f(3*w);
const ad=f(5*w);
const ae=f(8*w);
const af=f(13*w);
const ag=f(.44999998807907104+f(.550000011920929*p));
const ah=f(f(6.2831854820251465*(false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)))))+f(C[27]*f(1-f(exp(f(-1.2000000476837158*q))))));
const aj=unit(f(f(q/.550000011920929)+.11999999731779099));
const ak=unit(f(f(q-C[30])/1.100000023841858));
const am=f(v+9);
const an=f(f(C[26]*f(f(f(aj*aj)*f(3-f(2*aj)))*f(1*(1-f(f(ak*ak)*f(3-f(2*ak))))+.6200000047683716*f(f(ak*ak)*f(3-f(2*ak))))))*f(1+f(.41999998688697815*f(f(f(f(.41999998688697815*f(sin(f(ac+am))))+f(.30000001192092896*f(sin(f(ad+f(2.299999952316284*am))))))+f(.2199999988079071*f(sin(f(ae-f(1.7000000476837158*am))))))+f(.1599999964237213*f(sin(f(af+f(3.0999999046325684*am)))))))));
const ap=f(f(f(C[28]+f(h*f(1-f(exp(f(f(-q*C[24])/h))))))*f(1+f(.10000000149011612*f(f(f(f(.41999998688697815*f(sin(f(ac+v))))+f(.30000001192092896*f(sin(f(ad+f(2.299999952316284*v))))))+f(.2199999988079071*f(sin(f(ae-f(1.7000000476837158*v))))))+f(.1599999964237213*f(sin(f(af+f(3.0999999046325684*v)))))))))+f(f(f(f(ag*f(cos(ah)))*.5)*C[29])*an));
const aq=f(aa*ap);
const au=f(an*f(.12999999523162842+f(.3799999952316284*f(1+f(ag*f(sin(ah)))))));
const av=f(ab*ap);
const aw=f(f(d*av-e*au)+f(aq*g));
const ax=f(f(e*aq-c*av)+f(au*g));
const ay=f(f(c*au-d*aq)+f(av*g));
const az=f(f(d*ab-e*0)+f(aa*g));
const ba=f(f(e*aa-c*ab)+f(0*g));
const bb=f(f(c*0-d*aa)+f(ab*g));
const bc=f(a+f(f(aq+f(f(d*ay-e*ax)*2))*u));
const bd=f(C[2]+f(f(au+f(f(e*aw-c*ay)*2))*u));
const be=f(b+f(f(av+f(f(c*ax-d*aw)*2))*u));
const bf=f(f(aa+f(f(d*bb-e*ba)*2))*u);
const bg=f(f(0+f(f(e*az-c*bb)*2))*u);
const bh=f(f(ab+f(f(c*ba-d*az)*2))*u);
S[o+0]=bc;
S[o+1]=bd;
S[o+2]=be;
S[o+4]=bf;
S[o+5]=bg;
S[o+6]=bh;
S[o+3]=k;
return true;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=false,bc=0,bd=0,be=0,bv=0,bw=0,bx=0,bz=0,ca=0;
{
const e=S[o+10];
const g=false?f(f(floor(f(e*17))+.5)/17):e;
const h=f(g*17);
const j=false?f(part(f(f(sin(f(f(f(h+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const k=false?f(j*C[25]):true?f(.6000000238418579*j):0;
const m=f(f(f(C[23]-3)*8)+.10000000149011612)|0;
const n=(m&1)!==0;
const p=n?.17000000178813934:0;
const q=most(f(f(S[o+3]-k)-p),0);
{
if(n){
d=true&&q>0;
}else{
d=true;
}
}
const u=L[4];
const v=L[5];
const w=L[6];
const aa=(m&2)!==0;
{
if(aa||(m&4)!==0){
const ab=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ac=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ad=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ae=aa?.4000000059604645:.5;
c=f(w*f(f(1*(1-ae)+ad*ae)/ad));
b=f(v*f(f(1*(1-ae)+ac*ae)/ac));
a=f(u*f(f(1*(1-ae)+ab*ae)/ab));
}else{
c=w;
b=v;
a=u;
}
}
const af=false?f(part(f(f(sin(f(f(f(h+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const ag=false?f(part(f(f(sin(f(f(f(h+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(af*3.0999999046325684))));
const ah=C[1];
const aj=C[3];
const ak=f(40*f(part(f(f(sin(f(f(f(f(floor(f(ah*3))*.3700000047683716)+f(floor(f(aj*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const am=unit(f(f(q/.550000011920929)+.11999999731779099));
const an=f(q-C[30]);
const ap=unit(f(an/1.100000023841858));
const aq=f(6.2831854820251465*g);
const au=f(3*aq);
const av=f(ak+9);
const aw=f(5*aq);
const ax=f(8*aq);
const ay=f(13*aq);
const az=f(f(C[26]*f(f(f(am*am)*f(3-f(2*am)))*f(1*(1-f(f(ap*ap)*f(3-f(2*ap))))+.6200000047683716*f(f(ap*ap)*f(3-f(2*ap))))))*f(1+f(.41999998688697815*f(f(f(f(.41999998688697815*f(sin(f(au+av))))+f(.30000001192092896*f(sin(f(aw+f(2.299999952316284*av))))))+f(.2199999988079071*f(sin(f(ax-f(1.7000000476837158*av))))))+f(.1599999964237213*f(sin(f(ay+f(3.0999999046325684*av)))))))));
const ba=unit(f(f(f(an-f(.30000001192092896*f(f(f(f(.41999998688697815*f(sin(f(au+ak))))+f(.30000001192092896*f(sin(f(aw+f(2.299999952316284*ak))))))+f(.2199999988079071*f(sin(f(ax-f(1.7000000476837158*ak))))))+f(.1599999964237213*f(sin(f(ay+f(3.0999999046325684*ak))))))))-f(.550000011920929*f(ag-.3499999940395355)))/1.149999976158142));
const bb=f(f(az*f(.6200000047683716+f(.41999998688697815*ag)))*f(1+f(.699999988079071*ba)));
bc=f(L[0]*bb);
bd=f(L[1]*bb);
be=f(L[2]*bb);
const bf=unit(f(f(f(S[o+1]-C[2])/most(f(az*f(C[8]*C[19])),.009999999776482582))*1.0499999523162842));
const bg=unit(f(1.600000023841858*ba));
const bh=f(C[12]+.0010000000474974513);
const bj=f(C[14]+.0010000000474974513);
const bk=sqrt(bh*bh+bj*bj);
const bm=f(f(S[o+0]-ah)+.0010000000474974513);
const bn=f(f(S[o+2]-aj)+.0010000000474974513);
const bp=sqrt(bm*bm+bn*bn);
const bq=f(f(f(f(.4000000059604645*(1-f(f(bf*bf)*f(3-f(2*bf))))+1.1200000047683716*f(f(bf*bf)*f(3-f(2*bf))))*(1-f(f(bg*bg)*f(3-f(2*bg))))+1.100000023841858*f(f(bg*bg)*f(3-f(2*bg))))*f(1+f(.20000000298023224*f(f(bh/bk)*f(bm/bp)+f(bj/bk)*f(bn/bp)))))*f(.8799999952316284+f(.23999999463558197*j)));
const bu=f(1+f(.15000000596046448*ba));
bv=f(f(a*bq)*bu);
bw=f(f(b*bq)*bu);
bx=f(f(c*bq)*bu);
bz=f(L[3]*f(f(unit(f(q*12))*f(pow(f(1-ba),1.600000023841858)))*unit(f(f(most(f(f(S[o+7]-k)-p),.009999999776482582)-q)*4))));
ca=f(f(1.2999999523162842*f((false?f(part(f(e*6151.7001953125))):f(part(f(f(af*53.709999084472656)+f(j*11.300000190734863)))))-.5))+f(f(-f(sin(L[7]))*1)*f(1-f(exp(f(-1.2000000476837158*q))))));
}
L[0]=bc;
L[1]=bd;
L[2]=be;
L[4]=bv;
L[5]=bw;
L[6]=bx;
L[3]=bz;
L[7]=ca;
return d;
}
function update4(S,o,R,i,C,t){
const a=C[1];
const b=C[3];
const c=C[4];
const d=C[5];
const e=C[6];
const g=C[7];
const h=C[25];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const q=((f(f(f(C[23]-4)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0;
const u=most(f(f(k-0)-q),0);
const v=f(C[8]*C[19]);
const w=f(40*f(part(f(f(sin(f(f(f(f(floor(f(a*3))*.3700000047683716)+f(floor(f(b*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const aa=f(6.2831854820251465*m);
const ab=f(cos(aa));
const ac=f(sin(aa));
const ad=f(f(f(f(C[28]+f(h*f(1-f(exp(f(f(-u*C[24])/h))))))*f(1+f(.10000000149011612*f(f(f(f(.41999998688697815*f(sin(f(f(3*aa)+w))))+f(.30000001192092896*f(sin(f(f(5*aa)+f(2.299999952316284*w))))))+f(.2199999988079071*f(sin(f(f(8*aa)-f(1.7000000476837158*w))))))+f(.1599999964237213*f(sin(f(f(13*aa)+f(3.0999999046325684*w)))))))))-f(f(C[27]*p)*p))+f(C[30]*u));
const ae=f(ab*ad);
const af=f(f(f(.36000001430511475*abs(C[26]))*f(.6499999761581421+f(.699999988079071*(false?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(m*41.16999816894531)+f((false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797))))*3.0999999046325684))))))))*f(C[29]*(1-f(sqrt(unit(f(u/most(f(f(S[o+7]-0)-q),.009999999776482582))))))+1*f(sqrt(unit(f(u/most(f(f(S[o+7]-0)-q),.009999999776482582)))))));
const ag=f(ac*ad);
const ah=f(f(d*ag-e*af)+f(ae*g));
const aj=f(f(e*ae-c*ag)+f(af*g));
const ak=f(f(c*af-d*ae)+f(ag*g));
const am=f(f(d*ac-e*0)+f(ab*g));
const an=f(f(e*ab-c*ac)+f(0*g));
const ap=f(f(c*0-d*ab)+f(ac*g));
const aq=f(a+f(f(ae+f(f(d*ak-e*aj)*2))*v));
const au=f(C[2]+f(f(af+f(f(e*ah-c*ak)*2))*v));
const av=f(b+f(f(ag+f(f(c*aj-d*ah)*2))*v));
const aw=f(f(ab+f(f(d*ap-e*an)*2))*v);
const ax=f(f(0+f(f(e*am-c*ap)*2))*v);
const ay=f(f(ac+f(f(c*an-d*am)*2))*v);
S[o+0]=aq;
S[o+1]=au;
S[o+2]=av;
S[o+4]=aw;
S[o+5]=ax;
S[o+6]=ay;
S[o+3]=k;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0,d=false,aj=0,ak=0,an=0,aq=0,au=0,av=0,aw=0,ax=false;
{
const e=f(f(f(C[23]-4)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=L[7];
const ab=S[o+10];
const ac=false?f(f(floor(f(ab*17))+.5)/17):ab;
const ad=f(ac*17);
const ae=false?f(part(f(f(sin(f(f(f(ad+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ac*127.62999725341797)));
const af=false?f(part(f(f(sin(f(f(f(ad+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ac*41.16999816894531)+f(ae*3.0999999046325684))));
const ag=C[26];
const ah=f(f(abs(ag)*f(.6499999761581421+f(.699999988079071*af)))*f(C[29]*(1-f(sqrt(unit(f(j/most(f(f(S[o+7]-0)-h),.009999999776482582))))))+1*f(sqrt(unit(f(j/most(f(f(S[o+7]-0)-h),.009999999776482582)))))));
aj=f(L[1]*ah);
ak=f(L[2]*ah);
const am=-f(sin(aa));
an=f(f(L[0]*ah)*f(f(2+f(.800000011920929*ae))*f(.550000011920929+f(.44999998807907104*abs(am)))));
const ap=f(.800000011920929+f(.30000001192092896*af));
aq=f(a*ap);
au=f(b*ap);
av=f(c*ap);
aw=f(f(.550000011920929*f(cos(aa)))*am);
ax=d&&am>=0===ag>0;
}
L[0]=an;
L[1]=aj;
L[2]=ak;
L[4]=aq;
L[5]=au;
L[6]=av;
L[7]=aw;
return ax;
}
function update5(S,o,R,i,C,t){
const a=C[1];
const b=C[3];
const c=C[4];
const d=C[5];
const e=C[6];
const g=C[7];
const h=C[25];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=most(f(f(k-0)-(((f(f(f(C[23]-5)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const q=f(C[8]*C[19]);
const u=f(40*f(part(f(f(sin(f(f(f(f(floor(f(a*3))*.3700000047683716)+f(floor(f(b*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const v=f(6.2831854820251465*m);
const w=f(cos(v));
const aa=f(sin(v));
const ab=f(C[30]*(false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)))));
const ac=most(f(p-ab),0);
const ad=f(3*v);
const ae=f(5*v);
const af=f(8*v);
const ag=f(13*v);
const ah=f(f(f(C[28]+f(h*f(1-f(exp(f(f(-f(ab+f(ac*.6000000238418579))*C[24])/h))))))*f(1+f(.10000000149011612*f(f(f(f(.41999998688697815*f(sin(f(ad+u))))+f(.30000001192092896*f(sin(f(ae+f(2.299999952316284*u))))))+f(.2199999988079071*f(sin(f(af-f(1.7000000476837158*u))))))+f(.1599999964237213*f(sin(f(ag+f(3.0999999046325684*u)))))))))-f(f(C[27]*ac)*.5));
const aj=f(w*ah);
const ak=unit(f(f(f(ab+ac)/.550000011920929)+.11999999731779099));
const am=f(u+9);
const an=f(f(f(f(C[26]*f(f(ak*ak)*f(3-f(2*ak))))*f(1+f(.41999998688697815*f(f(f(f(.41999998688697815*f(sin(f(ad+am))))+f(.30000001192092896*f(sin(f(ae+f(2.299999952316284*am))))))+f(.2199999988079071*f(sin(f(af-f(1.7000000476837158*am))))))+f(.1599999964237213*f(sin(f(ag+f(3.0999999046325684*am)))))))))*f(.800000011920929+f(.30000001192092896*(false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)))))))+f(f(C[29]*ac)*f(exp(f(-.6000000238418579*ac)))));
const ap=f(aa*ah);
const aq=f(f(d*ap-e*an)+f(aj*g));
const au=f(f(e*aj-c*ap)+f(an*g));
const av=f(f(c*an-d*aj)+f(ap*g));
const aw=f(f(f(aj*.44999998807907104)+u)+0);
const ax=f(f(f(an*.44999998807907104)+u)+f(f(p*.800000011920929)*.30000001192092896));
const ay=f(f(f(ap*.44999998807907104)+u)+0);
const az=f(aw+0);
const ba=f(ax+0);
const bb=f(ay+13.699999809265137);
const bc=f(aw+0);
const bd=f(ax+47.20000076293945);
const be=f(ay+0);
const bf=f(aw+31.399999618530273);
const bg=f(ax+0);
const bh=f(ay+0);
const bj=unit(f(p-.4000000059604645));
const bk=f(f(f(bj*bj)*f(3-f(2*bj)))*.3499999940395355);
const bm=f(f(d*aa-e*0)+f(w*g));
const bn=f(f(e*w-c*aa)+f(0*g));
const bp=f(f(c*0-d*w)+f(aa*g));
const bq=f(f(a+f(f(aj+f(f(d*av-e*au)*2))*q))+f(f(f(f(f(noise(f(az+0),f(ba+.10000000149011612),f(bb+0))-noise(f(az-0),f(ba-.10000000149011612),f(bb-0)))-f(noise(f(bc+0),f(bd+0),f(be+.10000000149011612))-noise(f(bc-0),f(bd-0),f(be-.10000000149011612))))/.20000000298023224)*bk)*q));
const bu=f(f(C[2]+f(f(an+f(f(e*aq-c*av)*2))*q))+f(f(f(f(f(noise(f(bf+0),f(bg+0),f(bh+.10000000149011612))-noise(f(bf-0),f(bg-0),f(bh-.10000000149011612)))-f(noise(f(az+.10000000149011612),f(ba+0),f(bb+0))-noise(f(az-.10000000149011612),f(ba-0),f(bb-0))))/.20000000298023224)*bk)*q));
const bv=f(f(b+f(f(ap+f(f(c*au-d*aq)*2))*q))+f(f(f(f(f(noise(f(bc+.10000000149011612),f(bd+0),f(be+0))-noise(f(bc-.10000000149011612),f(bd-0),f(be-0)))-f(noise(f(bf+0),f(bg+.10000000149011612),f(bh+0))-noise(f(bf-0),f(bg-.10000000149011612),f(bh-0))))/.20000000298023224)*bk)*q));
const bw=f(f(w+f(f(d*bp-e*bn)*2))*q);
const bx=f(f(0+f(f(e*bm-c*bp)*2))*q);
const bz=f(f(aa+f(f(c*bn-d*bm)*2))*q);
S[o+0]=bq;
S[o+1]=bu;
S[o+2]=bv;
S[o+4]=bw;
S[o+5]=bx;
S[o+6]=bz;
S[o+3]=k;
return true;
}
function draw5(L,S,o,C,t){
let a=0,b=0,c=0,d=false,ak=0,am=0,an=0,ap=0,au=0,av=false;
{
const e=f(f(f(C[23]-5)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=S[o+10];
const ab=false?f(f(floor(f(aa*17))+.5)/17):aa;
const ac=f(ab*17);
const ad=false?f(part(f(f(sin(f(f(f(ac+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const ae=C[30];
const af=f(j-f(ae*ad));
const ag=f(most(f(f(S[o+7]-0)-h),.009999999776482582)-ae);
const ah=unit(f(af/(ag>.10000000149011612?ag:.10000000149011612)));
const aj=f(f(.6000000238418579+f(.800000011920929*(false?f(part(f(f(sin(f(f(f(ac+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ad*3.0999999046325684)))))))*f(.44999998807907104+f(.8999999761581421*f(sqrt(ah)))));
ak=f(L[0]*aj);
am=f(L[1]*aj);
an=f(L[2]*aj);
ap=f(L[3]*f(unit(f(af*7))*f(pow(f(1-ah),1.2999999523162842))));
const aq=-f(sin(L[7]));
au=f(f(f(1.5707963705062866*(aq>0?1:-1))+f(1.100000023841858*f((false?f(part(f(aa*6151.7001953125))):f(part(f(f(ad*53.709999084472656)+f((false?f(part(f(f(sin(f(f(f(ac+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625))))*11.300000190734863)))))-.5)))+f(f(aq*.800000011920929)*ah));
av=d&&af>0&&af<ag;
}
L[0]=ak;
L[1]=am;
L[2]=an;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=ap;
L[7]=au;
return av;
}
function update6(S,o,R,i,C,t){
let a=0,b=0,c=0,v=0,w=0;
const d=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const e=most(f(f(d-0)-(((f(f(f(C[23]-6)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const g=f(C[8]*C[19]);
l0:{
const h=C[25];
const j=C[26];
const k=C[28];
const m=S[o+10];
const n=false?f(f(floor(f(m*17))+.5)/17):m;
const p=f(n*17);
const q=false?f(part(f(f(sin(f(f(f(p+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*2309.429931640625)));
const u=f(6.2831854820251465*n);
v=f(cos(u));
w=f(sin(u));
const aa=f(k+f(f(h*.9399999976158142)*f(sqrt(false?f(part(f(f(sin(f(f(f(p+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*127.62999725341797)))))));
const ab=most(f(e-f(f(-h/C[24])*f(log(most(f(1-f(f(aa-k)/h)),.019999999552965164))))),0);
const ac=f(1-f(exp(f(-1.600000023841858*ab))));
const ad=f(aa+f(C[29]*ac));
{
if(j<.25){
c=f(v*ad);
b=f(f(j*f(.4000000059604645+f(.6000000238418579*q)))/(g>.0010000000474974513?g:.0010000000474974513));
a=f(w*ad);
break l0;
}
}
c=f(v*ad);
b=f(f(f(f(j*f(.15000000596046448+f(.8500000238418579*q)))*f(1*(1-f(ad/f(k+h)))+C[30]*f(ad/f(k+h))))*f(.6000000238418579+f(.4000000059604645*ac)))+f(C[27]*ab));
a=f(w*ad);
}
const ae=C[1];
const af=C[3];
const ag=C[4];
const ah=C[5];
const aj=C[6];
const ak=C[7];
const am=f(f(ah*a-aj*b)+f(c*ak));
const an=f(f(aj*c-ag*a)+f(b*ak));
const ap=f(f(ag*b-ah*c)+f(a*ak));
const aq=f(40*f(part(f(f(sin(f(f(f(f(floor(f(ae*3))*.3700000047683716)+f(floor(f(af*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const au=f(f(f(c*.44999998807907104)+aq)+0);
const av=f(f(f(b*.44999998807907104)+aq)+f(f(e*.800000011920929)*.30000001192092896));
const aw=f(f(f(a*.44999998807907104)+aq)+0);
const ax=f(au+0);
const ay=f(av+0);
const az=f(aw+13.699999809265137);
const ba=f(au+0);
const bb=f(av+47.20000076293945);
const bc=f(aw+0);
const bd=f(au+31.399999618530273);
const be=f(av+0);
const bf=f(aw+0);
const bg=unit(f(e-.4000000059604645));
const bh=f(f(f(bg*bg)*f(3-f(2*bg)))*.3499999940395355);
const bj=f(f(ah*w-aj*0)+f(v*ak));
const bk=f(f(aj*v-ag*w)+f(0*ak));
const bm=f(f(ag*0-ah*v)+f(w*ak));
const bn=f(f(ae+f(f(c+f(f(ah*ap-aj*an)*2))*g))+f(f(f(f(f(noise(f(ax+0),f(ay+.10000000149011612),f(az+0))-noise(f(ax-0),f(ay-.10000000149011612),f(az-0)))-f(noise(f(ba+0),f(bb+0),f(bc+.10000000149011612))-noise(f(ba-0),f(bb-0),f(bc-.10000000149011612))))/.20000000298023224)*bh)*g));
const bp=f(f(C[2]+f(f(b+f(f(aj*am-ag*ap)*2))*g))+f(f(f(f(f(noise(f(bd+0),f(be+0),f(bf+.10000000149011612))-noise(f(bd-0),f(be-0),f(bf-.10000000149011612)))-f(noise(f(ax+.10000000149011612),f(ay+0),f(az+0))-noise(f(ax-.10000000149011612),f(ay-0),f(az-0))))/.20000000298023224)*bh)*g));
const bq=f(f(af+f(f(a+f(f(ag*an-ah*am)*2))*g))+f(f(f(f(f(noise(f(ba+.10000000149011612),f(bb+0),f(bc+0))-noise(f(ba-.10000000149011612),f(bb-0),f(bc-0)))-f(noise(f(bd+0),f(be+.10000000149011612),f(bf+0))-noise(f(bd-0),f(be-.10000000149011612),f(bf-0))))/.20000000298023224)*bh)*g));
const bu=f(f(v+f(f(ah*bm-aj*bk)*2))*g);
const bv=f(f(0+f(f(aj*bj-ag*bm)*2))*g);
const bw=f(f(w+f(f(ag*bk-ah*bj)*2))*g);
S[o+0]=bn;
S[o+1]=bp;
S[o+2]=bq;
S[o+4]=bu;
S[o+5]=bv;
S[o+6]=bw;
S[o+3]=d;
return true;
}
function draw6(L,S,o,C,t){
let a=0,b=0,c=0,d=false,aq=0,au=0,av=0,ax=0,ay=0,az=0,bc=0,bd=0,be=false;
{
const e=f(f(f(C[23]-6)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=S[o+10];
const ab=false?f(f(floor(f(aa*17))+.5)/17):aa;
const ac=f(ab*17);
const ad=false?f(part(f(f(sin(f(f(f(ac+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const ae=false?f(part(f(f(sin(f(f(f(ac+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625)));
const af=false?f(part(f(f(sin(f(f(f(ac+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ad*3.0999999046325684))));
const ag=false?f(part(f(aa*6151.7001953125))):f(part(f(f(ad*53.709999084472656)+f(ae*11.300000190734863))));
const ah=C[25];
const aj=C[28];
const ak=most(f(f(S[o+7]-0)-h),.009999999776482582);
const am=f(j-f(f(-ah/C[24])*f(log(most(f(1-f(f(f(aj+f(f(ah*.9399999976158142)*f(sqrt(ad))))-aj)/ah)),.019999999552965164)))));
const an=unit(f(am/.800000011920929));
const ap=f(f(.6499999761581421+f(.699999988079071*af))*f(f(.5+f(.5*f(f(an*an)*f(3-f(2*an)))))+f(.11999999731779099*(am>0?am:0))));
aq=f(L[0]*ap);
au=f(L[1]*ap);
av=f(L[2]*ap);
const aw=f(.75+f(.4000000059604645*ae));
ax=f(a*aw);
ay=f(b*aw);
az=f(c*aw);
const ba=unit(f(am/.44999998807907104));
const bb=unit(f(f(j-f(ak*f(.41999998688697815+f(.2199999988079071*ag))))/f(.36000001430511475*ak)));
bc=f(L[3]*f(f(f(ba*ba)*f(3-f(2*ba)))*f(1-f(f(bb*bb)*f(3-f(2*bb))))));
bd=C[26]<.25?0:f(f(6.2831854820251465*ag)+f(f(f(af-.5)*.8999999761581421)*j));
be=d&&am>0;
}
L[0]=aq;
L[1]=au;
L[2]=av;
L[4]=ax;
L[5]=ay;
L[6]=az;
L[3]=bc;
L[7]=bd;
return be;
}
function spawn7(S,o,R,i,C,t){
let b=0,d=0,j=0,k=0;
{
const a=R[i];
b=imul(a,747796405)+-1403630843|0;
const c=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
d=f(f((c>>>22^c)>>>0)*2.3283064365386963e-10);
const e=false?f(f(floor(f(d*17))+.5)/17):d;
const g=false?f(part(f(f(sin(f(f(f(f(e*17)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*2309.429931640625)));
const h=false?f(g*C[25]):false?f(.6000000238418579*g):true?f(f(floor(f(g*abs(C[30])))+.5)*100):0;
j=f(S[o+3]+h);
k=f(S[o+7]+h);
}
S[o+3]=j;
S[o+7]=k;
S[o+9]=0;
S[o+10]=d;
R[i]=b;
return true;
}
function update7(S,o,R,i,C,t){
const a=C[1];
const b=C[3];
const c=C[4];
const d=C[5];
const e=C[6];
const g=C[7];
const h=C[25];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)));
const q=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const u=most(f(f(k-(false?f(q*h):false?f(.6000000238418579*q):true?f(f(floor(f(q*abs(C[30])))+.5)*100):0))-(((f(f(f(C[23]-7)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const v=f(C[8]*C[19]);
const w=f(40*f(part(f(f(sin(f(f(f(f(floor(f(a*3))*.3700000047683716)+f(floor(f(b*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const aa=f(6.2831854820251465*m);
const ab=f(cos(aa));
const ac=f(sin(aa));
const ad=f(f(f(f(C[28]+f(h*f(1-f(exp(f(f(-u*C[24])/h))))))*f(1+f(.03500000014901161*f(f(f(f(.41999998688697815*f(sin(f(f(3*aa)+w))))+f(.30000001192092896*f(sin(f(f(5*aa)+f(2.299999952316284*w))))))+f(.2199999988079071*f(sin(f(f(8*aa)-f(1.7000000476837158*w))))))+f(.1599999964237213*f(sin(f(f(13*aa)+f(3.0999999046325684*w)))))))))-f(.5*p))+f(C[27]*f(sin(f(f(3.0999999046325684*u)+f(9*aa))))));
const ae=f(ab*ad);
const af=unit(f(f(u/.5)+.15000000596046448));
const ag=f(f(.5*f(f(C[26]*f(.699999988079071+f(.6000000238418579*(false?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(m*41.16999816894531)+f(p*3.0999999046325684))))))))*f(f(af*af)*f(3-f(2*af)))))+f(1.100000023841858*f(pow(unit(f(f(u-C[29])/1.2000000476837158)),2))));
const ah=f(ac*ad);
const aj=f(f(d*ah-e*ag)+f(ae*g));
const ak=f(f(e*ae-c*ah)+f(ag*g));
const am=f(f(c*ag-d*ae)+f(ah*g));
const an=f(f(d*ac-e*0)+f(ab*g));
const ap=f(f(e*ab-c*ac)+f(0*g));
const aq=f(f(c*0-d*ab)+f(ac*g));
const au=f(a+f(f(ae+f(f(d*am-e*ak)*2))*v));
const av=f(C[2]+f(f(ag+f(f(e*aj-c*am)*2))*v));
const aw=f(b+f(f(ah+f(f(c*ak-d*aj)*2))*v));
const ax=f(f(ab+f(f(d*aq-e*ap)*2))*v);
const ay=f(f(0+f(f(e*an-c*aq)*2))*v);
const az=f(f(ac+f(f(c*ap-d*an)*2))*v);
S[o+0]=au;
S[o+1]=av;
S[o+2]=aw;
S[o+4]=ax;
S[o+5]=ay;
S[o+6]=az;
S[o+3]=k;
return true;
}
function draw7(L,S,o,C,t){
let a=0,b=0,c=0,d=false,ag=0,ak=0,an=0,ap=0;
{
const e=S[o+10];
const g=false?f(f(floor(f(e*17))+.5)/17):e;
const h=f(g*17);
const j=false?f(part(f(f(sin(f(f(f(h+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const k=f(f(f(C[23]-7)*8)+.10000000149011612)|0;
const m=(k&1)!==0;
const n=most(f(f(S[o+3]-(false?f(j*C[25]):false?f(.6000000238418579*j):true?f(f(floor(f(j*abs(C[30])))+.5)*100):0))-(m?.17000000178813934:0)),0);
{
if(m){
d=true&&n>0;
}else{
d=true;
}
}
const p=L[4];
const q=L[5];
const u=L[6];
const v=(k&2)!==0;
{
if(v||(k&4)!==0){
const w=C[15]>.019999999552965164?C[15]:.019999999552965164;
const aa=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ab=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ac=v?.4000000059604645:.5;
c=f(u*f(f(1*(1-ac)+ab*ac)/ab));
b=f(q*f(f(1*(1-ac)+aa*ac)/aa));
a=f(p*f(f(1*(1-ac)+w*ac)/w));
}else{
c=u;
b=q;
a=p;
}
}
const ad=false?f(part(f(f(sin(f(f(f(h+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const ae=unit(f(f(n/.5)+.15000000596046448));
const af=f(n-C[29]);
ag=f(f(f(f(C[26]*f(.699999988079071+f(.6000000238418579*(false?f(part(f(f(sin(f(f(f(h+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(ad*3.0999999046325684))))))))*f(f(ae*ae)*f(3-f(2*ae))))*f(C[8]*C[19]))*f(1+f(.5*f(pow(unit(f(af/1.2000000476837158)),2)))));
const ah=unit(f(n/.6000000238418579));
const aj=f(sin(f(f(3.0999999046325684*n)+f(9*f(6.2831854820251465*g)))));
ak=f(L[0]*f(f(f(.6000000238418579+f(.800000011920929*ad))*f(.3499999940395355+f(.6499999761581421*f(f(ah*ah)*f(3-f(2*ah))))))*f(1+f(.25*aj))));
const am=unit(f(f(af-f(.3499999940395355*(false?f(part(f(e*6151.7001953125))):f(part(f(f(ad*53.709999084472656)+f(j*11.300000190734863)))))))/.8500000238418579));
an=f(L[3]*f(unit(f(n*9))*f(1-f(f(am*am)*f(3-f(2*am))))));
ap=f(-f(sin(L[7]))*f(f(.30000001192092896*f(exp(f(-1.399999976158142*n))))+f(.07999999821186066*aj)));
}
L[0]=ak;
L[1]=ag;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=an;
L[7]=ap;
return d;
}
function update8(S,o,R,i,C,t){
const a=C[1];
const b=C[3];
const c=C[4];
const d=C[5];
const e=C[6];
const g=C[7];
const h=C[25];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=most(f(f(k-0)-(((f(f(f(C[23]-8)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const p=f(C[8]*C[19]);
const q=f(40*f(part(f(f(sin(f(f(f(f(floor(f(a*3))*.3700000047683716)+f(floor(f(b*3))*.7300000190734863))*12.989800453186035)+4.14139986038208)))*43758.546875))));
const u=f(6.2831854820251465*m);
const v=f(cos(u));
const w=f(sin(u));
const aa=f(f(C[28]+f(h*f(1-f(exp(f(f(-n*C[24])/h))))))*f(1+f(.03500000014901161*f(f(f(f(.41999998688697815*f(sin(f(f(3*u)+q))))+f(.30000001192092896*f(sin(f(f(5*u)+f(2.299999952316284*q))))))+f(.2199999988079071*f(sin(f(f(8*u)-f(1.7000000476837158*q))))))+f(.1599999964237213*f(sin(f(f(13*u)+f(3.0999999046325684*q)))))))));
const ab=f(v*aa);
const ac=f(f(C[26]+f(C[27]*f(f(.6000000238418579*f(sin(f(f(9*u)+f(3.0999999046325684*n)))))+f(.4000000059604645*f(sin(f(f(f(17*u)-f(2.299999952316284*n))+q)))))))+f(C[29]*f((false?f(part(f(f(sin(f(f(f(f(m*17)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625))))-.5)));
const ad=f(w*aa);
const ae=f(f(d*ad-e*ac)+f(ab*g));
const af=f(f(e*ab-c*ad)+f(ac*g));
const ag=f(f(c*ac-d*ab)+f(ad*g));
const ah=-w;
const aj=f(f(d*v-e*0)+f(ah*g));
const ak=f(f(e*ah-c*v)+f(0*g));
const am=f(f(c*0-d*ah)+f(v*g));
const an=f(a+f(f(ab+f(f(d*ag-e*af)*2))*p));
const ap=f(C[2]+f(f(ac+f(f(e*ae-c*ag)*2))*p));
const aq=f(b+f(f(ad+f(f(c*af-d*ae)*2))*p));
const au=f(f(ah+f(f(d*am-e*ak)*2))*p);
const av=f(f(0+f(f(e*aj-c*am)*2))*p);
const aw=f(f(v+f(f(c*ak-d*aj)*2))*p);
S[o+0]=an;
S[o+1]=ap;
S[o+2]=aq;
S[o+4]=au;
S[o+5]=av;
S[o+6]=aw;
S[o+3]=k;
return true;
}
function draw8(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=false,k=0,m=0,cp=0;
{
const n=f(f(f(C[23]-8)*8)+.10000000149011612)|0;
const p=(n&1)!==0;
const q=most(f(f(S[o+3]-0)-(p?.17000000178813934:0)),0);
{
if(p){
j=true&&q>0;
}else{
j=true;
}
}
const u=L[4];
const v=L[5];
const w=L[6];
const aa=(n&2)!==0;
{
if(aa||(n&4)!==0){
const ab=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ac=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ad=C[17]>.019999999552965164?C[17]:.019999999552965164;
const ae=aa?.4000000059604645:.5;
g=f(w*f(f(1*(1-ae)+ad*ae)/ad));
e=f(v*f(f(1*(1-ae)+ac*ae)/ac));
d=f(u*f(f(1*(1-ae)+ab*ae)/ab));
}else{
g=w;
e=v;
d=u;
}
}
const af=L[0];
const ag=L[1];
const ah=L[2];
const aj=L[7];
const ak=S[o+10];
const am=false?f(f(floor(f(ak*17))+.5)/17):ak;
const an=f(am*17);
const ap=false?f(part(f(f(sin(f(f(f(an+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(am*127.62999725341797)));
const aq=false?f(part(f(f(sin(f(f(f(an+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(am*41.16999816894531)+f(ap*3.0999999046325684))));
{
if(ag>f(af*1.0010000467300415)){
const au=S[o+0];
const av=S[o+2];
const aw=C[1];
const ax=C[3];
l4:{
const ay=S[o+4];
const az=S[o+5];
const ba=S[o+6];
const bb=most(f(sqrt(ay*ay+az*az+ba*ba)),.00009999999747378752);
const bc=f(az/bb);
const bd=f(1-f(bc*bc));
const be=f(cos(aj));
const bf=f(bc*.9269999861717224);
const bg=f(be*be);
const bh=f(sin(aj));
const bj=f(f(f(.140625*bh)*bh)+bg);
const bk=f(f(f(be*bf)+f(sqrt(most(f(f(f(bg*bf)*bf)-f(bj*f(f(bf*bf)-f(f(bd*.375)*.375)))),0))))/bj);
{
if(bd<.019999999552965164||bk<.00009999999747378752){
k=aj;
m=unit(bk);
break l4;
}
}
const bm=f(ay/bb);
const bn=f(ba/bb);
const bp=f(-bh*bk);
const bq=f(be*bk);
const bu=f(au-aw);
const bv=f(S[o+1]-C[2]);
const bw=f(av-ax);
const bx=f(f(bq-bf)/.375);
const bz=f(f(f(bp*bm)+f(bx*bn))/bd);
const ca=f(f(f(bp*bn)-f(bx*bm))/bd);
const cb=f(bu*-ca+bw*bz);
const cc=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bu*bu+bv*bv+bw*bw))))+f(cb*.9269999861717224))-f(bv*.375)),1);
const cd=f(f(bx*.9269999861717224)-f(bc*.375));
const ce=f(bp-f(f(f(bu*bz+bw*ca)/cc)*cd));
const cf=f(bq-f(f(f(f(cb*.375)+f(bv*.9269999861717224))/cc)*cd));
k=f(atan2(-ce,cf));
m=least(f(sqrt(ce*ce+cf*cf)),1);
}
const cg=unit(f(q/.4000000059604645));
const ch=f(af*f(f(.6000000238418579+f(.800000011920929*aq))*f(.44999998807907104+f(.550000011920929*f(f(cg*cg)*f(3-f(2*cg)))))));
const cj=f(au-aw);
const ck=f(av-ax);
h=k;
c=ah;
b=most(f(f(f(sqrt(cj*cj+ck*ck))*f(.10000000149011612+f(.1599999964237213*(false?f(part(f(ak*6151.7001953125))):f(part(f(f(ap*53.709999084472656)+f((false?f(part(f(f(sin(f(f(f(an+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(am*2309.429931640625))))*11.300000190734863))))))))*m),ch);
a=ch;
}else{
const cm=unit(f(q/.5));
const cn=f(f(.6000000238418579+f(.800000011920929*aq))*f(.3499999940395355+f(.6499999761581421*f(f(cm*cm)*f(3-f(2*cm))))));
h=aj;
c=f(ah*cn);
b=f(ag*cn);
a=f(af*cn);
}
}
cp=f(L[3]*f(f(f(unit(f(q*14))*f(pow(f(1-unit(f(q/C[30]))),1.100000023841858)))*f(.44999998807907104+f(.550000011920929*aq)))*f(.75+f(.25*f(sin(f(f(11*f(6.2831854820251465*am))+f(7*q))))))));
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=cp;
L[7]=h;
return j;
}
function update9(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[25];
const g=C[28];
const h=C[29];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)));
const q=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const u=false?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(m*41.16999816894531)+f(p*3.0999999046325684))));
const v=false?f(part(f(j*6151.7001953125))):f(part(f(f(p*53.709999084472656)+f(q*11.300000190734863))));
const w=f(C[8]*C[19]);
const aa=f(6.2831854820251465*m);
const ab=f(cos(aa));
const ac=f(sin(aa));
const ad=f(g+f(f(e*.949999988079071)*f(sqrt(p))));
const ae=most(f(f(most(f(f(k-0)-(((f(f(f(C[23]-9)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0)-f(f(-e/C[24])*f(log(most(f(1-f(f(ad-g)/e)),.019999999552965164)))))-f(.25*v)),0);
const af=f(f(ab*ad)+f(f(sin(f(f(1.2999999523162842*ae)+f(40*u))))*.11999999731779099));
const ag=most(f(f(h+f(f(f(C[26]-h)*q)*f(sqrt(unit(f(1-f(.800000011920929*f(pow(f(ad/f(g+e)),2)))))))))-f(f(f(f(.5*C[27])*f(.5+u))*ae)*ae)),.05000000074505806);
const ah=f(f(ac*ad)+f(f(cos(f(f(1.100000023841858*ae)+f(30*v))))*.11999999731779099));
const aj=f(f(b*ah-c*ag)+f(af*d));
const ak=f(f(c*af-a*ah)+f(ag*d));
const am=f(f(a*ag-b*af)+f(ah*d));
const an=f(f(b*ac-c*0)+f(ab*d));
const ap=f(f(c*ab-a*ac)+f(0*d));
const aq=f(f(a*0-b*ab)+f(ac*d));
const au=f(C[1]+f(f(af+f(f(b*am-c*ak)*2))*w));
const av=f(C[2]+f(f(ag+f(f(c*aj-a*am)*2))*w));
const aw=f(C[3]+f(f(ah+f(f(a*ak-b*aj)*2))*w));
const ax=f(f(ab+f(f(b*aq-c*ap)*2))*w);
const ay=f(f(0+f(f(c*an-a*aq)*2))*w);
const az=f(f(ac+f(f(a*ap-b*an)*2))*w);
S[o+0]=au;
S[o+1]=av;
S[o+2]=aw;
S[o+4]=ax;
S[o+5]=ay;
S[o+6]=az;
S[o+3]=k;
return true;
}
function draw9(L,S,o,C,t){
let a=0,b=0,c=0,d=false;
const e=f(f(f(C[23]-9)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=S[o+10];
const ab=false?f(f(floor(f(aa*17))+.5)/17):aa;
const ac=f(ab*17);
const ad=false?f(part(f(f(sin(f(f(f(ac+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const ae=false?f(part(f(f(sin(f(f(f(ac+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625)));
const af=false?f(part(f(f(sin(f(f(f(ac+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ad*3.0999999046325684))));
const ag=false?f(part(f(aa*6151.7001953125))):f(part(f(f(ad*53.709999084472656)+f(ae*11.300000190734863))));
const ah=C[25];
const aj=C[28];
const ak=f(f(j-f(f(-ah/C[24])*f(log(most(f(1-f(f(f(aj+f(f(ah*.949999988079071)*f(sqrt(ad))))-aj)/ah)),.019999999552965164)))))-f(.25*ag));
const am=f(f(.3499999940395355+f(f(f(1.25*af)*af)*af))*f(1+f(1.600000023841858*f(exp(f(-9*(ak>0?ak:0)))))));
const an=f(f(most(f(f(S[o+7]-0)-h),.009999999776482582)*f(.7200000286102295+f(.2800000011920929*af)))-j);
const ap=unit(f(an/.699999988079071));
const aq=f(L[0]*am);
const au=f(L[1]*am);
const av=f(L[2]*am);
const aw=f(L[3]*f(f(unit(f(ak*16))*f(f(ap*ap)*f(3-f(2*ap))))*f(.6200000047683716+f(.3799999952316284*f(sin(f(f(f(3+f(3*ae))*j)+f(40*ag))))))));
const ax=d&&ak>0&&an>0;
L[0]=aq;
L[1]=au;
L[2]=av;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=aw;
L[7]=0;
return ax;
}
function update10(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[26];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)));
const q=most(f(f(k-0)-(((f(f(f(C[23]-10)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const u=f(C[8]*C[19]);
const v=f(g/h);
const w=f(f(f((false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625))))*7)+f(q/v))+p);
const aa=floor(w);
const ab=f(e*f(pow(f(part(f(f(sin(f(f(f(f(p*57)+f(aa*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.6000000238418579)));
const ac=f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(m*91)+aa)*12.989800453186035)+4.14139986038208)))*43758.546875))));
const ad=f(ab*f(cos(ac)));
const ae=f(w-floor(w));
const af=f(g*f(1-ae));
const ag=most(f(q-f(ae*v)),0);
const ah=f(f(ad+e)/11);
const aj=f(C[27]*(1-(ag<f(.44999998807907104+ah)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ag-ah)-.44999998807907104))/1.75)))))))+C[28]*(ag<f(.44999998807907104+ah)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ag-ah)-.44999998807907104))/1.75)))))));
const ak=f(.25*aj);
const am=f(ad-f(aj*af));
const an=f(af-f(0*af));
const ap=f(f(ab*f(sin(ac)))-f(ak*af));
const aq=f(f(b*ap-c*an)+f(am*d));
const au=f(f(c*am-a*ap)+f(an*d));
const av=f(f(a*an-b*am)+f(ap*d));
const aw=f(aj*h);
const ax=f(-1*h);
const ay=f(ak*h);
const az=f(f(b*ay-c*ax)+f(aw*d));
const ba=f(f(c*aw-a*ay)+f(ax*d));
const bb=f(f(a*ax-b*aw)+f(ay*d));
const bc=f(C[1]+f(f(am+f(f(b*av-c*au)*2))*u));
const bd=f(C[2]+f(f(an+f(f(c*aq-a*av)*2))*u));
const be=f(C[3]+f(f(ap+f(f(a*au-b*aq)*2))*u));
const bf=f(f(aw+f(f(b*bb-c*ba)*2))*u);
const bg=f(f(ax+f(f(c*az-a*bb)*2))*u);
const bh=f(f(ay+f(f(a*ba-b*az)*2))*u);
S[o+0]=bc;
S[o+1]=bd;
S[o+2]=be;
S[o+4]=bf;
S[o+5]=bg;
S[o+6]=bh;
S[o+3]=k;
return true;
}
function draw10(L,S,o,C,t){
let a=0,b=0,c=0,d=false,aj=0,ak=0,ap=0,aq=0,au=0,ay=0,be=false;
{
const e=f(f(f(C[23]-10)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=S[o+10];
const ab=false?f(f(floor(f(aa*17))+.5)/17):aa;
const ac=f(ab*17);
const ad=false?f(part(f(f(sin(f(f(f(ac+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const ae=false?f(part(f(f(sin(f(f(f(ac+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625)));
const af=false?f(part(f(f(sin(f(f(f(ac+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ad*3.0999999046325684))));
const ag=false?f(part(f(aa*6151.7001953125))):f(part(f(f(ad*53.709999084472656)+f(ae*11.300000190734863))));
const ah=C[24];
aj=f(L[0]*f(.550000011920929+f(f(.8999999761581421*af)*af)));
ak=f(L[1]*f(.6499999761581421+f(.699999988079071*ag)));
const am=unit(f(f(f(S[o+1]-C[2])-1.7999999523162842)/3.200000047683716));
const an=f(1*(1-f(f(am*am)*f(3-f(2*am))))+C[29]*f(f(am*am)*f(3-f(2*am))));
ap=f(a*an);
aq=f(b*an);
au=f(c*an);
const av=f(C[25]/C[26]);
const aw=f(f(f(ae*7)+f(j/av))+ad);
const ax=f(aw-floor(aw));
ay=f(f(L[3]*unit(f(j*7)))*f(f(unit(f(ax*9))*unit(f(f(1-ax)*24)))*f(.6000000238418579+f(.4000000059604645*ag))));
const az=floor(aw);
const ba=most(f(j-f(ax*av)),0);
const bb=unit(f(ba/.550000011920929));
const bc=unit(f(f(ba-f(most(f(f(S[o+7]-0)-h),.009999999776482582)-1.350000023841858))/1.149999976158142));
const bd=f(f(f(f(ah*f(pow(f(part(f(f(sin(f(f(f(f(ad*57)+f(az*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.6000000238418579)))*f(cos(f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(ab*91)+az)*12.989800453186035)+4.14139986038208)))*43758.546875)))))))+ah)/11);
be=d&&f(part(f(f(sin(f(f(f(f(ab*33)+f(az*2.9000000953674316))*12.989800453186035)+4.14139986038208)))*43758.546875)))<f(f(f(.3499999940395355+f(.6499999761581421*f(f(bb*bb)*f(3-f(2*bb)))))*f(1-f(f(bc*bc)*f(3-f(2*bc)))))*f(.550000011920929+f(.44999998807907104*(ba<f(.44999998807907104+bd)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ba-bd)-.44999998807907104))/1.75)))))))));
}
L[0]=aj;
L[1]=ak;
L[4]=ap;
L[5]=aq;
L[6]=au;
L[3]=ay;
return be;
}
function update11(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[26];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)));
const q=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const u=most(f(f(k-(false?f(q*g):false?f(.6000000238418579*q):true?f(f(floor(f(q*abs(C[30])))+.5)*100):0))-(((f(f(f(C[23]-11)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const v=f(C[8]*C[19]);
const w=f(g/h);
const aa=f(f(f(q*7)+f(u/w))+p);
const ab=floor(aa);
const ac=f(e*f(pow(f(part(f(f(sin(f(f(f(f(p*57)+f(ab*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.6000000238418579)));
const ad=f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(m*91)+ab)*12.989800453186035)+4.14139986038208)))*43758.546875))));
const ae=f(ac*f(cos(ad)));
const af=f(aa-floor(aa));
const ag=f(g*f(1-af));
const ah=most(f(u-f(af*w)),0);
const aj=f(f(ae+e)/11);
const ak=f(C[27]*(1-(ah<f(.44999998807907104+aj)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ah-aj)-.44999998807907104))/1.75)))))))+C[28]*(ah<f(.44999998807907104+aj)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ah-aj)-.44999998807907104))/1.75)))))));
const am=f(.25*ak);
const an=f(ae-f(ak*ag));
const ap=f(ag-f(0*ag));
const aq=f(f(ac*f(sin(ad)))-f(am*ag));
const au=f(f(b*aq-c*ap)+f(an*d));
const av=f(f(c*an-a*aq)+f(ap*d));
const aw=f(f(a*ap-b*an)+f(aq*d));
const ax=f(ak*h);
const ay=f(-1*h);
const az=f(am*h);
const ba=f(f(b*az-c*ay)+f(ax*d));
const bb=f(f(c*ax-a*az)+f(ay*d));
const bc=f(f(a*ay-b*ax)+f(az*d));
const bd=f(C[1]+f(f(an+f(f(b*aw-c*av)*2))*v));
const be=f(C[2]+f(f(ap+f(f(c*au-a*aw)*2))*v));
const bf=f(C[3]+f(f(aq+f(f(a*av-b*au)*2))*v));
const bg=f(f(ax+f(f(b*bc-c*bb)*2))*v);
const bh=f(f(ay+f(f(c*ba-a*bc)*2))*v);
const bj=f(f(az+f(f(a*bb-b*ba)*2))*v);
S[o+0]=bd;
S[o+1]=be;
S[o+2]=bf;
S[o+4]=bg;
S[o+5]=bh;
S[o+6]=bj;
S[o+3]=k;
return true;
}
function draw11(L,S,o,C,t){
let a=0,b=0,c=0,d=false,ak=0,am=0,an=0,au=0,av=0,aw=0,ba=0,bg=false;
{
const e=S[o+10];
const g=false?f(f(floor(f(e*17))+.5)/17):e;
const h=f(g*17);
const j=false?f(part(f(f(sin(f(f(f(h+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const k=C[25];
const m=false?f(j*k):false?f(.6000000238418579*j):true?f(f(floor(f(j*abs(C[30])))+.5)*100):0;
const n=f(f(f(C[23]-11)*8)+.10000000149011612)|0;
const p=(n&1)!==0;
const q=p?.17000000178813934:0;
const u=most(f(f(S[o+3]-m)-q),0);
{
if(p){
d=true&&u>0;
}else{
d=true;
}
}
const v=L[4];
const w=L[5];
const aa=L[6];
const ab=(n&2)!==0;
{
if(ab||(n&4)!==0){
const ac=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ad=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ae=C[17]>.019999999552965164?C[17]:.019999999552965164;
const af=ab?.4000000059604645:.5;
c=f(aa*f(f(1*(1-af)+ae*af)/ae));
b=f(w*f(f(1*(1-af)+ad*af)/ad));
a=f(v*f(f(1*(1-af)+ac*af)/ac));
}else{
c=aa;
b=w;
a=v;
}
}
const ag=false?f(part(f(f(sin(f(f(f(h+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const ah=C[24];
const aj=f(.699999988079071+f(.6000000238418579*(false?f(part(f(f(sin(f(f(f(h+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(ag*3.0999999046325684)))))));
ak=f(L[0]*aj);
am=f(L[2]*aj);
an=f(f(L[1]*aj)*2.299999952316284);
const ap=unit(f(f(f(S[o+1]-C[2])-1.7999999523162842)/3.200000047683716));
const aq=f(1*(1-f(f(ap*ap)*f(3-f(2*ap))))+C[29]*f(f(ap*ap)*f(3-f(2*ap))));
au=f(a*aq);
av=f(b*aq);
aw=f(c*aq);
const ax=f(k/C[26]);
const ay=f(f(f(j*7)+f(u/ax))+ag);
const az=f(ay-floor(ay));
ba=f(f(L[3]*unit(f(u*7)))*f(f(sin(f(3.1415927410125732*unit(f(az*1.0399999618530273)))))*f(.550000011920929+f(.44999998807907104*(false?f(part(f(e*6151.7001953125))):f(part(f(f(ag*53.709999084472656)+f(j*11.300000190734863)))))))));
const bb=floor(ay);
const bc=most(f(u-f(az*ax)),0);
const bd=unit(f(bc/.550000011920929));
const be=unit(f(f(bc-f(most(f(f(S[o+7]-m)-q),.009999999776482582)-1.350000023841858))/1.149999976158142));
const bf=f(f(f(f(ah*f(pow(f(part(f(f(sin(f(f(f(f(ag*57)+f(bb*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.6000000238418579)))*f(cos(f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(g*91)+bb)*12.989800453186035)+4.14139986038208)))*43758.546875)))))))+ah)/11);
bg=d&&f(part(f(f(sin(f(f(f(f(g*33)+f(bb*2.9000000953674316))*12.989800453186035)+4.14139986038208)))*43758.546875)))<f(f(f(.3499999940395355+f(.6499999761581421*f(f(bd*bd)*f(3-f(2*bd)))))*f(1-f(f(be*be)*f(3-f(2*be)))))*f(.550000011920929+f(.44999998807907104*(bc<f(.44999998807907104+bf)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(bc-bf)-.44999998807907104))/1.75)))))))));
}
L[0]=ak;
L[1]=an;
L[2]=am;
L[4]=au;
L[5]=av;
L[6]=aw;
L[3]=ba;
return bg;
}
function spawn12(S,o,R,i,C,t){
let b=0,d=0,h=0,j=0;
{
const a=R[i];
b=imul(a,747796405)+-1403630843|0;
const c=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
d=f(f((c>>>22^c)>>>0)*2.3283064365386963e-10);
const e=false?f(f(floor(f(d*17))+.5)/17):d;
const g=true?f((false?f(part(f(f(sin(f(f(f(f(e*17)+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(e*2309.429931640625))))*C[25]):0;
h=f(S[o+3]+g);
j=f(S[o+7]+g);
}
S[o+3]=h;
S[o+7]=j;
S[o+9]=0;
S[o+10]=d;
R[i]=b;
return true;
}
function update12(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[25];
const g=S[o+10];
const h=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const j=false?f(f(floor(f(g*17))+.5)/17):g;
const k=f(j*17);
const m=false?f(part(f(f(sin(f(f(f(k+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*127.62999725341797)));
const n=false?f(part(f(f(sin(f(f(f(k+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(j*2309.429931640625)));
const p=f(C[8]*C[19]);
const q=floor(f(f(most(f(f(h-(true?f(n*e):0))-(((f(f(f(C[23]-12)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0)/e)+n));
const u=f(C[24]*f(pow(f(part(f(f(sin(f(f(f(f(m*57)+f(q*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.550000011920929)));
const v=f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(j*91)+q)*12.989800453186035)+4.14139986038208)))*43758.546875))));
const w=f(u*f(cos(v)));
const aa=C[27]>.5?f(.05000000074505806/(p>.0010000000474974513?p:.0010000000474974513)):f(C[26]*f(.6000000238418579+f(.800000011920929*f(part(f(f(sin(f(f(f(f((false?f(part(f(f(sin(f(f(f(k+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(j*41.16999816894531)+f(m*3.0999999046325684)))))*71)+q)*12.989800453186035)+4.14139986038208)))*43758.546875))))));
const ab=f(u*f(sin(v)));
const ac=f(f(b*ab-c*aa)+f(w*d));
const ad=f(f(c*w-a*ab)+f(aa*d));
const ae=f(f(a*aa-b*w)+f(ab*d));
const af=f(6.2831854820251465*j);
const ag=f(cos(af));
const ah=f(sin(af));
const aj=f(f(b*ah-c*0)+f(ag*d));
const ak=f(f(c*ag-a*ah)+f(0*d));
const am=f(f(a*0-b*ag)+f(ah*d));
const an=f(C[1]+f(f(w+f(f(b*ae-c*ad)*2))*p));
const ap=f(C[2]+f(f(aa+f(f(c*ac-a*ae)*2))*p));
const aq=f(C[3]+f(f(ab+f(f(a*ad-b*ac)*2))*p));
const au=f(f(ag+f(f(b*am-c*ak)*2))*p);
const av=f(f(0+f(f(c*aj-a*am)*2))*p);
const aw=f(f(ah+f(f(a*ak-b*aj)*2))*p);
S[o+0]=an;
S[o+1]=ap;
S[o+2]=aq;
S[o+4]=au;
S[o+5]=av;
S[o+6]=aw;
S[o+3]=h;
return true;
}
function draw12(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=false,bb=false;
{
const m=S[o+10];
const n=false?f(f(floor(f(m*17))+.5)/17):m;
const p=f(n*17);
const q=false?f(part(f(f(sin(f(f(f(p+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*2309.429931640625)));
const u=C[25];
const v=true?f(q*u):0;
const w=f(f(f(C[23]-12)*8)+.10000000149011612)|0;
const aa=(w&1)!==0;
const ab=aa?.17000000178813934:0;
const ac=most(f(f(S[o+3]-v)-ab),0);
{
if(aa){
k=true&&ac>0;
}else{
k=true;
}
}
const ad=(w&2)!==0;
const ae=L[4];
const af=L[5];
const ag=L[6];
{
if(ad||(w&4)!==0){
const ah=C[15]>.019999999552965164?C[15]:.019999999552965164;
const aj=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ak=C[17]>.019999999552965164?C[17]:.019999999552965164;
const am=ad?.4000000059604645:.5;
g=f(ag*f(f(1*(1-am)+ak*am)/ak));
e=f(af*f(f(1*(1-am)+aj*am)/aj));
d=f(ae*f(f(1*(1-am)+ah*am)/ah));
}else{
g=ag;
e=af;
d=ae;
}
}
const an=false?f(part(f(f(sin(f(f(f(p+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(n*127.62999725341797)));
const ap=C[24];
const aq=f(f(ac/u)+q);
const au=f(aq-floor(aq));
const av=f(ac-f(au*u));
const aw=floor(aq);
const ax=av>0?av:0;
const ay=unit(f(ax/.550000011920929));
const az=unit(f(f(ax-f(most(f(f(S[o+7]-v)-ab),.009999999776482582)-1.350000023841858))/1.149999976158142));
const ba=f(f(f(f(ap*f(pow(f(part(f(f(sin(f(f(f(f(an*57)+f(aw*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.550000011920929)))*f(cos(f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(n*91)+aw)*12.989800453186035)+4.14139986038208)))*43758.546875)))))))+ap)/11);
bb=k&&(false||av>-.019999999552965164)&&f(part(f(f(sin(f(f(f(f(n*33)+f(aw*2.9000000953674316))*12.989800453186035)+4.14139986038208)))*43758.546875)))<f(f(f(.3499999940395355+f(.6499999761581421*f(f(ay*ay)*f(3-f(2*ay)))))*f(1-f(f(az*az)*f(3-f(2*az)))))*f(.550000011920929+f(.44999998807907104*(ax<f(.44999998807907104+ba)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ax-ba)-.44999998807907104))/1.75)))))))));
const bc=L[3];
const bd=f(.6000000238418579+f(.800000011920929*f(part(f(f(sin(f(f(f(f((false?f(part(f(f(sin(f(f(f(p+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(n*41.16999816894531)+f(an*3.0999999046325684)))))*71)+aw)*12.989800453186035)+4.14139986038208)))*43758.546875)))));
const be=f(L[0]*bd);
const bf=f(L[1]*bd);
const bg=f(L[2]*bd);
{
if(C[27]>.5){
const bh=f(.2199999988079071+f(.7799999713897705*f(sqrt(au))));
j=L[7];
h=f(bc*f(pow(f(1-au),1.399999976158142)));
c=f(bg*bh);
b=f(bf*bh);
a=f(be*bh);
}else{
j=f(.3499999940395355*f((false?f(part(f(m*6151.7001953125))):f(part(f(f(an*53.709999084472656)+f(q*11.300000190734863)))))-.5));
h=bc;
c=bg;
b=bf;
a=be;
}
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
return bb;
}
function update13(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[27];
const j=S[o+10];
const k=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
const m=false?f(f(floor(f(j*17))+.5)/17):j;
const n=f(m*17);
const p=false?f(part(f(f(sin(f(f(f(n+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*127.62999725341797)));
const q=false?f(part(f(f(sin(f(f(f(n+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(m*2309.429931640625)));
const u=most(f(f(k-(true?f(q*g):0))-(((f(f(f(C[23]-13)*8)+.10000000149011612)|0)&1)!==0?.17000000178813934:0)),0);
const v=f(C[8]*C[19]);
const w=f(f(u/g)+q);
const aa=floor(w);
const ab=f(e*f(pow(f(part(f(f(sin(f(f(f(f(p*57)+f(aa*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.550000011920929)));
const ac=f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(m*91)+aa)*12.989800453186035)+4.14139986038208)))*43758.546875))));
const ad=f(ab*f(cos(ac)));
const ae=f(w-floor(w));
const af=f(ae-.5);
const ag=f(f(ad+e)/11);
const ah=f(ad+f(f(f(h*g)*af)*f(.4000000059604645+f(.6000000238418579*(u<f(.44999998807907104+ag)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(u-ag)-.44999998807907104))/1.75))))))))));
const aj=f(f(C[26]*f(.3499999940395355+f(.6499999761581421*(false?f(part(f(f(sin(f(f(f(n+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(m*41.16999816894531)+f(p*3.0999999046325684))))))))*f(.699999988079071+f(.6000000238418579*ae)));
const ak=f(f(ab*f(sin(ac)))+f(f(f(.25*h)*g)*af));
const am=f(f(b*ak-c*aj)+f(ah*d));
const an=f(f(c*ah-a*ak)+f(aj*d));
const ap=f(f(a*aj-b*ah)+f(ak*d));
const aq=f(6.2831854820251465*m);
const au=f(cos(aq));
const av=f(sin(aq));
const aw=f(f(b*av-c*0)+f(au*d));
const ax=f(f(c*au-a*av)+f(0*d));
const ay=f(f(a*0-b*au)+f(av*d));
const az=f(C[1]+f(f(ah+f(f(b*ap-c*an)*2))*v));
const ba=f(C[2]+f(f(aj+f(f(c*am-a*ap)*2))*v));
const bb=f(C[3]+f(f(ak+f(f(a*an-b*am)*2))*v));
const bc=f(f(au+f(f(b*ay-c*ax)*2))*v);
const bd=f(f(0+f(f(c*aw-a*ay)*2))*v);
const be=f(f(av+f(f(a*ax-b*aw)*2))*v);
S[o+0]=az;
S[o+1]=ba;
S[o+2]=bb;
S[o+4]=bc;
S[o+5]=bd;
S[o+6]=be;
S[o+3]=k;
return true;
}
function draw13(L,S,o,C,t){
let a=0,b=0,c=0,d=false,av=0,aw=0,ax=0,ay=0,az=0,be=false;
{
const e=S[o+10];
const g=false?f(f(floor(f(e*17))+.5)/17):e;
const h=f(g*17);
const j=false?f(part(f(f(sin(f(f(f(h+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625)));
const k=C[25];
const m=true?f(j*k):0;
const n=f(f(f(C[23]-13)*8)+.10000000149011612)|0;
const p=(n&1)!==0;
const q=p?.17000000178813934:0;
const u=most(f(f(S[o+3]-m)-q),0);
{
if(p){
d=true&&u>0;
}else{
d=true;
}
}
const v=L[4];
const w=L[5];
const aa=L[6];
const ab=(n&2)!==0;
{
if(ab||(n&4)!==0){
const ac=C[15]>.019999999552965164?C[15]:.019999999552965164;
const ad=C[16]>.019999999552965164?C[16]:.019999999552965164;
const ae=C[17]>.019999999552965164?C[17]:.019999999552965164;
const af=ab?.4000000059604645:.5;
c=f(aa*f(f(1*(1-af)+ae*af)/ae));
b=f(w*f(f(1*(1-af)+ad*af)/ad));
a=f(v*f(f(1*(1-af)+ac*af)/ac));
}else{
c=aa;
b=w;
a=v;
}
}
const ag=false?f(part(f(f(sin(f(f(f(h+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797)));
const ah=false?f(part(f(f(sin(f(f(f(h+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(g*41.16999816894531)+f(ag*3.0999999046325684))));
const aj=false?f(part(f(e*6151.7001953125))):f(part(f(f(ag*53.709999084472656)+f(j*11.300000190734863))));
const ak=C[24];
const am=f(f(u/k)+j);
const an=floor(am);
const ap=f(.6000000238418579+f(.800000011920929*f(part(f(f(sin(f(f(f(f(ah*71)+an)*12.989800453186035)+4.14139986038208)))*43758.546875)))));
const aq=f(am-floor(am));
const au=f(.550000011920929+f(.75*f(sqrt(aq))));
av=f(f(L[2]*ap)*au);
aw=f(f(f(L[0]*ap)*au)*.550000011920929);
ax=f(f(f(L[1]*ap)*au)*1.5499999523162842);
ay=f(L[3]*f(f(f(pow(f(sin(f(3.1415927410125732*unit(f(aq*1.0199999809265137))))),.800000011920929))*f(.6000000238418579+f(.4000000059604645*aj)))*unit(f(u*2.5))));
az=f(f((aj<.5?.5:-.5)*3.1415927410125732)+f(.3499999940395355*f(ah-.5)));
const ba=most(f(u-f(aq*k)),0);
const bb=unit(f(ba/.550000011920929));
const bc=unit(f(f(ba-f(most(f(f(S[o+7]-m)-q),.009999999776482582)-1.350000023841858))/1.149999976158142));
const bd=f(f(f(f(ak*f(pow(f(part(f(f(sin(f(f(f(f(ag*57)+f(an*1.7000000476837158))*12.989800453186035)+4.14139986038208)))*43758.546875))),.550000011920929)))*f(cos(f(6.2831854820251465*f(part(f(f(sin(f(f(f(f(g*91)+an)*12.989800453186035)+4.14139986038208)))*43758.546875)))))))+ak)/11);
be=d&&true&&f(part(f(f(sin(f(f(f(f(g*33)+f(an*2.9000000953674316))*12.989800453186035)+4.14139986038208)))*43758.546875)))<f(f(f(.3499999940395355+f(.6499999761581421*f(f(bb*bb)*f(3-f(2*bb)))))*f(1-f(f(bc*bc)*f(3-f(2*bc)))))*f(.550000011920929+f(.44999998807907104*(ba<f(.44999998807907104+bd)?0:f(.5-f(.5*f(cos(f(f(6.2831854820251465*f(f(ba-bd)-.44999998807907104))/1.75)))))))));
}
L[0]=aw;
L[1]=ax;
L[2]=av;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=ay;
L[7]=az;
return be;
}
function update14(S,o,R,i,C,t){
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=S[o+10];
const g=false?f(f(floor(f(e*17))+.5)/17):e;
const h=f(g*17);
const j=f(C[8]*C[19]);
const k=f(6.2831854820251465*g);
const m=f(cos(k));
const n=f(sin(k));
const p=f(C[24]*f(sqrt(false?f(part(f(f(sin(f(f(f(h+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*127.62999725341797))))));
const q=f(m*p);
const u=f(f(.05000000074505806+f(.019999999552965164*(false?f(part(f(f(sin(f(f(f(h+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(g*2309.429931640625))))))/(j>.0010000000474974513?j:.0010000000474974513));
const v=f(n*p);
const w=f(f(b*v-c*u)+f(q*d));
const aa=f(f(c*q-a*v)+f(u*d));
const ab=f(f(a*u-b*q)+f(v*d));
const ac=f(f(b*n-c*0)+f(m*d));
const ad=f(f(c*m-a*n)+f(0*d));
const ae=f(f(a*0-b*m)+f(n*d));
const af=f(C[1]+f(f(q+f(f(b*ab-c*aa)*2))*j));
const ag=f(C[2]+f(f(u+f(f(c*w-a*ab)*2))*j));
const ah=f(C[3]+f(f(v+f(f(a*aa-b*w)*2))*j));
const aj=f(f(m+f(f(b*ae-c*ad)*2))*j);
const ak=f(f(0+f(f(c*ac-a*ae)*2))*j);
const am=f(f(n+f(f(a*ad-b*ac)*2))*j);
const an=f(S[o+3]+f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1)));
S[o+0]=af;
S[o+1]=ag;
S[o+2]=ah;
S[o+4]=aj;
S[o+5]=ak;
S[o+6]=am;
S[o+3]=an;
return true;
}
function draw14(L,S,o,C,t){
let a=0,b=0,c=0,d=false,ag=0,ah=0,aj=0,an=0;
{
const e=f(f(f(C[23]-14)*8)+.10000000149011612)|0;
const g=(e&1)!==0;
const h=g?.17000000178813934:0;
const j=most(f(f(S[o+3]-0)-h),0);
{
if(g){
d=true&&j>0;
}else{
d=true;
}
}
const k=L[4];
const m=L[5];
const n=L[6];
const p=(e&2)!==0;
{
if(p||(e&4)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=p?.4000000059604645:.5;
c=f(n*f(f(1*(1-w)+v*w)/v));
b=f(m*f(f(1*(1-w)+u*w)/u));
a=f(k*f(f(1*(1-w)+q*w)/q));
}else{
c=n;
b=m;
a=k;
}
}
const aa=S[o+10];
const ab=false?f(f(floor(f(aa*17))+.5)/17):aa;
const ac=f(ab*17);
const ad=false?f(part(f(f(sin(f(f(f(ac+1)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*127.62999725341797)));
const ae=unit(f(j/1.399999976158142));
const af=f(f(.6000000238418579+f(.800000011920929*(false?f(part(f(f(sin(f(f(f(ac+71)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(f(ab*41.16999816894531)+f(ad*3.0999999046325684)))))))*f(.75+f(.25*f(f(ae*ae)*f(3-f(2*ae))))));
ag=f(L[0]*af);
ah=f(L[1]*af);
aj=f(L[2]*af);
const ak=unit(f(f(f(j-.3499999940395355)-f(.699999988079071*(false?f(part(f(aa*6151.7001953125))):f(part(f(f(ad*53.709999084472656)+f((false?f(part(f(f(sin(f(f(f(ac+37)*12.989800453186035)+4.14139986038208)))*43758.546875))):f(part(f(ab*2309.429931640625))))*11.300000190734863)))))))/.8999999761581421));
const am=unit(f(f(most(f(f(S[o+7]-0)-h),.009999999776482582)-j)/1.100000023841858));
an=f(L[3]*f(f(f(ak*ak)*f(3-f(2*ak)))*f(f(am*am)*f(3-f(2*am)))));
}
L[0]=ag;
L[1]=ah;
L[2]=aj;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=an;
return d;
}
function spawn15(S,o,R,i,C,t){
const a=R[i];
const b=imul((a>>>(((a>>>28)+4|0)&31)|0)^a,277803737);
const c=f(C[1]+0);
const d=f(C[2]+.029999999329447746);
const e=f(C[3]+0);
const g=f(S[o+7]+1000);
const h=f(f((b>>>22^b)>>>0)*2.3283064365386963e-10);
const j=imul(a,747796405)+-1403630843|0;
S[o+0]=c;
S[o+1]=d;
S[o+2]=e;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+7]=g;
S[o+8]=0;
S[o+9]=0;
S[o+10]=h;
R[i]=j;
return true;
}
function update15(S,o,R,i,C,t){
let a=0,b=false;
const c=S[o+7];
const d=f(C[0]*(C[20]>.05000000074505806?C[20]:.05000000074505806));
const e=f(C[8]*C[19]);
const g=f(S[o+0]-C[1]);
const h=f(S[o+2]-C[3]);
{
if(f(g*g+h*h)>f(f(.1599999964237213*e)*e)){
a=f(c-f(1.2000000476837158*d));
}else{
a=c;
}
}
const j=f(S[o+8]+d);
{
if(j>=most(f(c-1000),.009999999776482582)){
b=false;
}else{
b=true;
}
}
const k=f(f(C[27]+.5)*100);
S[o+3]=k;
S[o+7]=a;
S[o+8]=j;
S[o+9]=0;
return b;
}
function draw15(L,S,o,C,t){
let a=0,b=0,c=0,d=false;
const e=S[o+8];
const g=f(f(f(C[23]-15)*8)+.10000000149011612)|0;
{
if((g&1)!==0){
d=true&&e>0;
}else{
d=true;
}
}
const h=L[4];
const j=L[5];
const k=L[6];
const m=(g&2)!==0;
{
if(m||(g&4)!==0){
const n=C[15]>.019999999552965164?C[15]:.019999999552965164;
const p=C[16]>.019999999552965164?C[16]:.019999999552965164;
const q=C[17]>.019999999552965164?C[17]:.019999999552965164;
const u=m?.4000000059604645:.5;
c=f(k*f(f(1*(1-u)+q*u)/q));
b=f(j*f(f(1*(1-u)+p*u)/p));
a=f(h*f(f(1*(1-u)+n*u)/n));
}else{
c=k;
b=j;
a=h;
}
}
const v=unit(f(e/.6000000238418579));
const w=f(.75+f(.25*f(f(v*v)*f(3-f(2*v)))));
const aa=unit(f(e/.8999999761581421));
const ab=unit(f(f(most(f(S[o+7]-1000),.009999999776482582)-e)/.8999999761581421));
const ac=f(L[0]*w);
const ad=f(L[1]*w);
const ae=f(L[2]*w);
const af=f(L[3]*f(f(f(aa*aa)*f(3-f(2*aa)))*f(f(ab*ab)*f(3-f(2*ab)))));
L[0]=ac;
L[1]=ad;
L[2]=ae;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=af;
L[7]=0;
return d;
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
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn0,update1,draw1],2:[spawn2,update2,draw2],3:[spawn3,update3,draw3],4:[spawn2,update4,draw4],5:[spawn2,update5,draw5],6:[spawn2,update6,draw6],7:[spawn7,update7,draw7],8:[spawn2,update8,draw8],9:[spawn2,update9,draw9],10:[spawn2,update10,draw10],11:[spawn7,update11,draw11],12:[spawn12,update12,draw12],13:[spawn12,update13,draw13],14:[spawn2,update14,draw14],15:[spawn15,update15,draw15]};
