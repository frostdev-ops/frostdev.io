// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-steps.spv. Do not edit.
const f=Math.fround;
const sin=Math.sin;
const cos=Math.cos;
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
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0;
const p=C[23];
const q=C[28];
const u=C[29];
const v=f(f(f(p-0)*16)+.10000000149011612)|0;
const w=(v&1)!==0;
const aa=S[o+3];
const ab=S[o+7];
const ac=S[o+8];
const ad=R[i];
const ae=imul(ad,747796405)+-1403630843|0;
const af=imul((ad>>>(((ad>>>28)+4|0)&31)|0)^ad,277803737);
const ag=f(f((af>>>22^af)>>>0)*2.3283064365386963e-10);
const ah=f(part(f(f(f(part(f(ag*127.62999725341797)))*53.709999084472656)+f(f(part(f(ag*2309.429931640625)))*11.300000190734863))));
const aj=false?f(q*ah):w?f(f(abs(false?q:u)/2.799999952316284)*ah):0;
{
if(aj<=0){
l1:{
{
if(!(((f(f(f(p-0)*16)+.10000000149011612)|0)&2)!==0)){
m=aa;
n=ab;
break l1;
}
}
const ak=f(ab/.6200000047683716);
m=f(aa+f(.3799999952316284*ak));
n=ak;
}
k=ae;
j=ac;
h=m;
c=aj;
b=ag;
a=n;
}else{
k=ae;
j=ac;
h=aa;
c=aj;
b=ag;
a=ab;
}
}
const am=C[27];
const an=f(part(f(b*127.62999725341797)));
const ap=f(part(f(b*2309.429931640625)));
const aq=f(f(2*b)-1);
const au=abs(am);
const av=f(3.1415927410125732*f(f(aq*au)+(am<0?1:0)));
const aw=f(sin(av));
const ax=f(cos(av));
l3:{
{
if(w){
g=f(.10000000149011612*f(ap-.5));
e=f((false?q:u)*f(part(f(f(an*53.709999084472656)+f(ap*11.300000190734863)))));
d=0;
break l3;
}
}
const ay=f(sqrt(f(.11999999731779099+f(.8799999952316284*f(part(f(f(b*41.16999816894531)+f(an*3.0999999046325684))))))));
g=f(f(aw*u)*ay);
e=f(f(ax*u)*ay);
d=f(f(0*u)*ay);
}
const az=C[4];
const ba=C[5];
const bb=C[6];
const bc=C[7];
const bd=C[8];
const be=C[19];
const bf=C[24];
const bg=C[25];
const bh=f(f(bg*(1-(bg<0?an:f(an*an)))+C[26]*(bg<0?an:f(an*an)))*.017453292519943295);
const bj=f(cos(bh));
const bk=f(f(f(abs(bf)*(au<1?f(1-f(f(.44999998807907104*aq)*aq)):1))*(bf<0?f(.7400000095367432+f(.25999999046325684*ap)):f(.3499999940395355+f(.6499999761581421*ap))))*f(f(1-f(exp(f(-q*0))))/q));
const bm=f(g+f(f(aw*bj)*bk));
const bn=f(d+f(f(f(f(sin(bh))*bk)+f(C[30]*f(.25+f(.75*f(sqrt(unit(f(0/most(f(a-(!((v&2)!==0)||c>0?0:false?f(8*ap):f(.3799999952316284*a))),.0010000000474974513)))))))))+0));
const bp=f(e+f(f(ax*bj)*bk));
const bq=f(f(ba*bp-bb*bn)+f(bm*bc));
const bu=f(f(bb*bm-az*bp)+f(bn*bc));
const bv=f(f(az*bn-ba*bm)+f(bp*bc));
const bw=f(C[1]+f(f(f(bm+f(f(ba*bv-bb*bu)*2))*bd)*be));
const bx=f(C[2]+f(f(f(bn+f(f(bb*bq-az*bv)*2))*bd)*be));
const bz=f(C[3]+f(f(f(bp+f(f(az*bu-ba*bq)*2))*bd)*be));
S[o+0]=bw;
S[o+1]=bx;
S[o+2]=bz;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=h;
S[o+7]=a;
S[o+8]=j;
S[o+9]=c;
S[o+10]=b;
R[i]=k;
return true;
}
function update0(S,o,R,i,C,t){
let a=false,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0,ax=0,ay=0,az=0,ba=0,bb=0,bc=0,bd=0,be=0,bf=0,bg=0,bh=0,bj=0,bk=0,en=0,ep=0,eq=0,eu=0,ez=0,fb=0,fc=0,fk=0,fm=0,fn=0,gb=0,gc=0,gd=0;
l0:{
const bm=S[o+7];
const bn=S[o+8];
const bp=S[o+9];
const bq=S[o+10];
const bu=R[i];
const bv=C[0];
const bw=C[4];
const bx=C[5];
const bz=C[6];
const ca=C[7];
const cb=C[23];
const cc=C[24];
const cd=C[25];
const ce=C[26];
const cf=C[27];
const cg=C[28];
const ch=C[29];
const cj=C[30];
const ck=f(bv*(C[20]>.05000000074505806?C[20]:.05000000074505806));
const cm=f(S[o+3]+f(ck-bv));
const cn=f(part(f(bq*127.62999725341797)));
const cp=f(part(f(bq*2309.429931640625)));
const cq=f(part(f(f(bq*41.16999816894531)+f(cn*3.0999999046325684))));
const cu=f(part(f(f(cn*53.709999084472656)+f(cp*11.300000190734863))));
const cv=f(f(f(cb-0)*16)+.10000000149011612)|0;
const cw=!((cv&2)!==0);
const cx=cw||bp>0?0:false?f(8*cp):f(.3799999952316284*bm);
const cy=most(f(cm-cx),0);
const cz=most(f(bm-cx),.0010000000474974513);
const da=(cv&1)!==0;
const db=f(C[8]*C[19]);
{
if(bp>0){
const dc=f(f(2*bq)-1);
const dd=abs(cf);
const de=f(3.1415927410125732*f(f(dc*dd)+(cf<0?1:0)));
const df=f(sin(de));
const dg=f(cos(de));
l2:{
{
if(da){
ae=f((false?cg:ch)*cu);
ad=0;
ac=f(.10000000149011612*f(cp-.5));
break l2;
}
}
const dh=f(sqrt(f(.11999999731779099+f(.8799999952316284*cq))));
ae=f(f(dg*ch)*dh);
ad=f(f(0*ch)*dh);
ac=f(f(df*ch)*dh);
}
const dj=f(f(cd*(1-(cd<0?cn:f(cn*cn)))+ce*(cd<0?cn:f(cn*cn)))*.017453292519943295);
const dk=f(cos(dj));
const dm=f(f(f(abs(cc)*(dd<1?f(1-f(f(.44999998807907104*dc)*dc)):1))*(cc<0?f(.7400000095367432+f(.25999999046325684*cp)):f(.3499999940395355+f(.6499999761581421*cp))))*f(f(1-f(exp(f(-cg*0))))/cg));
const dn=f(ac+f(f(df*dk)*dm));
const dp=f(ad+f(f(f(f(sin(dj))*dm)+f(cj*f(.25+f(.75*f(sqrt(unit(f(0/cz))))))))+0));
const dq=f(ae+f(f(dg*dk)*dm));
const du=f(f(bx*dq-bz*dp)+f(dn*ca));
const dv=f(f(bz*dn-bw*dq)+f(dp*ca));
const dw=f(f(bw*dp-bx*dn)+f(dq*ca));
const dx=f(C[1]+f(f(dn+f(f(bx*dw-bz*dv)*2))*db));
const dy=f(C[2]+f(f(dp+f(f(bz*du-bw*dw)*2))*db));
const dz=f(C[3]+f(f(dq+f(f(bw*dv-bx*du)*2))*db));
{
if(cy<bp){
m=bu;
k=bq;
j=bp;
h=bn;
g=bm;
e=cm;
d=dz;
c=dy;
b=dx;
break l0;
}
}
l5:{
const ea=f(cm-bp);
const eb=most(f(bm-bp),.05000000074505806);
{
if(!(((f(f(f(cb-0)*16)+.10000000149011612)|0)&2)!==0)){
w=eb;
ab=ea;
break l5;
}
}
const ec=f(eb/.6200000047683716);
w=ec;
ab=f(ea+f(.3799999952316284*ec));
}
const ed=f(part(f(bq*127.62999725341797)));
const ee=f(part(f(bq*2309.429931640625)));
const ef=cw||false?0:false?f(8*ee):f(.3799999952316284*w);
const eg=most(f(ab-ef),0);
const eh=most(f(w-ef),.0010000000474974513);
n=bu;
p=bq;
q=0;
u=bn;
v=w;
aa=ab;
bg=dx;
bf=dy;
be=dz;
bk=f(part(f(f(bq*41.16999816894531)+f(ed*3.0999999046325684))));
bj=ch;
bh=f(part(f(f(ed*53.709999084472656)+f(ee*11.300000190734863))));
ay=cj;
ax=eh;
av=ce;
au=cd;
aq=ed;
ap=cf;
an=bq;
am=cc;
ak=ee;
aj=eg;
ah=cg;
ag=unit(f(eg/eh));
af=eg;
a=da;
}else{
n=bu;
p=bq;
q=bp;
u=bn;
v=bm;
aa=cm;
bg=f(S[o+0]-f(S[o+4]*bv));
bf=f(S[o+1]-f(S[o+5]*bv));
be=f(S[o+2]-f(S[o+6]*bv));
bk=cq;
bj=ch;
bh=cu;
ay=cj;
ax=cz;
av=ce;
au=cd;
aq=cn;
ap=cf;
an=bq;
am=cc;
ak=cp;
aj=cy;
ah=cg;
ag=unit(f(cy/cz));
af=ck;
a=da;
}
}
{
const ej=f(f(2*an)-1);
const ek=abs(ap);
const em=f(3.1415927410125732*f(f(ej*ek)+(ap<0?1:0)));
en=f(sin(em));
ep=f(cos(em));
eq=f(f(abs(am)*(ek<1?f(1-f(f(.44999998807907104*ej)*ej)):1))*(am<0?f(.7400000095367432+f(.25999999046325684*ak)):f(.3499999940395355+f(.6499999761581421*ak))));
eu=-ah;
l8:{
{
if(a){
bd=f((false?ah:bj)*bh);
bc=0;
bb=f(.10000000149011612*f(ak-.5));
break l8;
}
}
const ev=f(sqrt(f(.11999999731779099+f(.8799999952316284*bk))));
bd=f(f(ep*bj)*ev);
bc=f(f(0*bj)*ev);
bb=f(f(en*bj)*ev);
}
const ew=aj>0?aj:0;
const ex=f(f(au*(1-(au<0?aq:f(aq*aq)))+av*(au<0?aq:f(aq*aq)))*.017453292519943295);
const ey=f(cos(ex));
ez=f(en*ey);
const fa=f(eq*f(f(1-f(exp(f(eu*ew))))/ah));
fb=f(sin(ex));
fc=f(ep*ey);
const fd=f(bb+f(ez*fa));
const fe=f(bc+f(f(f(fb*fa)+f(ay*f(.25+f(.75*f(sqrt(unit(f(ew/ax))))))))+f(.05000000074505806*ew)));
const ff=f(bd+f(fc*fa));
const fg=f(f(bx*ff-bz*fe)+f(fd*ca));
const fh=f(f(bz*fd-bw*ff)+f(fe*ca));
const fj=f(f(bw*fe-bx*fd)+f(ff*ca));
fk=f(fd+f(f(bx*fj-bz*fh)*2));
fm=f(fe+f(f(bz*fg-bw*fj)*2));
fn=f(ff+f(f(bw*fh-bx*fg)*2));
}
{
l11:{
{
if(a){
ba=f((false?ah:bj)*bh);
az=0;
aw=f(.10000000149011612*f(ak-.5));
break l11;
}
}
const fp=f(sqrt(f(.11999999731779099+f(.8799999952316284*bk))));
ba=f(f(ep*bj)*fp);
az=f(f(0*bj)*fp);
aw=f(f(en*bj)*fp);
}
const fq=most(f(aj-af),0);
const fu=f(eq*f(f(1-f(exp(f(eu*fq))))/ah));
const fv=f(aw+f(ez*fu));
const fw=f(az+f(f(f(fb*fu)+f(ay*f(.25+f(.75*f(sqrt(unit(f(fq/ax))))))))+f(.05000000074505806*fq)));
const fx=f(ba+f(fc*fu));
const fy=f(f(bx*fx-bz*fw)+f(fv*ca));
const fz=f(f(bz*fv-bw*fx)+f(fw*ca));
const ga=f(f(bw*fw-bx*fv)+f(fx*ca));
gb=f(fv+f(f(bx*ga-bz*fz)*2));
gc=f(fw+f(f(bz*fy-bw*ga)*2));
gd=f(fx+f(f(bw*fz-bx*fy)*2));
}
const ge=f(bg+f(f(fk-gb)*db));
const gf=f(bf+f(f(fm-gc)*db));
const gg=f(be+f(f(fn-gd)*db));
const gh=f(f(f(ge/db)*.8999999761581421)+0);
const gj=f(f(f(gf/db)*.8999999761581421)+f(aj*.30000001192092896));
const gk=f(f(f(gg/db)*.8999999761581421)+0);
const gm=f(gh+0);
const gn=f(gj+0);
const gp=f(gk+13.699999809265137);
const gq=f(gh+0);
const gu=f(gj+47.20000076293945);
const gv=f(gk+0);
const gw=f(gh+31.399999618530273);
const gx=f(gj+0);
const gy=f(gk+0);
const gz=unit(f(ag*2));
const ha=f(f(f(gz*gz)*f(3-f(2*gz)))*1);
m=n;
k=p;
j=q;
h=u;
g=v;
e=aa;
d=f(gg+f(f(f(f(f(f(f(f(noise(f(gq+.10000000149011612),f(gu+0),f(gv+0))-noise(f(gq-.10000000149011612),f(gu-0),f(gv-0)))-f(noise(f(gw+0),f(gx+.10000000149011612),f(gy+0))-noise(f(gw-0),f(gx-.10000000149011612),f(gy-0))))/.20000000298023224)*.2199999988079071)+f(C[11]*.11999999731779099))*ha)*db)*af));
c=f(gf+f(f(f(f(f(f(f(f(noise(f(gw+0),f(gx+0),f(gy+.10000000149011612))-noise(f(gw-0),f(gx-0),f(gy-.10000000149011612)))-f(noise(f(gm+.10000000149011612),f(gn+0),f(gp+0))-noise(f(gm-.10000000149011612),f(gn-0),f(gp-0))))/.20000000298023224)*.2199999988079071)+f(C[10]*.11999999731779099))*ha)*db)*af));
b=f(ge+f(f(f(f(f(f(f(f(noise(f(gm+0),f(gn+.10000000149011612),f(gp+0))-noise(f(gm-0),f(gn-.10000000149011612),f(gp-0)))-f(noise(f(gq+0),f(gu+0),f(gv+.10000000149011612))-noise(f(gq-0),f(gu-0),f(gv-.10000000149011612))))/.20000000298023224)*.2199999988079071)+f(C[9]*.11999999731779099))*ha)*db)*af));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=e;
S[o+7]=g;
S[o+8]=h;
S[o+9]=j;
S[o+10]=k;
R[i]=m;
return true;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0;
const k=f(f(f(C[23]-0)*16)+.10000000149011612)|0;
const m=(k&4)!==0;
const n=L[4];
const p=L[5];
const q=L[6];
{
if(m||(k&8)!==0){
const u=C[15]>.019999999552965164?C[15]:.019999999552965164;
const v=C[16]>.019999999552965164?C[16]:.019999999552965164;
const w=C[17]>.019999999552965164?C[17]:.019999999552965164;
const aa=m?.20000000298023224:.5;
g=f(q*f(f(1*(1-aa)+w*aa)/w));
e=f(p*f(f(1*(1-aa)+v*aa)/v));
d=f(n*f(f(1*(1-aa)+u*aa)/u));
}else{
g=q;
e=p;
d=n;
}
}
const ab=S[o+7];
const ac=S[o+9];
const ad=S[o+10];
const ae=f(part(f(ad*127.62999725341797)));
const af=f(part(f(ad*2309.429931640625)));
const ag=f(part(f(f(ad*41.16999816894531)+f(ae*3.0999999046325684))));
const ah=(k&2)!==0;
const aj=!ah||ac>0?0:false?f(8*af):f(.3799999952316284*ab);
const ak=most(f(S[o+3]-aj),0);
const am=unit(f(ak/most(f(ab-aj),.0010000000474974513)));
const an=f(L[3]*f(.699999988079071+f(.30000001192092896*ag)));
const ap=false?f(.550000011920929+f(.75*af)):f(.6200000047683716+f(.7599999904632568*ag));
const aq=f(L[0]*ap);
const au=f(L[1]*ap);
const av=f(L[2]*ap);
{
if(ah){
const aw=f(.17000000178813934*(1-f(f(1-f(exp(f(-4*am))))*1.0187000036239624))+1*f(f(1-f(exp(f(-4*am))))*1.0187000036239624));
h=f(an*f(unit(f(f(am*9)+.30000001192092896))*f(pow(f(1-am),.800000011920929))));
c=f(av*aw);
b=f(au*aw);
a=f(aq*aw);
}else{
h=an;
c=av;
b=au;
a=aq;
}
}
{
if(ah&&true&&C[25]>=0){
j=f(f((ag<.5?.5:-.5)*3.1415927410125732)+f(1.5*f(f(part(f(f(part(f(f(ae*53.709999084472656)+f(af*11.300000190734863))))*17)))-.5)));
}else{
j=L[7];
}
}
const ax=f(S[o+0]-C[1]);
const ay=f(S[o+1]-C[2]);
const az=f(S[o+2]-C[3]);
const ba=unit(f(am*1.5));
const bb=unit(f(f(f(.18000000715255737+f(.3799999952316284*ae))+f(.23999999463558197*f(f(ax*C[12]+ay*C[13]+az*C[14])/most(f(sqrt(ax*ax+ay*ay+az*az)),.05000000074505806))))+f(.41999998688697815*f(f(ba*ba)*f(3-f(2*ba))))));
const bc=f(.9200000166893005+f(.1599999964237213*af));
const bd=f(d*f(f(.46000000834465027*(1-bb)+1*bb)*bc));
const be=f(e*f(f(.3799999952316284*(1-bb)+1*bb)*bc));
const bf=f(g*f(f(.30000001192092896*(1-bb)+1*bb)*bc));
const bg=f(j+f(f(f(ad-.5)*1.100000023841858)*ak));
const bh=true&&ac<=0;
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=bd;
L[5]=be;
L[6]=bf;
L[3]=h;
L[7]=bg;
return bh;
}
function spawn1(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0;
const v=C[23];
const w=C[28];
const aa=C[29];
const ab=S[o+3];
const ac=S[o+7];
const ad=S[o+8];
const ae=R[i];
const af=imul(ae,747796405)+-1403630843|0;
const ag=imul((ae>>>(((ae>>>28)+4|0)&31)|0)^ae,277803737);
const ah=f(f((ag>>>22^ag)>>>0)*2.3283064365386963e-10);
const aj=f(part(f(f(f(part(f(ah*127.62999725341797)))*53.709999084472656)+f(f(part(f(ah*2309.429931640625)))*11.300000190734863))));
const ak=((f(f(f(v-1)*16)+.10000000149011612)|0)&1)!==0;
const am=false?f(w*aj):ak?f(f(abs(false?w:aa)/2.799999952316284)*aj):0;
{
if(am<=0){
l1:{
{
if(!(((f(f(f(v-1)*16)+.10000000149011612)|0)&2)!==0)){
m=ac;
n=ab;
break l1;
}
}
const an=f(8*f(part(f(ah*2309.429931640625))));
m=f(ac+an);
n=f(ab+an);
}
k=af;
j=am;
h=ad;
g=m;
e=n;
a=ah;
}else{
k=af;
j=am;
h=ad;
g=ac;
e=ab;
a=ah;
}
}
l3:{
const ap=C[27];
const aq=f(part(f(a*127.62999725341797)));
const au=f(part(f(a*2309.429931640625)));
const av=f(3.1415927410125732*f(f(f(f(2*a)-1)*abs(ap))+(ap<0?1:0)));
const aw=f(sin(av));
const ax=f(cos(av));
l4:{
{
if(ak){
u=f((false?w:aa)*f(part(f(f(aq*53.709999084472656)+f(au*11.300000190734863)))));
q=0;
p=f(.10000000149011612*f(au-.5));
break l4;
}
}
const ay=f(sqrt(f(.11999999731779099+f(.8799999952316284*f(part(f(f(a*41.16999816894531)+f(aq*3.0999999046325684))))))));
u=f(f(ax*aa)*ay);
q=f(f(0*aa)*ay);
p=f(f(aw*aa)*ay);
}
const az=C[4];
const ba=C[5];
const bb=C[6];
const bc=C[7];
const bd=f(f(ba*u-bb*q)+f(p*bc));
const be=f(f(bb*p-az*u)+f(q*bc));
const bf=f(f(az*q-ba*p)+f(u*bc));
const bg=f(p+f(f(ba*bf-bb*be)*2));
const bh=f(q+f(f(bb*bd-az*bf)*2));
const bj=f(u+f(f(az*be-ba*bd)*2));
{
if(w<0){
d=f(f(bj+0)-0);
c=f(f(bh+0)-0);
b=f(f(bg+0)-0);
break l3;
}
}
const bk=C[24];
const bm=f(f(C[25]*(1-aq)+C[26]*aq)*.017453292519943295);
const bn=f(cos(bm));
const bp=f(aw*bn);
const bq=f(sin(bm));
const bu=f(ax*bn);
const bv=f(f(ba*bu-bb*bq)+f(bp*bc));
const bw=f(f(bb*bp-az*bu)+f(bq*bc));
const bx=f(f(az*bq-ba*bp)+f(bu*bc));
const bz=f(.5+f(.5*au));
const ca=f(f(f(bp+f(f(ba*bx-bb*bw)*2))*bk)*bz);
const cb=f(f(f(bu+f(f(az*bw-ba*bv)*2))*bk)*bz);
const cc=most(f(f(f(bq+f(f(bb*bv-az*bx)*2))*bk)*bz),0);
const cd=f(f(2*cc)/9.800000190734863);
{
if(0<cd){
d=f(bj+f(cb*0));
c=f(bh+f(f(cc*0)-0));
b=f(bg+f(ca*0));
break l3;
}
}
const ce=f(0-cd);
const cf=w>0?w:0;
const cg=f(cc*cf);
const ch=f(f(2*cg)/9.800000190734863);
{
if(ce<ch){
const cj=f(cd+f(.550000011920929*ce));
d=f(bj+f(cb*cj));
c=f(bh+f(f(cg*ce)-f(f(4.900000095367432*ce)*ce)));
b=f(bg+f(ca*cj));
break l3;
}
}
const ck=f(ce-ch);
const cm=f(cg*cf);
const cn=f(f(2*cm)/9.800000190734863);
const cp=f(cd+f(.550000011920929*ch));
{
if(ck<cn){
const cq=f(cp+f(.30250000953674316*ck));
d=f(bj+f(cb*cq));
c=f(bh+f(f(cm*ck)-f(f(4.900000095367432*ck)*ck)));
b=f(bg+f(ca*cq));
break l3;
}
}
const cu=f(cp+f(.30250000953674316*cn));
d=f(bj+f(cb*cu));
c=f(bh+0);
b=f(bg+f(ca*cu));
}
const cv=C[8];
const cw=C[19];
const cx=f(C[1]+f(f(b*cv)*cw));
const cy=f(C[2]+f(f(c*cv)*cw));
const cz=f(C[3]+f(f(d*cv)*cw));
S[o+0]=cx;
S[o+1]=cy;
S[o+2]=cz;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=e;
S[o+7]=g;
S[o+8]=h;
S[o+9]=j;
S[o+10]=a;
R[i]=k;
return true;
}
function update1(S,o,R,i,C,t){
let a=false,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0,ax=0,ay=0,az=0,ba=0,bb=0,bc=0,bd=0,be=0,bf=0,bg=0,bh=0,bj=0,bk=0,bm=0,bn=0,bp=0,bq=0,bu=0,bv=0;
l0:{
const bw=S[o+7];
const bx=S[o+8];
const bz=S[o+9];
const ca=S[o+10];
const cb=R[i];
const cc=C[0];
const cd=C[4];
const ce=C[5];
const cf=C[6];
const cg=C[7];
const ch=C[23];
const cj=C[24];
const ck=C[25];
const cm=C[26];
const cn=C[27];
const cp=C[28];
const cq=C[29];
const cu=f(cc*(C[20]>.05000000074505806?C[20]:.05000000074505806));
const cv=f(S[o+3]+f(cu-cc));
const cw=f(part(f(ca*127.62999725341797)));
const cx=f(part(f(ca*2309.429931640625)));
const cy=f(part(f(f(ca*41.16999816894531)+f(cw*3.0999999046325684))));
const cz=f(part(f(f(cw*53.709999084472656)+f(cx*11.300000190734863))));
const da=f(f(f(ch-1)*16)+.10000000149011612)|0;
const db=!((da&2)!==0);
const dc=most(f(cv-(db||bz>0?0:true?f(8*cx):f(.3799999952316284*bw))),0);
const dd=(da&1)!==0;
const de=f(C[8]*C[19]);
{
if(bz>0){
l2:{
const df=f(3.1415927410125732*f(f(f(f(2*ca)-1)*abs(cn))+(cn<0?1:0)));
const dg=f(sin(df));
const dh=f(cos(df));
l3:{
{
if(dd){
bh=f((false?cp:cq)*cz);
bg=0;
bf=f(.10000000149011612*f(cx-.5));
break l3;
}
}
const dj=f(sqrt(f(.11999999731779099+f(.8799999952316284*cy))));
bh=f(f(dh*cq)*dj);
bg=f(f(0*cq)*dj);
bf=f(f(dg*cq)*dj);
}
const dk=f(f(ce*bh-cf*bg)+f(bf*cg));
const dm=f(f(cf*bf-cd*bh)+f(bg*cg));
const dn=f(f(cd*bg-ce*bf)+f(bh*cg));
const dp=f(bf+f(f(ce*dn-cf*dm)*2));
const dq=f(bg+f(f(cf*dk-cd*dn)*2));
const du=f(bh+f(f(cd*dm-ce*dk)*2));
{
if(cp<0){
ap=f(f(du+0)-0);
bj=f(f(dq+0)-0);
bp=f(f(dp+0)-0);
break l2;
}
}
const dv=f(f(ck*(1-cw)+cm*cw)*.017453292519943295);
const dw=f(cos(dv));
const dx=f(dg*dw);
const dy=f(sin(dv));
const dz=f(dh*dw);
const ea=f(f(ce*dz-cf*dy)+f(dx*cg));
const eb=f(f(cf*dx-cd*dz)+f(dy*cg));
const ec=f(f(cd*dy-ce*dx)+f(dz*cg));
const ed=f(.5+f(.5*cx));
const ee=f(f(f(dx+f(f(ce*ec-cf*eb)*2))*cj)*ed);
const ef=f(f(f(dz+f(f(cd*eb-ce*ea)*2))*cj)*ed);
const eg=most(f(f(f(dy+f(f(cf*ea-cd*ec)*2))*cj)*ed),0);
const eh=f(f(2*eg)/9.800000190734863);
{
if(0<eh){
ap=f(du+f(ef*0));
bj=f(dq+f(f(eg*0)-0));
bp=f(dp+f(ee*0));
break l2;
}
}
const ej=f(0-eh);
const ek=cp>0?cp:0;
const em=f(eg*ek);
const en=f(f(2*em)/9.800000190734863);
{
if(ej<en){
const ep=f(eh+f(.550000011920929*ej));
ap=f(du+f(ef*ep));
bj=f(dq+f(f(em*ej)-f(f(4.900000095367432*ej)*ej)));
bp=f(dp+f(ee*ep));
break l2;
}
}
const eq=f(ej-en);
const eu=f(em*ek);
const ev=f(f(2*eu)/9.800000190734863);
const ew=f(eh+f(.550000011920929*en));
{
if(eq<ev){
const ex=f(ew+f(.30250000953674316*eq));
ap=f(du+f(ef*ex));
bj=f(dq+f(f(eu*eq)-f(f(4.900000095367432*eq)*eq)));
bp=f(dp+f(ee*ex));
break l2;
}
}
const ey=f(ew+f(.30250000953674316*ev));
ap=f(du+f(ef*ey));
bj=f(dq+0);
bp=f(dp+f(ee*ey));
}
const ez=f(C[1]+f(bp*de));
const fa=f(C[2]+f(bj*de));
const fb=f(C[3]+f(ap*de));
{
if(dc<bz){
ad=cb;
ac=ca;
ab=bz;
aa=bx;
w=bw;
v=cv;
u=fb;
q=fa;
p=ez;
break l0;
}
}
l10:{
const fc=f(cv-bz);
const fd=most(f(bw-bz),.05000000074505806);
{
if(!(((f(f(f(ch-1)*16)+.10000000149011612)|0)&2)!==0)){
ak=fd;
an=fc;
break l10;
}
}
const fe=f(8*f(part(f(ca*2309.429931640625))));
ak=f(fd+fe);
an=f(fc+fe);
}
const ff=f(part(f(ca*127.62999725341797)));
const fg=f(part(f(ca*2309.429931640625)));
const fh=most(f(an-(db||false?0:true?f(8*fg):f(.3799999952316284*ak))),0);
ae=cb;
af=ca;
ag=0;
ah=bx;
aj=ak;
am=an;
av=fb;
bb=f(part(f(f(ca*41.16999816894531)+f(ff*3.0999999046325684))));
ba=cq;
az=f(part(f(f(ff*53.709999084472656)+f(fg*11.300000190734863))));
bn=fa;
bv=ez;
n=fh;
m=fh;
k=ca;
j=cn;
h=ck;
g=cm;
e=ff;
d=cj;
c=fg;
b=cp;
a=dd;
}else{
ae=cb;
af=ca;
ag=bz;
ah=bx;
aj=bw;
am=cv;
av=f(S[o+2]-f(S[o+6]*cc));
bb=cy;
ba=cq;
az=cz;
bn=f(S[o+1]-f(S[o+5]*cc));
bv=f(S[o+0]-f(S[o+4]*cc));
n=cu;
m=dc;
k=ca;
j=cn;
h=ck;
g=cm;
e=cw;
d=cj;
c=cx;
b=cp;
a=dd;
}
}
{
l13:{
const fj=f(3.1415927410125732*f(f(f(f(2*k)-1)*abs(j))+(j<0?1:0)));
const fk=f(sin(fj));
const fm=f(cos(fj));
l14:{
{
if(a){
ay=f((false?b:ba)*az);
ax=0;
aw=f(.10000000149011612*f(c-.5));
break l14;
}
}
const fn=f(sqrt(f(.11999999731779099+f(.8799999952316284*bb))));
ay=f(f(fm*ba)*fn);
ax=f(f(0*ba)*fn);
aw=f(f(fk*ba)*fn);
}
const fp=m>0?m:0;
const fq=f(f(h*(1-e)+g*e)*.017453292519943295);
const fu=f(cos(fq));
const fv=f(fk*fu);
const fw=f(sin(fq));
const fx=f(fm*fu);
const fy=f(f(ce*fx-cf*fw)+f(fv*cg));
const fz=f(f(cf*fv-cd*fx)+f(fw*cg));
const ga=f(f(cd*fw-ce*fv)+f(fx*cg));
const gb=f(.5+f(.5*c));
const gc=f(f(f(fv+f(f(ce*ga-cf*fz)*2))*d)*gb);
const gd=f(f(f(fw+f(f(cf*fy-cd*ga)*2))*d)*gb);
const ge=f(f(f(fx+f(f(cd*fz-ce*fy)*2))*d)*gb);
const gf=f(f(ce*ay-cf*ax)+f(aw*cg));
const gg=f(f(cf*aw-cd*ay)+f(ax*cg));
const gh=f(f(cd*ax-ce*aw)+f(ay*cg));
const gj=f(aw+f(f(ce*gh-cf*gg)*2));
const gk=f(ax+f(f(cf*gf-cd*gh)*2));
const gm=f(ay+f(f(cd*gg-ce*gf)*2));
{
if(b<0){
au=f(f(gm+f(ge*fp))-0);
bm=f(f(gk+f(gd*fp))-f(f(4.900000095367432*fp)*fp));
bu=f(f(gj+f(gc*fp))-0);
break l13;
}
}
const gn=gd>0?gd:0;
const gp=f(f(2*gn)/9.800000190734863);
{
if(fp<gp){
au=f(gm+f(ge*fp));
bm=f(gk+f(f(gn*fp)-f(f(4.900000095367432*fp)*fp)));
bu=f(gj+f(gc*fp));
break l13;
}
}
const gq=f(fp-gp);
const gu=b>0?b:0;
const gv=f(gn*gu);
const gw=f(f(2*gv)/9.800000190734863);
{
if(gq<gw){
const gx=f(gp+f(.550000011920929*gq));
au=f(gm+f(ge*gx));
bm=f(gk+f(f(gv*gq)-f(f(4.900000095367432*gq)*gq)));
bu=f(gj+f(gc*gx));
break l13;
}
}
const gy=f(gq-gw);
const gz=f(gv*gu);
const ha=f(f(2*gz)/9.800000190734863);
const hb=f(gp+f(.550000011920929*gw));
{
if(gy<ha){
const hc=f(hb+f(.30250000953674316*gy));
au=f(gm+f(ge*hc));
bm=f(gk+f(f(gz*gy)-f(f(4.900000095367432*gy)*gy)));
bu=f(gj+f(gc*hc));
break l13;
}
}
const hd=f(hb+f(.30250000953674316*ha));
au=f(gm+f(ge*hd));
bm=f(gk+0);
bu=f(gj+f(gc*hd));
}
}
{
l21:{
const he=f(3.1415927410125732*f(f(f(f(2*k)-1)*abs(j))+(j<0?1:0)));
const hf=f(sin(he));
const hg=f(cos(he));
l22:{
{
if(a){
be=f((false?b:ba)*az);
bd=0;
bc=f(.10000000149011612*f(c-.5));
break l22;
}
}
const hh=f(sqrt(f(.11999999731779099+f(.8799999952316284*bb))));
be=f(f(hg*ba)*hh);
bd=f(f(0*ba)*hh);
bc=f(f(hf*ba)*hh);
}
const hj=most(f(m-n),0);
const hk=f(f(h*(1-e)+g*e)*.017453292519943295);
const hm=f(cos(hk));
const hn=f(hf*hm);
const hp=f(sin(hk));
const hq=f(hg*hm);
const hu=f(f(ce*hq-cf*hp)+f(hn*cg));
const hv=f(f(cf*hn-cd*hq)+f(hp*cg));
const hw=f(f(cd*hp-ce*hn)+f(hq*cg));
const hx=f(.5+f(.5*c));
const hy=f(f(f(hn+f(f(ce*hw-cf*hv)*2))*d)*hx);
const hz=f(f(f(hp+f(f(cf*hu-cd*hw)*2))*d)*hx);
const ja=f(f(f(hq+f(f(cd*hv-ce*hu)*2))*d)*hx);
const jb=f(f(ce*be-cf*bd)+f(bc*cg));
const jc=f(f(cf*bc-cd*be)+f(bd*cg));
const jd=f(f(cd*bd-ce*bc)+f(be*cg));
const je=f(bc+f(f(ce*jd-cf*jc)*2));
const jf=f(bd+f(f(cf*jb-cd*jd)*2));
const jg=f(be+f(f(cd*jc-ce*jb)*2));
{
if(b<0){
aq=f(f(jg+f(ja*hj))-0);
bk=f(f(jf+f(hz*hj))-f(f(4.900000095367432*hj)*hj));
bq=f(f(je+f(hy*hj))-0);
break l21;
}
}
const jh=hz>0?hz:0;
const jj=f(f(2*jh)/9.800000190734863);
{
if(hj<jj){
aq=f(jg+f(ja*hj));
bk=f(jf+f(f(jh*hj)-f(f(4.900000095367432*hj)*hj)));
bq=f(je+f(hy*hj));
break l21;
}
}
const jk=f(hj-jj);
const jm=b>0?b:0;
const jn=f(jh*jm);
const jp=f(f(2*jn)/9.800000190734863);
{
if(jk<jp){
const jq=f(jj+f(.550000011920929*jk));
aq=f(jg+f(ja*jq));
bk=f(jf+f(f(jn*jk)-f(f(4.900000095367432*jk)*jk)));
bq=f(je+f(hy*jq));
break l21;
}
}
const ju=f(jk-jp);
const jv=f(jn*jm);
const jw=f(f(2*jv)/9.800000190734863);
const jx=f(jj+f(.550000011920929*jp));
{
if(ju<jw){
const jy=f(jx+f(.30250000953674316*ju));
aq=f(jg+f(ja*jy));
bk=f(jf+f(f(jv*ju)-f(f(4.900000095367432*ju)*ju)));
bq=f(je+f(hy*jy));
break l21;
}
}
const jz=f(jx+f(.30250000953674316*jw));
aq=f(jg+f(ja*jz));
bk=f(jf+0);
bq=f(je+f(hy*jz));
}
}
ad=ae;
ac=af;
ab=ag;
aa=ah;
w=aj;
v=am;
u=f(av+f(f(au-aq)*de));
q=f(bn+f(f(bm-bk)*de));
p=f(bv+f(f(bu-bq)*de));
}
S[o+0]=p;
S[o+1]=q;
S[o+2]=u;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=v;
S[o+7]=w;
S[o+8]=aa;
S[o+9]=ab;
S[o+10]=ac;
R[i]=ad;
return true;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0,d=0;
const e=L[4];
const g=L[5];
const h=L[6];
const j=f(f(f(C[23]-1)*16)+.10000000149011612)|0;
const k=(j&4)!==0;
{
if(k||(j&8)!==0){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=k?.20000000298023224:.5;
d=f(h*f(f(1*(1-q)+p*q)/p));
c=f(g*f(f(1*(1-q)+n*q)/n));
b=f(e*f(f(1*(1-q)+m*q)/m));
}else{
d=h;
c=g;
b=e;
}
}
const u=S[o+7];
const v=S[o+9];
const w=S[o+10];
const aa=f(part(f(w*127.62999725341797)));
const ab=f(part(f(w*2309.429931640625)));
const ac=!((j&2)!==0)||v>0?0:true?f(8*ab):f(.3799999952316284*u);
const ad=most(f(S[o+3]-ac),0);
l1:{
const ae=C[28];
{
if(ae<0){
a=100;
break l1;
}
}
const af=C[4];
const ag=C[5];
const ah=C[6];
const aj=C[7];
const ak=C[27];
const am=f(3.1415927410125732*f(f(f(f(2*w)-1)*abs(ak))+(ak<0?1:0)));
const an=f(f(C[25]*(1-aa)+C[26]*aa)*.017453292519943295);
const ap=f(cos(an));
const aq=f(f(sin(am))*ap);
const au=f(sin(an));
const av=f(f(cos(am))*ap);
const aw=most(f(f(f(au+f(f(ah*f(f(ag*av-ah*au)+f(aq*aj))-af*f(f(af*au-ag*aq)+f(av*aj)))*2))*C[24])*f(.5+f(.5*ab))),0);
const ax=f(f(2*aw)/9.800000190734863);
const ay=ae>0?ae:0;
const az=f(ax*f(f(1+ay)+f(ay*ay)));
{
if(ad<ax){
a=az;
break l1;
}
}
const ba=f(ad-ax);
const bb=f(aw*ay);
const bc=f(f(2*bb)/9.800000190734863);
{
if(ba<bc){
a=az;
break l1;
}
}
{
if(f(ba-bc)<f(f(2*f(bb*ay))/9.800000190734863)){
a=az;
break l1;
}
}
a=az;
}
const bd=f(part(f(f(w*41.16999816894531)+f(aa*3.0999999046325684))));
const be=f(f(f(.550000011920929+f(f(.8999999761581421*bd)*bd))*unit(f(f(f(a+.30000001192092896)-ad)*5)))*unit(f(f(1-unit(f(ad/most(f(u-ac),.0010000000474974513))))*6)));
const bf=f(.75+f(.5*ab));
const bg=f(L[0]*be);
const bh=f(L[1]*be);
const bj=f(L[2]*be);
const bk=f(b*bf);
const bm=f(c*bf);
const bn=f(d*bf);
const bp=f(L[7]+f(f((bd<.5?-7:7)*f(.4000000059604645+ab))*least(ad,a)));
const bq=true&&v<=0;
L[0]=bg;
L[1]=bh;
L[2]=bj;
L[4]=bk;
L[5]=bm;
L[6]=bn;
L[7]=bp;
return bq;
}
function spawn2(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0;
const p=C[23];
const q=C[28];
const u=C[29];
const v=f(f(f(p-2)*16)+.10000000149011612)|0;
const w=(v&1)!==0;
const aa=S[o+3];
const ab=S[o+7];
const ac=S[o+8];
const ad=R[i];
const ae=imul(ad,747796405)+-1403630843|0;
const af=imul((ad>>>(((ad>>>28)+4|0)&31)|0)^ad,277803737);
const ag=f(f((af>>>22^af)>>>0)*2.3283064365386963e-10);
const ah=f(part(f(f(f(part(f(ag*127.62999725341797)))*53.709999084472656)+f(f(part(f(ag*2309.429931640625)))*11.300000190734863))));
const aj=false?f(q*ah):w?f(f(abs(true?q:u)/2.799999952316284)*ah):0;
{
if(aj<=0){
l1:{
{
if(!(((f(f(f(p-2)*16)+.10000000149011612)|0)&2)!==0)){
m=aa;
n=ab;
break l1;
}
}
const ak=f(ab/.6200000047683716);
m=f(aa+f(.3799999952316284*ak));
n=ak;
}
k=ae;
j=ac;
h=m;
c=aj;
b=ag;
a=n;
}else{
k=ae;
j=ac;
h=aa;
c=aj;
b=ag;
a=ab;
}
}
const am=C[27];
const an=f(part(f(b*127.62999725341797)));
const ap=f(part(f(b*2309.429931640625)));
const aq=f(part(f(f(b*41.16999816894531)+f(an*3.0999999046325684))));
const au=f(f(2*b)-1);
const av=abs(am);
const aw=f(3.1415927410125732*f(f(f(au+f(.029999999329447746*f(sin(f(41*an)))))*av)+(am<0?1:0)));
const ax=f(sin(aw));
const ay=f(cos(aw));
l3:{
{
if(w){
g=f(.10000000149011612*f(ap-.5));
e=f((true?q:u)*f(part(f(f(an*53.709999084472656)+f(ap*11.300000190734863)))));
d=0;
break l3;
}
}
const az=f(sqrt(f(.11999999731779099+f(.8799999952316284*aq))));
g=f(f(ax*u)*az);
e=f(f(ay*u)*az);
d=f(f(0*u)*az);
}
const ba=C[4];
const bb=C[5];
const bc=C[6];
const bd=C[7];
const be=C[8];
const bf=C[19];
const bg=C[25];
const bh=f(f(f(f(bg*(av<1?f(1-f(f(.44999998807907104*au)*au)):1))*f(1-f(exp(f(f(-0*C[24])/bg)))))*f(1-f(f(.75*ap)*ap)))+f(C[30]*0));
const bj=f((w?g:f(ax*q))+f(ax*bh));
const bk=f((w?d:f(0*q))+f(.36000001430511475*f(f(abs(C[26])*f(.6499999761581421+f(.699999988079071*aq)))*f(u*(1-f(sqrt(unit(f(0/most(f(a-(!((v&2)!==0)||c>0?0:false?f(8*ap):f(.3799999952316284*a))),.0010000000474974513))))))+1*f(sqrt(unit(f(0/most(f(a-(!((v&2)!==0)||c>0?0:false?f(8*ap):f(.3799999952316284*a))),.0010000000474974513)))))))));
const bm=f((w?e:f(ay*q))+f(ay*bh));
const bn=f(f(bb*bm-bc*bk)+f(bj*bd));
const bp=f(f(bc*bj-ba*bm)+f(bk*bd));
const bq=f(f(ba*bk-bb*bj)+f(bm*bd));
const bu=f(C[1]+f(f(f(bj+f(f(bb*bq-bc*bp)*2))*be)*bf));
const bv=f(C[2]+f(f(f(bk+f(f(bc*bn-ba*bq)*2))*be)*bf));
const bw=f(C[3]+f(f(f(bm+f(f(ba*bp-bb*bn)*2))*be)*bf));
S[o+0]=bu;
S[o+1]=bv;
S[o+2]=bw;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=h;
S[o+7]=a;
S[o+8]=j;
S[o+9]=c;
S[o+10]=b;
R[i]=k;
return true;
}
function update2(S,o,R,i,C,t){
let a=false,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,aw=0,ax=0,ay=0,az=0,ba=0,bb=0,bc=0,bd=0,be=0,bf=0,bg=0,bh=0,bj=0,bk=0,bm=0,bn=0,em=0,en=0,ep=0,eq=0,ew=0,ex=0,ey=0,fg=0,fh=0,fj=0,fy=0,fz=0,ga=0;
l0:{
const bp=S[o+7];
const bq=S[o+8];
const bu=S[o+9];
const bv=S[o+10];
const bw=R[i];
const bx=C[0];
const bz=C[4];
const ca=C[5];
const cb=C[6];
const cc=C[7];
const cd=C[23];
const ce=C[24];
const cf=C[25];
const cg=C[26];
const ch=C[27];
const cj=C[28];
const ck=C[29];
const cm=C[30];
const cn=f(bx*(C[20]>.05000000074505806?C[20]:.05000000074505806));
const cp=f(S[o+3]+f(cn-bx));
const cq=f(part(f(bv*127.62999725341797)));
const cu=f(part(f(bv*2309.429931640625)));
const cv=f(part(f(f(bv*41.16999816894531)+f(cq*3.0999999046325684))));
const cw=f(part(f(f(cq*53.709999084472656)+f(cu*11.300000190734863))));
const cx=f(f(f(cd-2)*16)+.10000000149011612)|0;
const cy=!((cx&2)!==0);
const cz=cy||bu>0?0:false?f(8*cu):f(.3799999952316284*bp);
const da=most(f(cp-cz),0);
const db=most(f(bp-cz),.0010000000474974513);
const dc=(cx&1)!==0;
const dd=f(C[8]*C[19]);
{
if(bu>0){
const de=f(f(2*bv)-1);
const df=abs(ch);
const dg=f(3.1415927410125732*f(f(f(de+f(.029999999329447746*f(sin(f(41*cq)))))*df)+(ch<0?1:0)));
const dh=f(sin(dg));
const dj=f(cos(dg));
l2:{
{
if(dc){
am=f((true?cj:ck)*cw);
ak=0;
aj=f(.10000000149011612*f(cu-.5));
break l2;
}
}
const dk=f(sqrt(f(.11999999731779099+f(.8799999952316284*cv))));
am=f(f(dj*ck)*dk);
ak=f(f(0*ck)*dk);
aj=f(f(dh*ck)*dk);
}
const dm=f(f(f(f(cf*(df<1?f(1-f(f(.44999998807907104*de)*de)):1))*f(1-f(exp(f(f(-0*ce)/cf)))))*f(1-f(f(.75*cu)*cu)))+f(cm*0));
const dn=f((dc?aj:f(dh*cj))+f(dh*dm));
const dp=f((dc?ak:f(0*cj))+f(.36000001430511475*f(f(abs(cg)*f(.6499999761581421+f(.699999988079071*cv)))*f(ck*(1-f(sqrt(unit(f(0/db)))))+1*f(sqrt(unit(f(0/db))))))));
const dq=f((dc?am:f(dj*cj))+f(dj*dm));
const du=f(f(ca*dq-cb*dp)+f(dn*cc));
const dv=f(f(cb*dn-bz*dq)+f(dp*cc));
const dw=f(f(bz*dp-ca*dn)+f(dq*cc));
const dx=f(C[1]+f(f(dn+f(f(ca*dw-cb*dv)*2))*dd));
const dy=f(C[2]+f(f(dp+f(f(cb*du-bz*dw)*2))*dd));
const dz=f(C[3]+f(f(dq+f(f(bz*dv-ca*du)*2))*dd));
{
if(da<bu){
q=bw;
p=bv;
n=bu;
m=bq;
k=bp;
j=cp;
h=0;
g=0;
e=0;
d=dz;
c=dy;
b=dx;
break l0;
}
}
l5:{
const ea=f(cp-bu);
const eb=most(f(bp-bu),.05000000074505806);
{
if(!(((f(f(f(cd-2)*16)+.10000000149011612)|0)&2)!==0)){
ac=eb;
ae=ea;
break l5;
}
}
const ec=f(eb/.6200000047683716);
ac=ec;
ae=f(ea+f(.3799999952316284*ec));
}
const ed=f(part(f(bv*127.62999725341797)));
const ee=f(part(f(bv*2309.429931640625)));
const ef=cy||false?0:false?f(8*ee):f(.3799999952316284*ac);
const eg=most(f(ae-ef),0);
u=bw;
v=bv;
w=0;
aa=bq;
ab=ac;
ad=ae;
ah=bv;
ag=ed;
af=ch;
bj=dz;
bk=f(part(f(f(ed*53.709999084472656)+f(ee*11.300000190734863))));
bc=cg;
bb=f(part(f(f(bv*41.16999816894531)+f(ed*3.0999999046325684))));
ba=ck;
az=most(f(ac-ef),.0010000000474974513);
ax=cj;
aw=ce;
av=cf;
au=ee;
aq=cm;
ap=eg;
an=eg;
bm=dy;
bn=dx;
a=dc;
}else{
u=bw;
v=bv;
w=bu;
aa=bq;
ab=bp;
ad=cp;
ah=bv;
ag=cq;
af=ch;
bj=f(S[o+2]-f(S[o+6]*bx));
bk=cw;
bc=cg;
bb=cv;
ba=ck;
az=db;
ax=cj;
aw=ce;
av=cf;
au=cu;
aq=cm;
ap=da;
an=cn;
bm=f(S[o+1]-f(S[o+5]*bx));
bn=f(S[o+0]-f(S[o+4]*bx));
a=dc;
}
}
{
const eh=f(f(2*ah)-1);
const ej=abs(af);
const ek=f(3.1415927410125732*f(f(f(eh+f(.029999999329447746*f(sin(f(41*ag)))))*ej)+(af<0?1:0)));
em=f(sin(ek));
en=f(cos(ek));
ep=f(av*(ej<1?f(1-f(f(.44999998807907104*eh)*eh)):1));
eq=f(1-f(f(.75*au)*au));
l8:{
{
if(a){
bh=f((true?ax:ba)*bk);
bg=0;
bf=f(.10000000149011612*f(au-.5));
break l8;
}
}
const eu=f(sqrt(f(.11999999731779099+f(.8799999952316284*bb))));
bh=f(f(en*ba)*eu);
bg=f(f(0*ba)*eu);
bf=f(f(em*ba)*eu);
}
const ev=ap>0?ap:0;
ew=f(em*ax);
ex=f(0*ax);
ey=f(en*ax);
const ez=f(f(f(ep*f(1-f(exp(f(f(-ev*aw)/av)))))*eq)+f(aq*ev));
const fa=f((a?bf:ew)+f(em*ez));
const fb=f((a?bg:ex)+f(.36000001430511475*f(f(abs(bc)*f(.6499999761581421+f(.699999988079071*bb)))*f(ba*(1-f(sqrt(unit(f(ev/az)))))+1*f(sqrt(unit(f(ev/az))))))));
const fc=f((a?bh:ey)+f(en*ez));
const fd=f(f(ca*fc-cb*fb)+f(fa*cc));
const fe=f(f(cb*fa-bz*fc)+f(fb*cc));
const ff=f(f(bz*fb-ca*fa)+f(fc*cc));
fg=f(fa+f(f(ca*ff-cb*fe)*2));
fh=f(fb+f(f(cb*fd-bz*ff)*2));
fj=f(fc+f(f(bz*fe-ca*fd)*2));
}
{
l11:{
{
if(a){
be=f((true?ax:ba)*bk);
bd=0;
ay=f(.10000000149011612*f(au-.5));
break l11;
}
}
const fk=f(sqrt(f(.11999999731779099+f(.8799999952316284*bb))));
be=f(f(en*ba)*fk);
bd=f(f(0*ba)*fk);
ay=f(f(em*ba)*fk);
}
const fm=most(f(ap-an),0);
const fn=f(f(f(ep*f(1-f(exp(f(f(-fm*aw)/av)))))*eq)+f(aq*fm));
const fp=f((a?ay:ew)+f(em*fn));
const fq=f((a?bd:ex)+f(.36000001430511475*f(f(abs(bc)*f(.6499999761581421+f(.699999988079071*bb)))*f(ba*(1-f(sqrt(unit(f(fm/az)))))+1*f(sqrt(unit(f(fm/az))))))));
const fu=f((a?be:ey)+f(en*fn));
const fv=f(f(ca*fu-cb*fq)+f(fp*cc));
const fw=f(f(cb*fp-bz*fu)+f(fq*cc));
const fx=f(f(bz*fq-ca*fp)+f(fu*cc));
fy=f(fp+f(f(ca*fx-cb*fw)*2));
fz=f(fq+f(f(cb*fv-bz*fx)*2));
ga=f(fu+f(f(bz*fw-ca*fv)*2));
}
const gb=f(3.1415927410125732*f(f(f(f(f(2*ah)-1)+f(.029999999329447746*f(sin(f(41*ag)))))*abs(af))+(af<0?1:0)));
const gc=f(sin(gb));
const gd=f(cos(gb));
const ge=f(f(ca*gd-cb*0)+f(gc*cc));
const gf=f(f(cb*gc-bz*gd)+f(0*cc));
const gg=f(f(bz*0-ca*gc)+f(gd*cc));
q=u;
p=v;
n=w;
m=aa;
k=ab;
j=ad;
h=f(f(gd+f(f(bz*gf-ca*ge)*2))*dd);
g=f(f(0+f(f(cb*ge-bz*gg)*2))*dd);
e=f(f(gc+f(f(ca*gg-cb*gf)*2))*dd);
d=f(bj+f(f(fj-ga)*dd));
c=f(bm+f(f(fh-fz)*dd));
b=f(bn+f(f(fg-fy)*dd));
}
S[o+0]=b;
S[o+1]=c;
S[o+2]=d;
S[o+4]=e;
S[o+5]=g;
S[o+6]=h;
S[o+3]=j;
S[o+7]=k;
S[o+8]=m;
S[o+9]=n;
S[o+10]=p;
R[i]=q;
return true;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0;
const e=f(f(f(C[23]-2)*16)+.10000000149011612)|0;
const g=(e&4)!==0;
const h=L[4];
const j=L[5];
const k=L[6];
{
if(g||(e&8)!==0){
const m=C[15]>.019999999552965164?C[15]:.019999999552965164;
const n=C[16]>.019999999552965164?C[16]:.019999999552965164;
const p=C[17]>.019999999552965164?C[17]:.019999999552965164;
const q=g?.20000000298023224:.5;
c=f(k*f(f(1*(1-q)+p*q)/p));
b=f(j*f(f(1*(1-q)+n*q)/n));
a=f(h*f(f(1*(1-q)+m*q)/m));
}else{
c=k;
b=j;
a=h;
}
}
const u=S[o+7];
const v=S[o+9];
const w=S[o+10];
const aa=(e&2)!==0;
const ab=!aa||v>0?0:false?f(8*f(part(f(w*2309.429931640625)))):f(.3799999952316284*u);
const ac=unit(f(most(f(S[o+3]-ab),0)/most(f(u-ab),.0010000000474974513)));
const ad=L[3];
{
if(aa){
d=f(ad*f(unit(f(f(ac*9)+.10000000149011612))*f(pow(f(1-ac),.800000011920929))));
}else{
d=ad;
}
}
const ae=f(part(f(w*127.62999725341797)));
const af=f(part(f(f(w*41.16999816894531)+f(ae*3.0999999046325684))));
const ag=C[26];
const ah=L[7];
const aj=f(f(f(abs(ag)*f(.6499999761581421+f(.699999988079071*af)))*f(C[29]*(1-f(sqrt(ac)))+1*f(sqrt(ac))))*L[0]);
const ak=-f(sin(ah));
const am=unit(f(ac*1.5));
const an=unit(f(f(.41999998688697815+f(.3799999952316284*af))+f(.4000000059604645*f(f(am*am)*f(3-f(2*am))))));
const ap=f(.800000011920929+f(.30000001192092896*af));
const aq=f(aj*f(f(2+f(.800000011920929*ae))*f(.550000011920929+f(.44999998807907104*abs(ak)))));
const au=f(a*(g?f(.46000000834465027*(1-an)+1*an):ap));
const av=f(b*(g?f(.3799999952316284*(1-an)+1*an):ap));
const aw=f(c*(g?f(.30000001192092896*(1-an)+1*an):ap));
const ax=f(f(.550000011920929*f(cos(ah)))*ak);
const ay=true&&v<=0&&ak>=0===ag>0;
L[0]=aq;
L[1]=aj;
L[2]=aj;
L[4]=au;
L[5]=av;
L[6]=aw;
L[3]=d;
L[7]=ax;
return ay;
}
function spawn3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0;
const k=C[23];
const m=C[28];
const n=S[o+3];
const p=S[o+7];
const q=S[o+8];
const u=R[i];
const v=imul(u,747796405)+-1403630843|0;
const w=imul((u>>>(((u>>>28)+4|0)&31)|0)^u,277803737);
const aa=f(f((w>>>22^w)>>>0)*2.3283064365386963e-10);
const ab=f(part(f(f(f(part(f(aa*127.62999725341797)))*53.709999084472656)+f(f(part(f(aa*2309.429931640625)))*11.300000190734863))));
const ac=false?f(m*ab):((f(f(f(k-3)*16)+.10000000149011612)|0)&1)!==0?f(f(abs(false?m:C[29])/2.799999952316284)*ab):0;
{
if(ac<=0){
l1:{
{
if(!(((f(f(f(k-3)*16)+.10000000149011612)|0)&2)!==0)){
h=p;
j=n;
break l1;
}
}
const ad=f(p/.6200000047683716);
h=ad;
j=f(n+f(.3799999952316284*ad));
}
g=v;
e=ac;
d=q;
c=h;
b=j;
a=aa;
}else{
g=v;
e=ac;
d=q;
c=p;
b=n;
a=aa;
}
}
const ae=C[4];
const af=C[5];
const ag=C[6];
const ah=C[7];
const aj=C[8];
const ak=C[19];
const am=f(C[24]+f(.009999999776482582*a));
const an=f(C[25]*0);
const ap=f(f(af*an-ag*am)+f(0*ah));
const aq=f(f(ag*0-ae*an)+f(am*ah));
const au=f(f(ae*am-af*0)+f(an*ah));
const av=f(C[1]+f(f(f(0+f(f(af*au-ag*aq)*2))*aj)*ak));
const aw=f(C[2]+f(f(f(am+f(f(ag*ap-ae*au)*2))*aj)*ak));
const ax=f(C[3]+f(f(f(an+f(f(ae*aq-af*ap)*2))*aj)*ak));
S[o+0]=av;
S[o+1]=aw;
S[o+2]=ax;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=b;
S[o+7]=c;
S[o+8]=d;
S[o+9]=e;
S[o+10]=a;
R[i]=g;
return true;
}
function update3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ca=0,cf=0,cg=0,ch=0,cp=0,cq=0,cu=0;
l0:{
const ak=S[o+7];
const am=S[o+8];
const an=S[o+9];
const ap=S[o+10];
const aq=R[i];
const au=C[0];
const av=C[4];
const aw=C[5];
const ax=C[6];
const ay=C[7];
const az=C[23];
const ba=C[24];
const bb=C[25];
const bc=f(au*(C[20]>.05000000074505806?C[20]:.05000000074505806));
const bd=f(S[o+3]+f(bc-au));
const be=!(((f(f(f(az-3)*16)+.10000000149011612)|0)&2)!==0);
const bf=most(f(bd-(be||an>0?0:false?f(8*f(part(f(ap*2309.429931640625)))):f(.3799999952316284*ak))),0);
const bg=f(C[8]*C[19]);
{
if(an>0){
const bh=f(ba+f(.009999999776482582*ap));
const bj=f(bb*0);
const bk=f(f(aw*bj-ax*bh)+f(0*ay));
const bm=f(f(ax*0-av*bj)+f(bh*ay));
const bn=f(f(av*bh-aw*0)+f(bj*ay));
const bp=f(C[1]+f(f(0+f(f(aw*bn-ax*bm)*2))*bg));
const bq=f(C[2]+f(f(bh+f(f(ax*bk-av*bn)*2))*bg));
const bu=f(C[3]+f(f(bj+f(f(av*bm-aw*bk)*2))*bg));
{
if(bf<an){
k=aq;
j=ap;
h=an;
g=am;
e=ak;
d=bd;
c=bu;
b=bq;
a=bp;
break l0;
}
}
l3:{
const bv=f(bd-an);
const bw=most(f(ak-an),.05000000074505806);
{
if(!(((f(f(f(az-3)*16)+.10000000149011612)|0)&2)!==0)){
v=bw;
aa=bv;
break l3;
}
}
const bx=f(bw/.6200000047683716);
v=bx;
aa=f(bv+f(.3799999952316284*bx));
}
const bz=most(f(aa-(be||false?0:false?f(8*f(part(f(ap*2309.429931640625)))):f(.3799999952316284*v))),0);
m=aq;
n=ap;
p=0;
q=am;
u=v;
w=aa;
ag=bu;
af=bb;
ae=bz;
ad=bz;
ac=ba;
ab=ap;
ah=bq;
aj=bp;
}else{
m=aq;
n=ap;
p=an;
q=am;
u=ak;
w=bd;
ag=f(S[o+2]-f(S[o+6]*au));
af=bb;
ae=bf;
ad=bc;
ac=ba;
ab=ap;
ah=f(S[o+1]-f(S[o+5]*au));
aj=f(S[o+0]-f(S[o+4]*au));
}
}
{
ca=f(ac+f(.009999999776482582*ab));
const cb=f(af*f(f(1-f(exp(f(-1.5*(ae>0?ae:0)))))/1.5));
const cc=f(f(aw*cb-ax*ca)+f(0*ay));
const cd=f(f(ax*0-av*cb)+f(ca*ay));
const ce=f(f(av*ca-aw*0)+f(cb*ay));
cf=f(0+f(f(aw*ce-ax*cd)*2));
cg=f(ca+f(f(ax*cc-av*ce)*2));
ch=f(cb+f(f(av*cd-aw*cc)*2));
}
{
const cj=f(af*f(f(1-f(exp(f(-1.5*most(f(ae-ad),0)))))/1.5));
const ck=f(f(aw*cj-ax*ca)+f(0*ay));
const cm=f(f(ax*0-av*cj)+f(ca*ay));
const cn=f(f(av*ca-aw*0)+f(cj*ay));
cp=f(0+f(f(aw*cn-ax*cm)*2));
cq=f(ca+f(f(ax*ck-av*cn)*2));
cu=f(cj+f(f(av*cm-aw*ck)*2));
}
k=m;
j=n;
h=p;
g=q;
e=u;
d=w;
c=f(ag+f(f(ch-cu)*bg));
b=f(ah+f(f(cg-cq)*bg));
a=f(aj+f(f(cf-cp)*bg));
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=d;
S[o+7]=e;
S[o+8]=g;
S[o+9]=h;
S[o+10]=j;
R[i]=k;
return true;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0;
const h=L[4];
const j=L[5];
const k=L[6];
const m=f(f(f(C[23]-3)*16)+.10000000149011612)|0;
const n=(m&4)!==0;
{
if(n||(m&8)!==0){
const p=C[15]>.019999999552965164?C[15]:.019999999552965164;
const q=C[16]>.019999999552965164?C[16]:.019999999552965164;
const u=C[17]>.019999999552965164?C[17]:.019999999552965164;
const v=n?.20000000298023224:.5;
d=f(k*f(f(1*(1-v)+u*v)/u));
e=f(j*f(f(1*(1-v)+q*v)/q));
g=f(h*f(f(1*(1-v)+p*v)/p));
}else{
d=k;
e=j;
g=h;
}
}
const w=S[o+7];
const aa=S[o+9];
const ab=!((m&2)!==0)||aa>0?0:false?f(8*f(part(f(S[o+10]*2309.429931640625)))):f(.3799999952316284*w);
const ac=most(f(S[o+3]-ab),0);
{
if(n){
const ad=unit(f(unit(f(ac/most(f(w-ab),.0010000000474974513)))*1.600000023841858));
const ae=unit(f(.3499999940395355+f(.6499999761581421*f(f(ad*ad)*f(3-f(2*ad))))));
c=f(d*f(.30000001192092896*(1-ae)+1*ae));
b=f(e*f(.3799999952316284*(1-ae)+1*ae));
a=f(g*f(.46000000834465027*(1-ae)+1*ae));
}else{
c=d;
b=e;
a=g;
}
}
const af=unit(f(f(ac/(C[26]>.009999999776482582?C[26]:.009999999776482582))+.20000000298023224));
const ag=f(.44999998807907104*(1-f(f(af*af)*f(3-f(2*af))))+1*f(f(af*af)*f(3-f(2*af))));
const ah=f(L[0]*ag);
const aj=f(L[1]*ag);
const ak=f(L[2]*ag);
const am=true&&aa<=0;
L[0]=ah;
L[1]=aj;
L[2]=ak;
L[4]=a;
L[5]=b;
L[6]=c;
return am;
}
function spawn4(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0;
const k=C[23];
const m=C[28];
const n=C[29];
const p=S[o+3];
const q=S[o+7];
const u=S[o+8];
const v=R[i];
const w=imul(v,747796405)+-1403630843|0;
const aa=imul((v>>>(((v>>>28)+4|0)&31)|0)^v,277803737);
const ab=f(f((aa>>>22^aa)>>>0)*2.3283064365386963e-10);
const ac=f(part(f(f(f(part(f(ab*127.62999725341797)))*53.709999084472656)+f(f(part(f(ab*2309.429931640625)))*11.300000190734863))));
const ad=true?f(m*ac):((f(f(f(k-4)*16)+.10000000149011612)|0)&1)!==0?f(f(abs(false?m:n)/2.799999952316284)*ac):0;
{
if(ad<=0){
l1:{
{
if(!(((f(f(f(k-4)*16)+.10000000149011612)|0)&2)!==0)){
h=q;
j=p;
break l1;
}
}
const ae=f(q/.6200000047683716);
h=ae;
j=f(p+f(.3799999952316284*ae));
}
g=w;
e=ad;
d=u;
c=h;
b=j;
a=ab;
}else{
g=w;
e=ad;
d=u;
c=q;
b=p;
a=ab;
}
}
const af=C[4];
const ag=C[5];
const ah=C[6];
const aj=C[7];
const ak=C[8];
const am=C[19];
const an=C[26];
const ap=f(part(f(a*127.62999725341797)));
const aq=f(part(f(a*2309.429931640625)));
const au=f(f(C[25]*.017453292519943295)*f(sqrt(ap)));
const av=f(sin(au));
const aw=f(6.2831854820251465*a);
const ax=f(C[27]+f(f(f(C[24]*f(.3499999940395355+f(.6499999761581421*aq)))*f(1-f(.5*f(part(f(f(ap*53.709999084472656)+f(aq*11.300000190734863)))))))*f(f(1-f(exp(f(-an*0))))/an)));
const ay=f(f(av*f(cos(aw)))*ax);
const az=f(f(av*f(sin(aw)))*ax);
const ba=f(f(cos(au))*ax);
const bb=f(f(ag*ba-ah*az)+f(ay*aj));
const bc=f(f(ah*ay-af*ba)+f(az*aj));
const bd=f(f(af*az-ag*ay)+f(ba*aj));
const be=f(C[1]+f(f(f(f(ay+f(f(ag*bd-ah*bc)*2))+0)*ak)*am));
const bf=f(C[2]+f(f(f(f(az+f(f(ah*bb-af*bd)*2))+f(f(n*0)*0))*ak)*am));
const bg=f(C[3]+f(f(f(f(ba+f(f(af*bc-ag*bb)*2))+0)*ak)*am));
S[o+0]=be;
S[o+1]=bf;
S[o+2]=bg;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=b;
S[o+7]=c;
S[o+8]=d;
S[o+9]=e;
S[o+10]=a;
R[i]=g;
return true;
}
function update4(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,ap=0,aq=0,au=0,av=0,df=0,dg=0,dh=0,dj=0,dk=0,dy=0,dz=0,ea=0,ek=0,em=0,en=0;
l0:{
const aw=S[o+7];
const ax=S[o+8];
const ay=S[o+9];
const az=S[o+10];
const ba=R[i];
const bb=C[0];
const bc=C[4];
const bd=C[5];
const be=C[6];
const bf=C[7];
const bg=C[23];
const bh=C[24];
const bj=C[25];
const bk=C[26];
const bm=C[27];
const bn=C[29];
const bp=f(bb*(C[20]>.05000000074505806?C[20]:.05000000074505806));
const bq=f(S[o+3]+f(bp-bb));
const bu=f(part(f(az*127.62999725341797)));
const bv=f(part(f(az*2309.429931640625)));
const bw=f(part(f(f(bu*53.709999084472656)+f(bv*11.300000190734863))));
const bx=!(((f(f(f(bg-4)*16)+.10000000149011612)|0)&2)!==0);
const bz=bx||ay>0?0:false?f(8*bv):f(.3799999952316284*aw);
const ca=most(f(bq-bz),0);
const cb=f(C[8]*C[19]);
{
if(ay>0){
const cc=f(f(bj*.017453292519943295)*f(sqrt(bu)));
const cd=f(sin(cc));
const ce=f(6.2831854820251465*az);
const cf=f(bm+f(f(f(bh*f(.3499999940395355+f(.6499999761581421*bv)))*f(1-f(.5*bw)))*f(f(1-f(exp(f(-bk*0))))/bk)));
const cg=f(f(cd*f(cos(ce)))*cf);
const ch=f(f(cd*f(sin(ce)))*cf);
const cj=f(f(cos(cc))*cf);
const ck=f(f(bd*cj-be*ch)+f(cg*bf));
const cm=f(f(be*cg-bc*cj)+f(ch*bf));
const cn=f(f(bc*ch-bd*cg)+f(cj*bf));
const cp=f(C[1]+f(f(f(cg+f(f(bd*cn-be*cm)*2))+0)*cb));
const cq=f(C[2]+f(f(f(ch+f(f(be*ck-bc*cn)*2))+f(f(bn*0)*0))*cb));
const cu=f(C[3]+f(f(f(cj+f(f(bc*cm-bd*ck)*2))+0)*cb));
{
if(ca<ay){
k=ba;
j=az;
h=ay;
g=ax;
e=aw;
d=bq;
c=cu;
b=cq;
a=cp;
break l0;
}
}
l3:{
const cv=f(bq-ay);
const cw=most(f(aw-ay),.05000000074505806);
{
if(!(((f(f(f(bg-4)*16)+.10000000149011612)|0)&2)!==0)){
v=cw;
aa=cv;
break l3;
}
}
const cx=f(cw/.6200000047683716);
v=cx;
aa=f(cv+f(.3799999952316284*cx));
}
const cy=f(part(f(az*127.62999725341797)));
const cz=f(part(f(az*2309.429931640625)));
const da=bx||false?0:false?f(8*cz):f(.3799999952316284*v);
const db=most(f(aa-da),0);
m=ba;
n=az;
p=0;
q=ax;
u=v;
w=aa;
av=cp;
au=cq;
aq=bn;
ap=cu;
an=bj;
am=cy;
ak=az;
aj=bm;
ah=bh;
ag=cz;
af=f(part(f(f(cy*53.709999084472656)+f(cz*11.300000190734863))));
ae=db;
ad=bk;
ac=unit(f(db/most(f(v-da),.0010000000474974513)));
ab=db;
}else{
m=ba;
n=az;
p=ay;
q=ax;
u=aw;
w=bq;
av=f(S[o+0]-f(S[o+4]*bb));
au=f(S[o+1]-f(S[o+5]*bb));
aq=bn;
ap=f(S[o+2]-f(S[o+6]*bb));
an=bj;
am=bu;
ak=az;
aj=bm;
ah=bh;
ag=bv;
af=bw;
ae=ca;
ad=bk;
ac=unit(f(ca/most(f(aw-bz),.0010000000474974513)));
ab=bp;
}
}
{
const dc=f(f(an*.017453292519943295)*f(sqrt(am)));
const dd=f(sin(dc));
const de=f(6.2831854820251465*ak);
df=f(dd*f(cos(de)));
dg=f(dd*f(sin(de)));
dh=f(cos(dc));
dj=f(f(ah*f(.3499999940395355+f(.6499999761581421*ag)))*f(1-f(.5*af)));
dk=-ad;
const dm=ae>0?ae:0;
const dn=f(aj+f(dj*f(f(1-f(exp(f(dk*dm))))/ad)));
const dp=f(df*dn);
const dq=f(dg*dn);
const du=f(dh*dn);
const dv=f(f(bd*du-be*dq)+f(dp*bf));
const dw=f(f(be*dp-bc*du)+f(dq*bf));
const dx=f(f(bc*dq-bd*dp)+f(du*bf));
dy=f(f(dp+f(f(bd*dx-be*dw)*2))+0);
dz=f(f(dq+f(f(be*dv-bc*dx)*2))+f(f(aq*dm)*dm));
ea=f(f(du+f(f(bc*dw-bd*dv)*2))+0);
}
{
const eb=most(f(ae-ab),0);
const ec=f(aj+f(dj*f(f(1-f(exp(f(dk*eb))))/ad)));
const ed=f(df*ec);
const ee=f(dg*ec);
const ef=f(dh*ec);
const eg=f(f(bd*ef-be*ee)+f(ed*bf));
const eh=f(f(be*ed-bc*ef)+f(ee*bf));
const ej=f(f(bc*ee-bd*ed)+f(ef*bf));
ek=f(f(ed+f(f(bd*ej-be*eh)*2))+0);
em=f(f(ee+f(f(be*eg-bc*ej)*2))+f(f(aq*eb)*eb));
en=f(f(ef+f(f(bc*eh-bd*eg)*2))+0);
}
const ep=f(av+f(f(dy-ek)*cb));
const eq=f(au+f(f(dz-em)*cb));
const eu=f(ap+f(f(ea-en)*cb));
const ev=f(f(f(ep/cb)*2.5999999046325684)+0);
const ew=f(f(f(eq/cb)*2.5999999046325684)+f(ae*.30000001192092896));
const ex=f(f(f(eu/cb)*2.5999999046325684)+0);
const ey=f(ev+0);
const ez=f(ew+0);
const fa=f(ex+13.699999809265137);
const fb=f(ev+0);
const fc=f(ew+47.20000076293945);
const fd=f(ex+0);
const fe=f(ev+31.399999618530273);
const ff=f(ew+0);
const fg=f(ex+0);
const fh=unit(f(ac*2));
const fj=f(f(f(fh*fh)*f(3-f(2*fh)))*.44999998807907104);
k=m;
j=n;
h=p;
g=q;
e=u;
d=w;
c=f(eu+f(f(f(f(f(f(f(f(noise(f(fb+.10000000149011612),f(fc+0),f(fd+0))-noise(f(fb-.10000000149011612),f(fc-0),f(fd-0)))-f(noise(f(fe+0),f(ff+.10000000149011612),f(fg+0))-noise(f(fe-0),f(ff-.10000000149011612),f(fg-0))))/.20000000298023224)*.2199999988079071)+f(C[11]*.11999999731779099))*fj)*cb)*ab));
b=f(eq+f(f(f(f(f(f(f(f(noise(f(fe+0),f(ff+0),f(fg+.10000000149011612))-noise(f(fe-0),f(ff-0),f(fg-.10000000149011612)))-f(noise(f(ey+.10000000149011612),f(ez+0),f(fa+0))-noise(f(ey-.10000000149011612),f(ez-0),f(fa-0))))/.20000000298023224)*.2199999988079071)+f(C[10]*.11999999731779099))*fj)*cb)*ab));
a=f(ep+f(f(f(f(f(f(f(f(noise(f(ey+0),f(ez+.10000000149011612),f(fa+0))-noise(f(ey-0),f(ez-.10000000149011612),f(fa-0)))-f(noise(f(fb+0),f(fc+0),f(fd+.10000000149011612))-noise(f(fb-0),f(fc-0),f(fd-.10000000149011612))))/.20000000298023224)*.2199999988079071)+f(C[9]*.11999999731779099))*fj)*cb)*ab));
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=d;
S[o+7]=e;
S[o+8]=g;
S[o+9]=h;
S[o+10]=j;
R[i]=k;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0;
const j=f(f(f(C[23]-4)*16)+.10000000149011612)|0;
const k=(j&4)!==0;
const m=L[4];
const n=L[5];
const p=L[6];
{
if(k||(j&8)!==0){
const q=C[15]>.019999999552965164?C[15]:.019999999552965164;
const u=C[16]>.019999999552965164?C[16]:.019999999552965164;
const v=C[17]>.019999999552965164?C[17]:.019999999552965164;
const w=k?.20000000298023224:.5;
g=f(p*f(f(1*(1-w)+v*w)/v));
e=f(n*f(f(1*(1-w)+u*w)/u));
d=f(m*f(f(1*(1-w)+q*w)/q));
}else{
g=p;
e=n;
d=m;
}
}
const aa=S[o+7];
const ab=S[o+9];
const ac=S[o+10];
const ad=f(part(f(ac*127.62999725341797)));
const ae=f(part(f(ac*2309.429931640625)));
const af=f(part(f(f(ac*41.16999816894531)+f(ad*3.0999999046325684))));
const ag=(j&2)!==0;
const ah=!ag||ab>0?0:false?f(8*ae):f(.3799999952316284*aa);
const aj=most(f(S[o+3]-ah),0);
const ak=f(L[3]*f(.699999988079071+f(.30000001192092896*af)));
const am=true?f(.550000011920929+f(.75*ae)):f(.6200000047683716+f(.7599999904632568*af));
const an=f(L[0]*am);
const ap=f(L[1]*am);
const aq=f(L[2]*am);
{
if(ag){
const au=unit(f(aj/most(f(aa-ah),.0010000000474974513)));
const av=f(.17000000178813934*(1-f(f(1-f(exp(f(-4*au))))*1.0187000036239624))+1*f(f(1-f(exp(f(-4*au))))*1.0187000036239624));
h=f(ak*f(unit(f(f(au*9)+.30000001192092896))*f(pow(f(1-au),.800000011920929))));
c=f(aq*av);
b=f(ap*av);
a=f(an*av);
}else{
h=ak;
c=aq;
b=ap;
a=an;
}
}
const aw=ag?f(.6200000047683716*(1-f(part(f(f(ad*53.709999084472656)+f(ae*11.300000190734863)))))+1.149999976158142*f(part(f(f(ad*53.709999084472656)+f(ae*11.300000190734863))))):1;
const ax=f(d*aw);
const ay=f(e*aw);
const az=f(g*aw);
const ba=f(L[7]+f(f(f(ac-.5)*1.100000023841858)*aj));
const bb=true&&ab<=0;
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=ax;
L[5]=ay;
L[6]=az;
L[3]=h;
L[7]=ba;
return bb;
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
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn1,update1,draw1],2:[spawn2,update2,draw2],3:[spawn3,update3,draw3],4:[spawn4,update4,draw4]};
