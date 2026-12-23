// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-bodies.spv. Do not edit.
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
const word=new DataView(new ArrayBuffer(4));const asInt=(x)=>{word.setFloat32(0,x);return word.getInt32(0);};
function spawn0(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=(v&4)!==0?f(2+f(8*f(f((ac^ac>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-0),.10000000149011612)+ad);
d=f(ad-0);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update0(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,dm=0,en=0,ep=0,eq=0,ey=0,fb=0,fc=0,fe=0,ff=0,fg=0,fj=0,fk=0,fm=0,fz=0,ga=0,gb=0,ge=0;
const ac=asInt(S[o+10]);
const ad=ac+0|0;
const ae=ad+-1640531527|0;
const af=imul(ae^ae>>>16,2146121005);
const ag=imul(af^af>>>15,-2073254261);
const ah=f(f((ag^ag>>>16)>>>8>>>0)/16777216);
const aj=ac+1374496523|0;
const ak=aj+-1640531527|0;
const am=imul(ak^ak>>>16,2146121005);
const an=imul(am^am>>>15,-2073254261);
const ap=f(f((an^an>>>16)>>>8>>>0)/16777216);
{
const aq=ad+1013904242|0;
const au=ad+-626627285|0;
const av=imul(aq^aq>>>16,2146121005);
const aw=imul(au^au>>>16,2146121005);
const ax=imul(av^av>>>15,-2073254261);
const ay=imul(aw^aw>>>15,-2073254261);
const az=f(f((ay^ay>>>16)>>>8>>>0)/16777216);
const ba=f(6.2831854820251465*f(f((ax^ax>>>16)>>>8>>>0)/16777216));
const bb=f(cos(ba));
const bc=f(sin(ba));
{
if(az<.3499999940395355){
const bd=unit(f(ah*1.399999976158142));
g=f(bb*f(.16500000655651093*(1-f(f(bd*bd)*f(3-f(2*bd))))+.22499999403953552*f(f(bd*bd)*f(3-f(2*bd)))));
e=bb;
d=0;
c=f(bc*.1899999976158142);
b=bc;
a=f(.8399999737739563*(1-ah)+1.4900000095367432*ah);
}else{
{
if(az<.5){
const be=f(f(2*ah)-1);
const bf=f(sqrt(f(1-f(be*be))));
const bg=f(bf*bb);
const bh=f(bf*bc);
h=f(0+f(bg*.11999999731779099));
k=bg;
n=be;
q=f(0+f(bh*.17000000178813934));
v=bh;
aa=f(1.659999966621399+f(be*.15000000596046448));
}else{
const bj=ap<.5?-1:1;
{
if(az<.699999988079071){
const bk=f(bj*.4000000059604645);
const bm=f(bj*.24500000476837158);
const bn=f(bm-bk);
const bp=f(1.4299999475479126-.7799999713897705);
const bq=f(0-.019999999552965164);
const bu=sqrt(bn*bn+bp*bp+bq*bq);
const bv=f(bn/bu);
const bw=f(bp/bu);
const bx=f(bq/bu);
const bz=f(bw*1-bx*0);
const ca=f(bx*0-bv*1);
const cb=f(bv*0-bw*0);
const cc=sqrt(bz*bz+ca*ca+cb*cb);
const cd=f(bz/cc);
const ce=f(ca/cc);
const cf=f(cb/cc);
const cg=f(f(cd*bb)+f(f(ce*bx-cf*bw)*bc));
const ch=f(f(ce*bb)+f(f(cf*bv-cd*bx)*bc));
const cj=f(f(cf*bb)+f(f(cd*bw-ce*bv)*bc));
const ck=f(.07999999821186066*(1-ah)+.10000000149011612*ah);
j=f(f(bk*(1-ah)+bm*ah)+f(cg*ck));
m=cg;
p=ch;
u=f(f(.019999999552965164*(1-ah)+0*ah)+f(cj*ck));
w=cj;
ab=f(f(.7799999713897705*(1-ah)+1.4299999475479126*ah)+f(ch*ck));
}else{
const cm=f(bj*.16500000655651093);
const cn=f(bj*.10000000149011612);
const cp=f(cn-cm);
const cq=f(.8799999952316284-.029999999329447746);
const cu=f(0-.019999999552965164);
const cv=sqrt(cp*cp+cq*cq+cu*cu);
const cw=f(cp/cv);
const cx=f(cq/cv);
const cy=f(cu/cv);
const cz=f(cx*1-cy*0);
const da=f(cy*0-cw*1);
const db=f(cw*0-cx*0);
const dc=sqrt(cz*cz+da*da+db*db);
const dd=f(cz/dc);
const de=f(da/dc);
const df=f(db/dc);
const dg=f(f(dd*bb)+f(f(de*cy-df*cx)*bc));
const dh=f(f(de*bb)+f(f(df*cw-dd*cy)*bc));
const dj=f(f(df*bb)+f(f(dd*cx-de*cw)*bc));
const dk=f(.08500000089406967*(1-ah)+.12999999523162842*ah);
j=f(f(cm*(1-ah)+cn*ah)+f(dg*dk));
m=dg;
p=dh;
u=f(f(.019999999552965164*(1-ah)+0*ah)+f(dj*dk));
w=dj;
ab=f(f(.029999999329447746*(1-ah)+.8799999952316284*ah)+f(dh*dk));
}
}
h=j;
k=m;
n=p;
q=u;
v=w;
aa=ab;
}
}
g=h;
e=k;
d=n;
c=q;
b=v;
a=aa;
}
}
dm=unit(f(a/1.7999999523162842));
}
const dn=C[24];
const dp=C[25];
const dq=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const du=f(S[o+3]+dq);
const dv=aj+2027808484|0;
const dw=imul(dv^dv>>>16,2146121005);
const dx=imul(dw^dw>>>15,-2073254261);
const dy=f(f((dx^dx>>>16)>>>8>>>0)/16777216);
const dz=f(du-(((f(f(f(C[23]-0)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*dy)):0));
{
const ea=C[30];
const eb=ad+2027808484|0;
const ec=imul(eb^eb>>>16,2146121005);
const ed=imul(ec^ec>>>15,-2073254261);
const ee=f(f((ed^ed>>>16)>>>8>>>0)/16777216);
const ef=aj+1013904242|0;
const eg=aj+-626627285|0;
const eh=imul(ef^ef>>>16,2146121005);
const ej=imul(eg^eg>>>16,2146121005);
const ek=imul(eh^eh>>>15,-2073254261);
const em=imul(ej^ej>>>15,-2073254261);
en=f(6.2831854820251465*(ea<.5?ee:f(f(f(floor(f(ee*ea))+.5)+f(.44999998807907104*f(f(f((ek^ek>>>16)>>>8>>>0)/16777216)-.5)))/ea)));
ep=f(C[27]*(1-dm)+C[28]*dm);
eq=most(f(ep*f(.8600000143051147+f(.23999999463558197*dy))),.009999999776482582);
const eu=f(most(f(dz+0),0)/eq);
const ev=unit(eu);
const ew=unit(f(ev/.6600000262260437));
const ex=f(f(ew*ew)*f(1.7000000476837158-f(.699999988079071*ew)));
ey=f(.6200000047683716+f(.3799999952316284*ah));
const ez=f(f(1-ex)*ey);
const fa=f(en+f(dp*ez));
fb=f(C[26]*f(.25+f(1.2000000476837158*f(f((em^em>>>16)>>>8>>>0)/16777216))));
fc=f(6.2831854820251465*ap);
const fd=unit(f(f(ev-.5)/.5));
fe=f(f(e*.10000000149011612)+0);
ff=f(f(d*.10000000149011612)+.30000001192092896);
fg=f(f(b*.10000000149011612)+0);
const fh=most(f(eu-1),0);
fj=f(f(f(f(f(cos(fa))*dn)*ez)+f(g*ex))+f(f(fe*fh)*fh));
fk=f(f(most(f(fb*f(1+f(.6000000238418579*f(sin(f(f(ev*9)+fc)))))),.029999999329447746)*(1-f(f(fd*fd)*f(3-f(2*fd))))+a*f(f(fd*fd)*f(3-f(2*fd))))+f(f(ff*fh)*fh));
fm=f(f(f(f(f(sin(fa))*dn)*ez)+f(c*ex))+f(f(fg*fh)*fh));
}
{
const fn=f(most(f(dz+.00800000037997961),0)/eq);
const fp=unit(fn);
const fq=unit(f(fp/.6600000262260437));
const fu=f(f(fq*fq)*f(1.7000000476837158-f(.699999988079071*fq)));
const fv=f(f(1-fu)*ey);
const fw=f(en+f(dp*fv));
const fx=unit(f(f(fp-.5)/.5));
const fy=most(f(fn-1),0);
fz=f(f(f(f(f(cos(fw))*dn)*fv)+f(g*fu))+f(f(fe*fy)*fy));
ga=f(f(most(f(fb*f(1+f(.6000000238418579*f(sin(f(f(fp*9)+fc)))))),.029999999329447746)*(1-f(f(fx*fx)*f(3-f(2*fx))))+a*f(f(fx*fx)*f(3-f(2*fx))))+f(f(ff*fy)*fy));
gb=f(f(f(f(f(sin(fw))*dn)*fv)+f(c*fu))+f(f(fg*fy)*fy));
}
{
const gc=unit(f(dz/(ep>.009999999776482582?ep:.009999999776482582)));
const gd=unit(f(f(gc-.5)*2));
ge=f(f(C[29]*unit(f(gc*5)))*f(1-f(f(gd*gd)*f(3-f(2*gd)))));
}
const gf=C[4];
const gg=C[5];
const gh=C[6];
const gj=C[7];
const gk=f(5*dy);
const gm=f(f(f(fj*.8999999761581421)+gk)+0);
const gn=f(f(f(fk*.8999999761581421)+gk)+f(f((dz>0?dz:0)*1.600000023841858)*.30000001192092896));
const gp=f(f(f(fm*.8999999761581421)+gk)+0);
const gq=f(gm+0);
const gu=f(gn+0);
const gv=f(gp+13.699999809265137);
const gw=f(gm+0);
const gx=f(gn+47.20000076293945);
const gy=f(gp+0);
const gz=f(gm+31.399999618530273);
const ha=f(gn+0);
const hb=f(gp+0);
const hc=f(fj+f(f(f(f(noise(f(gq+0),f(gu+.10000000149011612),f(gv+0))-noise(f(gq-0),f(gu-.10000000149011612),f(gv-0)))-f(noise(f(gw+0),f(gx+0),f(gy+.10000000149011612))-noise(f(gw-0),f(gx-0),f(gy-.10000000149011612))))/.20000000298023224)*ge));
const hd=f(fm+f(f(f(f(noise(f(gw+.10000000149011612),f(gx+0),f(gy+0))-noise(f(gw-.10000000149011612),f(gx-0),f(gy-0)))-f(noise(f(gz+0),f(ha+.10000000149011612),f(hb+0))-noise(f(gz-0),f(ha-.10000000149011612),f(hb-0))))/.20000000298023224)*ge));
const he=most(f(fk+f(f(f(f(noise(f(gz+0),f(ha+0),f(hb+.10000000149011612))-noise(f(gz-0),f(ha-0),f(hb-.10000000149011612)))-f(noise(f(gq+.10000000149011612),f(gu+0),f(gv+0))-noise(f(gq-.10000000149011612),f(gu-0),f(gv-0))))/.20000000298023224)*ge)),.029999999329447746);
const hf=f(f(gg*hd-gh*he)+f(hc*gj));
const hg=f(f(gh*hc-gf*hd)+f(he*gj));
const hh=f(f(gf*he-gg*hc)+f(hd*gj));
const hj=f(C[8]*C[19]);
const hk=f(f(fz-fj)*125);
const hm=f(f(ga-fk)*125);
const hn=f(f(gb-fm)*125);
const hp=f(f(gg*hn-gh*hm)+f(hk*gj));
const hq=f(f(gh*hk-gf*hn)+f(hm*gj));
const hu=f(f(gf*hm-gg*hk)+f(hn*gj));
const hv=f(C[1]+f(f(hc+f(f(gg*hh-gh*hg)*2))*hj));
const hw=f(C[2]+f(f(he+f(f(gh*hf-gf*hh)*2))*hj));
const hx=f(C[3]+f(f(hd+f(f(gf*hg-gg*hf)*2))*hj));
const hy=f(f(hk+f(f(gg*hu-gh*hq)*2))*hj);
const hz=f(f(hm+f(f(gh*hp-gf*hu)*2))*hj);
const ja=f(f(hn+f(f(gf*hq-gg*hp)*2))*hj);
const jb=f(S[o+8]+f(S[o+9]*dq));
S[o+0]=hv;
S[o+1]=hw;
S[o+2]=hx;
S[o+4]=hy;
S[o+5]=hz;
S[o+6]=ja;
S[o+3]=du;
S[o+8]=jb;
return true;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ag=false,dc=0,dd=0,de=0,dg=0,dh=0,dj=0;
{
const u=asInt(S[o+10])+1374496523|0;
const v=u+2027808484|0;
const w=imul(v^v>>>16,2146121005);
const aa=imul(w^w>>>15,-2073254261);
const ab=f(f((aa^aa>>>16)>>>8>>>0)/16777216);
const ac=f(f(f(C[23]-0)*32)+.10000000149011612)|0;
const ad=(ac&4)!==0;
const ae=ad?f(2+f(8*ab)):0;
const af=f(S[o+3]-ae);
ag=true&&af>=0;
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[7];
{
if(aj>f(ah*1.0010000467300415)){
l2:{
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=most(f(sqrt(an*an+ap*ap+aq*aq)),.00009999999747378752);
const av=f(ap/au);
const aw=f(1-f(av*av));
const ax=f(cos(am));
const ay=f(av*.9900000095367432);
const az=f(ax*ax);
const ba=f(sin(am));
const bb=f(f(f(.019321000203490257*ba)*ba)+az);
const bc=f(f(f(ax*ay)+f(sqrt(most(f(f(f(az*ay)*ay)-f(bb*f(f(ay*ay)-f(f(aw*.13899999856948853)*.13899999856948853)))),0))))/bb);
{
if(aw<.019999999552965164||bc<.00009999999747378752){
k=am;
q=unit(bc);
break l2;
}
}
const bd=f(an/au);
const be=f(aq/au);
const bf=f(-ba*bc);
const bg=f(ax*bc);
const bh=f(S[o+0]-C[1]);
const bj=f(S[o+1]-C[2]);
const bk=f(S[o+2]-C[3]);
const bm=f(f(bg-ay)/.13899999856948853);
const bn=f(f(f(bf*bd)+f(bm*be))/aw);
const bp=f(f(f(bf*be)-f(bm*bd))/aw);
const bq=f(bh*-bp+bk*bn);
const bu=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bh*bh+bj*bj+bk*bk))))+f(bq*.9900000095367432))-f(bj*.13899999856948853)),1);
const bv=f(f(bm*.9900000095367432)-f(av*.13899999856948853));
const bw=f(bf-f(f(f(bh*bn+bk*bp)/bu)*bv));
const bx=f(bg-f(f(f(f(bq*.13899999856948853)+f(bj*.9900000095367432))/bu)*bv));
k=f(atan2(-bw,bx));
q=least(f(sqrt(bw*bw+bx*bx)),1);
}
j=k;
c=ak;
b=f(ah+f(f(aj-ah)*q));
a=ah;
}else{
j=am;
c=ak;
b=aj;
a=ah;
}
}
const bz=C[15];
const ca=C[16];
const cb=C[17];
const cc=(ac&8)!==0;
const cd=L[4];
const ce=L[5];
const cf=L[6];
{
if(cc||(ac&16)!==0){
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc?.20000000298023224:.5;
m=f(cf*f(f(1*(1-ck)+cj*ck)/cj));
n=f(ce*f(f(1*(1-ck)+ch*ck)/ch));
p=f(cd*f(f(1*(1-ck)+cg*ck)/cg));
}else{
m=cf;
n=ce;
p=cd;
}
}
{
if((ac&2)!==0){
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=L[3];
{
if(ad){
h=f(cq*f(unit(f(f(af*22)+.3499999940395355))*unit(f(f(1-unit(f(af/most(f(S[o+7]-ae),.0010000000474974513))))*2.5999999046325684))));
}else{
h=cq;
}
}
const cu=u+-1640531527|0;
const cv=u+1013904242|0;
const cw=imul(cu^cu>>>16,2146121005);
const cx=imul(cv^cv>>>16,2146121005);
const cy=imul(cw^cw>>>15,-2073254261);
const cz=imul(cx^cx>>>15,-2073254261);
const da=f(f((cz^cz>>>16)>>>8>>>0)/16777216);
const db=f(.550000011920929+f(f(.8999999761581421*da)*da));
dc=f(a*db);
dd=f(b*db);
de=f(c*db);
const df=f(.75+f(.25*f(sin(f(f(af*f(9+f(13*f(f((cy^cy>>>16)>>>8>>>0)/16777216))))+f(6.2831854820251465*ab))))));
dg=f(d*df);
dh=f(e*df);
dj=f(g*df);
}
L[0]=dc;
L[1]=dd;
L[2]=de;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=h;
L[7]=j;
return ag;
}
function spawn1(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=(v&4)!==0?f(2+f(8*f(f((ac^ac>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-0),.10000000149011612)+ad);
d=f(ad-0);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update1(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,dm=0,eu=0,ex=0,ey=0,fb=0,fc=0,ff=0,fg=0,fh=0,fj=0,fk=0,fn=0,fp=0,fq=0,ga=0,gb=0,gc=0,ge=0;
const ac=asInt(S[o+10]);
const ad=ac+0|0;
const ae=ad+-1640531527|0;
const af=imul(ae^ae>>>16,2146121005);
const ag=imul(af^af>>>15,-2073254261);
const ah=f(f((ag^ag>>>16)>>>8>>>0)/16777216);
const aj=ac+1374496523|0;
const ak=aj+-1640531527|0;
const am=imul(ak^ak>>>16,2146121005);
const an=imul(am^am>>>15,-2073254261);
const ap=f(f((an^an>>>16)>>>8>>>0)/16777216);
{
const aq=ad+1013904242|0;
const au=ad+-626627285|0;
const av=imul(aq^aq>>>16,2146121005);
const aw=imul(au^au>>>16,2146121005);
const ax=imul(av^av>>>15,-2073254261);
const ay=imul(aw^aw>>>15,-2073254261);
const az=f(f((ay^ay>>>16)>>>8>>>0)/16777216);
const ba=f(6.2831854820251465*f(f((ax^ax>>>16)>>>8>>>0)/16777216));
const bb=f(cos(ba));
const bc=f(sin(ba));
{
if(az<.3499999940395355){
const bd=unit(f(ah*1.399999976158142));
g=f(bb*f(.16500000655651093*(1-f(f(bd*bd)*f(3-f(2*bd))))+.22499999403953552*f(f(bd*bd)*f(3-f(2*bd)))));
e=bb;
d=0;
c=f(bc*.1899999976158142);
b=bc;
a=f(.8399999737739563*(1-ah)+1.4900000095367432*ah);
}else{
{
if(az<.5){
const be=f(f(2*ah)-1);
const bf=f(sqrt(f(1-f(be*be))));
const bg=f(bf*bb);
const bh=f(bf*bc);
h=f(0+f(bg*.11999999731779099));
k=bg;
n=be;
q=f(0+f(bh*.17000000178813934));
v=bh;
aa=f(1.659999966621399+f(be*.15000000596046448));
}else{
const bj=ap<.5?-1:1;
{
if(az<.699999988079071){
const bk=f(bj*.4000000059604645);
const bm=f(bj*.24500000476837158);
const bn=f(bm-bk);
const bp=f(1.4299999475479126-.7799999713897705);
const bq=f(0-.019999999552965164);
const bu=sqrt(bn*bn+bp*bp+bq*bq);
const bv=f(bn/bu);
const bw=f(bp/bu);
const bx=f(bq/bu);
const bz=f(bw*1-bx*0);
const ca=f(bx*0-bv*1);
const cb=f(bv*0-bw*0);
const cc=sqrt(bz*bz+ca*ca+cb*cb);
const cd=f(bz/cc);
const ce=f(ca/cc);
const cf=f(cb/cc);
const cg=f(f(cd*bb)+f(f(ce*bx-cf*bw)*bc));
const ch=f(f(ce*bb)+f(f(cf*bv-cd*bx)*bc));
const cj=f(f(cf*bb)+f(f(cd*bw-ce*bv)*bc));
const ck=f(.07999999821186066*(1-ah)+.10000000149011612*ah);
j=f(f(bk*(1-ah)+bm*ah)+f(cg*ck));
m=cg;
p=ch;
u=f(f(.019999999552965164*(1-ah)+0*ah)+f(cj*ck));
w=cj;
ab=f(f(.7799999713897705*(1-ah)+1.4299999475479126*ah)+f(ch*ck));
}else{
const cm=f(bj*.16500000655651093);
const cn=f(bj*.10000000149011612);
const cp=f(cn-cm);
const cq=f(.8799999952316284-.029999999329447746);
const cu=f(0-.019999999552965164);
const cv=sqrt(cp*cp+cq*cq+cu*cu);
const cw=f(cp/cv);
const cx=f(cq/cv);
const cy=f(cu/cv);
const cz=f(cx*1-cy*0);
const da=f(cy*0-cw*1);
const db=f(cw*0-cx*0);
const dc=sqrt(cz*cz+da*da+db*db);
const dd=f(cz/dc);
const de=f(da/dc);
const df=f(db/dc);
const dg=f(f(dd*bb)+f(f(de*cy-df*cx)*bc));
const dh=f(f(de*bb)+f(f(df*cw-dd*cy)*bc));
const dj=f(f(df*bb)+f(f(dd*cx-de*cw)*bc));
const dk=f(.08500000089406967*(1-ah)+.12999999523162842*ah);
j=f(f(cm*(1-ah)+cn*ah)+f(dg*dk));
m=dg;
p=dh;
u=f(f(.019999999552965164*(1-ah)+0*ah)+f(dj*dk));
w=dj;
ab=f(f(.029999999329447746*(1-ah)+.8799999952316284*ah)+f(dh*dk));
}
}
h=j;
k=m;
n=p;
q=u;
v=w;
aa=ab;
}
}
g=h;
e=k;
d=n;
c=q;
b=v;
a=aa;
}
}
dm=unit(f(a/1.7999999523162842));
}
const dn=C[24];
const dp=C[25];
const dq=C[27];
const du=C[28];
const dv=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const dw=f(S[o+3]+dv);
const dx=aj+2027808484|0;
const dy=imul(dx^dx>>>16,2146121005);
const dz=imul(dy^dy>>>15,-2073254261);
const ea=f(f((dz^dz>>>16)>>>8>>>0)/16777216);
const eb=((f(f(f(C[23]-1)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*ea)):0;
const ec=f(dw-eb);
{
const ed=C[30];
const ee=ad+2027808484|0;
const ef=imul(ee^ee>>>16,2146121005);
const eg=imul(ef^ef>>>15,-2073254261);
const eh=f(f((eg^eg>>>16)>>>8>>>0)/16777216);
const ej=aj+1013904242|0;
const ek=aj+-626627285|0;
const em=imul(ej^ej>>>16,2146121005);
const en=imul(ek^ek>>>16,2146121005);
const ep=imul(em^em>>>15,-2073254261);
const eq=imul(en^en>>>15,-2073254261);
eu=f(f(du*(1-dm)+dq*dm)+f(.10000000149011612*ea));
const ev=most(f(most(f(ec+0),0)-eu),0);
const ew=f(abs(C[26])*f(.30000001192092896+f(1.2000000476837158*f(f((eq^eq>>>16)>>>8>>>0)/16777216))));
ex=f(.550000011920929*f(sqrt(f(f(2*most(f(a-ew),0))/8.5))));
ey=most(f(most(f(most(f(S[o+7]-eb),.0010000000474974513)-eu),.20000000298023224)-ex),.10000000149011612);
const ez=unit(f(most(f(ev-ex),0)/ey));
const fa=f(1-f(.699999988079071*ez));
fb=f(6.2831854820251465*(ed<.5?eh:f(f(f(floor(f(eh*ed))+.5)+f(.6000000238418579*f(f(f((ep^ep>>>16)>>>8>>>0)/16777216)-.5)))/ed)));
fc=f(.44999998807907104+f(.550000011920929*ah));
const fd=f(f(f(ez*ez)*f(2-ez))*fc);
const fe=f(fb+f(dp*fd));
ff=least(a,ew);
fg=f(6.2831854820251465*ap);
fh=f(e*.18000000715255737);
fj=f(d*.18000000715255737);
fk=f(b*.18000000715255737);
const fm=f(f(1-f(exp(f(-3*ev))))/3);
fn=f(f(f(g*fa)+f(f(f(cos(fe))*dn)*fd))+f(fh*fm));
fp=f(most(f(a-f(f(4.25*ev)*ev)),f(ff*f(1+f(.5*f(sin(f(f(5*ev)+fg)))))))+f(fj*fm));
fq=f(f(f(c*fa)+f(f(f(sin(fe))*dn)*fd))+f(fk*fm));
}
{
const fu=most(f(most(f(ec+.00800000037997961),0)-eu),0);
const fv=unit(f(most(f(fu-ex),0)/ey));
const fw=f(1-f(.699999988079071*fv));
const fx=f(f(f(fv*fv)*f(2-fv))*fc);
const fy=f(fb+f(dp*fx));
const fz=f(f(1-f(exp(f(-3*fu))))/3);
ga=f(f(f(g*fw)+f(f(f(cos(fy))*dn)*fx))+f(fh*fz));
gb=f(most(f(a-f(f(4.25*fu)*fu)),f(ff*f(1+f(.5*f(sin(f(f(5*fu)+fg)))))))+f(fj*fz));
gc=f(f(f(c*fw)+f(f(f(sin(fy))*dn)*fx))+f(fk*fz));
}
{
const gd=unit(f(f(ec-f(f(du*(1-dm)+dq*dm)+f(.10000000149011612*ea)))*3));
ge=f(C[29]*f(f(gd*gd)*f(3-f(2*gd))));
}
const gf=C[4];
const gg=C[5];
const gh=C[6];
const gj=C[7];
const gk=f(5*ea);
const gm=f(f(f(fn*.8999999761581421)+gk)+0);
const gn=f(f(f(fp*.8999999761581421)+gk)+f(f((ec>0?ec:0)*1.600000023841858)*.30000001192092896));
const gp=f(f(f(fq*.8999999761581421)+gk)+0);
const gq=f(gm+0);
const gu=f(gn+0);
const gv=f(gp+13.699999809265137);
const gw=f(gm+0);
const gx=f(gn+47.20000076293945);
const gy=f(gp+0);
const gz=f(gm+31.399999618530273);
const ha=f(gn+0);
const hb=f(gp+0);
const hc=f(fn+f(f(f(f(noise(f(gq+0),f(gu+.10000000149011612),f(gv+0))-noise(f(gq-0),f(gu-.10000000149011612),f(gv-0)))-f(noise(f(gw+0),f(gx+0),f(gy+.10000000149011612))-noise(f(gw-0),f(gx-0),f(gy-.10000000149011612))))/.20000000298023224)*ge));
const hd=f(fq+f(f(f(f(noise(f(gw+.10000000149011612),f(gx+0),f(gy+0))-noise(f(gw-.10000000149011612),f(gx-0),f(gy-0)))-f(noise(f(gz+0),f(ha+.10000000149011612),f(hb+0))-noise(f(gz-0),f(ha-.10000000149011612),f(hb-0))))/.20000000298023224)*ge));
const he=most(f(fp+f(f(f(f(noise(f(gz+0),f(ha+0),f(hb+.10000000149011612))-noise(f(gz-0),f(ha-0),f(hb-.10000000149011612)))-f(noise(f(gq+.10000000149011612),f(gu+0),f(gv+0))-noise(f(gq-.10000000149011612),f(gu-0),f(gv-0))))/.20000000298023224)*ge)),.029999999329447746);
const hf=f(f(gg*hd-gh*he)+f(hc*gj));
const hg=f(f(gh*hc-gf*hd)+f(he*gj));
const hh=f(f(gf*he-gg*hc)+f(hd*gj));
const hj=f(C[8]*C[19]);
const hk=f(f(ga-fn)*125);
const hm=f(f(gb-fp)*125);
const hn=f(f(gc-fq)*125);
const hp=f(f(gg*hn-gh*hm)+f(hk*gj));
const hq=f(f(gh*hk-gf*hn)+f(hm*gj));
const hu=f(f(gf*hm-gg*hk)+f(hn*gj));
const hv=f(C[1]+f(f(hc+f(f(gg*hh-gh*hg)*2))*hj));
const hw=f(C[2]+f(f(he+f(f(gh*hf-gf*hh)*2))*hj));
const hx=f(C[3]+f(f(hd+f(f(gf*hg-gg*hf)*2))*hj));
const hy=f(f(hk+f(f(gg*hu-gh*hq)*2))*hj);
const hz=f(f(hm+f(f(gh*hp-gf*hu)*2))*hj);
const ja=f(f(hn+f(f(gf*hq-gg*hp)*2))*hj);
const jb=f(S[o+8]+f(S[o+9]*dv));
S[o+0]=hv;
S[o+1]=hw;
S[o+2]=hx;
S[o+4]=hy;
S[o+5]=hz;
S[o+6]=ja;
S[o+3]=dw;
S[o+8]=jb;
return true;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,cp=0,db=false,fw=0,fx=0,fy=0;
{
const ah=asInt(S[o+10]);
const aj=ah+1374496523|0;
const ak=aj+-1640531527|0;
const am=imul(ak^ak>>>16,2146121005);
const an=imul(am^am>>>15,-2073254261);
const ap=f(f((an^an>>>16)>>>8>>>0)/16777216);
{
const aq=ah+0|0;
const au=aq+-1640531527|0;
const av=aq+-626627285|0;
const aw=imul(au^au>>>16,2146121005);
const ax=imul(av^av>>>16,2146121005);
const ay=imul(aw^aw>>>15,-2073254261);
const az=imul(ax^ax>>>15,-2073254261);
const ba=f(f((ay^ay>>>16)>>>8>>>0)/16777216);
const bb=f(f((az^az>>>16)>>>8>>>0)/16777216);
{
if(bb<.3499999940395355){
d=f(.8399999737739563*(1-ba)+1.4900000095367432*ba);
ab=1;
}else{
{
if(bb<.5){
v=f(1.659999966621399+f(f(f(2*ba)-1)*.15000000596046448));
ac=.699999988079071;
}else{
const bc=aq+1013904242|0;
const bd=imul(bc^bc>>>16,2146121005);
const be=imul(bd^bd>>>15,-2073254261);
const bf=f(6.2831854820251465*f(f((be^be>>>16)>>>8>>>0)/16777216));
const bg=f(cos(bf));
const bh=f(sin(bf));
const bj=ap<.5?-1:1;
{
if(bb<.699999988079071){
const bk=f(f(bj*.24500000476837158)-f(bj*.4000000059604645));
const bm=f(1.4299999475479126-.7799999713897705);
const bn=f(0-.019999999552965164);
const bp=sqrt(bk*bk+bm*bm+bn*bn);
const bq=f(bk/bp);
const bu=f(bm/bp);
const bv=f(bn/bp);
const bw=f(bu*1-bv*0);
const bx=f(bv*0-bq*1);
const bz=f(bq*0-bu*0);
const ca=sqrt(bw*bw+bx*bx+bz*bz);
w=f(f(.7799999713897705*(1-ba)+1.4299999475479126*ba)+f(f(f(f(bx/ca)*bg)+f(f(f(bz/ca)*bq-f(bw/ca)*bv)*bh))*f(.07999999821186066*(1-ba)+.10000000149011612*ba)));
ad=.6200000047683716;
}else{
const cb=f(f(bj*.10000000149011612)-f(bj*.16500000655651093));
const cc=f(.8799999952316284-.029999999329447746);
const cd=f(0-.019999999552965164);
const ce=sqrt(cb*cb+cc*cc+cd*cd);
const cf=f(cb/ce);
const cg=f(cc/ce);
const ch=f(cd/ce);
const cj=f(cg*1-ch*0);
const ck=f(ch*0-cf*1);
const cm=f(cf*0-cg*0);
const cn=sqrt(cj*cj+ck*ck+cm*cm);
w=f(f(.029999999329447746*(1-ba)+.8799999952316284*ba)+f(f(f(f(ck/cn)*bg)+f(f(f(cm/cn)*cf-f(cj/cn)*ch)*bh))*f(.08500000089406967*(1-ba)+.12999999523162842*ba)));
ad=.7400000095367432;
}
}
v=w;
ac=ad;
}
}
d=v;
ab=ac;
}
}
cp=unit(f(d/1.7999999523162842));
}
const cq=aj+2027808484|0;
const cu=imul(cq^cq>>>16,2146121005);
const cv=imul(cu^cu>>>15,-2073254261);
const cw=f(f((cv^cv>>>16)>>>8>>>0)/16777216);
const cx=f(f(f(C[23]-1)*32)+.10000000149011612)|0;
const cy=(cx&4)!==0;
const cz=cy?f(2+f(8*cw)):0;
const da=f(S[o+3]-cz);
db=true&&da>=0;
const dc=L[0];
const dd=L[1];
const de=L[2];
const df=L[7];
{
if(dd>f(dc*1.0010000467300415)){
l6:{
const dg=S[o+4];
const dh=S[o+5];
const dj=S[o+6];
const dk=most(f(sqrt(dg*dg+dh*dh+dj*dj)),.00009999999747378752);
const dm=f(dh/dk);
const dn=f(1-f(dm*dm));
const dp=f(cos(df));
const dq=f(dm*.9900000095367432);
const du=f(dp*dp);
const dv=f(sin(df));
const dw=f(f(f(.019321000203490257*dv)*dv)+du);
const dx=f(f(f(dp*dq)+f(sqrt(most(f(f(f(du*dq)*dq)-f(dw*f(f(dq*dq)-f(f(dn*.13899999856948853)*.13899999856948853)))),0))))/dw);
{
if(dn<.019999999552965164||dx<.00009999999747378752){
m=df;
af=unit(dx);
break l6;
}
}
const dy=f(dg/dk);
const dz=f(dj/dk);
const ea=f(-dv*dx);
const eb=f(dp*dx);
const ec=f(S[o+0]-C[1]);
const ed=f(S[o+1]-C[2]);
const ee=f(S[o+2]-C[3]);
const ef=f(f(eb-dq)/.13899999856948853);
const eg=f(f(f(ea*dy)+f(ef*dz))/dn);
const eh=f(f(f(ea*dz)-f(ef*dy))/dn);
const ej=f(ec*-eh+ee*eg);
const ek=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ec*ec+ed*ed+ee*ee))))+f(ej*.9900000095367432))-f(ed*.13899999856948853)),1);
const em=f(f(ef*.9900000095367432)-f(dm*.13899999856948853));
const en=f(ea-f(f(f(ec*eg+ee*eh)/ek)*em));
const ep=f(eb-f(f(f(f(ej*.13899999856948853)+f(ed*.9900000095367432))/ek)*em));
m=f(atan2(-en,ep));
af=least(f(sqrt(en*en+ep*ep)),1);
}
k=m;
aa=de;
ae=f(dc+f(f(dd-dc)*af));
ag=dc;
}else{
k=df;
aa=de;
ae=dd;
ag=dc;
}
}
const eq=C[15];
const eu=C[16];
const ev=C[17];
const ew=(cx&8)!==0;
const ex=L[4];
const ey=L[5];
const ez=L[6];
{
if(ew||(cx&16)!==0){
const fa=eq>.019999999552965164?eq:.019999999552965164;
const fb=eu>.019999999552965164?eu:.019999999552965164;
const fc=ev>.019999999552965164?ev:.019999999552965164;
const fd=ew?.20000000298023224:.5;
p=f(ez*f(f(1*(1-fd)+fc*fd)/fc));
q=f(ey*f(f(1*(1-fd)+fb*fd)/fb));
u=f(ex*f(f(1*(1-fd)+fa*fd)/fa));
}else{
p=ez;
q=ey;
u=ex;
}
}
{
if((cx&2)!==0){
const fe=eq>.0020000000949949026?eq:.0020000000949949026;
const ff=eu>.0020000000949949026?eu:.0020000000949949026;
const fg=ev>.0020000000949949026?ev:.0020000000949949026;
h=f(p*f(f(pow(f(fg/.027000000700354576),.6000000238418579))/fg));
g=f(q*f(f(pow(f(ff/.19499999284744263),.6000000238418579))/ff));
e=f(u*f(f(pow(f(fe/1),.6000000238418579))/fe));
}else{
h=p;
g=q;
e=u;
}
}
const fh=L[3];
{
if(cy){
n=f(fh*f(unit(f(f(da*22)+.3499999940395355))*unit(f(f(1-unit(f(da/most(f(S[o+7]-cz),.0010000000474974513))))*2.5999999046325684))));
}else{
n=fh;
}
}
const fj=aj+1013904242|0;
const fk=imul(fj^fj>>>16,2146121005);
const fm=imul(fk^fk>>>15,-2073254261);
const fn=f(f((fm^fm>>>16)>>>8>>>0)/16777216);
const fp=f(.75+f(.25*f(sin(f(f(da*f(9+f(13*ap)))+f(6.2831854820251465*cw))))));
const fq=most(f(da-f(f(C[28]*(1-cp)+C[27]*cp)+f(.10000000149011612*cw))),0);
const fu=unit(f(fq*1.2000000476837158));
const fv=f(1*(1-f(f(fu*fu)*f(3-f(2*fu))))+.550000011920929*f(f(fu*fu)*f(3-f(2*fu))));
fw=f(f(e*fp)*fv);
fx=f(f(g*fp)*fv);
fy=f(f(h*fp)*fv);
const fz=f(.550000011920929+f(f(.8999999761581421*fn)*fn));
const ga=f(ag*fz);
const gb=f(ae*fz);
const gc=f(aa*fz);
{
if(C[26]<0){
const gd=unit(f(fq*3.4000000953674316));
const ge=f(ab*f(1+f(.5*fq)));
j=f(n*f(1-f(f(gd*gd)*f(3-f(2*gd)))));
c=f(gc*ge);
b=f(gb*ge);
a=f(ga*ge);
}else{
j=n;
c=gc;
b=gb;
a=ga;
}
}
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=fw;
L[5]=fx;
L[6]=fy;
L[3]=j;
L[7]=k;
return db;
}
function spawn2(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,h=0,j=0,k=0,p=0,u=0,af=0,ag=0,cn=0,cw=0;
l0:{
const m=S[o+7];
const n=R[i];
p=imul(n,747796405)+-1403630843|0;
const q=imul((n>>>(((n>>>28)+4|0)&31)|0)^n,277803737);
u=f(f((q>>>22^q)>>>0)*2.3283064365386963e-10);
const v=C[15];
const w=C[16];
const aa=C[17];
const ab=f(f(f(C[23]-2)*32)+.10000000149011612)|0;
const ac=v>w&&w>aa&&v>f(2.5*aa);
{
if((ab&2)!==0&&!ac||(ab&1)!==0&&ac){
g=false;
e=m;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const ad=C[25];
const ae=C[26];
{
af=least(f(2*ae),.07000000029802322);
ag=f(f(ad+ae)+af);
}
const ah=asInt(u);
const aj=ah+1374496523|0;
{
const ak=ah+0|0;
const am=ak+-1640531527|0;
const an=ak+-626627285|0;
const ap=imul(am^am>>>16,2146121005);
const aq=imul(an^an>>>16,2146121005);
const au=imul(ap^ap>>>15,-2073254261);
const av=imul(aq^aq>>>15,-2073254261);
const aw=f(f((au^au>>>16)>>>8>>>0)/16777216);
const ax=f(f((av^av>>>16)>>>8>>>0)/16777216);
{
if(ax<.3499999940395355){
h=f(.8399999737739563*(1-aw)+1.4900000095367432*aw);
}else{
{
if(ax<.5){
j=f(1.659999966621399+f(f(f(2*aw)-1)*.15000000596046448));
}else{
const ay=ak+1013904242|0;
const az=imul(ay^ay>>>16,2146121005);
const ba=imul(az^az>>>15,-2073254261);
const bb=aj+-1640531527|0;
const bc=imul(bb^bb>>>16,2146121005);
const bd=imul(bc^bc>>>15,-2073254261);
const be=f(6.2831854820251465*f(f((ba^ba>>>16)>>>8>>>0)/16777216));
const bf=f(cos(be));
const bg=f(sin(be));
const bh=f(f((bd^bd>>>16)>>>8>>>0)/16777216)<.5?-1:1;
{
if(ax<.699999988079071){
const bj=f(f(bh*.24500000476837158)-f(bh*.4000000059604645));
const bk=f(1.4299999475479126-.7799999713897705);
const bm=f(0-.019999999552965164);
const bn=sqrt(bj*bj+bk*bk+bm*bm);
const bp=f(bj/bn);
const bq=f(bk/bn);
const bu=f(bm/bn);
const bv=f(bq*1-bu*0);
const bw=f(bu*0-bp*1);
const bx=f(bp*0-bq*0);
const bz=sqrt(bv*bv+bw*bw+bx*bx);
k=f(f(.7799999713897705*(1-aw)+1.4299999475479126*aw)+f(f(f(f(bw/bz)*bf)+f(f(f(bx/bz)*bp-f(bv/bz)*bu)*bg))*f(.07999999821186066*(1-aw)+.10000000149011612*aw)));
}else{
const ca=f(f(bh*.10000000149011612)-f(bh*.16500000655651093));
const cb=f(.8799999952316284-.029999999329447746);
const cc=f(0-.019999999552965164);
const cd=sqrt(ca*ca+cb*cb+cc*cc);
const ce=f(ca/cd);
const cf=f(cb/cd);
const cg=f(cc/cd);
const ch=f(cf*1-cg*0);
const cj=f(cg*0-ce*1);
const ck=f(ce*0-cf*0);
const cm=sqrt(ch*ch+cj*cj+ck*ck);
k=f(f(.029999999329447746*(1-aw)+.8799999952316284*aw)+f(f(f(f(cj/cm)*bf)+f(f(f(ck/cm)*ce-f(ch/cm)*cg)*bg))*f(.08500000089406967*(1-aw)+.12999999523162842*aw)));
}
}
j=k;
}
}
h=j;
}
}
cn=unit(f(h/1.7999999523162842));
}
const cp=aj+2027808484|0;
const cq=imul(cp^cp>>>16,2146121005);
const cu=imul(cq^cq>>>15,-2073254261);
const cv=f(f((cu^cu>>>16)>>>8>>>0)/16777216);
{
cw=f(f(ad+f(ae*cn))+f(af*cv));
}
const cx=(ab&4)!==0?f(2+f(8*cv)):0;
g=true;
e=f(most(f(m-ag),.10000000149011612)+cx);
d=f(cx-cw);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=u;
R[i]=p;
return g;
}
function update2(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,dq=0,ep=0,eq=0,ex=0;
const af=asInt(S[o+10]);
const ag=af+1374496523|0;
const ah=ag+-1640531527|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=f(f((ak^ak>>>16)>>>8>>>0)/16777216);
{
const an=af+0|0;
const ap=an+-1640531527|0;
const aq=an+1013904242|0;
const au=an+-626627285|0;
const av=imul(ap^ap>>>16,2146121005);
const aw=imul(aq^aq>>>16,2146121005);
const ax=imul(au^au>>>16,2146121005);
const ay=imul(av^av>>>15,-2073254261);
const az=imul(aw^aw>>>15,-2073254261);
const ba=imul(ax^ax>>>15,-2073254261);
const bb=f(f((ay^ay>>>16)>>>8>>>0)/16777216);
const bc=f(f((ba^ba>>>16)>>>8>>>0)/16777216);
const bd=f(6.2831854820251465*f(f((az^az>>>16)>>>8>>>0)/16777216));
const be=f(cos(bd));
const bf=f(sin(bd));
{
if(bc<.3499999940395355){
const bg=unit(f(bb*1.399999976158142));
h=f(be*f(.16500000655651093*(1-f(f(bg*bg)*f(3-f(2*bg))))+.22499999403953552*f(f(bg*bg)*f(3-f(2*bg)))));
g=be;
e=f(bf*.1899999976158142);
d=bf;
c=f(.8399999737739563*(1-bb)+1.4900000095367432*bb);
b=0;
a=1;
}else{
{
if(bc<.5){
const bh=f(f(2*bb)-1);
const bj=f(sqrt(f(1-f(bh*bh))));
const bk=f(bj*be);
const bm=f(bj*bf);
j=f(0+f(bk*.11999999731779099));
m=bk;
p=f(0+f(bm*.17000000178813934));
u=bm;
w=f(1.659999966621399+f(bh*.15000000596046448));
ab=bh;
ad=.699999988079071;
}else{
const bn=am<.5?-1:1;
{
if(bc<.699999988079071){
const bp=f(bn*.4000000059604645);
const bq=f(bn*.24500000476837158);
const bu=f(bq-bp);
const bv=f(1.4299999475479126-.7799999713897705);
const bw=f(0-.019999999552965164);
const bx=sqrt(bu*bu+bv*bv+bw*bw);
const bz=f(bu/bx);
const ca=f(bv/bx);
const cb=f(bw/bx);
const cc=f(ca*1-cb*0);
const cd=f(cb*0-bz*1);
const ce=f(bz*0-ca*0);
const cf=sqrt(cc*cc+cd*cd+ce*ce);
const cg=f(cc/cf);
const ch=f(cd/cf);
const cj=f(ce/cf);
const ck=f(f(cg*be)+f(f(ch*cb-cj*ca)*bf));
const cm=f(f(ch*be)+f(f(cj*bz-cg*cb)*bf));
const cn=f(f(cj*be)+f(f(cg*ca-ch*bz)*bf));
const cp=f(.07999999821186066*(1-bb)+.10000000149011612*bb);
k=f(f(bp*(1-bb)+bq*bb)+f(ck*cp));
n=ck;
q=f(f(.019999999552965164*(1-bb)+0*bb)+f(cn*cp));
v=cn;
aa=f(f(.7799999713897705*(1-bb)+1.4299999475479126*bb)+f(cm*cp));
ac=cm;
ae=.6200000047683716;
}else{
const cq=f(bn*.16500000655651093);
const cu=f(bn*.10000000149011612);
const cv=f(cu-cq);
const cw=f(.8799999952316284-.029999999329447746);
const cx=f(0-.019999999552965164);
const cy=sqrt(cv*cv+cw*cw+cx*cx);
const cz=f(cv/cy);
const da=f(cw/cy);
const db=f(cx/cy);
const dc=f(da*1-db*0);
const dd=f(db*0-cz*1);
const de=f(cz*0-da*0);
const df=sqrt(dc*dc+dd*dd+de*de);
const dg=f(dc/df);
const dh=f(dd/df);
const dj=f(de/df);
const dk=f(f(dg*be)+f(f(dh*db-dj*da)*bf));
const dm=f(f(dh*be)+f(f(dj*cz-dg*db)*bf));
const dn=f(f(dj*be)+f(f(dg*da-dh*cz)*bf));
const dp=f(.08500000089406967*(1-bb)+.12999999523162842*bb);
k=f(f(cq*(1-bb)+cu*bb)+f(dk*dp));
n=dk;
q=f(f(.019999999552965164*(1-bb)+0*bb)+f(dn*dp));
v=dn;
aa=f(f(.029999999329447746*(1-bb)+.8799999952316284*bb)+f(dm*dp));
ac=dm;
ae=.7400000095367432;
}
}
j=k;
m=n;
p=q;
u=v;
w=aa;
ab=ac;
ad=ae;
}
}
h=j;
g=m;
e=p;
d=u;
c=w;
b=ab;
a=ad;
}
}
dq=unit(f(c/1.7999999523162842));
}
const du=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const dv=f(S[o+3]+du);
{
const dw=C[27];
const dx=ag+-626627285|0;
const dy=ag+2027808484|0;
const dz=imul(dx^dx>>>16,2146121005);
const ea=imul(dy^dy>>>16,2146121005);
const eb=imul(dz^dz>>>15,-2073254261);
const ec=imul(ea^ea>>>15,-2073254261);
const ed=((f(f(f(C[23]-2)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*f(f((ec^ec>>>16)>>>8>>>0)/16777216))):0;
const ee=f(dv-ed);
const ef=most(f(S[o+7]-ed),.0010000000474974513);
const eg=most(f(ee+0),0);
const eh=f(f(f(C[28]*f(.6000000238418579+f(.800000011920929*am)))*f(f(1-f(exp(f(-3*eg))))/3))-f(C[29]*a));
const ej=unit(f(eg/ef));
const ek=unit(f(ej*1.399999976158142));
const em=unit(f(f(dq-.6200000047683716)*4));
const en=f(f(f(.75*unit(f(f(dw-.2199999988079071)*5.5)))*f(f(ek*ek)*f(3-f(2*ek))))*f(f(em*em)*f(3-f(2*em))));
ep=f(f(h+f(g*eh))*f(1-f(1*en)));
eq=f(f(e+f(d*eh))*f(1-f(1*en)));
const eu=unit(f(ej*1.5));
const ev=unit(f(ee*9));
const ew=unit(f(f(unit(f(ee/ef))*2)-1));
ex=f(f(c+f(b*eh))+f(f(f(dw*eg)*f(f(eu*eu)*f(3-f(2*eu))))+f(f(f(C[30]*C[24])*a)*f(f(f(.699999988079071+f(.6000000238418579*f(f((eb^eb>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(ev*ev)*f(3-f(2*ev))))+1*f(f(ev*ev)*f(3-f(2*ev)))))*f(1*(1-f(f(ew*ew)*f(3-f(2*ew))))+.550000011920929*f(f(ew*ew)*f(3-f(2*ew))))))));
}
const ey=C[4];
const ez=C[5];
const fa=C[6];
const fb=C[7];
const fc=f(ep+0);
const fd=f(ex+0);
const fe=f(eq+0);
const ff=f(f(ez*fe-fa*fd)+f(fc*fb));
const fg=f(f(fa*fc-ey*fe)+f(fd*fb));
const fh=f(f(ey*fd-ez*fc)+f(fe*fb));
const fj=f(C[8]*C[19]);
const fk=f(f(ez*0-fa*0)+0);
const fm=f(f(fa*0-ey*0)+0);
const fn=f(f(ey*0-ez*0)+0);
const fp=f(C[1]+f(f(fc+f(f(ez*fh-fa*fg)*2))*fj));
const fq=f(C[2]+f(f(fd+f(f(fa*ff-ey*fh)*2))*fj));
const fu=f(C[3]+f(f(fe+f(f(ey*fg-ez*ff)*2))*fj));
const fv=f(f(0+f(f(ez*fn-fa*fm)*2))*fj);
const fw=f(f(0+f(f(fa*fk-ey*fn)*2))*fj);
const fx=f(f(0+f(f(ey*fm-ez*fk)*2))*fj);
const fy=f(S[o+8]+f(S[o+9]*du));
S[o+0]=fp;
S[o+1]=fq;
S[o+2]=fu;
S[o+4]=fv;
S[o+5]=fw;
S[o+6]=fx;
S[o+3]=dv;
S[o+8]=fy;
return true;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aq=false,dn=0,dp=0,dq=0,dw=0,dx=0,dy=0;
{
const aa=asInt(S[o+10]);
{
const ab=(aa+0|0)+-626627285|0;
const ac=imul(ab^ab>>>16,2146121005);
const ad=imul(ac^ac>>>15,-2073254261);
const ae=f(f((ad^ad>>>16)>>>8>>>0)/16777216);
{
if(ae<.3499999940395355){
a=1;
}else{
{
if(ae<.5){
v=.699999988079071;
}else{
{
if(ae<.699999988079071){
w=.6200000047683716;
}else{
w=.7400000095367432;
}
}
v=w;
}
}
a=v;
}
}
}
const af=aa+1374496523|0;
const ag=af+2027808484|0;
const ah=imul(ag^ag>>>16,2146121005);
const aj=imul(ah^ah>>>15,-2073254261);
const ak=f(f(f(C[23]-2)*32)+.10000000149011612)|0;
const am=(ak&4)!==0;
const an=am?f(2+f(8*f(f((aj^aj>>>16)>>>8>>>0)/16777216))):0;
const ap=f(S[o+3]-an);
aq=true&&ap>=0;
const au=L[0];
const av=L[1];
const aw=L[2];
const ax=L[7];
{
if(av>f(au*1.0010000467300415)){
l6:{
const ay=S[o+4];
const az=S[o+5];
const ba=S[o+6];
const bb=most(f(sqrt(ay*ay+az*az+ba*ba)),.00009999999747378752);
const bc=f(az/bb);
const bd=f(1-f(bc*bc));
const be=f(cos(ax));
const bf=f(bc*.9900000095367432);
const bg=f(be*be);
const bh=f(sin(ax));
const bj=f(f(f(.019321000203490257*bh)*bh)+bg);
const bk=f(f(f(be*bf)+f(sqrt(most(f(f(f(bg*bf)*bf)-f(bj*f(f(bf*bf)-f(f(bd*.13899999856948853)*.13899999856948853)))),0))))/bj);
{
if(bd<.019999999552965164||bk<.00009999999747378752){
m=ax;
u=unit(bk);
break l6;
}
}
const bm=f(ay/bb);
const bn=f(ba/bb);
const bp=f(-bh*bk);
const bq=f(be*bk);
const bu=f(S[o+0]-C[1]);
const bv=f(S[o+1]-C[2]);
const bw=f(S[o+2]-C[3]);
const bx=f(f(bq-bf)/.13899999856948853);
const bz=f(f(f(bp*bm)+f(bx*bn))/bd);
const ca=f(f(f(bp*bn)-f(bx*bm))/bd);
const cb=f(bu*-ca+bw*bz);
const cc=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bu*bu+bv*bv+bw*bw))))+f(cb*.9900000095367432))-f(bv*.13899999856948853)),1);
const cd=f(f(bx*.9900000095367432)-f(bc*.13899999856948853));
const ce=f(bp-f(f(f(bu*bz+bw*ca)/cc)*cd));
const cf=f(bq-f(f(f(f(cb*.13899999856948853)+f(bv*.9900000095367432))/cc)*cd));
m=f(atan2(-ce,cf));
u=least(f(sqrt(ce*ce+cf*cf)),1);
}
k=m;
d=aw;
c=f(au+f(f(av-au)*u));
b=au;
}else{
k=ax;
d=aw;
c=av;
b=au;
}
}
const cg=C[15];
const ch=C[16];
const cj=C[17];
const ck=(ak&8)!==0;
const cm=L[4];
const cn=L[5];
const cp=L[6];
{
if(ck||(ak&16)!==0){
const cq=cg>.019999999552965164?cg:.019999999552965164;
const cu=ch>.019999999552965164?ch:.019999999552965164;
const cv=cj>.019999999552965164?cj:.019999999552965164;
const cw=ck?.20000000298023224:.5;
n=f(cp*f(f(1*(1-cw)+cv*cw)/cv));
p=f(cn*f(f(1*(1-cw)+cu*cw)/cu));
q=f(cm*f(f(1*(1-cw)+cq*cw)/cq));
}else{
n=cp;
p=cn;
q=cm;
}
}
{
if((ak&2)!==0){
const cx=cg>.0020000000949949026?cg:.0020000000949949026;
const cy=ch>.0020000000949949026?ch:.0020000000949949026;
const cz=cj>.0020000000949949026?cj:.0020000000949949026;
h=f(n*f(f(pow(f(cz/.027000000700354576),.6000000238418579))/cz));
g=f(p*f(f(pow(f(cy/.19499999284744263),.6000000238418579))/cy));
e=f(q*f(f(pow(f(cx/1),.6000000238418579))/cx));
}else{
h=n;
g=p;
e=q;
}
}
const da=unit(f(ap/most(f(S[o+7]-an),.0010000000474974513)));
const db=L[3];
{
if(am){
j=f(db*f(unit(f(f(ap*22)+.3499999940395355))*unit(f(f(1-da)*2.5999999046325684))));
}else{
j=db;
}
}
const dc=af+1013904242|0;
const dd=af+-626627285|0;
const de=imul(dc^dc>>>16,2146121005);
const df=imul(dd^dd>>>16,2146121005);
const dg=imul(de^de>>>15,-2073254261);
const dh=imul(df^df>>>15,-2073254261);
const dj=unit(f(ap*9));
const dk=unit(f(f(da*2)-1));
const dm=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((dh^dh>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(dj*dj)*f(3-f(2*dj))))+1*f(f(dj*dj)*f(3-f(2*dj)))))*f(1*(1-f(f(dk*dk)*f(3-f(2*dk))))+.550000011920929*f(f(dk*dk)*f(3-f(2*dk)))))*(true?a:1));
dn=f(b*dm);
dp=f(c*dm);
dq=f(d*dm);
const du=unit(f(f(da*1.25)-.20000000298023224));
const dv=f(f(.44999998807907104*(1-f(f((dg^dg>>>16)>>>8>>>0)/16777216))+1.350000023841858*f(f((dg^dg>>>16)>>>8>>>0)/16777216))*f(1.149999976158142*(1-f(f(du*du)*f(3-f(2*du))))+.4000000059604645*f(f(du*du)*f(3-f(2*du)))));
dw=f(e*dv);
dx=f(g*dv);
dy=f(h*dv);
}
L[0]=dn;
L[1]=dp;
L[2]=dq;
L[4]=dw;
L[5]=dx;
L[6]=dy;
L[3]=j;
L[7]=k;
return aq;
}
function spawn3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,af=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
{
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=f(f((ac^ac>>>16)>>>8>>>0)/16777216);
const ae=C[29];
{
af=f(C[28]*(1-ad)+ae*ad);
}
const ag=(v&4)!==0?f(2+f(8*ad)):0;
g=true;
e=f(most(f(h-ae),.10000000149011612)+ag);
d=f(ag-af);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,en=0,ep=0,eq=0,eu=0,ev=0,ey=0,ez=0,fa=0,fd=0,fe=0,ff=0,fg=0;
const ac=asInt(S[o+10]);
const ad=ac+1374496523|0;
const ae=ad+-1640531527|0;
const af=imul(ae^ae>>>16,2146121005);
const ag=imul(af^af>>>15,-2073254261);
const ah=f(f((ag^ag>>>16)>>>8>>>0)/16777216);
{
const aj=ac+0|0;
const ak=aj+-1640531527|0;
const am=aj+1013904242|0;
const an=aj+-626627285|0;
const ap=imul(ak^ak>>>16,2146121005);
const aq=imul(am^am>>>16,2146121005);
const au=imul(an^an>>>16,2146121005);
const av=imul(ap^ap>>>15,-2073254261);
const aw=imul(aq^aq>>>15,-2073254261);
const ax=imul(au^au>>>15,-2073254261);
const ay=f(f((av^av>>>16)>>>8>>>0)/16777216);
const az=f(f((ax^ax>>>16)>>>8>>>0)/16777216);
const ba=f(6.2831854820251465*f(f((aw^aw>>>16)>>>8>>>0)/16777216));
const bb=f(cos(ba));
const bc=f(sin(ba));
{
if(az<.3499999940395355){
const bd=unit(f(ay*1.399999976158142));
g=f(bb*f(.16500000655651093*(1-f(f(bd*bd)*f(3-f(2*bd))))+.22499999403953552*f(f(bd*bd)*f(3-f(2*bd)))));
e=bb;
d=f(.8399999737739563*(1-ay)+1.4900000095367432*ay);
c=0;
b=f(bc*.1899999976158142);
a=bc;
}else{
{
if(az<.5){
const be=f(f(2*ay)-1);
const bf=f(sqrt(f(1-f(be*be))));
const bg=f(bf*bb);
const bh=f(bf*bc);
h=f(0+f(bg*.11999999731779099));
k=bg;
n=f(1.659999966621399+f(be*.15000000596046448));
q=be;
v=f(0+f(bh*.17000000178813934));
aa=bh;
}else{
const bj=ah<.5?-1:1;
{
if(az<.699999988079071){
const bk=f(bj*.4000000059604645);
const bm=f(bj*.24500000476837158);
const bn=f(bm-bk);
const bp=f(1.4299999475479126-.7799999713897705);
const bq=f(0-.019999999552965164);
const bu=sqrt(bn*bn+bp*bp+bq*bq);
const bv=f(bn/bu);
const bw=f(bp/bu);
const bx=f(bq/bu);
const bz=f(bw*1-bx*0);
const ca=f(bx*0-bv*1);
const cb=f(bv*0-bw*0);
const cc=sqrt(bz*bz+ca*ca+cb*cb);
const cd=f(bz/cc);
const ce=f(ca/cc);
const cf=f(cb/cc);
const cg=f(f(cd*bb)+f(f(ce*bx-cf*bw)*bc));
const ch=f(f(ce*bb)+f(f(cf*bv-cd*bx)*bc));
const cj=f(f(cf*bb)+f(f(cd*bw-ce*bv)*bc));
const ck=f(.07999999821186066*(1-ay)+.10000000149011612*ay);
j=f(f(bk*(1-ay)+bm*ay)+f(cg*ck));
m=cg;
p=f(f(.7799999713897705*(1-ay)+1.4299999475479126*ay)+f(ch*ck));
u=ch;
w=f(f(.019999999552965164*(1-ay)+0*ay)+f(cj*ck));
ab=cj;
}else{
const cm=f(bj*.16500000655651093);
const cn=f(bj*.10000000149011612);
const cp=f(cn-cm);
const cq=f(.8799999952316284-.029999999329447746);
const cu=f(0-.019999999552965164);
const cv=sqrt(cp*cp+cq*cq+cu*cu);
const cw=f(cp/cv);
const cx=f(cq/cv);
const cy=f(cu/cv);
const cz=f(cx*1-cy*0);
const da=f(cy*0-cw*1);
const db=f(cw*0-cx*0);
const dc=sqrt(cz*cz+da*da+db*db);
const dd=f(cz/dc);
const de=f(da/dc);
const df=f(db/dc);
const dg=f(f(dd*bb)+f(f(de*cy-df*cx)*bc));
const dh=f(f(de*bb)+f(f(df*cw-dd*cy)*bc));
const dj=f(f(df*bb)+f(f(dd*cx-de*cw)*bc));
const dk=f(.08500000089406967*(1-ay)+.12999999523162842*ay);
j=f(f(cm*(1-ay)+cn*ay)+f(dg*dk));
m=dg;
p=f(f(.029999999329447746*(1-ay)+.8799999952316284*ay)+f(dh*dk));
u=dh;
w=f(f(.019999999552965164*(1-ay)+0*ay)+f(dj*dk));
ab=dj;
}
}
h=j;
k=m;
n=p;
q=u;
v=w;
aa=ab;
}
}
g=h;
e=k;
d=n;
c=q;
b=v;
a=aa;
}
}
}
const dm=C[26];
const dn=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const dp=f(S[o+3]+dn);
const dq=ad+2027808484|0;
const du=imul(dq^dq>>>16,2146121005);
const dv=imul(du^du>>>15,-2073254261);
const dw=f(f((dv^dv>>>16)>>>8>>>0)/16777216);
const dx=((f(f(f(C[23]-3)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*dw)):0;
const dy=f(dp-dx);
{
const dz=C[24];
const ea=ad+1013904242|0;
const eb=ad+-626627285|0;
const ec=imul(ea^ea>>>16,2146121005);
const ed=imul(eb^eb>>>16,2146121005);
const ee=imul(ec^ec>>>15,-2073254261);
const ef=imul(ed^ed>>>15,-2073254261);
const eg=f(f((ef^ef>>>16)>>>8>>>0)/16777216);
const eh=f(f(2*f(f((ee^ee>>>16)>>>8>>>0)/16777216))-1);
const ej=f(sqrt(f(1-f(eh*eh))));
const ek=f(6.2831854820251465*eg);
const em=f(f(.3499999940395355+f(f(.8999999761581421*ah)*ah))+f(.20000000298023224*eg));
en=f(f(f(f(f(e*.699999988079071)+f(f(ej*f(cos(ek)))*.6000000238418579))*dz)*em)+0);
ep=f(f(f(f(f(c*.699999988079071)+f(eh*.6000000238418579))*dz)*em)+f(C[25]*f(.5+f(.699999988079071*eg))));
eq=f(f(f(f(f(a*.699999988079071)+f(f(ej*f(sin(ek)))*.6000000238418579))*dz)*em)+0);
eu=C[27]>.05000000074505806?C[27]:.05000000074505806;
ev=-eu;
const ew=most(f(dy+0),0);
const ex=f(f(1-f(exp(f(ev*ew))))/eu);
ey=f(g+f(en*ex));
ez=f(b+f(eq*ex));
fa=f(f(d+f(ep*ex))-f(f(dm*f(ew-ex))/eu));
}
{
const fb=most(f(dy+.00800000037997961),0);
const fc=f(f(1-f(exp(f(ev*fb))))/eu);
fd=f(g+f(en*fc));
fe=f(b+f(eq*fc));
ff=f(f(d+f(ep*fc))-f(f(dm*f(fb-fc))/eu));
}
{
fg=f(C[30]*unit(f(dy/most(f(S[o+7]-dx),.0010000000474974513))));
}
const fh=C[4];
const fj=C[5];
const fk=C[6];
const fm=C[7];
const fn=f(5*dw);
const fp=f(f(f(ey*.8999999761581421)+fn)+0);
const fq=f(f(f(fa*.8999999761581421)+fn)+f(f((dy>0?dy:0)*1.600000023841858)*.30000001192092896));
const fu=f(f(f(ez*.8999999761581421)+fn)+0);
const fv=f(fp+0);
const fw=f(fq+0);
const fx=f(fu+13.699999809265137);
const fy=f(fp+0);
const fz=f(fq+47.20000076293945);
const ga=f(fu+0);
const gb=f(fp+31.399999618530273);
const gc=f(fq+0);
const gd=f(fu+0);
const ge=f(ey+f(f(f(f(noise(f(fv+0),f(fw+.10000000149011612),f(fx+0))-noise(f(fv-0),f(fw-.10000000149011612),f(fx-0)))-f(noise(f(fy+0),f(fz+0),f(ga+.10000000149011612))-noise(f(fy-0),f(fz-0),f(ga-.10000000149011612))))/.20000000298023224)*fg));
const gf=f(ez+f(f(f(f(noise(f(fy+.10000000149011612),f(fz+0),f(ga+0))-noise(f(fy-.10000000149011612),f(fz-0),f(ga-0)))-f(noise(f(gb+0),f(gc+.10000000149011612),f(gd+0))-noise(f(gb-0),f(gc-.10000000149011612),f(gd-0))))/.20000000298023224)*fg));
const gg=most(f(fa+f(f(f(f(noise(f(gb+0),f(gc+0),f(gd+.10000000149011612))-noise(f(gb-0),f(gc-0),f(gd-.10000000149011612)))-f(noise(f(fv+.10000000149011612),f(fw+0),f(fx+0))-noise(f(fv-.10000000149011612),f(fw-0),f(fx-0))))/.20000000298023224)*fg)),.029999999329447746);
const gh=f(f(fj*gf-fk*gg)+f(ge*fm));
const gj=f(f(fk*ge-fh*gf)+f(gg*fm));
const gk=f(f(fh*gg-fj*ge)+f(gf*fm));
const gm=f(C[8]*C[19]);
const gn=f(f(fd-ey)*125);
const gp=f(f(ff-fa)*125);
const gq=f(f(fe-ez)*125);
const gu=f(f(fj*gq-fk*gp)+f(gn*fm));
const gv=f(f(fk*gn-fh*gq)+f(gp*fm));
const gw=f(f(fh*gp-fj*gn)+f(gq*fm));
const gx=f(C[1]+f(f(ge+f(f(fj*gk-fk*gj)*2))*gm));
const gy=f(C[2]+f(f(gg+f(f(fk*gh-fh*gk)*2))*gm));
const gz=f(C[3]+f(f(gf+f(f(fh*gj-fj*gh)*2))*gm));
const ha=f(f(gn+f(f(fj*gw-fk*gv)*2))*gm);
const hb=f(f(gp+f(f(fk*gu-fh*gw)*2))*gm);
const hc=f(f(gq+f(f(fh*gv-fj*gu)*2))*gm);
const hd=f(S[o+8]+f(S[o+9]*dn));
S[o+0]=gx;
S[o+1]=gy;
S[o+2]=gz;
S[o+4]=ha;
S[o+5]=hb;
S[o+6]=hc;
S[o+3]=dp;
S[o+8]=hd;
return true;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ag=false,dc=0,dd=0,de=0,dg=0,dh=0,dj=0;
{
const u=asInt(S[o+10])+1374496523|0;
const v=u+2027808484|0;
const w=imul(v^v>>>16,2146121005);
const aa=imul(w^w>>>15,-2073254261);
const ab=f(f((aa^aa>>>16)>>>8>>>0)/16777216);
const ac=f(f(f(C[23]-3)*32)+.10000000149011612)|0;
const ad=(ac&4)!==0;
const ae=ad?f(2+f(8*ab)):0;
const af=f(S[o+3]-ae);
ag=true&&af>=0;
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[7];
{
if(aj>f(ah*1.0010000467300415)){
l2:{
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=most(f(sqrt(an*an+ap*ap+aq*aq)),.00009999999747378752);
const av=f(ap/au);
const aw=f(1-f(av*av));
const ax=f(cos(am));
const ay=f(av*.9900000095367432);
const az=f(ax*ax);
const ba=f(sin(am));
const bb=f(f(f(.019321000203490257*ba)*ba)+az);
const bc=f(f(f(ax*ay)+f(sqrt(most(f(f(f(az*ay)*ay)-f(bb*f(f(ay*ay)-f(f(aw*.13899999856948853)*.13899999856948853)))),0))))/bb);
{
if(aw<.019999999552965164||bc<.00009999999747378752){
k=am;
q=unit(bc);
break l2;
}
}
const bd=f(an/au);
const be=f(aq/au);
const bf=f(-ba*bc);
const bg=f(ax*bc);
const bh=f(S[o+0]-C[1]);
const bj=f(S[o+1]-C[2]);
const bk=f(S[o+2]-C[3]);
const bm=f(f(bg-ay)/.13899999856948853);
const bn=f(f(f(bf*bd)+f(bm*be))/aw);
const bp=f(f(f(bf*be)-f(bm*bd))/aw);
const bq=f(bh*-bp+bk*bn);
const bu=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bh*bh+bj*bj+bk*bk))))+f(bq*.9900000095367432))-f(bj*.13899999856948853)),1);
const bv=f(f(bm*.9900000095367432)-f(av*.13899999856948853));
const bw=f(bf-f(f(f(bh*bn+bk*bp)/bu)*bv));
const bx=f(bg-f(f(f(f(bq*.13899999856948853)+f(bj*.9900000095367432))/bu)*bv));
k=f(atan2(-bw,bx));
q=least(f(sqrt(bw*bw+bx*bx)),1);
}
j=k;
c=ak;
b=f(ah+f(f(aj-ah)*q));
a=ah;
}else{
j=am;
c=ak;
b=aj;
a=ah;
}
}
const bz=C[15];
const ca=C[16];
const cb=C[17];
const cc=(ac&8)!==0;
const cd=L[4];
const ce=L[5];
const cf=L[6];
{
if(cc||(ac&16)!==0){
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc?.20000000298023224:.5;
m=f(cf*f(f(1*(1-ck)+cj*ck)/cj));
n=f(ce*f(f(1*(1-ck)+ch*ck)/ch));
p=f(cd*f(f(1*(1-ck)+cg*ck)/cg));
}else{
m=cf;
n=ce;
p=cd;
}
}
{
if((ac&2)!==0){
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=L[3];
{
if(ad){
h=f(cq*f(unit(f(f(af*22)+.3499999940395355))*unit(f(f(1-unit(f(af/most(f(S[o+7]-ae),.0010000000474974513))))*2.5999999046325684))));
}else{
h=cq;
}
}
const cu=u+-1640531527|0;
const cv=u+1013904242|0;
const cw=imul(cu^cu>>>16,2146121005);
const cx=imul(cv^cv>>>16,2146121005);
const cy=imul(cw^cw>>>15,-2073254261);
const cz=imul(cx^cx>>>15,-2073254261);
const da=f(f((cz^cz>>>16)>>>8>>>0)/16777216);
const db=f(.550000011920929+f(f(.8999999761581421*da)*da));
dc=f(a*db);
dd=f(b*db);
de=f(c*db);
const df=f(.75+f(.25*f(sin(f(f(af*f(9+f(13*f(f((cy^cy>>>16)>>>8>>>0)/16777216))))+f(6.2831854820251465*ab))))));
dg=f(d*df);
dh=f(e*df);
dj=f(g*df);
}
L[0]=dc;
L[1]=dd;
L[2]=de;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=h;
L[7]=j;
return ag;
}
function spawn4(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,ab=0,am=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=C[27];
{
ab=f(aa+.029999999329447746);
}
const ac=asInt(n);
const ad=(ac+1374496523|0)+2027808484|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
const ag=f(f((af^af>>>16)>>>8>>>0)/16777216);
{
const ah=(ac+0|0)+-1640531527|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
am=f(f(aa*f(f((ak^ak>>>16)>>>8>>>0)/16777216))+f(.029999999329447746*ag));
}
const an=(v&4)!==0?f(2+f(8*ag)):0;
g=true;
e=f(most(f(h-ab),.10000000149011612)+an);
d=f(an-am);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update4(S,o,R,i,C,t){
let az=0,ba=0,bd=0;
const a=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const b=f(S[o+3]+a);
{
const c=C[25];
const d=C[28];
const e=C[30];
const g=asInt(S[o+10]);
const h=g+0|0;
const j=h+-1640531527|0;
const k=h+2027808484|0;
const m=imul(j^j>>>16,2146121005);
const n=imul(k^k>>>16,2146121005);
const p=imul(m^m>>>15,-2073254261);
const q=imul(n^n>>>15,-2073254261);
const u=f(f((p^p>>>16)>>>8>>>0)/16777216);
const v=f(f((q^q>>>16)>>>8>>>0)/16777216);
const w=g+1374496523|0;
const aa=w+-1640531527|0;
const ab=w+1013904242|0;
const ac=w+-626627285|0;
const ad=w+2027808484|0;
const ae=imul(aa^aa>>>16,2146121005);
const af=imul(ab^ab>>>16,2146121005);
const ag=imul(ac^ac>>>16,2146121005);
const ah=imul(ad^ad>>>16,2146121005);
const aj=imul(ae^ae>>>15,-2073254261);
const ak=imul(af^af>>>15,-2073254261);
const am=imul(ag^ag>>>15,-2073254261);
const an=imul(ah^ah>>>15,-2073254261);
const ap=f(f((am^am>>>16)>>>8>>>0)/16777216);
const aq=f(f((an^an>>>16)>>>8>>>0)/16777216);
const au=((f(f(f(C[23]-4)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*aq)):0;
const av=f(b-au);
const aw=unit(f(most(f(av+0),0)/most(f(C[27]*f(f(1.649999976158142+f(.25*aq))-u)),.05000000074505806)));
const ax=f(f(1*(1-u)+C[29]*u)*f(1-f(aw*aw)));
const ay=f(f(6.2831854820251465*(d<.5?v:f(f(f(floor(f(v*d))+.5)+f(e*f(f(f((ak^ak>>>16)>>>8>>>0)/16777216)-.5)))/d)))+f(C[26]*ax));
az=f(f(f(f(cos(ay))*c)*ax)+f(f(f(f(f(f((aj^aj>>>16)>>>8>>>0)/16777216)-.5)*.10000000149011612)*c)*e));
ba=f(f(f(f(sin(ay))*c)*ax)+f(f(f(f(ap-.5)*.10000000149011612)*c)*e));
const bb=unit(f(av*9));
const bc=unit(f(f(unit(f(av/most(f(S[o+7]-au),.0010000000474974513)))*2)-1));
bd=f(f(.41999998688697815*C[24])*f(f(f(.699999988079071+f(.6000000238418579*ap))*f(.6000000238418579*(1-f(f(bb*bb)*f(3-f(2*bb))))+1*f(f(bb*bb)*f(3-f(2*bb)))))*f(1*(1-f(f(bc*bc)*f(3-f(2*bc))))+.550000011920929*f(f(bc*bc)*f(3-f(2*bc))))));
}
const be=C[4];
const bf=C[5];
const bg=C[6];
const bh=C[7];
const bj=f(az+0);
const bk=f(bd+0);
const bm=f(ba+0);
const bn=f(f(bf*bm-bg*bk)+f(bj*bh));
const bp=f(f(bg*bj-be*bm)+f(bk*bh));
const bq=f(f(be*bk-bf*bj)+f(bm*bh));
const bu=f(C[8]*C[19]);
const bv=f(f(bf*0-bg*0)+0);
const bw=f(f(bg*0-be*0)+0);
const bx=f(f(be*0-bf*0)+0);
const bz=f(C[1]+f(f(bj+f(f(bf*bq-bg*bp)*2))*bu));
const ca=f(C[2]+f(f(bk+f(f(bg*bn-be*bq)*2))*bu));
const cb=f(C[3]+f(f(bm+f(f(be*bp-bf*bn)*2))*bu));
const cc=f(f(0+f(f(bf*bx-bg*bw)*2))*bu);
const cd=f(f(0+f(f(bg*bv-be*bx)*2))*bu);
const ce=f(f(0+f(f(be*bw-bf*bv)*2))*bu);
const cf=f(S[o+8]+f(S[o+9]*a));
S[o+0]=bz;
S[o+1]=ca;
S[o+2]=cb;
S[o+4]=cc;
S[o+5]=cd;
S[o+6]=ce;
S[o+3]=b;
S[o+8]=cf;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ah=false,dj=0,dk=0,dm=0,dq=0,du=0,dv=0,dx=0;
{
const u=asInt(S[o+10]);
const v=u+1374496523|0;
const w=v+2027808484|0;
const aa=imul(w^w>>>16,2146121005);
const ab=imul(aa^aa>>>15,-2073254261);
const ac=f(f((ab^ab>>>16)>>>8>>>0)/16777216);
const ad=f(f(f(C[23]-4)*32)+.10000000149011612)|0;
const ae=(ad&4)!==0;
const af=ae?f(2+f(8*ac)):0;
const ag=f(S[o+3]-af);
ah=true&&ag>=0;
const aj=L[0];
const ak=L[1];
const am=L[2];
const an=L[7];
{
if(ak>f(aj*1.0010000467300415)){
l2:{
const ap=S[o+4];
const aq=S[o+5];
const au=S[o+6];
const av=most(f(sqrt(ap*ap+aq*aq+au*au)),.00009999999747378752);
const aw=f(aq/av);
const ax=f(1-f(aw*aw));
const ay=f(cos(an));
const az=f(aw*.9900000095367432);
const ba=f(ay*ay);
const bb=f(sin(an));
const bc=f(f(f(.019321000203490257*bb)*bb)+ba);
const bd=f(f(f(ay*az)+f(sqrt(most(f(f(f(ba*az)*az)-f(bc*f(f(az*az)-f(f(ax*.13899999856948853)*.13899999856948853)))),0))))/bc);
{
if(ax<.019999999552965164||bd<.00009999999747378752){
k=an;
q=unit(bd);
break l2;
}
}
const be=f(ap/av);
const bf=f(au/av);
const bg=f(-bb*bd);
const bh=f(ay*bd);
const bj=f(S[o+0]-C[1]);
const bk=f(S[o+1]-C[2]);
const bm=f(S[o+2]-C[3]);
const bn=f(f(bh-az)/.13899999856948853);
const bp=f(f(f(bg*be)+f(bn*bf))/ax);
const bq=f(f(f(bg*bf)-f(bn*be))/ax);
const bu=f(bj*-bq+bm*bp);
const bv=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bj*bj+bk*bk+bm*bm))))+f(bu*.9900000095367432))-f(bk*.13899999856948853)),1);
const bw=f(f(bn*.9900000095367432)-f(aw*.13899999856948853));
const bx=f(bg-f(f(f(bj*bp+bm*bq)/bv)*bw));
const bz=f(bh-f(f(f(f(bu*.13899999856948853)+f(bk*.9900000095367432))/bv)*bw));
k=f(atan2(-bx,bz));
q=least(f(sqrt(bx*bx+bz*bz)),1);
}
j=k;
c=am;
b=f(aj+f(f(ak-aj)*q));
a=aj;
}else{
j=an;
c=am;
b=ak;
a=aj;
}
}
const ca=C[15];
const cb=C[16];
const cc=C[17];
const cd=(ad&8)!==0;
const ce=L[4];
const cf=L[5];
const cg=L[6];
{
if(cd||(ad&16)!==0){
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
if((ad&2)!==0){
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
const cu=unit(f(ag/most(f(S[o+7]-af),.0010000000474974513)));
const cv=L[3];
{
if(ae){
h=f(cv*f(unit(f(f(ag*22)+.3499999940395355))*unit(f(f(1-cu)*2.5999999046325684))));
}else{
h=cv;
}
}
const cw=(u+0|0)+-1640531527|0;
const cx=imul(cw^cw>>>16,2146121005);
const cy=imul(cx^cx>>>15,-2073254261);
const cz=v+1013904242|0;
const da=v+-626627285|0;
const db=imul(cz^cz>>>16,2146121005);
const dc=imul(da^da>>>16,2146121005);
const dd=imul(db^db>>>15,-2073254261);
const de=imul(dc^dc>>>15,-2073254261);
const df=unit(f(ag*9));
const dg=unit(f(f(cu*2)-1));
const dh=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((de^de>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(df*df)*f(3-f(2*df))))+1*f(f(df*df)*f(3-f(2*df)))))*f(1*(1-f(f(dg*dg)*f(3-f(2*dg))))+.550000011920929*f(f(dg*dg)*f(3-f(2*dg)))))*1);
dj=f(a*dh);
dk=f(b*dh);
dm=f(c*dh);
const dn=unit(f(f(cu*1.25)-.20000000298023224));
const dp=f(f(.44999998807907104*(1-f(f((dd^dd>>>16)>>>8>>>0)/16777216))+1.350000023841858*f(f((dd^dd>>>16)>>>8>>>0)/16777216))*f(1.149999976158142*(1-f(f(dn*dn)*f(3-f(2*dn))))+.4000000059604645*f(f(dn*dn)*f(3-f(2*dn)))));
dq=f(d*dp);
du=f(e*dp);
dv=f(g*dp);
const dw=unit(f(f(unit(f(ag/most(f(C[27]*f(f(1.649999976158142+f(.25*ac))-f(f((cy^cy>>>16)>>>8>>>0)/16777216))),.05000000074505806)))-.800000011920929)*5));
dx=f(h*f(1-f(f(dw*dw)*f(3-f(2*dw)))));
}
L[0]=dj;
L[1]=dk;
L[2]=dm;
L[4]=dq;
L[5]=du;
L[6]=dv;
L[3]=dx;
L[7]=j;
return ah;
}
function spawn5(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,ab=0,ag=0;
l0:{
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-5)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=C[27];
{
ab=true?aa:0;
}
const ac=asInt(n);
{
const ad=(ac+0|0)+-1640531527|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
ag=f(aa*f(f((af^af>>>16)>>>8>>>0)/16777216));
}
const ah=(ac+1374496523|0)+2027808484|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=(v&4)!==0?f(2+f(8*f(f((ak^ak>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-ab),.10000000149011612)+am);
d=f(am-ag);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update5(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,be=false,bg=0,bh=0,cf=0;
const h=C[24];
const j=C[26];
const k=C[30];
const m=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const n=f(S[o+3]+m);
const p=asInt(S[o+10]);
const q=p+1374496523|0;
const u=q+1013904242|0;
const v=q+-626627285|0;
const w=q+2027808484|0;
const aa=imul(u^u>>>16,2146121005);
const ab=imul(v^v>>>16,2146121005);
const ac=imul(w^w>>>16,2146121005);
const ad=imul(aa^aa>>>15,-2073254261);
const ae=imul(ab^ab>>>15,-2073254261);
const af=imul(ac^ac>>>15,-2073254261);
const ag=f(f((ad^ad>>>16)>>>8>>>0)/16777216);
const ah=f(f((ae^ae>>>16)>>>8>>>0)/16777216);
const aj=f(f((af^af>>>16)>>>8>>>0)/16777216);
const ak=((f(f(f(C[23]-5)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*aj)):0;
const am=f(n-ak);
const an=most(f(S[o+7]-ak),.0010000000474974513);
const ap=unit(f(am/an));
l0:{
const aq=p+0|0;
const au=aq+-1640531527|0;
const av=aq+2027808484|0;
const aw=imul(au^au>>>16,2146121005);
const ax=imul(av^av>>>16,2146121005);
const ay=imul(aw^aw>>>15,-2073254261);
const az=imul(ax^ax>>>15,-2073254261);
const ba=f(f((ay^ay>>>16)>>>8>>>0)/16777216);
const bb=q+-1640531527|0;
const bc=imul(bb^bb>>>16,2146121005);
const bd=imul(bc^bc>>>15,-2073254261);
be=k<=0;
const bf=C[29]>1?C[29]:1;
bg=f(6.2831854820251465*f(f(f(f(floor(f(f(f((az^az>>>16)>>>8>>>0)/16777216)*bf))+.5)/bf)+f(j*ba))+f(.05000000074505806*f(ag-.5))));
bh=f(f(C[25]*f(1*(1-ba)+C[28]*ba))*f(.8799999952316284+f(.23999999463558197*f(f((bd^bd>>>16)>>>8>>>0)/16777216))));
{
if(be){
const bj=unit(f(am*9));
const bk=unit(f(f(ap*2)-1));
c=f(f(cos(bg))*bh);
b=f(f(.41999998688697815*h)*f(f(f(.699999988079071+f(.6000000238418579*ah))*f(.6000000238418579*(1-f(f(bj*bj)*f(3-f(2*bj))))+1*f(f(bj*bj)*f(3-f(2*bj)))))*f(1*(1-f(f(bk*bk)*f(3-f(2*bk))))+.550000011920929*f(f(bk*bk)*f(3-f(2*bk))))));
a=f(f(sin(bg))*bh);
break l0;
}
}
const bm=most(f(am+0),0);
const bn=f(bg+f(f(f(sign(j)*2.5999999046325684)*f(f(1-f(exp(f(-1.399999976158142*bm))))/1.399999976158142))*f(.6000000238418579+f(.800000011920929*ah))));
const bp=unit(f(bm/an));
const bq=unit(f(bp*1.2999999523162842));
const bu=f(bh*f(1*(1-f(f(bq*bq)*f(3-f(2*bq))))+.550000011920929*f(f(bq*bq)*f(3-f(2*bq)))));
const bv=unit(f(bp*2));
c=f(f(cos(bn))*bu);
b=f(f(.05000000074505806+f(.25*aj))+f(f(f(k*f(.5+f(.8999999761581421*ag)))*bm)*f(.550000011920929+f(.44999998807907104*f(f(bv*bv)*f(3-f(2*bv)))))));
a=f(f(sin(bn))*bu);
}
l2:{
{
if(be){
const bw=unit(f(am*9));
const bx=unit(f(f(ap*2)-1));
g=f(f(cos(bg))*bh);
e=f(f(sin(bg))*bh);
d=f(f(.41999998688697815*h)*f(f(f(.699999988079071+f(.6000000238418579*ah))*f(.6000000238418579*(1-f(f(bw*bw)*f(3-f(2*bw))))+1*f(f(bw*bw)*f(3-f(2*bw)))))*f(1*(1-f(f(bx*bx)*f(3-f(2*bx))))+.550000011920929*f(f(bx*bx)*f(3-f(2*bx))))));
break l2;
}
}
const bz=most(f(am+.00800000037997961),0);
const ca=f(bg+f(f(f(sign(j)*2.5999999046325684)*f(f(1-f(exp(f(-1.399999976158142*bz))))/1.399999976158142))*f(.6000000238418579+f(.800000011920929*ah))));
const cb=unit(f(bz/an));
const cc=unit(f(cb*1.2999999523162842));
const cd=f(bh*f(1*(1-f(f(cc*cc)*f(3-f(2*cc))))+.550000011920929*f(f(cc*cc)*f(3-f(2*cc)))));
const ce=unit(f(cb*2));
g=f(f(cos(ca))*cd);
e=f(f(sin(ca))*cd);
d=f(f(.05000000074505806+f(.25*aj))+f(f(f(k*f(.5+f(.8999999761581421*ag)))*bz)*f(.550000011920929+f(.44999998807907104*f(f(ce*ce)*f(3-f(2*ce)))))));
}
{
cf=true&&k>0?f(.10000000149011612*ap):0;
}
const cg=C[4];
const ch=C[5];
const cj=C[6];
const ck=C[7];
const cm=f(5*aj);
const cn=f(f(f(c*.8999999761581421)+cm)+0);
const cp=f(f(f(b*.8999999761581421)+cm)+f(f((am>0?am:0)*1.600000023841858)*.30000001192092896));
const cq=f(f(f(a*.8999999761581421)+cm)+0);
const cu=f(cn+0);
const cv=f(cp+0);
const cw=f(cq+13.699999809265137);
const cx=f(cn+0);
const cy=f(cp+47.20000076293945);
const cz=f(cq+0);
const da=f(cn+31.399999618530273);
const db=f(cp+0);
const dc=f(cq+0);
const dd=f(c+f(f(f(f(noise(f(cu+0),f(cv+.10000000149011612),f(cw+0))-noise(f(cu-0),f(cv-.10000000149011612),f(cw-0)))-f(noise(f(cx+0),f(cy+0),f(cz+.10000000149011612))-noise(f(cx-0),f(cy-0),f(cz-.10000000149011612))))/.20000000298023224)*cf));
const de=f(b+f(f(f(f(noise(f(da+0),f(db+0),f(dc+.10000000149011612))-noise(f(da-0),f(db-0),f(dc-.10000000149011612)))-f(noise(f(cu+.10000000149011612),f(cv+0),f(cw+0))-noise(f(cu-.10000000149011612),f(cv-0),f(cw-0))))/.20000000298023224)*cf));
const df=f(a+f(f(f(f(noise(f(cx+.10000000149011612),f(cy+0),f(cz+0))-noise(f(cx-.10000000149011612),f(cy-0),f(cz-0)))-f(noise(f(da+0),f(db+.10000000149011612),f(dc+0))-noise(f(da-0),f(db-.10000000149011612),f(dc-0))))/.20000000298023224)*cf));
const dg=f(f(ch*df-cj*de)+f(dd*ck));
const dh=f(f(cj*dd-cg*df)+f(de*ck));
const dj=f(f(cg*de-ch*dd)+f(df*ck));
const dk=f(C[8]*C[19]);
const dm=f(f(g-c)*125);
const dn=f(f(d-b)*125);
const dp=f(f(e-a)*125);
const dq=f(f(ch*dp-cj*dn)+f(dm*ck));
const du=f(f(cj*dm-cg*dp)+f(dn*ck));
const dv=f(f(cg*dn-ch*dm)+f(dp*ck));
const dw=f(C[1]+f(f(dd+f(f(ch*dj-cj*dh)*2))*dk));
const dx=f(C[2]+f(f(de+f(f(cj*dg-cg*dj)*2))*dk));
const dy=f(C[3]+f(f(df+f(f(cg*dh-ch*dg)*2))*dk));
const dz=f(f(dm+f(f(ch*dv-cj*du)*2))*dk);
const ea=f(f(dn+f(f(cj*dq-cg*dv)*2))*dk);
const eb=f(f(dp+f(f(cg*du-ch*dq)*2))*dk);
const ec=f(S[o+8]+f(S[o+9]*m));
S[o+0]=dw;
S[o+1]=dx;
S[o+2]=dy;
S[o+4]=dz;
S[o+5]=ea;
S[o+6]=eb;
S[o+3]=n;
S[o+8]=ec;
return true;
}
function draw5(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ap=false;
l0:{
const ad=asInt(S[o+10])+1374496523|0;
const ae=ad+2027808484|0;
const af=imul(ae^ae>>>16,2146121005);
const ag=imul(af^af>>>15,-2073254261);
const ah=f(f((ag^ag>>>16)>>>8>>>0)/16777216);
const aj=f(f(f(C[23]-5)*32)+.10000000149011612)|0;
const ak=(aj&4)!==0;
const am=ak?f(2+f(8*ah)):0;
const an=f(S[o+3]-am);
ap=true&&an>=0;
const aq=L[0];
const au=L[1];
const av=L[2];
const aw=L[7];
{
if(au>f(aq*1.0010000467300415)){
l2:{
const ax=S[o+4];
const ay=S[o+5];
const az=S[o+6];
const ba=most(f(sqrt(ax*ax+ay*ay+az*az)),.00009999999747378752);
const bb=f(ay/ba);
const bc=f(1-f(bb*bb));
const bd=f(cos(aw));
const be=f(bb*.9900000095367432);
const bf=f(bd*bd);
const bg=f(sin(aw));
const bh=f(f(f(.019321000203490257*bg)*bg)+bf);
const bj=f(f(f(bd*be)+f(sqrt(most(f(f(f(bf*be)*be)-f(bh*f(f(be*be)-f(f(bc*.13899999856948853)*.13899999856948853)))),0))))/bh);
{
if(bc<.019999999552965164||bj<.00009999999747378752){
k=aw;
ab=unit(bj);
break l2;
}
}
const bk=f(ax/ba);
const bm=f(az/ba);
const bn=f(-bg*bj);
const bp=f(bd*bj);
const bq=f(S[o+0]-C[1]);
const bu=f(S[o+1]-C[2]);
const bv=f(S[o+2]-C[3]);
const bw=f(f(bp-be)/.13899999856948853);
const bx=f(f(f(bn*bk)+f(bw*bm))/bc);
const bz=f(f(f(bn*bm)-f(bw*bk))/bc);
const ca=f(bq*-bz+bv*bx);
const cb=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bq*bq+bu*bu+bv*bv))))+f(ca*.9900000095367432))-f(bu*.13899999856948853)),1);
const cc=f(f(bw*.9900000095367432)-f(bb*.13899999856948853));
const cd=f(bn-f(f(f(bq*bx+bv*bz)/cb)*cc));
const ce=f(bp-f(f(f(f(ca*.13899999856948853)+f(bu*.9900000095367432))/cb)*cc));
k=f(atan2(-cd,ce));
ab=least(f(sqrt(cd*cd+ce*ce)),1);
}
j=k;
w=av;
aa=f(aq+f(f(au-aq)*ab));
ac=aq;
}else{
j=aw;
w=av;
aa=au;
ac=aq;
}
}
const cf=C[15];
const cg=C[16];
const ch=C[17];
const cj=(aj&8)!==0;
const ck=L[4];
const cm=L[5];
const cn=L[6];
{
if(cj||(aj&16)!==0){
const cp=cf>.019999999552965164?cf:.019999999552965164;
const cq=cg>.019999999552965164?cg:.019999999552965164;
const cu=ch>.019999999552965164?ch:.019999999552965164;
const cv=cj?.20000000298023224:.5;
n=f(cn*f(f(1*(1-cv)+cu*cv)/cu));
q=f(cm*f(f(1*(1-cv)+cq*cv)/cq));
v=f(ck*f(f(1*(1-cv)+cp*cv)/cp));
}else{
n=cn;
q=cm;
v=ck;
}
}
{
if((aj&2)!==0){
const cw=cf>.0020000000949949026?cf:.0020000000949949026;
const cx=cg>.0020000000949949026?cg:.0020000000949949026;
const cy=ch>.0020000000949949026?ch:.0020000000949949026;
m=f(n*f(f(pow(f(cy/.027000000700354576),.6000000238418579))/cy));
p=f(q*f(f(pow(f(cx/.19499999284744263),.6000000238418579))/cx));
u=f(v*f(f(pow(f(cw/1),.6000000238418579))/cw));
}else{
m=n;
p=q;
u=v;
}
}
const cz=unit(f(an/most(f(S[o+7]-am),.0010000000474974513)));
const da=L[3];
{
if(ak){
h=f(da*f(unit(f(f(an*22)+.3499999940395355))*unit(f(f(1-cz)*2.5999999046325684))));
}else{
h=da;
}
}
const db=ad+1013904242|0;
const dc=imul(db^db>>>16,2146121005);
const dd=imul(dc^dc>>>15,-2073254261);
const de=f(f((dd^dd>>>16)>>>8>>>0)/16777216);
{
if(false||true&&C[30]<=0){
const df=ad+-626627285|0;
const dg=imul(df^df>>>16,2146121005);
const dh=imul(dg^dg>>>15,-2073254261);
const dj=unit(f(f(cz*1.25)-.20000000298023224));
const dk=f(f(.44999998807907104*(1-de)+1.350000023841858*de)*f(1.149999976158142*(1-f(f(dj*dj)*f(3-f(2*dj))))+.4000000059604645*f(f(dj*dj)*f(3-f(2*dj)))));
const dm=unit(f(an*9));
const dn=unit(f(f(cz*2)-1));
const dp=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((dh^dh>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(dm*dm)*f(3-f(2*dm))))+1*f(f(dm*dm)*f(3-f(2*dm)))))*f(1*(1-f(f(dn*dn)*f(3-f(2*dn))))+.550000011920929*f(f(dn*dn)*f(3-f(2*dn)))))*1);
g=f(m*dk);
e=f(p*dk);
d=f(u*dk);
c=f(w*dp);
b=f(aa*dp);
a=f(ac*dp);
break l0;
}
}
const dq=ad+-1640531527|0;
const du=imul(dq^dq>>>16,2146121005);
const dv=imul(du^du>>>15,-2073254261);
const dw=f(.75+f(.25*f(sin(f(f(an*f(9+f(13*f(f((dv^dv>>>16)>>>8>>>0)/16777216))))+f(6.2831854820251465*ah))))));
const dx=f(.550000011920929+f(f(.8999999761581421*de)*de));
g=f(m*dw);
e=f(p*dw);
d=f(u*dw);
c=f(w*dx);
b=f(aa*dx);
a=f(ac*dx);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return ap;
}
function spawn6(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,ab=0,ag=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=C[29];
{
ab=false?C[27]:true?aa:0;
}
const ac=asInt(n);
{
const ad=(ac+0|0)+-1640531527|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
ag=f(aa*f(f((af^af>>>16)>>>8>>>0)/16777216));
}
const ah=(ac+1374496523|0)+2027808484|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=(v&4)!==0?f(2+f(8*f(f((ak^ak>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-ab),.10000000149011612)+am);
d=f(am-ag);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update6(S,o,R,i,C,t){
let av=0,ax=0,ba=0,bb=0,bc=0,be=0,bf=0,bg=0,bn=0,bp=0;
const a=C[25];
const b=C[26];
const c=C[30];
const d=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const e=f(S[o+3]+d);
const g=asInt(S[o+10]);
const h=g+1374496523|0;
const j=h+2027808484|0;
const k=imul(j^j>>>16,2146121005);
const m=imul(k^k>>>15,-2073254261);
const n=f(e-(((f(f(f(C[23]-6)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*f(f((m^m>>>16)>>>8>>>0)/16777216))):0));
{
const p=C[24];
const q=C[28];
const u=g+0|0;
const v=u+-1640531527|0;
const w=u+2027808484|0;
const aa=imul(v^v>>>16,2146121005);
const ab=imul(w^w>>>16,2146121005);
const ac=imul(aa^aa>>>15,-2073254261);
const ad=imul(ab^ab>>>15,-2073254261);
const ae=f(f((ac^ac>>>16)>>>8>>>0)/16777216);
const af=f(f((ad^ad>>>16)>>>8>>>0)/16777216);
const ag=h+-1640531527|0;
const ah=h+1013904242|0;
const aj=h+-626627285|0;
const ak=imul(ag^ag>>>16,2146121005);
const am=imul(ah^ah>>>16,2146121005);
const an=imul(aj^aj>>>16,2146121005);
const ap=imul(ak^ak>>>15,-2073254261);
const aq=imul(am^am>>>15,-2073254261);
const au=imul(an^an>>>15,-2073254261);
av=f(6.2831854820251465*(q<.5?af:f(f(f(floor(f(af*q))+.5)+f(.03999999910593033*f(f(f((aq^aq>>>16)>>>8>>>0)/16777216)-.5)))/q)));
const aw=most(f(n+0),0);
ax=C[27]>.009999999776482582?C[27]:.009999999776482582;
const ay=f(1-unit(f(aw/ax)));
const az=f(av+f(b*ay));
ba=f(f(f(f(f(f((au^au>>>16)>>>8>>>0)/16777216)-.5)*.30000001192092896)*p)*f(.30000001192092896+ae));
bb=f(.10000000149011612*p);
bc=f(6.2831854820251465*f(f(af*q)+f(.6000000238418579*ae)));
const bd=f(f(a*f(c*(1-ay)+1*ay))+f(ba+f(bb*f(sin(f(f(11*aw)+bc))))));
be=f(f(cos(az))*bd);
bf=f(f(.12999999523162842+f(f(.1599999964237213*f(f((ap^ap>>>16)>>>8>>>0)/16777216))*ae))*p);
bg=f(f(sin(az))*bd);
}
{
const bh=most(f(n+.00800000037997961),0);
const bj=f(1-unit(f(bh/ax)));
const bk=f(av+f(b*bj));
const bm=f(f(a*f(c*(1-bj)+1*bj))+f(ba+f(bb*f(sin(f(f(11*bh)+bc))))));
bn=f(f(cos(bk))*bm);
bp=f(f(sin(bk))*bm);
}
const bq=C[4];
const bu=C[5];
const bv=C[6];
const bw=C[7];
const bx=f(be+0);
const bz=f(bf+0);
const ca=f(bg+0);
const cb=f(f(bu*ca-bv*bz)+f(bx*bw));
const cc=f(f(bv*bx-bq*ca)+f(bz*bw));
const cd=f(f(bq*bz-bu*bx)+f(ca*bw));
const ce=f(C[8]*C[19]);
const cf=f(f(bn-be)*125);
const cg=f(f(bf-bf)*125);
const ch=f(f(bp-bg)*125);
const cj=f(f(bu*ch-bv*cg)+f(cf*bw));
const ck=f(f(bv*cf-bq*ch)+f(cg*bw));
const cm=f(f(bq*cg-bu*cf)+f(ch*bw));
const cn=f(C[1]+f(f(bx+f(f(bu*cd-bv*cc)*2))*ce));
const cp=f(C[2]+f(f(bz+f(f(bv*cb-bq*cd)*2))*ce));
const cq=f(C[3]+f(f(ca+f(f(bq*cc-bu*cb)*2))*ce));
const cu=f(f(cf+f(f(bu*cm-bv*ck)*2))*ce);
const cv=f(f(cg+f(f(bv*cj-bq*cm)*2))*ce);
const cw=f(f(ch+f(f(bq*ck-bu*cj)*2))*ce);
const cx=f(S[o+8]+f(S[o+9]*d));
S[o+0]=cn;
S[o+1]=cp;
S[o+2]=cq;
S[o+4]=cu;
S[o+5]=cv;
S[o+6]=cw;
S[o+3]=e;
S[o+8]=cx;
return true;
}
function draw6(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ag=false,dc=0,dd=0,de=0,dg=0,dh=0,dj=0,dm=0,dn=0;
{
const u=asInt(S[o+10]);
const v=u+1374496523|0;
const w=v+2027808484|0;
const aa=imul(w^w>>>16,2146121005);
const ab=imul(aa^aa>>>15,-2073254261);
const ac=f(f(f(C[23]-6)*32)+.10000000149011612)|0;
const ad=(ac&4)!==0;
const ae=ad?f(2+f(8*f(f((ab^ab>>>16)>>>8>>>0)/16777216))):0;
const af=f(S[o+3]-ae);
ag=true&&af>=0;
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[7];
{
if(aj>f(ah*1.0010000467300415)){
l2:{
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=most(f(sqrt(an*an+ap*ap+aq*aq)),.00009999999747378752);
const av=f(ap/au);
const aw=f(1-f(av*av));
const ax=f(cos(am));
const ay=f(av*.9900000095367432);
const az=f(ax*ax);
const ba=f(sin(am));
const bb=f(f(f(.019321000203490257*ba)*ba)+az);
const bc=f(f(f(ax*ay)+f(sqrt(most(f(f(f(az*ay)*ay)-f(bb*f(f(ay*ay)-f(f(aw*.13899999856948853)*.13899999856948853)))),0))))/bb);
{
if(aw<.019999999552965164||bc<.00009999999747378752){
k=am;
q=unit(bc);
break l2;
}
}
const bd=f(an/au);
const be=f(aq/au);
const bf=f(-ba*bc);
const bg=f(ax*bc);
const bh=f(S[o+0]-C[1]);
const bj=f(S[o+1]-C[2]);
const bk=f(S[o+2]-C[3]);
const bm=f(f(bg-ay)/.13899999856948853);
const bn=f(f(f(bf*bd)+f(bm*be))/aw);
const bp=f(f(f(bf*be)-f(bm*bd))/aw);
const bq=f(bh*-bp+bk*bn);
const bu=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bh*bh+bj*bj+bk*bk))))+f(bq*.9900000095367432))-f(bj*.13899999856948853)),1);
const bv=f(f(bm*.9900000095367432)-f(av*.13899999856948853));
const bw=f(bf-f(f(f(bh*bn+bk*bp)/bu)*bv));
const bx=f(bg-f(f(f(f(bq*.13899999856948853)+f(bj*.9900000095367432))/bu)*bv));
k=f(atan2(-bw,bx));
q=least(f(sqrt(bw*bw+bx*bx)),1);
}
j=k;
c=ak;
b=f(ah+f(f(aj-ah)*q));
a=ah;
}else{
j=am;
c=ak;
b=aj;
a=ah;
}
}
const bz=C[15];
const ca=C[16];
const cb=C[17];
const cc=(ac&8)!==0;
const cd=L[4];
const ce=L[5];
const cf=L[6];
{
if(cc||(ac&16)!==0){
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc?.20000000298023224:.5;
m=f(cf*f(f(1*(1-ck)+cj*ck)/cj));
n=f(ce*f(f(1*(1-ck)+ch*ck)/ch));
p=f(cd*f(f(1*(1-ck)+cg*ck)/cg));
}else{
m=cf;
n=ce;
p=cd;
}
}
{
if((ac&2)!==0){
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=L[3];
{
if(ad){
h=f(cq*f(unit(f(f(af*22)+.3499999940395355))*unit(f(f(1-unit(f(af/most(f(S[o+7]-ae),.0010000000474974513))))*2.5999999046325684))));
}else{
h=cq;
}
}
const cu=(u+0|0)+-1640531527|0;
const cv=imul(cu^cu>>>16,2146121005);
const cw=imul(cv^cv>>>15,-2073254261);
const cx=f(f((cw^cw>>>16)>>>8>>>0)/16777216);
const cy=v+1013904242|0;
const cz=imul(cy^cy>>>16,2146121005);
const da=imul(cz^cz>>>15,-2073254261);
const db=f(f(1*(1-cx)+.3799999952316284*cx)*f(.6499999761581421+f(.6000000238418579*f(f((da^da>>>16)>>>8>>>0)/16777216))));
dc=f(a*db);
dd=f(b*db);
de=f(c*db);
const df=f(1.149999976158142*(1-cx)+.550000011920929*cx);
dg=f(d*df);
dh=f(e*df);
dj=f(g*df);
const dk=unit(f(f(f(af/(C[27]>.009999999776482582?C[27]:.009999999776482582))-.9200000166893005)*10));
dm=f(h*f(1-f(f(dk*dk)*f(3-f(2*dk)))));
dn=f(j+3.1415927410125732);
}
L[0]=dc;
L[1]=dd;
L[2]=de;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=dm;
L[7]=dn;
return ag;
}
function spawn7(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=(v&4)!==0?f(2+f(8*f(f((ac^ac>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-0),.10000000149011612)+ad);
d=f(ad-0);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update7(S,o,R,i,C,t){
let au=0,ax=0,ay=0;
const a=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const b=f(S[o+3]+a);
{
const c=C[26];
const d=asInt(S[o+10]);
const e=d+0|0;
const g=e+-1640531527|0;
const h=e+1013904242|0;
const j=e+2027808484|0;
const k=imul(g^g>>>16,2146121005);
const m=imul(h^h>>>16,2146121005);
const n=imul(j^j>>>16,2146121005);
const p=imul(k^k>>>15,-2073254261);
const q=imul(m^m>>>15,-2073254261);
const u=imul(n^n>>>15,-2073254261);
const v=f(f((p^p>>>16)>>>8>>>0)/16777216);
const w=d+1374496523|0;
const aa=w+-626627285|0;
const ab=w+2027808484|0;
const ac=imul(aa^aa>>>16,2146121005);
const ad=imul(ab^ab>>>16,2146121005);
const ae=imul(ac^ac>>>15,-2073254261);
const af=imul(ad^ad>>>15,-2073254261);
const ag=((f(f(f(C[23]-7)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*f(f((af^af>>>16)>>>8>>>0)/16777216))):0;
const ah=f(b-ag);
const aj=floor(f(f(f((u^u>>>16)>>>8>>>0)/16777216)*c));
const ak=f(aj*12.989800453186035);
const am=f(f(2.4000000953674316*aj)+f(.800000011920929*f(part(f(f(sin(f(ak+1.5169999599456787)))*437.5849914550781)))));
const an=f(f(C[25]*f(sqrt(f(f(aj+.3499999940395355)/c))))*f(.8500000238418579+f(.25*f(part(f(f(sin(f(ak+2.9109997749328613)))*437.5849914550781))))));
const ap=f(6.2831854820251465*f(f((q^q>>>16)>>>8>>>0)/16777216));
const aq=f(C[27]*f(sqrt(v)));
au=f(f(f(cos(am))*an)+f(f(cos(ap))*aq));
const av=unit(f(ah*9));
const aw=unit(f(f(unit(f(ah/most(f(S[o+7]-ag),.0010000000474974513)))*2)-1));
ax=f(f(.029999999329447746+f(.009999999776482582*v))+f(f(f(C[28]*C[24])*f(f(f(.699999988079071+f(.6000000238418579*f(f((ae^ae>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(av*av)*f(3-f(2*av))))+1*f(f(av*av)*f(3-f(2*av)))))*f(1*(1-f(f(aw*aw)*f(3-f(2*aw))))+.550000011920929*f(f(aw*aw)*f(3-f(2*aw))))))*f(f(.6000000238418579+f(.75*f(part(f(f(sin(f(ak+2.172999858856201)))*437.5849914550781)))))*(1-C[29])+1*C[29])));
ay=f(f(f(sin(am))*an)+f(f(sin(ap))*aq));
}
const az=C[4];
const ba=C[5];
const bb=C[6];
const bc=C[7];
const bd=f(au+0);
const be=f(ax+0);
const bf=f(ay+0);
const bg=f(f(ba*bf-bb*be)+f(bd*bc));
const bh=f(f(bb*bd-az*bf)+f(be*bc));
const bj=f(f(az*be-ba*bd)+f(bf*bc));
const bk=f(C[8]*C[19]);
const bm=f(f(ba*0-bb*0)+0);
const bn=f(f(bb*0-az*0)+0);
const bp=f(f(az*0-ba*0)+0);
const bq=f(C[1]+f(f(bd+f(f(ba*bj-bb*bh)*2))*bk));
const bu=f(C[2]+f(f(be+f(f(bb*bg-az*bj)*2))*bk));
const bv=f(C[3]+f(f(bf+f(f(az*bh-ba*bg)*2))*bk));
const bw=f(f(0+f(f(ba*bp-bb*bn)*2))*bk);
const bx=f(f(0+f(f(bb*bm-az*bp)*2))*bk);
const bz=f(f(0+f(f(az*bn-ba*bm)*2))*bk);
const ca=f(S[o+8]+f(S[o+9]*a));
S[o+0]=bq;
S[o+1]=bu;
S[o+2]=bv;
S[o+4]=bw;
S[o+5]=bx;
S[o+6]=bz;
S[o+3]=b;
S[o+8]=ca;
return true;
}
function draw7(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,au=false,dv=0,dw=0,dx=0,ea=0,eb=0,ec=0;
{
const aa=asInt(S[o+10]);
const ab=aa+0|0;
{
const ac=ab+-626627285|0;
const ad=imul(ac^ac>>>16,2146121005);
const ae=imul(ad^ad>>>15,-2073254261);
const af=f(f((ae^ae>>>16)>>>8>>>0)/16777216);
{
if(af<.3499999940395355){
a=1;
}else{
{
if(af<.5){
v=.699999988079071;
}else{
{
if(af<.699999988079071){
w=.6200000047683716;
}else{
w=.7400000095367432;
}
}
v=w;
}
}
a=v;
}
}
}
const ag=aa+1374496523|0;
const ah=ag+2027808484|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=f(f(f(C[23]-7)*32)+.10000000149011612)|0;
const an=(am&4)!==0;
const ap=an?f(2+f(8*f(f((ak^ak>>>16)>>>8>>>0)/16777216))):0;
const aq=f(S[o+3]-ap);
au=true&&aq>=0;
const av=L[0];
const aw=L[1];
const ax=L[2];
const ay=L[7];
{
if(aw>f(av*1.0010000467300415)){
l6:{
const az=S[o+4];
const ba=S[o+5];
const bb=S[o+6];
const bc=most(f(sqrt(az*az+ba*ba+bb*bb)),.00009999999747378752);
const bd=f(ba/bc);
const be=f(1-f(bd*bd));
const bf=f(cos(ay));
const bg=f(bd*.9900000095367432);
const bh=f(bf*bf);
const bj=f(sin(ay));
const bk=f(f(f(.019321000203490257*bj)*bj)+bh);
const bm=f(f(f(bf*bg)+f(sqrt(most(f(f(f(bh*bg)*bg)-f(bk*f(f(bg*bg)-f(f(be*.13899999856948853)*.13899999856948853)))),0))))/bk);
{
if(be<.019999999552965164||bm<.00009999999747378752){
m=ay;
u=unit(bm);
break l6;
}
}
const bn=f(az/bc);
const bp=f(bb/bc);
const bq=f(-bj*bm);
const bu=f(bf*bm);
const bv=f(S[o+0]-C[1]);
const bw=f(S[o+1]-C[2]);
const bx=f(S[o+2]-C[3]);
const bz=f(f(bu-bg)/.13899999856948853);
const ca=f(f(f(bq*bn)+f(bz*bp))/be);
const cb=f(f(f(bq*bp)-f(bz*bn))/be);
const cc=f(bv*-cb+bx*ca);
const cd=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bv*bv+bw*bw+bx*bx))))+f(cc*.9900000095367432))-f(bw*.13899999856948853)),1);
const ce=f(f(bz*.9900000095367432)-f(bd*.13899999856948853));
const cf=f(bq-f(f(f(bv*ca+bx*cb)/cd)*ce));
const cg=f(bu-f(f(f(f(cc*.13899999856948853)+f(bw*.9900000095367432))/cd)*ce));
m=f(atan2(-cf,cg));
u=least(f(sqrt(cf*cf+cg*cg)),1);
}
k=m;
d=ax;
c=f(av+f(f(aw-av)*u));
b=av;
}else{
k=ay;
d=ax;
c=aw;
b=av;
}
}
const ch=C[15];
const cj=C[16];
const ck=C[17];
const cm=(am&8)!==0;
const cn=L[4];
const cp=L[5];
const cq=L[6];
{
if(cm||(am&16)!==0){
const cu=ch>.019999999552965164?ch:.019999999552965164;
const cv=cj>.019999999552965164?cj:.019999999552965164;
const cw=ck>.019999999552965164?ck:.019999999552965164;
const cx=cm?.20000000298023224:.5;
n=f(cq*f(f(1*(1-cx)+cw*cx)/cw));
p=f(cp*f(f(1*(1-cx)+cv*cx)/cv));
q=f(cn*f(f(1*(1-cx)+cu*cx)/cu));
}else{
n=cq;
p=cp;
q=cn;
}
}
{
if((am&2)!==0){
const cy=ch>.0020000000949949026?ch:.0020000000949949026;
const cz=cj>.0020000000949949026?cj:.0020000000949949026;
const da=ck>.0020000000949949026?ck:.0020000000949949026;
h=f(n*f(f(pow(f(da/.027000000700354576),.6000000238418579))/da));
g=f(p*f(f(pow(f(cz/.19499999284744263),.6000000238418579))/cz));
e=f(q*f(f(pow(f(cy/1),.6000000238418579))/cy));
}else{
h=n;
g=p;
e=q;
}
}
const db=unit(f(aq/most(f(S[o+7]-ap),.0010000000474974513)));
const dc=L[3];
{
if(an){
j=f(dc*f(unit(f(f(aq*22)+.3499999940395355))*unit(f(f(1-db)*2.5999999046325684))));
}else{
j=dc;
}
}
const dd=ab+2027808484|0;
const de=imul(dd^dd>>>16,2146121005);
const df=imul(de^de>>>15,-2073254261);
const dg=ag+1013904242|0;
const dh=ag+-626627285|0;
const dj=imul(dg^dg>>>16,2146121005);
const dk=imul(dh^dh>>>16,2146121005);
const dm=imul(dj^dj>>>15,-2073254261);
const dn=imul(dk^dk>>>15,-2073254261);
const dp=unit(f(aq*9));
const dq=unit(f(f(db*2)-1));
const du=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((dn^dn>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(dp*dp)*f(3-f(2*dp))))+1*f(f(dp*dp)*f(3-f(2*dp)))))*f(1*(1-f(f(dq*dq)*f(3-f(2*dq))))+.550000011920929*f(f(dq*dq)*f(3-f(2*dq)))))*(false?a:true?f(f(.6000000238418579+f(.75*f(part(f(f(sin(f(f(floor(f(f(f((df^df>>>16)>>>8>>>0)/16777216)*C[26]))*12.989800453186035)+2.172999858856201)))*437.5849914550781)))))*(1-C[29])+1*C[29]):1));
dv=f(b*du);
dw=f(c*du);
dx=f(d*du);
const dy=unit(f(f(db*1.25)-.20000000298023224));
const dz=f(f(.44999998807907104*(1-f(f((dm^dm>>>16)>>>8>>>0)/16777216))+1.350000023841858*f(f((dm^dm>>>16)>>>8>>>0)/16777216))*f(1.149999976158142*(1-f(f(dy*dy)*f(3-f(2*dy))))+.4000000059604645*f(f(dy*dy)*f(3-f(2*dy)))));
ea=f(e*dz);
eb=f(g*dz);
ec=f(h*dz);
}
L[0]=dv;
L[1]=dw;
L[2]=dx;
L[4]=ea;
L[5]=eb;
L[6]=ec;
L[3]=j;
L[7]=k;
return au;
}
function spawn16(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=(v&4)!==0?f(2+f(8*f(f((ac^ac>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-0),.10000000149011612)+ad);
d=f(ad-0);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update16(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,em=0,fj=0,fk=0,fm=0,fv=0,fy=0,fz=0,gb=0,gc=0,gd=0,gf=0,gg=0,gh=0,gw=0,gx=0,gy=0,hb=0;
const aj=asInt(S[o+10]);
const ak=aj+0|0;
const am=ak+-1640531527|0;
const an=imul(am^am>>>16,2146121005);
const ap=imul(an^an>>>15,-2073254261);
const aq=f(f((ap^ap>>>16)>>>8>>>0)/16777216);
const au=aj+1374496523|0;
const av=au+-1640531527|0;
const aw=au+1013904242|0;
const ax=imul(av^av>>>16,2146121005);
const ay=imul(aw^aw>>>16,2146121005);
const az=imul(ax^ax>>>15,-2073254261);
const ba=imul(ay^ay>>>15,-2073254261);
const bb=f(f((az^az>>>16)>>>8>>>0)/16777216);
const bc=f(f((ba^ba>>>16)>>>8>>>0)/16777216);
{
const bd=ak+1013904242|0;
const be=ak+-626627285|0;
const bf=imul(bd^bd>>>16,2146121005);
const bg=imul(be^be>>>16,2146121005);
const bh=imul(bf^bf>>>15,-2073254261);
const bj=imul(bg^bg>>>15,-2073254261);
const bk=f(f((bj^bj>>>16)>>>8>>>0)/16777216);
const bm=f(6.2831854820251465*f(f((bh^bh>>>16)>>>8>>>0)/16777216));
const bn=f(cos(bm));
const bp=f(sin(bm));
{
if(bk<.4099999964237213){
const bq=f(f(aq*2)-1);
const bu=f(f(sqrt(unit(f(1-f(f(bq*bq)*.8600000143051147)))))*f(1.0399999618530273-f(.10000000149011612*bq)));
const bv=f(bq*.800000011920929);
const bw=sqrt(bn*bn+bp*bp+bv*bv);
g=f(f(.6600000262260437*bu)*bn);
e=f(bn/bw);
d=f(bp/bw);
c=f(f(bq*1.25)*.949999988079071);
b=f(bv/bw);
a=f(2.0999999046325684*f(.7900000214576721+f(f(.20000000298023224*bu)*bp)));
}else{
{
if(bk<.5699999928474426){
const bx=sqrt(0*0+.8819998502731323*.8819998502731323+.5249999761581421*.5249999761581421);
const bz=f(0/bx);
const ca=f(.8819998502731323/bx);
const cb=f(.5249999761581421/bx);
const cc=f(ca*1-cb*0);
const cd=f(cb*0-bz*1);
const ce=f(bz*0-ca*0);
const cf=sqrt(cc*cc+cd*cd+ce*ce);
const cg=f(cc/cf);
const ch=f(cd/cf);
const cj=f(ce/cf);
const ck=f(f(cg*bn)+f(f(ch*cb-cj*ca)*bp));
const cm=f(f(ch*bn)+f(f(cj*bz-cg*cb)*bp));
const cn=f(f(cj*bn)+f(f(cg*ca-ch*bz)*bp));
const cp=f(.3799999952316284*(1-aq)+.1599999964237213*aq);
h=f(f(f(0*(1-aq)+0*aq)+f(ck*cp))*.8500000238418579);
m=ck;
q=cm;
w=f(f(1*(1-aq)+1.524999976158142*aq)+f(cn*cp));
ac=cn;
af=f(f(1.7640000581741333*(1-aq)+2.6459999084472656*aq)+f(cm*cp));
}else{
{
if(bk<.6499999761581421){
const cq=sqrt(0*0+.3990001678466797*.3990001678466797+-.5749999284744263*-.5749999284744263);
const cu=f(0/cq);
const cv=f(.3990001678466797/cq);
const cw=f(-.5749999284744263/cq);
const cx=f(cv*1-cw*0);
const cy=f(cw*0-cu*1);
const cz=f(cu*0-cv*0);
const da=sqrt(cx*cx+cy*cy+cz*cz);
const db=f(cx/da);
const dc=f(cy/da);
const dd=f(cz/da);
const de=f(f(db*bn)+f(f(dc*cw-dd*cv)*bp));
const df=f(f(dc*bn)+f(f(dd*cu-db*cw)*bp));
const dg=f(f(dd*bn)+f(f(db*cv-dc*cu)*bp));
const dh=f(.09000000357627869*(1-aq)+.15000000596046448*aq);
j=f(f(0*(1-aq)+0*aq)+f(de*dh));
n=de;
u=df;
aa=f(f(2.0999999046325684*(1-aq)+1.524999976158142*aq)+f(dg*dh));
ad=dg;
ag=f(f(2.309999942779541*(1-aq)+2.7090001106262207*aq)+f(df*dh));
}else{
{
if(bk<.6899999976158142){
k=f(.05999999865889549*bn);
p=bn;
v=0;
ab=f(f(-1.25*f(.9200000166893005*(1-f(aq*f(2-aq)))+1.159999966621399*f(aq*f(2-aq))))+f(.05999999865889549*bp));
ae=bp;
ah=f(2.0999999046325684*f(.9200000166893005*(1-aq)+.3799999952316284*aq));
}else{
const dj=f(f((bb<.5?-1:1)*.6000000238418579)*.550000011920929);
const dk=bc<.5?1:0;
const dm=f(f(-.7400000095367432*(1-dk)+.6200000047683716*dk)*1.25);
const dn=f(f(-.6200000047683716*(1-dk)+.6000000238418579*dk)*1.25);
const dp=f(dj-dj);
const dq=f(1.3860000371932983-.03999999910593033);
const du=f(dn-dm);
const dv=sqrt(dp*dp+dq*dq+du*du);
const dw=f(dp/dv);
const dx=f(dq/dv);
const dy=f(du/dv);
const dz=f(dx*1-dy*0);
const ea=f(dy*0-dw*1);
const eb=f(dw*0-dx*0);
const ec=sqrt(dz*dz+ea*ea+eb*eb);
const ed=f(dz/ec);
const ee=f(ea/ec);
const ef=f(eb/ec);
const eg=f(f(ed*bn)+f(f(ee*dy-ef*dx)*bp));
const eh=f(f(ee*bn)+f(f(ef*dw-ed*dy)*bp));
const ej=f(f(ef*bn)+f(f(ed*dx-ee*dw)*bp));
const ek=f(.10999999940395355*(1-aq)+.20999999344348907*aq);
k=f(f(dj*(1-aq)+dj*aq)+f(eg*ek));
p=eg;
v=eh;
ab=f(f(f(dm*(1-aq)+dn*aq)+f(ej*ek))-f(f(f(1-dk)*.11999999731779099)*f(sin(f(3.141590118408203*aq)))));
ae=ej;
ah=f(f(.03999999910593033*(1-aq)+1.3860000371932983*aq)+f(eh*ek));
}
}
j=k;
n=p;
u=v;
aa=ab;
ad=ae;
ag=ah;
}
}
h=j;
m=n;
q=u;
w=aa;
ac=ad;
af=ag;
}
}
g=h;
e=m;
d=q;
c=w;
b=ac;
a=af;
}
}
em=unit(f(a/2.7090001106262207));
}
const en=C[24];
const ep=C[25];
const eq=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const eu=f(S[o+3]+eq);
const ev=au+2027808484|0;
const ew=imul(ev^ev>>>16,2146121005);
const ex=imul(ew^ew>>>15,-2073254261);
const ey=f(f((ex^ex>>>16)>>>8>>>0)/16777216);
const ez=f(eu-(((f(f(f(C[23]-16)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*ey)):0));
{
const fa=C[30];
const fb=ak+2027808484|0;
const fc=imul(fb^fb>>>16,2146121005);
const fd=imul(fc^fc>>>15,-2073254261);
const fe=f(f((fd^fd>>>16)>>>8>>>0)/16777216);
const ff=au+-626627285|0;
const fg=imul(ff^ff>>>16,2146121005);
const fh=imul(fg^fg>>>15,-2073254261);
fj=f(6.2831854820251465*(fa<.5?fe:f(f(f(floor(f(fe*fa))+.5)+f(.44999998807907104*f(bc-.5)))/fa)));
fk=f(C[27]*(1-em)+C[28]*em);
fm=most(f(fk*f(.8600000143051147+f(.23999999463558197*ey))),.009999999776482582);
const fn=f(most(f(ez+0),0)/fm);
const fp=unit(fn);
const fq=unit(f(fp/.6600000262260437));
const fu=f(f(fq*fq)*f(1.7000000476837158-f(.699999988079071*fq)));
fv=f(.6200000047683716+f(.3799999952316284*aq));
const fw=f(f(1-fu)*fv);
const fx=f(fj+f(ep*fw));
fy=f(C[26]*f(.25+f(1.2000000476837158*f(f((fh^fh>>>16)>>>8>>>0)/16777216))));
fz=f(6.2831854820251465*bb);
const ga=unit(f(f(fp-.5)/.5));
gb=f(f(e*.10000000149011612)+0);
gc=f(f(d*.10000000149011612)+.30000001192092896);
gd=f(f(b*.10000000149011612)+0);
const ge=most(f(fn-1),0);
gf=f(f(f(f(f(cos(fx))*en)*fw)+f(g*fu))+f(f(gb*ge)*ge));
gg=f(f(most(f(fy*f(1+f(.6000000238418579*f(sin(f(f(fp*9)+fz)))))),.029999999329447746)*(1-f(f(ga*ga)*f(3-f(2*ga))))+a*f(f(ga*ga)*f(3-f(2*ga))))+f(f(gc*ge)*ge));
gh=f(f(f(f(f(sin(fx))*en)*fw)+f(c*fu))+f(f(gd*ge)*ge));
}
{
const gj=f(most(f(ez+.00800000037997961),0)/fm);
const gk=unit(gj);
const gm=unit(f(gk/.6600000262260437));
const gn=f(f(gm*gm)*f(1.7000000476837158-f(.699999988079071*gm)));
const gp=f(f(1-gn)*fv);
const gq=f(fj+f(ep*gp));
const gu=unit(f(f(gk-.5)/.5));
const gv=most(f(gj-1),0);
gw=f(f(f(f(f(cos(gq))*en)*gp)+f(g*gn))+f(f(gb*gv)*gv));
gx=f(f(most(f(fy*f(1+f(.6000000238418579*f(sin(f(f(gk*9)+fz)))))),.029999999329447746)*(1-f(f(gu*gu)*f(3-f(2*gu))))+a*f(f(gu*gu)*f(3-f(2*gu))))+f(f(gc*gv)*gv));
gy=f(f(f(f(f(sin(gq))*en)*gp)+f(c*gn))+f(f(gd*gv)*gv));
}
{
const gz=unit(f(ez/(fk>.009999999776482582?fk:.009999999776482582)));
const ha=unit(f(f(gz-.5)*2));
hb=f(f(C[29]*unit(f(gz*5)))*f(1-f(f(ha*ha)*f(3-f(2*ha)))));
}
const hc=C[4];
const hd=C[5];
const he=C[6];
const hf=C[7];
const hg=f(5*ey);
const hh=f(f(f(gf*.8999999761581421)+hg)+0);
const hj=f(f(f(gg*.8999999761581421)+hg)+f(f((ez>0?ez:0)*1.600000023841858)*.30000001192092896));
const hk=f(f(f(gh*.8999999761581421)+hg)+0);
const hm=f(hh+0);
const hn=f(hj+0);
const hp=f(hk+13.699999809265137);
const hq=f(hh+0);
const hu=f(hj+47.20000076293945);
const hv=f(hk+0);
const hw=f(hh+31.399999618530273);
const hx=f(hj+0);
const hy=f(hk+0);
const hz=f(gf+f(f(f(f(noise(f(hm+0),f(hn+.10000000149011612),f(hp+0))-noise(f(hm-0),f(hn-.10000000149011612),f(hp-0)))-f(noise(f(hq+0),f(hu+0),f(hv+.10000000149011612))-noise(f(hq-0),f(hu-0),f(hv-.10000000149011612))))/.20000000298023224)*hb));
const ja=f(gh+f(f(f(f(noise(f(hq+.10000000149011612),f(hu+0),f(hv+0))-noise(f(hq-.10000000149011612),f(hu-0),f(hv-0)))-f(noise(f(hw+0),f(hx+.10000000149011612),f(hy+0))-noise(f(hw-0),f(hx-.10000000149011612),f(hy-0))))/.20000000298023224)*hb));
const jb=most(f(gg+f(f(f(f(noise(f(hw+0),f(hx+0),f(hy+.10000000149011612))-noise(f(hw-0),f(hx-0),f(hy-.10000000149011612)))-f(noise(f(hm+.10000000149011612),f(hn+0),f(hp+0))-noise(f(hm-.10000000149011612),f(hn-0),f(hp-0))))/.20000000298023224)*hb)),.029999999329447746);
const jc=f(f(hd*ja-he*jb)+f(hz*hf));
const jd=f(f(he*hz-hc*ja)+f(jb*hf));
const je=f(f(hc*jb-hd*hz)+f(ja*hf));
const jf=f(C[8]*C[19]);
const jg=f(f(gw-gf)*125);
const jh=f(f(gx-gg)*125);
const jj=f(f(gy-gh)*125);
const jk=f(f(hd*jj-he*jh)+f(jg*hf));
const jm=f(f(he*jg-hc*jj)+f(jh*hf));
const jn=f(f(hc*jh-hd*jg)+f(jj*hf));
const jp=f(C[1]+f(f(hz+f(f(hd*je-he*jd)*2))*jf));
const jq=f(C[2]+f(f(jb+f(f(he*jc-hc*je)*2))*jf));
const ju=f(C[3]+f(f(ja+f(f(hc*jd-hd*jc)*2))*jf));
const jv=f(f(jg+f(f(hd*jn-he*jm)*2))*jf);
const jw=f(f(jh+f(f(he*jk-hc*jn)*2))*jf);
const jx=f(f(jj+f(f(hc*jm-hd*jk)*2))*jf);
const jy=f(S[o+8]+f(S[o+9]*eq));
S[o+0]=jp;
S[o+1]=jq;
S[o+2]=ju;
S[o+4]=jv;
S[o+5]=jw;
S[o+6]=jx;
S[o+3]=eu;
S[o+8]=jy;
return true;
}
function draw16(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ag=false,dc=0,dd=0,de=0,dg=0,dh=0,dj=0;
{
const u=asInt(S[o+10])+1374496523|0;
const v=u+2027808484|0;
const w=imul(v^v>>>16,2146121005);
const aa=imul(w^w>>>15,-2073254261);
const ab=f(f((aa^aa>>>16)>>>8>>>0)/16777216);
const ac=f(f(f(C[23]-16)*32)+.10000000149011612)|0;
const ad=(ac&4)!==0;
const ae=ad?f(2+f(8*ab)):0;
const af=f(S[o+3]-ae);
ag=true&&af>=0;
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[7];
{
if(aj>f(ah*1.0010000467300415)){
l2:{
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=most(f(sqrt(an*an+ap*ap+aq*aq)),.00009999999747378752);
const av=f(ap/au);
const aw=f(1-f(av*av));
const ax=f(cos(am));
const ay=f(av*.9900000095367432);
const az=f(ax*ax);
const ba=f(sin(am));
const bb=f(f(f(.019321000203490257*ba)*ba)+az);
const bc=f(f(f(ax*ay)+f(sqrt(most(f(f(f(az*ay)*ay)-f(bb*f(f(ay*ay)-f(f(aw*.13899999856948853)*.13899999856948853)))),0))))/bb);
{
if(aw<.019999999552965164||bc<.00009999999747378752){
k=am;
q=unit(bc);
break l2;
}
}
const bd=f(an/au);
const be=f(aq/au);
const bf=f(-ba*bc);
const bg=f(ax*bc);
const bh=f(S[o+0]-C[1]);
const bj=f(S[o+1]-C[2]);
const bk=f(S[o+2]-C[3]);
const bm=f(f(bg-ay)/.13899999856948853);
const bn=f(f(f(bf*bd)+f(bm*be))/aw);
const bp=f(f(f(bf*be)-f(bm*bd))/aw);
const bq=f(bh*-bp+bk*bn);
const bu=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bh*bh+bj*bj+bk*bk))))+f(bq*.9900000095367432))-f(bj*.13899999856948853)),1);
const bv=f(f(bm*.9900000095367432)-f(av*.13899999856948853));
const bw=f(bf-f(f(f(bh*bn+bk*bp)/bu)*bv));
const bx=f(bg-f(f(f(f(bq*.13899999856948853)+f(bj*.9900000095367432))/bu)*bv));
k=f(atan2(-bw,bx));
q=least(f(sqrt(bw*bw+bx*bx)),1);
}
j=k;
c=ak;
b=f(ah+f(f(aj-ah)*q));
a=ah;
}else{
j=am;
c=ak;
b=aj;
a=ah;
}
}
const bz=C[15];
const ca=C[16];
const cb=C[17];
const cc=(ac&8)!==0;
const cd=L[4];
const ce=L[5];
const cf=L[6];
{
if(cc||(ac&16)!==0){
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc?.20000000298023224:.5;
m=f(cf*f(f(1*(1-ck)+cj*ck)/cj));
n=f(ce*f(f(1*(1-ck)+ch*ck)/ch));
p=f(cd*f(f(1*(1-ck)+cg*ck)/cg));
}else{
m=cf;
n=ce;
p=cd;
}
}
{
if((ac&2)!==0){
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=L[3];
{
if(ad){
h=f(cq*f(unit(f(f(af*22)+.3499999940395355))*unit(f(f(1-unit(f(af/most(f(S[o+7]-ae),.0010000000474974513))))*2.5999999046325684))));
}else{
h=cq;
}
}
const cu=u+-1640531527|0;
const cv=u+1013904242|0;
const cw=imul(cu^cu>>>16,2146121005);
const cx=imul(cv^cv>>>16,2146121005);
const cy=imul(cw^cw>>>15,-2073254261);
const cz=imul(cx^cx>>>15,-2073254261);
const da=f(f((cz^cz>>>16)>>>8>>>0)/16777216);
const db=f(.550000011920929+f(f(.8999999761581421*da)*da));
dc=f(a*db);
dd=f(b*db);
de=f(c*db);
const df=f(.75+f(.25*f(sin(f(f(af*f(9+f(13*f(f((cy^cy>>>16)>>>8>>>0)/16777216))))+f(6.2831854820251465*ab))))));
dg=f(d*df);
dh=f(e*df);
dj=f(g*df);
}
L[0]=dc;
L[1]=dd;
L[2]=de;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=h;
L[7]=j;
return ag;
}
function spawn17(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0;
l0:{
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-17)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=(v&4)!==0?f(2+f(8*f(f((ac^ac>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-0),.10000000149011612)+ad);
d=f(ad-0);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update17(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,em=0,fn=0,fu=0,fv=0,fy=0,fz=0,gc=0,gd=0,ge=0,gf=0,gg=0,gj=0,gk=0,gm=0,gx=0,gy=0,gz=0,hb=0;
const aj=asInt(S[o+10]);
const ak=aj+0|0;
const am=ak+-1640531527|0;
const an=imul(am^am>>>16,2146121005);
const ap=imul(an^an>>>15,-2073254261);
const aq=f(f((ap^ap>>>16)>>>8>>>0)/16777216);
const au=aj+1374496523|0;
const av=au+-1640531527|0;
const aw=au+1013904242|0;
const ax=imul(av^av>>>16,2146121005);
const ay=imul(aw^aw>>>16,2146121005);
const az=imul(ax^ax>>>15,-2073254261);
const ba=imul(ay^ay>>>15,-2073254261);
const bb=f(f((az^az>>>16)>>>8>>>0)/16777216);
const bc=f(f((ba^ba>>>16)>>>8>>>0)/16777216);
{
const bd=ak+1013904242|0;
const be=ak+-626627285|0;
const bf=imul(bd^bd>>>16,2146121005);
const bg=imul(be^be>>>16,2146121005);
const bh=imul(bf^bf>>>15,-2073254261);
const bj=imul(bg^bg>>>15,-2073254261);
const bk=f(pow(f(f((bj^bj>>>16)>>>8>>>0)/16777216),.6200000047683716));
const bm=f(6.2831854820251465*f(f((bh^bh>>>16)>>>8>>>0)/16777216));
const bn=f(cos(bm));
const bp=f(sin(bm));
{
if(bk<.4099999964237213){
const bq=f(f(aq*2)-1);
const bu=f(f(sqrt(unit(f(1-f(f(bq*bq)*.8600000143051147)))))*f(1.0399999618530273-f(.10000000149011612*bq)));
const bv=f(bq*.800000011920929);
const bw=sqrt(bn*bn+bp*bp+bv*bv);
g=f(f(.6600000262260437*bu)*bn);
e=f(bn/bw);
d=f(bp/bw);
c=f(f(bq*1.25)*.949999988079071);
b=f(bv/bw);
a=f(2.0999999046325684*f(.7900000214576721+f(f(.20000000298023224*bu)*bp)));
}else{
{
if(bk<.5699999928474426){
const bx=sqrt(0*0+.8819998502731323*.8819998502731323+.5249999761581421*.5249999761581421);
const bz=f(0/bx);
const ca=f(.8819998502731323/bx);
const cb=f(.5249999761581421/bx);
const cc=f(ca*1-cb*0);
const cd=f(cb*0-bz*1);
const ce=f(bz*0-ca*0);
const cf=sqrt(cc*cc+cd*cd+ce*ce);
const cg=f(cc/cf);
const ch=f(cd/cf);
const cj=f(ce/cf);
const ck=f(f(cg*bn)+f(f(ch*cb-cj*ca)*bp));
const cm=f(f(ch*bn)+f(f(cj*bz-cg*cb)*bp));
const cn=f(f(cj*bn)+f(f(cg*ca-ch*bz)*bp));
const cp=f(.3799999952316284*(1-aq)+.1599999964237213*aq);
h=f(f(f(0*(1-aq)+0*aq)+f(ck*cp))*.8500000238418579);
m=ck;
q=cm;
w=f(f(1*(1-aq)+1.524999976158142*aq)+f(cn*cp));
ac=cn;
af=f(f(1.7640000581741333*(1-aq)+2.6459999084472656*aq)+f(cm*cp));
}else{
{
if(bk<.6499999761581421){
const cq=sqrt(0*0+.3990001678466797*.3990001678466797+-.5749999284744263*-.5749999284744263);
const cu=f(0/cq);
const cv=f(.3990001678466797/cq);
const cw=f(-.5749999284744263/cq);
const cx=f(cv*1-cw*0);
const cy=f(cw*0-cu*1);
const cz=f(cu*0-cv*0);
const da=sqrt(cx*cx+cy*cy+cz*cz);
const db=f(cx/da);
const dc=f(cy/da);
const dd=f(cz/da);
const de=f(f(db*bn)+f(f(dc*cw-dd*cv)*bp));
const df=f(f(dc*bn)+f(f(dd*cu-db*cw)*bp));
const dg=f(f(dd*bn)+f(f(db*cv-dc*cu)*bp));
const dh=f(.09000000357627869*(1-aq)+.15000000596046448*aq);
j=f(f(0*(1-aq)+0*aq)+f(de*dh));
n=de;
u=df;
aa=f(f(2.0999999046325684*(1-aq)+1.524999976158142*aq)+f(dg*dh));
ad=dg;
ag=f(f(2.309999942779541*(1-aq)+2.7090001106262207*aq)+f(df*dh));
}else{
{
if(bk<.6899999976158142){
k=f(.05999999865889549*bn);
p=bn;
v=0;
ab=f(f(-1.25*f(.9200000166893005*(1-f(aq*f(2-aq)))+1.159999966621399*f(aq*f(2-aq))))+f(.05999999865889549*bp));
ae=bp;
ah=f(2.0999999046325684*f(.9200000166893005*(1-aq)+.3799999952316284*aq));
}else{
const dj=f(f((bb<.5?-1:1)*.6000000238418579)*.550000011920929);
const dk=bc<.5?1:0;
const dm=f(f(-.7400000095367432*(1-dk)+.6200000047683716*dk)*1.25);
const dn=f(f(-.6200000047683716*(1-dk)+.6000000238418579*dk)*1.25);
const dp=f(dj-dj);
const dq=f(1.3860000371932983-.03999999910593033);
const du=f(dn-dm);
const dv=sqrt(dp*dp+dq*dq+du*du);
const dw=f(dp/dv);
const dx=f(dq/dv);
const dy=f(du/dv);
const dz=f(dx*1-dy*0);
const ea=f(dy*0-dw*1);
const eb=f(dw*0-dx*0);
const ec=sqrt(dz*dz+ea*ea+eb*eb);
const ed=f(dz/ec);
const ee=f(ea/ec);
const ef=f(eb/ec);
const eg=f(f(ed*bn)+f(f(ee*dy-ef*dx)*bp));
const eh=f(f(ee*bn)+f(f(ef*dw-ed*dy)*bp));
const ej=f(f(ef*bn)+f(f(ed*dx-ee*dw)*bp));
const ek=f(.10999999940395355*(1-aq)+.20999999344348907*aq);
k=f(f(dj*(1-aq)+dj*aq)+f(eg*ek));
p=eg;
v=eh;
ab=f(f(f(dm*(1-aq)+dn*aq)+f(ej*ek))-f(f(f(1-dk)*.11999999731779099)*f(sin(f(3.141590118408203*aq)))));
ae=ej;
ah=f(f(.03999999910593033*(1-aq)+1.3860000371932983*aq)+f(eh*ek));
}
}
j=k;
n=p;
u=v;
aa=ab;
ad=ae;
ag=ah;
}
}
h=j;
m=n;
q=u;
w=aa;
ac=ad;
af=ag;
}
}
g=h;
e=m;
d=q;
c=w;
b=ac;
a=af;
}
}
em=unit(f(a/2.7090001106262207));
}
const en=C[24];
const ep=C[25];
const eq=C[27];
const eu=C[28];
const ev=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const ew=f(S[o+3]+ev);
const ex=au+2027808484|0;
const ey=imul(ex^ex>>>16,2146121005);
const ez=imul(ey^ey>>>15,-2073254261);
const fa=f(f((ez^ez>>>16)>>>8>>>0)/16777216);
const fb=((f(f(f(C[23]-17)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*fa)):0;
const fc=f(ew-fb);
{
const fd=C[30];
const fe=ak+2027808484|0;
const ff=imul(fe^fe>>>16,2146121005);
const fg=imul(ff^ff>>>15,-2073254261);
const fh=f(f((fg^fg>>>16)>>>8>>>0)/16777216);
const fj=au+-626627285|0;
const fk=imul(fj^fj>>>16,2146121005);
const fm=imul(fk^fk>>>15,-2073254261);
fn=f(f(eu*(1-em)+eq*em)+f(.10000000149011612*fa));
const fp=most(f(most(f(fc+0),0)-fn),0);
const fq=f(abs(C[26])*f(.30000001192092896+f(1.2000000476837158*f(f((fm^fm>>>16)>>>8>>>0)/16777216))));
fu=f(.550000011920929*f(sqrt(f(f(2*most(f(a-fq),0))/8.5))));
fv=most(f(most(f(most(f(S[o+7]-fb),.0010000000474974513)-fn),.20000000298023224)-fu),.10000000149011612);
const fw=unit(f(most(f(fp-fu),0)/fv));
const fx=f(1-f(.699999988079071*fw));
fy=f(6.2831854820251465*(fd<.5?fh:f(f(f(floor(f(fh*fd))+.5)+f(.6000000238418579*f(bc-.5)))/fd)));
fz=f(.44999998807907104+f(.550000011920929*aq));
const ga=f(f(f(fw*fw)*f(2-fw))*fz);
const gb=f(fy+f(ep*ga));
gc=least(a,fq);
gd=f(6.2831854820251465*bb);
ge=f(e*.18000000715255737);
gf=f(d*.18000000715255737);
gg=f(b*.18000000715255737);
const gh=f(f(1-f(exp(f(-3*fp))))/3);
gj=f(f(f(g*fx)+f(f(f(cos(gb))*en)*ga))+f(ge*gh));
gk=f(most(f(a-f(f(4.25*fp)*fp)),f(gc*f(1+f(.5*f(sin(f(f(5*fp)+gd)))))))+f(gf*gh));
gm=f(f(f(c*fx)+f(f(f(sin(gb))*en)*ga))+f(gg*gh));
}
{
const gn=most(f(most(f(fc+.00800000037997961),0)-fn),0);
const gp=unit(f(most(f(gn-fu),0)/fv));
const gq=f(1-f(.699999988079071*gp));
const gu=f(f(f(gp*gp)*f(2-gp))*fz);
const gv=f(fy+f(ep*gu));
const gw=f(f(1-f(exp(f(-3*gn))))/3);
gx=f(f(f(g*gq)+f(f(f(cos(gv))*en)*gu))+f(ge*gw));
gy=f(most(f(a-f(f(4.25*gn)*gn)),f(gc*f(1+f(.5*f(sin(f(f(5*gn)+gd)))))))+f(gf*gw));
gz=f(f(f(c*gq)+f(f(f(sin(gv))*en)*gu))+f(gg*gw));
}
{
const ha=unit(f(f(fc-f(f(eu*(1-em)+eq*em)+f(.10000000149011612*fa)))*3));
hb=f(C[29]*f(f(ha*ha)*f(3-f(2*ha))));
}
const hc=C[4];
const hd=C[5];
const he=C[6];
const hf=C[7];
const hg=f(5*fa);
const hh=f(f(f(gj*.8999999761581421)+hg)+0);
const hj=f(f(f(gk*.8999999761581421)+hg)+f(f((fc>0?fc:0)*1.600000023841858)*.30000001192092896));
const hk=f(f(f(gm*.8999999761581421)+hg)+0);
const hm=f(hh+0);
const hn=f(hj+0);
const hp=f(hk+13.699999809265137);
const hq=f(hh+0);
const hu=f(hj+47.20000076293945);
const hv=f(hk+0);
const hw=f(hh+31.399999618530273);
const hx=f(hj+0);
const hy=f(hk+0);
const hz=f(gj+f(f(f(f(noise(f(hm+0),f(hn+.10000000149011612),f(hp+0))-noise(f(hm-0),f(hn-.10000000149011612),f(hp-0)))-f(noise(f(hq+0),f(hu+0),f(hv+.10000000149011612))-noise(f(hq-0),f(hu-0),f(hv-.10000000149011612))))/.20000000298023224)*hb));
const ja=f(gm+f(f(f(f(noise(f(hq+.10000000149011612),f(hu+0),f(hv+0))-noise(f(hq-.10000000149011612),f(hu-0),f(hv-0)))-f(noise(f(hw+0),f(hx+.10000000149011612),f(hy+0))-noise(f(hw-0),f(hx-.10000000149011612),f(hy-0))))/.20000000298023224)*hb));
const jb=most(f(gk+f(f(f(f(noise(f(hw+0),f(hx+0),f(hy+.10000000149011612))-noise(f(hw-0),f(hx-0),f(hy-.10000000149011612)))-f(noise(f(hm+.10000000149011612),f(hn+0),f(hp+0))-noise(f(hm-.10000000149011612),f(hn-0),f(hp-0))))/.20000000298023224)*hb)),.029999999329447746);
const jc=f(f(hd*ja-he*jb)+f(hz*hf));
const jd=f(f(he*hz-hc*ja)+f(jb*hf));
const je=f(f(hc*jb-hd*hz)+f(ja*hf));
const jf=f(C[8]*C[19]);
const jg=f(f(gx-gj)*125);
const jh=f(f(gy-gk)*125);
const jj=f(f(gz-gm)*125);
const jk=f(f(hd*jj-he*jh)+f(jg*hf));
const jm=f(f(he*jg-hc*jj)+f(jh*hf));
const jn=f(f(hc*jh-hd*jg)+f(jj*hf));
const jp=f(C[1]+f(f(hz+f(f(hd*je-he*jd)*2))*jf));
const jq=f(C[2]+f(f(jb+f(f(he*jc-hc*je)*2))*jf));
const ju=f(C[3]+f(f(ja+f(f(hc*jd-hd*jc)*2))*jf));
const jv=f(f(jg+f(f(hd*jn-he*jm)*2))*jf);
const jw=f(f(jh+f(f(he*jk-hc*jn)*2))*jf);
const jx=f(f(jj+f(f(hc*jm-hd*jk)*2))*jf);
const jy=f(S[o+8]+f(S[o+9]*ev));
S[o+0]=jp;
S[o+1]=jq;
S[o+2]=ju;
S[o+4]=jv;
S[o+5]=jw;
S[o+6]=jx;
S[o+3]=ew;
S[o+8]=jy;
return true;
}
function draw17(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,df=0,du=false,gf=0,gg=0,gh=0;
{
const ak=asInt(S[o+10]);
const am=ak+1374496523|0;
const an=am+-1640531527|0;
const ap=am+1013904242|0;
const aq=imul(an^an>>>16,2146121005);
const au=imul(ap^ap>>>16,2146121005);
const av=imul(aq^aq>>>15,-2073254261);
const aw=imul(au^au>>>15,-2073254261);
const ax=f(f((av^av>>>16)>>>8>>>0)/16777216);
const ay=f(f((aw^aw>>>16)>>>8>>>0)/16777216);
{
const az=ak+0|0;
const ba=az+-1640531527|0;
const bb=az+1013904242|0;
const bc=az+-626627285|0;
const bd=imul(ba^ba>>>16,2146121005);
const be=imul(bb^bb>>>16,2146121005);
const bf=imul(bc^bc>>>16,2146121005);
const bg=imul(bd^bd>>>15,-2073254261);
const bh=imul(be^be>>>15,-2073254261);
const bj=imul(bf^bf>>>15,-2073254261);
const bk=f(f((bg^bg>>>16)>>>8>>>0)/16777216);
const bm=f(pow(f(f((bj^bj>>>16)>>>8>>>0)/16777216),.6200000047683716));
const bn=f(6.2831854820251465*f(f((bh^bh>>>16)>>>8>>>0)/16777216));
const bp=f(sin(bn));
{
if(bm<.4099999964237213){
const bq=f(f(bk*2)-1);
d=f(2.0999999046325684*f(.7900000214576721+f(f(.20000000298023224*f(f(sqrt(unit(f(1-f(f(bq*bq)*.8600000143051147)))))*f(1.0399999618530273-f(.10000000149011612*bq))))*bp)));
ac=.8600000143051147;
}else{
const bu=f(cos(bn));
{
if(bm<.5699999928474426){
const bv=sqrt(0*0+.8819998502731323*.8819998502731323+.5249999761581421*.5249999761581421);
const bw=f(0/bv);
const bx=f(.8819998502731323/bv);
const bz=f(.5249999761581421/bv);
const ca=f(bx*1-bz*0);
const cb=f(bz*0-bw*1);
const cc=f(bw*0-bx*0);
const cd=sqrt(ca*ca+cb*cb+cc*cc);
v=f(f(1.7640000581741333*(1-bk)+2.6459999084472656*bk)+f(f(f(f(cb/cd)*bu)+f(f(f(cc/cd)*bw-f(ca/cd)*bz)*bp))*f(.3799999952316284*(1-bk)+.1599999964237213*bk)));
ad=f(.949999988079071*(1-bk)+.800000011920929*bk);
}else{
{
if(bm<.6499999761581421){
const ce=sqrt(0*0+.3990001678466797*.3990001678466797+-.5749999284744263*-.5749999284744263);
const cf=f(0/ce);
const cg=f(.3990001678466797/ce);
const ch=f(-.5749999284744263/ce);
const cj=f(cg*1-ch*0);
const ck=f(ch*0-cf*1);
const cm=f(cf*0-cg*0);
const cn=sqrt(cj*cj+ck*ck+cm*cm);
w=f(f(2.309999942779541*(1-bk)+2.7090001106262207*bk)+f(f(f(f(ck/cn)*bu)+f(f(f(cm/cn)*cf-f(cj/cn)*ch)*bp))*f(.09000000357627869*(1-bk)+.15000000596046448*bk)));
ae=.6800000071525574;
}else{
{
if(bm<.6899999976158142){
aa=f(2.0999999046325684*f(.9200000166893005*(1-bk)+.3799999952316284*bk));
af=.41999998688697815;
}else{
const cp=f(f((ax<.5?-1:1)*.6000000238418579)*.550000011920929);
const cq=ay<.5?1:0;
const cu=f(cp-cp);
const cv=f(1.3860000371932983-.03999999910593033);
const cw=f(f(f(-.6200000047683716*(1-cq)+.6000000238418579*cq)*1.25)-f(f(-.7400000095367432*(1-cq)+.6200000047683716*cq)*1.25));
const cx=sqrt(cu*cu+cv*cv+cw*cw);
const cy=f(cu/cx);
const cz=f(cv/cx);
const da=f(cw/cx);
const db=f(cz*1-da*0);
const dc=f(da*0-cy*1);
const dd=f(cy*0-cz*0);
const de=sqrt(db*db+dc*dc+dd*dd);
aa=f(f(.03999999910593033*(1-bk)+1.3860000371932983*bk)+f(f(f(f(dc/de)*bu)+f(f(f(dd/de)*cy-f(db/de)*da)*bp))*f(.10999999940395355*(1-bk)+.20999999344348907*bk)));
af=f(.46000000834465027*(1-bk)+.6399999856948853*bk);
}
}
w=aa;
ae=af;
}
}
v=w;
ad=ae;
}
}
d=v;
ac=ad;
}
}
df=unit(f(d/2.7090001106262207));
}
const dg=am+2027808484|0;
const dh=imul(dg^dg>>>16,2146121005);
const dj=imul(dh^dh>>>15,-2073254261);
const dk=f(f((dj^dj>>>16)>>>8>>>0)/16777216);
const dm=f(f(f(C[23]-17)*32)+.10000000149011612)|0;
const dn=(dm&4)!==0;
const dp=dn?f(2+f(8*dk)):0;
const dq=f(S[o+3]-dp);
du=true&&dq>=0;
const dv=L[0];
const dw=L[1];
const dx=L[2];
const dy=L[7];
{
if(dw>f(dv*1.0010000467300415)){
l7:{
const dz=S[o+4];
const ea=S[o+5];
const eb=S[o+6];
const ec=most(f(sqrt(dz*dz+ea*ea+eb*eb)),.00009999999747378752);
const ed=f(ea/ec);
const ee=f(1-f(ed*ed));
const ef=f(cos(dy));
const eg=f(ed*.9900000095367432);
const eh=f(ef*ef);
const ej=f(sin(dy));
const ek=f(f(f(.019321000203490257*ej)*ej)+eh);
const em=f(f(f(ef*eg)+f(sqrt(most(f(f(f(eh*eg)*eg)-f(ek*f(f(eg*eg)-f(f(ee*.13899999856948853)*.13899999856948853)))),0))))/ek);
{
if(ee<.019999999552965164||em<.00009999999747378752){
m=dy;
ah=unit(em);
break l7;
}
}
const en=f(dz/ec);
const ep=f(eb/ec);
const eq=f(-ej*em);
const eu=f(ef*em);
const ev=f(S[o+0]-C[1]);
const ew=f(S[o+1]-C[2]);
const ex=f(S[o+2]-C[3]);
const ey=f(f(eu-eg)/.13899999856948853);
const ez=f(f(f(eq*en)+f(ey*ep))/ee);
const fa=f(f(f(eq*ep)-f(ey*en))/ee);
const fb=f(ev*-fa+ex*ez);
const fc=most(f(f(f(6+f(1.2000000476837158*f(sqrt(ev*ev+ew*ew+ex*ex))))+f(fb*.9900000095367432))-f(ew*.13899999856948853)),1);
const fd=f(f(ey*.9900000095367432)-f(ed*.13899999856948853));
const fe=f(eq-f(f(f(ev*ez+ex*fa)/fc)*fd));
const ff=f(eu-f(f(f(f(fb*.13899999856948853)+f(ew*.9900000095367432))/fc)*fd));
m=f(atan2(-fe,ff));
ah=least(f(sqrt(fe*fe+ff*ff)),1);
}
k=m;
ab=dx;
ag=f(dv+f(f(dw-dv)*ah));
aj=dv;
}else{
k=dy;
ab=dx;
ag=dw;
aj=dv;
}
}
const fg=C[15];
const fh=C[16];
const fj=C[17];
const fk=(dm&8)!==0;
const fm=L[4];
const fn=L[5];
const fp=L[6];
{
if(fk||(dm&16)!==0){
const fq=fg>.019999999552965164?fg:.019999999552965164;
const fu=fh>.019999999552965164?fh:.019999999552965164;
const fv=fj>.019999999552965164?fj:.019999999552965164;
const fw=fk?.20000000298023224:.5;
p=f(fp*f(f(1*(1-fw)+fv*fw)/fv));
q=f(fn*f(f(1*(1-fw)+fu*fw)/fu));
u=f(fm*f(f(1*(1-fw)+fq*fw)/fq));
}else{
p=fp;
q=fn;
u=fm;
}
}
{
if((dm&2)!==0){
const fx=fg>.0020000000949949026?fg:.0020000000949949026;
const fy=fh>.0020000000949949026?fh:.0020000000949949026;
const fz=fj>.0020000000949949026?fj:.0020000000949949026;
h=f(p*f(f(pow(f(fz/.027000000700354576),.6000000238418579))/fz));
g=f(q*f(f(pow(f(fy/.19499999284744263),.6000000238418579))/fy));
e=f(u*f(f(pow(f(fx/1),.6000000238418579))/fx));
}else{
h=p;
g=q;
e=u;
}
}
const ga=L[3];
{
if(dn){
n=f(ga*f(unit(f(f(dq*22)+.3499999940395355))*unit(f(f(1-unit(f(dq/most(f(S[o+7]-dp),.0010000000474974513))))*2.5999999046325684))));
}else{
n=ga;
}
}
const gb=f(.75+f(.25*f(sin(f(f(dq*f(9+f(13*ax)))+f(6.2831854820251465*dk))))));
const gc=most(f(dq-f(f(C[28]*(1-df)+C[27]*df)+f(.10000000149011612*dk))),0);
const gd=unit(f(gc*1.2000000476837158));
const ge=f(1*(1-f(f(gd*gd)*f(3-f(2*gd))))+.550000011920929*f(f(gd*gd)*f(3-f(2*gd))));
gf=f(f(e*gb)*ge);
gg=f(f(g*gb)*ge);
gh=f(f(h*gb)*ge);
const gj=f(.550000011920929+f(f(.8999999761581421*ay)*ay));
const gk=f(aj*gj);
const gm=f(ag*gj);
const gn=f(ab*gj);
{
if(C[26]<0){
const gp=unit(f(gc*3.4000000953674316));
const gq=f(ac*f(1+f(.5*gc)));
j=f(n*f(1-f(f(gp*gp)*f(3-f(2*gp)))));
c=f(gn*gq);
b=f(gm*gq);
a=f(gk*gq);
}else{
j=n;
c=gn;
b=gm;
a=gk;
}
}
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=gf;
L[5]=gg;
L[6]=gh;
L[3]=j;
L[7]=k;
return du;
}
function spawn18(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,h=0,j=0,k=0,m=0,q=0,v=0,ag=0,ah=0,dc=0,dh=0;
l0:{
const n=S[o+7];
const p=R[i];
q=imul(p,747796405)+-1403630843|0;
const u=imul((p>>>(((p>>>28)+4|0)&31)|0)^p,277803737);
v=f(f((u>>>22^u)>>>0)*2.3283064365386963e-10);
const w=C[15];
const aa=C[16];
const ab=C[17];
const ac=f(f(f(C[23]-18)*32)+.10000000149011612)|0;
const ad=w>aa&&aa>ab&&w>f(2.5*ab);
{
if((ac&2)!==0&&!ad||(ac&1)!==0&&ad){
g=false;
e=n;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const ae=C[25];
const af=C[26];
{
ag=least(f(2*af),.07000000029802322);
ah=f(f(ae+af)+ag);
}
const aj=asInt(v);
const ak=aj+1374496523|0;
{
const am=aj+0|0;
const an=am+-1640531527|0;
const ap=am+1013904242|0;
const aq=am+-626627285|0;
const au=imul(an^an>>>16,2146121005);
const av=imul(ap^ap>>>16,2146121005);
const aw=imul(aq^aq>>>16,2146121005);
const ax=imul(au^au>>>15,-2073254261);
const ay=imul(av^av>>>15,-2073254261);
const az=imul(aw^aw>>>15,-2073254261);
const ba=f(f((ax^ax>>>16)>>>8>>>0)/16777216);
const bb=f(f((az^az>>>16)>>>8>>>0)/16777216);
const bc=f(6.2831854820251465*f(f((ay^ay>>>16)>>>8>>>0)/16777216));
const bd=f(sin(bc));
{
if(bb<.4099999964237213){
const be=f(f(ba*2)-1);
h=f(2.0999999046325684*f(.7900000214576721+f(f(.20000000298023224*f(f(sqrt(unit(f(1-f(f(be*be)*.8600000143051147)))))*f(1.0399999618530273-f(.10000000149011612*be))))*bd)));
}else{
const bf=f(cos(bc));
{
if(bb<.5699999928474426){
const bg=sqrt(0*0+.8819998502731323*.8819998502731323+.5249999761581421*.5249999761581421);
const bh=f(0/bg);
const bj=f(.8819998502731323/bg);
const bk=f(.5249999761581421/bg);
const bm=f(bj*1-bk*0);
const bn=f(bk*0-bh*1);
const bp=f(bh*0-bj*0);
const bq=sqrt(bm*bm+bn*bn+bp*bp);
j=f(f(1.7640000581741333*(1-ba)+2.6459999084472656*ba)+f(f(f(f(bn/bq)*bf)+f(f(f(bp/bq)*bh-f(bm/bq)*bk)*bd))*f(.3799999952316284*(1-ba)+.1599999964237213*ba)));
}else{
{
if(bb<.6499999761581421){
const bu=sqrt(0*0+.3990001678466797*.3990001678466797+-.5749999284744263*-.5749999284744263);
const bv=f(0/bu);
const bw=f(.3990001678466797/bu);
const bx=f(-.5749999284744263/bu);
const bz=f(bw*1-bx*0);
const ca=f(bx*0-bv*1);
const cb=f(bv*0-bw*0);
const cc=sqrt(bz*bz+ca*ca+cb*cb);
k=f(f(2.309999942779541*(1-ba)+2.7090001106262207*ba)+f(f(f(f(ca/cc)*bf)+f(f(f(cb/cc)*bv-f(bz/cc)*bx)*bd))*f(.09000000357627869*(1-ba)+.15000000596046448*ba)));
}else{
{
if(bb<.6899999976158142){
m=f(2.0999999046325684*f(.9200000166893005*(1-ba)+.3799999952316284*ba));
}else{
const cd=ak+-1640531527|0;
const ce=ak+1013904242|0;
const cf=imul(cd^cd>>>16,2146121005);
const cg=imul(ce^ce>>>16,2146121005);
const ch=imul(cf^cf>>>15,-2073254261);
const cj=imul(cg^cg>>>15,-2073254261);
const ck=f(f((f(f((ch^ch>>>16)>>>8>>>0)/16777216)<.5?-1:1)*.6000000238418579)*.550000011920929);
const cm=f(f((cj^cj>>>16)>>>8>>>0)/16777216)<.5?1:0;
const cn=f(ck-ck);
const cp=f(1.3860000371932983-.03999999910593033);
const cq=f(f(f(-.6200000047683716*(1-cm)+.6000000238418579*cm)*1.25)-f(f(-.7400000095367432*(1-cm)+.6200000047683716*cm)*1.25));
const cu=sqrt(cn*cn+cp*cp+cq*cq);
const cv=f(cn/cu);
const cw=f(cp/cu);
const cx=f(cq/cu);
const cy=f(cw*1-cx*0);
const cz=f(cx*0-cv*1);
const da=f(cv*0-cw*0);
const db=sqrt(cy*cy+cz*cz+da*da);
m=f(f(.03999999910593033*(1-ba)+1.3860000371932983*ba)+f(f(f(f(cz/db)*bf)+f(f(f(da/db)*cv-f(cy/db)*cx)*bd))*f(.10999999940395355*(1-ba)+.20999999344348907*ba)));
}
}
k=m;
}
}
j=k;
}
}
h=j;
}
}
dc=unit(f(h/2.7090001106262207));
}
const dd=ak+2027808484|0;
const de=imul(dd^dd>>>16,2146121005);
const df=imul(de^de>>>15,-2073254261);
const dg=f(f((df^df>>>16)>>>8>>>0)/16777216);
{
dh=f(f(ae+f(af*dc))+f(ag*dg));
}
const dj=(ac&4)!==0?f(2+f(8*dg)):0;
g=true;
e=f(most(f(n-ah),.10000000149011612)+dj);
d=f(dj-dh);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=v;
R[i]=q;
return g;
}
function update18(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,aj=0,ak=0,am=0,an=0,eq=0,fp=0,fq=0,fx=0;
const ap=asInt(S[o+10]);
const aq=ap+1374496523|0;
const au=aq+-1640531527|0;
const av=imul(au^au>>>16,2146121005);
const aw=imul(av^av>>>15,-2073254261);
const ax=f(f((aw^aw>>>16)>>>8>>>0)/16777216);
{
const ay=ap+0|0;
const az=ay+-1640531527|0;
const ba=ay+1013904242|0;
const bb=ay+-626627285|0;
const bc=imul(az^az>>>16,2146121005);
const bd=imul(ba^ba>>>16,2146121005);
const be=imul(bb^bb>>>16,2146121005);
const bf=imul(bc^bc>>>15,-2073254261);
const bg=imul(bd^bd>>>15,-2073254261);
const bh=imul(be^be>>>15,-2073254261);
const bj=f(f((bf^bf>>>16)>>>8>>>0)/16777216);
const bk=f(f((bh^bh>>>16)>>>8>>>0)/16777216);
const bm=f(6.2831854820251465*f(f((bg^bg>>>16)>>>8>>>0)/16777216));
const bn=f(cos(bm));
const bp=f(sin(bm));
{
if(bk<.4099999964237213){
const bq=f(f(bj*2)-1);
const bu=f(f(sqrt(unit(f(1-f(f(bq*bq)*.8600000143051147)))))*f(1.0399999618530273-f(.10000000149011612*bq)));
const bv=f(bq*.800000011920929);
const bw=sqrt(bn*bn+bp*bp+bv*bv);
h=f(f(.6600000262260437*bu)*bn);
g=f(bn/bw);
e=f(f(bq*1.25)*.949999988079071);
d=f(bv/bw);
c=f(2.0999999046325684*f(.7900000214576721+f(f(.20000000298023224*bu)*bp)));
b=f(bp/bw);
a=.8600000143051147;
}else{
{
if(bk<.5699999928474426){
const bx=sqrt(0*0+.8819998502731323*.8819998502731323+.5249999761581421*.5249999761581421);
const bz=f(0/bx);
const ca=f(.8819998502731323/bx);
const cb=f(.5249999761581421/bx);
const cc=f(ca*1-cb*0);
const cd=f(cb*0-bz*1);
const ce=f(bz*0-ca*0);
const cf=sqrt(cc*cc+cd*cd+ce*ce);
const cg=f(cc/cf);
const ch=f(cd/cf);
const cj=f(ce/cf);
const ck=f(f(cg*bn)+f(f(ch*cb-cj*ca)*bp));
const cm=f(f(ch*bn)+f(f(cj*bz-cg*cb)*bp));
const cn=f(f(cj*bn)+f(f(cg*ca-ch*bz)*bp));
const cp=f(.3799999952316284*(1-bj)+.1599999964237213*bj);
j=f(f(f(0*(1-bj)+0*bj)+f(ck*cp))*.8500000238418579);
n=ck;
u=f(f(1*(1-bj)+1.524999976158142*bj)+f(cn*cp));
aa=cn;
ad=f(f(1.7640000581741333*(1-bj)+2.6459999084472656*bj)+f(cm*cp));
ag=cm;
ak=f(.949999988079071*(1-bj)+.800000011920929*bj);
}else{
{
if(bk<.6499999761581421){
const cq=sqrt(0*0+.3990001678466797*.3990001678466797+-.5749999284744263*-.5749999284744263);
const cu=f(0/cq);
const cv=f(.3990001678466797/cq);
const cw=f(-.5749999284744263/cq);
const cx=f(cv*1-cw*0);
const cy=f(cw*0-cu*1);
const cz=f(cu*0-cv*0);
const da=sqrt(cx*cx+cy*cy+cz*cz);
const db=f(cx/da);
const dc=f(cy/da);
const dd=f(cz/da);
const de=f(f(db*bn)+f(f(dc*cw-dd*cv)*bp));
const df=f(f(dc*bn)+f(f(dd*cu-db*cw)*bp));
const dg=f(f(dd*bn)+f(f(db*cv-dc*cu)*bp));
const dh=f(.09000000357627869*(1-bj)+.15000000596046448*bj);
k=f(f(0*(1-bj)+0*bj)+f(de*dh));
p=de;
v=f(f(2.0999999046325684*(1-bj)+1.524999976158142*bj)+f(dg*dh));
ab=dg;
ae=f(f(2.309999942779541*(1-bj)+2.7090001106262207*bj)+f(df*dh));
ah=df;
am=.6800000071525574;
}else{
{
if(bk<.6899999976158142){
m=f(.05999999865889549*bn);
q=bn;
w=f(f(-1.25*f(.9200000166893005*(1-f(bj*f(2-bj)))+1.159999966621399*f(bj*f(2-bj))))+f(.05999999865889549*bp));
ac=bp;
af=f(2.0999999046325684*f(.9200000166893005*(1-bj)+.3799999952316284*bj));
aj=0;
an=.41999998688697815;
}else{
const dj=aq+1013904242|0;
const dk=imul(dj^dj>>>16,2146121005);
const dm=imul(dk^dk>>>15,-2073254261);
const dn=f(f((ax<.5?-1:1)*.6000000238418579)*.550000011920929);
const dp=f(f((dm^dm>>>16)>>>8>>>0)/16777216)<.5?1:0;
const dq=f(f(-.7400000095367432*(1-dp)+.6200000047683716*dp)*1.25);
const du=f(f(-.6200000047683716*(1-dp)+.6000000238418579*dp)*1.25);
const dv=f(dn-dn);
const dw=f(1.3860000371932983-.03999999910593033);
const dx=f(du-dq);
const dy=sqrt(dv*dv+dw*dw+dx*dx);
const dz=f(dv/dy);
const ea=f(dw/dy);
const eb=f(dx/dy);
const ec=f(ea*1-eb*0);
const ed=f(eb*0-dz*1);
const ee=f(dz*0-ea*0);
const ef=sqrt(ec*ec+ed*ed+ee*ee);
const eg=f(ec/ef);
const eh=f(ed/ef);
const ej=f(ee/ef);
const ek=f(f(eg*bn)+f(f(eh*eb-ej*ea)*bp));
const em=f(f(eh*bn)+f(f(ej*dz-eg*eb)*bp));
const en=f(f(ej*bn)+f(f(eg*ea-eh*dz)*bp));
const ep=f(.10999999940395355*(1-bj)+.20999999344348907*bj);
m=f(f(dn*(1-bj)+dn*bj)+f(ek*ep));
q=ek;
w=f(f(f(dq*(1-bj)+du*bj)+f(en*ep))-f(f(f(1-dp)*.11999999731779099)*f(sin(f(3.141590118408203*bj)))));
ac=en;
af=f(f(.03999999910593033*(1-bj)+1.3860000371932983*bj)+f(em*ep));
aj=em;
an=f(.46000000834465027*(1-bj)+.6399999856948853*bj);
}
}
k=m;
p=q;
v=w;
ab=ac;
ae=af;
ah=aj;
am=an;
}
}
j=k;
n=p;
u=v;
aa=ab;
ad=ae;
ag=ah;
ak=am;
}
}
h=j;
g=n;
e=u;
d=aa;
c=ad;
b=ag;
a=ak;
}
}
eq=unit(f(c/2.7090001106262207));
}
const eu=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const ev=f(S[o+3]+eu);
{
const ew=C[27];
const ex=aq+-626627285|0;
const ey=aq+2027808484|0;
const ez=imul(ex^ex>>>16,2146121005);
const fa=imul(ey^ey>>>16,2146121005);
const fb=imul(ez^ez>>>15,-2073254261);
const fc=imul(fa^fa>>>15,-2073254261);
const fd=((f(f(f(C[23]-18)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*f(f((fc^fc>>>16)>>>8>>>0)/16777216))):0;
const fe=f(ev-fd);
const ff=most(f(S[o+7]-fd),.0010000000474974513);
const fg=most(f(fe+0),0);
const fh=f(f(f(C[28]*f(.6000000238418579+f(.800000011920929*ax)))*f(f(1-f(exp(f(-3*fg))))/3))-f(C[29]*a));
const fj=unit(f(fg/ff));
const fk=unit(f(fj*1.399999976158142));
const fm=unit(f(f(eq-.6200000047683716)*4));
const fn=f(f(f(.75*unit(f(f(ew-.2199999988079071)*5.5)))*f(f(fk*fk)*f(3-f(2*fk))))*f(f(fm*fm)*f(3-f(2*fm))));
fp=f(f(h+f(g*fh))*f(1-f(1*fn)));
fq=f(f(e+f(d*fh))*f(1-f(0*fn)));
const fu=unit(f(fj*1.5));
const fv=unit(f(fe*9));
const fw=unit(f(f(unit(f(fe/ff))*2)-1));
fx=f(f(c+f(b*fh))+f(f(f(ew*fg)*f(f(fu*fu)*f(3-f(2*fu))))+f(f(f(C[30]*C[24])*a)*f(f(f(.699999988079071+f(.6000000238418579*f(f((fb^fb>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(fv*fv)*f(3-f(2*fv))))+1*f(f(fv*fv)*f(3-f(2*fv)))))*f(1*(1-f(f(fw*fw)*f(3-f(2*fw))))+.550000011920929*f(f(fw*fw)*f(3-f(2*fw))))))));
}
const fy=C[4];
const fz=C[5];
const ga=C[6];
const gb=C[7];
const gc=f(fp+0);
const gd=f(fx+0);
const ge=f(fq+0);
const gf=f(f(fz*ge-ga*gd)+f(gc*gb));
const gg=f(f(ga*gc-fy*ge)+f(gd*gb));
const gh=f(f(fy*gd-fz*gc)+f(ge*gb));
const gj=f(C[8]*C[19]);
const gk=f(f(fz*0-ga*0)+0);
const gm=f(f(ga*0-fy*0)+0);
const gn=f(f(fy*0-fz*0)+0);
const gp=f(C[1]+f(f(gc+f(f(fz*gh-ga*gg)*2))*gj));
const gq=f(C[2]+f(f(gd+f(f(ga*gf-fy*gh)*2))*gj));
const gu=f(C[3]+f(f(ge+f(f(fy*gg-fz*gf)*2))*gj));
const gv=f(f(0+f(f(fz*gn-ga*gm)*2))*gj);
const gw=f(f(0+f(f(ga*gk-fy*gn)*2))*gj);
const gx=f(f(0+f(f(fy*gm-fz*gk)*2))*gj);
const gy=f(S[o+8]+f(S[o+9]*eu));
S[o+0]=gp;
S[o+1]=gq;
S[o+2]=gu;
S[o+4]=gv;
S[o+5]=gw;
S[o+6]=gx;
S[o+3]=ev;
S[o+8]=gy;
return true;
}
function draw18(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,az=false,dx=0,dy=0,dz=0,ec=0,ed=0,ee=0;
{
const ab=asInt(S[o+10]);
{
const ac=ab+0|0;
const ad=ac+-626627285|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
const ag=f(f((af^af>>>16)>>>8>>>0)/16777216);
{
if(ag<.4099999964237213){
a=.8600000143051147;
}else{
const ah=ac+-1640531527|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=f(f((ak^ak>>>16)>>>8>>>0)/16777216);
{
if(ag<.5699999928474426){
v=f(.949999988079071*(1-am)+.800000011920929*am);
}else{
{
if(ag<.6499999761581421){
w=.6800000071525574;
}else{
{
if(ag<.6899999976158142){
aa=.41999998688697815;
}else{
aa=f(.46000000834465027*(1-am)+.6399999856948853*am);
}
}
w=aa;
}
}
v=w;
}
}
a=v;
}
}
}
const an=ab+1374496523|0;
const ap=an+2027808484|0;
const aq=imul(ap^ap>>>16,2146121005);
const au=imul(aq^aq>>>15,-2073254261);
const av=f(f(f(C[23]-18)*32)+.10000000149011612)|0;
const aw=(av&4)!==0;
const ax=aw?f(2+f(8*f(f((au^au>>>16)>>>8>>>0)/16777216))):0;
const ay=f(S[o+3]-ax);
az=true&&ay>=0;
const ba=L[0];
const bb=L[1];
const bc=L[2];
const bd=L[7];
{
if(bb>f(ba*1.0010000467300415)){
l7:{
const be=S[o+4];
const bf=S[o+5];
const bg=S[o+6];
const bh=most(f(sqrt(be*be+bf*bf+bg*bg)),.00009999999747378752);
const bj=f(bf/bh);
const bk=f(1-f(bj*bj));
const bm=f(cos(bd));
const bn=f(bj*.9900000095367432);
const bp=f(bm*bm);
const bq=f(sin(bd));
const bu=f(f(f(.019321000203490257*bq)*bq)+bp);
const bv=f(f(f(bm*bn)+f(sqrt(most(f(f(f(bp*bn)*bn)-f(bu*f(f(bn*bn)-f(f(bk*.13899999856948853)*.13899999856948853)))),0))))/bu);
{
if(bk<.019999999552965164||bv<.00009999999747378752){
m=bd;
u=unit(bv);
break l7;
}
}
const bw=f(be/bh);
const bx=f(bg/bh);
const bz=f(-bq*bv);
const ca=f(bm*bv);
const cb=f(S[o+0]-C[1]);
const cc=f(S[o+1]-C[2]);
const cd=f(S[o+2]-C[3]);
const ce=f(f(ca-bn)/.13899999856948853);
const cf=f(f(f(bz*bw)+f(ce*bx))/bk);
const cg=f(f(f(bz*bx)-f(ce*bw))/bk);
const ch=f(cb*-cg+cd*cf);
const cj=most(f(f(f(6+f(1.2000000476837158*f(sqrt(cb*cb+cc*cc+cd*cd))))+f(ch*.9900000095367432))-f(cc*.13899999856948853)),1);
const ck=f(f(ce*.9900000095367432)-f(bj*.13899999856948853));
const cm=f(bz-f(f(f(cb*cf+cd*cg)/cj)*ck));
const cn=f(ca-f(f(f(f(ch*.13899999856948853)+f(cc*.9900000095367432))/cj)*ck));
m=f(atan2(-cm,cn));
u=least(f(sqrt(cm*cm+cn*cn)),1);
}
k=m;
d=bc;
c=f(ba+f(f(bb-ba)*u));
b=ba;
}else{
k=bd;
d=bc;
c=bb;
b=ba;
}
}
const cp=C[15];
const cq=C[16];
const cu=C[17];
const cv=(av&8)!==0;
const cw=L[4];
const cx=L[5];
const cy=L[6];
{
if(cv||(av&16)!==0){
const cz=cp>.019999999552965164?cp:.019999999552965164;
const da=cq>.019999999552965164?cq:.019999999552965164;
const db=cu>.019999999552965164?cu:.019999999552965164;
const dc=cv?.20000000298023224:.5;
n=f(cy*f(f(1*(1-dc)+db*dc)/db));
p=f(cx*f(f(1*(1-dc)+da*dc)/da));
q=f(cw*f(f(1*(1-dc)+cz*dc)/cz));
}else{
n=cy;
p=cx;
q=cw;
}
}
{
if((av&2)!==0){
const dd=cp>.0020000000949949026?cp:.0020000000949949026;
const de=cq>.0020000000949949026?cq:.0020000000949949026;
const df=cu>.0020000000949949026?cu:.0020000000949949026;
h=f(n*f(f(pow(f(df/.027000000700354576),.6000000238418579))/df));
g=f(p*f(f(pow(f(de/.19499999284744263),.6000000238418579))/de));
e=f(q*f(f(pow(f(dd/1),.6000000238418579))/dd));
}else{
h=n;
g=p;
e=q;
}
}
const dg=unit(f(ay/most(f(S[o+7]-ax),.0010000000474974513)));
const dh=L[3];
{
if(aw){
j=f(dh*f(unit(f(f(ay*22)+.3499999940395355))*unit(f(f(1-dg)*2.5999999046325684))));
}else{
j=dh;
}
}
const dj=an+1013904242|0;
const dk=an+-626627285|0;
const dm=imul(dj^dj>>>16,2146121005);
const dn=imul(dk^dk>>>16,2146121005);
const dp=imul(dm^dm>>>15,-2073254261);
const dq=imul(dn^dn>>>15,-2073254261);
const du=unit(f(ay*9));
const dv=unit(f(f(dg*2)-1));
const dw=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((dq^dq>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(du*du)*f(3-f(2*du))))+1*f(f(du*du)*f(3-f(2*du)))))*f(1*(1-f(f(dv*dv)*f(3-f(2*dv))))+.550000011920929*f(f(dv*dv)*f(3-f(2*dv)))))*(true?a:1));
dx=f(b*dw);
dy=f(c*dw);
dz=f(d*dw);
const ea=unit(f(f(dg*1.25)-.20000000298023224));
const eb=f(f(.44999998807907104*(1-f(f((dp^dp>>>16)>>>8>>>0)/16777216))+1.350000023841858*f(f((dp^dp>>>16)>>>8>>>0)/16777216))*f(1.149999976158142*(1-f(f(ea*ea)*f(3-f(2*ea))))+.4000000059604645*f(f(ea*ea)*f(3-f(2*ea)))));
ec=f(e*eb);
ed=f(g*eb);
ee=f(h*eb);
}
L[0]=dx;
L[1]=dy;
L[2]=dz;
L[4]=ec;
L[5]=ed;
L[6]=ee;
L[3]=j;
L[7]=k;
return az;
}
function spawn19(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,af=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
{
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=f(f((ac^ac>>>16)>>>8>>>0)/16777216);
const ae=C[29];
{
af=f(C[28]*(1-ad)+ae*ad);
}
const ag=(v&4)!==0?f(2+f(8*ad)):0;
g=true;
e=f(most(f(h-ae),.10000000149011612)+ag);
d=f(ag-af);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update19(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ad=0,ae=0,af=0,ag=0,ah=0,fj=0,fk=0,fm=0,fn=0,fp=0,fv=0,fw=0,fx=0,ga=0,gb=0,gc=0,gd=0;
const aj=asInt(S[o+10]);
const ak=aj+1374496523|0;
const am=ak+-1640531527|0;
const an=ak+1013904242|0;
const ap=imul(am^am>>>16,2146121005);
const aq=imul(an^an>>>16,2146121005);
const au=imul(ap^ap>>>15,-2073254261);
const av=imul(aq^aq>>>15,-2073254261);
const aw=f(f((au^au>>>16)>>>8>>>0)/16777216);
const ax=f(f((av^av>>>16)>>>8>>>0)/16777216);
{
const ay=aj+0|0;
const az=ay+-1640531527|0;
const ba=ay+1013904242|0;
const bb=ay+-626627285|0;
const bc=imul(az^az>>>16,2146121005);
const bd=imul(ba^ba>>>16,2146121005);
const be=imul(bb^bb>>>16,2146121005);
const bf=imul(bc^bc>>>15,-2073254261);
const bg=imul(bd^bd>>>15,-2073254261);
const bh=imul(be^be>>>15,-2073254261);
const bj=f(f((bf^bf>>>16)>>>8>>>0)/16777216);
const bk=f(f((bh^bh>>>16)>>>8>>>0)/16777216);
const bm=f(6.2831854820251465*f(f((bg^bg>>>16)>>>8>>>0)/16777216));
const bn=f(cos(bm));
const bp=f(sin(bm));
{
if(bk<.4099999964237213){
const bq=f(f(bj*2)-1);
const bu=f(f(sqrt(unit(f(1-f(f(bq*bq)*.8600000143051147)))))*f(1.0399999618530273-f(.10000000149011612*bq)));
const bv=f(bq*.800000011920929);
const bw=sqrt(bn*bn+bp*bp+bv*bv);
g=f(f(.6600000262260437*bu)*bn);
e=f(bn/bw);
d=f(2.0999999046325684*f(.7900000214576721+f(f(.20000000298023224*bu)*bp)));
c=f(bp/bw);
b=f(f(bq*1.25)*.949999988079071);
a=f(bv/bw);
}else{
{
if(bk<.5699999928474426){
const bx=sqrt(0*0+.8819998502731323*.8819998502731323+.5249999761581421*.5249999761581421);
const bz=f(0/bx);
const ca=f(.8819998502731323/bx);
const cb=f(.5249999761581421/bx);
const cc=f(ca*1-cb*0);
const cd=f(cb*0-bz*1);
const ce=f(bz*0-ca*0);
const cf=sqrt(cc*cc+cd*cd+ce*ce);
const cg=f(cc/cf);
const ch=f(cd/cf);
const cj=f(ce/cf);
const ck=f(f(cg*bn)+f(f(ch*cb-cj*ca)*bp));
const cm=f(f(ch*bn)+f(f(cj*bz-cg*cb)*bp));
const cn=f(f(cj*bn)+f(f(cg*ca-ch*bz)*bp));
const cp=f(.3799999952316284*(1-bj)+.1599999964237213*bj);
h=f(f(f(0*(1-bj)+0*bj)+f(ck*cp))*.8500000238418579);
m=ck;
q=f(f(1.7640000581741333*(1-bj)+2.6459999084472656*bj)+f(cm*cp));
w=cm;
ac=f(f(1*(1-bj)+1.524999976158142*bj)+f(cn*cp));
af=cn;
}else{
{
if(bk<.6499999761581421){
const cq=sqrt(0*0+.3990001678466797*.3990001678466797+-.5749999284744263*-.5749999284744263);
const cu=f(0/cq);
const cv=f(.3990001678466797/cq);
const cw=f(-.5749999284744263/cq);
const cx=f(cv*1-cw*0);
const cy=f(cw*0-cu*1);
const cz=f(cu*0-cv*0);
const da=sqrt(cx*cx+cy*cy+cz*cz);
const db=f(cx/da);
const dc=f(cy/da);
const dd=f(cz/da);
const de=f(f(db*bn)+f(f(dc*cw-dd*cv)*bp));
const df=f(f(dc*bn)+f(f(dd*cu-db*cw)*bp));
const dg=f(f(dd*bn)+f(f(db*cv-dc*cu)*bp));
const dh=f(.09000000357627869*(1-bj)+.15000000596046448*bj);
j=f(f(0*(1-bj)+0*bj)+f(de*dh));
n=de;
u=f(f(2.309999942779541*(1-bj)+2.7090001106262207*bj)+f(df*dh));
aa=df;
ad=f(f(2.0999999046325684*(1-bj)+1.524999976158142*bj)+f(dg*dh));
ag=dg;
}else{
{
if(bk<.6899999976158142){
k=f(.05999999865889549*bn);
p=bn;
v=f(2.0999999046325684*f(.9200000166893005*(1-bj)+.3799999952316284*bj));
ab=0;
ae=f(f(-1.25*f(.9200000166893005*(1-f(bj*f(2-bj)))+1.159999966621399*f(bj*f(2-bj))))+f(.05999999865889549*bp));
ah=bp;
}else{
const dj=f(f((aw<.5?-1:1)*.6000000238418579)*.550000011920929);
const dk=ax<.5?1:0;
const dm=f(f(-.7400000095367432*(1-dk)+.6200000047683716*dk)*1.25);
const dn=f(f(-.6200000047683716*(1-dk)+.6000000238418579*dk)*1.25);
const dp=f(dj-dj);
const dq=f(1.3860000371932983-.03999999910593033);
const du=f(dn-dm);
const dv=sqrt(dp*dp+dq*dq+du*du);
const dw=f(dp/dv);
const dx=f(dq/dv);
const dy=f(du/dv);
const dz=f(dx*1-dy*0);
const ea=f(dy*0-dw*1);
const eb=f(dw*0-dx*0);
const ec=sqrt(dz*dz+ea*ea+eb*eb);
const ed=f(dz/ec);
const ee=f(ea/ec);
const ef=f(eb/ec);
const eg=f(f(ed*bn)+f(f(ee*dy-ef*dx)*bp));
const eh=f(f(ee*bn)+f(f(ef*dw-ed*dy)*bp));
const ej=f(f(ef*bn)+f(f(ed*dx-ee*dw)*bp));
const ek=f(.10999999940395355*(1-bj)+.20999999344348907*bj);
k=f(f(dj*(1-bj)+dj*bj)+f(eg*ek));
p=eg;
v=f(f(.03999999910593033*(1-bj)+1.3860000371932983*bj)+f(eh*ek));
ab=eh;
ae=f(f(f(dm*(1-bj)+dn*bj)+f(ej*ek))-f(f(f(1-dk)*.11999999731779099)*f(sin(f(3.141590118408203*bj)))));
ah=ej;
}
}
j=k;
n=p;
u=v;
aa=ab;
ad=ae;
ag=ah;
}
}
h=j;
m=n;
q=u;
w=aa;
ac=ad;
af=ag;
}
}
g=h;
e=m;
d=q;
c=w;
b=ac;
a=af;
}
}
}
const em=C[26];
const en=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const ep=f(S[o+3]+en);
const eq=ak+2027808484|0;
const eu=imul(eq^eq>>>16,2146121005);
const ev=imul(eu^eu>>>15,-2073254261);
const ew=f(f((ev^ev>>>16)>>>8>>>0)/16777216);
const ex=((f(f(f(C[23]-19)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*ew)):0;
const ey=f(ep-ex);
{
const ez=C[24];
const fa=ak+-626627285|0;
const fb=imul(fa^fa>>>16,2146121005);
const fc=imul(fb^fb>>>15,-2073254261);
const fd=f(f((fc^fc>>>16)>>>8>>>0)/16777216);
const fe=f(f(2*ax)-1);
const ff=f(sqrt(f(1-f(fe*fe))));
const fg=f(6.2831854820251465*fd);
const fh=f(f(.3499999940395355+f(f(.8999999761581421*aw)*aw))+f(.20000000298023224*fd));
fj=f(f(f(f(f(e*.699999988079071)+f(f(ff*f(cos(fg)))*.6000000238418579))*ez)*fh)+0);
fk=f(f(f(f(f(c*.699999988079071)+f(fe*.6000000238418579))*ez)*fh)+f(C[25]*f(.5+f(.699999988079071*fd))));
fm=f(f(f(f(f(a*.699999988079071)+f(f(ff*f(sin(fg)))*.6000000238418579))*ez)*fh)+0);
fn=C[27]>.05000000074505806?C[27]:.05000000074505806;
fp=-fn;
const fq=most(f(ey+0),0);
const fu=f(f(1-f(exp(f(fp*fq))))/fn);
fv=f(g+f(fj*fu));
fw=f(b+f(fm*fu));
fx=f(f(d+f(fk*fu))-f(f(em*f(fq-fu))/fn));
}
{
const fy=most(f(ey+.00800000037997961),0);
const fz=f(f(1-f(exp(f(fp*fy))))/fn);
ga=f(g+f(fj*fz));
gb=f(b+f(fm*fz));
gc=f(f(d+f(fk*fz))-f(f(em*f(fy-fz))/fn));
}
{
gd=f(C[30]*unit(f(ey/most(f(S[o+7]-ex),.0010000000474974513))));
}
const ge=C[4];
const gf=C[5];
const gg=C[6];
const gh=C[7];
const gj=f(5*ew);
const gk=f(f(f(fv*.8999999761581421)+gj)+0);
const gm=f(f(f(fx*.8999999761581421)+gj)+f(f((ey>0?ey:0)*1.600000023841858)*.30000001192092896));
const gn=f(f(f(fw*.8999999761581421)+gj)+0);
const gp=f(gk+0);
const gq=f(gm+0);
const gu=f(gn+13.699999809265137);
const gv=f(gk+0);
const gw=f(gm+47.20000076293945);
const gx=f(gn+0);
const gy=f(gk+31.399999618530273);
const gz=f(gm+0);
const ha=f(gn+0);
const hb=f(fv+f(f(f(f(noise(f(gp+0),f(gq+.10000000149011612),f(gu+0))-noise(f(gp-0),f(gq-.10000000149011612),f(gu-0)))-f(noise(f(gv+0),f(gw+0),f(gx+.10000000149011612))-noise(f(gv-0),f(gw-0),f(gx-.10000000149011612))))/.20000000298023224)*gd));
const hc=f(fw+f(f(f(f(noise(f(gv+.10000000149011612),f(gw+0),f(gx+0))-noise(f(gv-.10000000149011612),f(gw-0),f(gx-0)))-f(noise(f(gy+0),f(gz+.10000000149011612),f(ha+0))-noise(f(gy-0),f(gz-.10000000149011612),f(ha-0))))/.20000000298023224)*gd));
const hd=most(f(fx+f(f(f(f(noise(f(gy+0),f(gz+0),f(ha+.10000000149011612))-noise(f(gy-0),f(gz-0),f(ha-.10000000149011612)))-f(noise(f(gp+.10000000149011612),f(gq+0),f(gu+0))-noise(f(gp-.10000000149011612),f(gq-0),f(gu-0))))/.20000000298023224)*gd)),.029999999329447746);
const he=f(f(gf*hc-gg*hd)+f(hb*gh));
const hf=f(f(gg*hb-ge*hc)+f(hd*gh));
const hg=f(f(ge*hd-gf*hb)+f(hc*gh));
const hh=f(C[8]*C[19]);
const hj=f(f(ga-fv)*125);
const hk=f(f(gc-fx)*125);
const hm=f(f(gb-fw)*125);
const hn=f(f(gf*hm-gg*hk)+f(hj*gh));
const hp=f(f(gg*hj-ge*hm)+f(hk*gh));
const hq=f(f(ge*hk-gf*hj)+f(hm*gh));
const hu=f(C[1]+f(f(hb+f(f(gf*hg-gg*hf)*2))*hh));
const hv=f(C[2]+f(f(hd+f(f(gg*he-ge*hg)*2))*hh));
const hw=f(C[3]+f(f(hc+f(f(ge*hf-gf*he)*2))*hh));
const hx=f(f(hj+f(f(gf*hq-gg*hp)*2))*hh);
const hy=f(f(hk+f(f(gg*hn-ge*hq)*2))*hh);
const hz=f(f(hm+f(f(ge*hp-gf*hn)*2))*hh);
const ja=f(S[o+8]+f(S[o+9]*en));
S[o+0]=hu;
S[o+1]=hv;
S[o+2]=hw;
S[o+4]=hx;
S[o+5]=hy;
S[o+6]=hz;
S[o+3]=ep;
S[o+8]=ja;
return true;
}
function draw19(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ag=false,dc=0,dd=0,de=0,dg=0,dh=0,dj=0;
{
const u=asInt(S[o+10])+1374496523|0;
const v=u+2027808484|0;
const w=imul(v^v>>>16,2146121005);
const aa=imul(w^w>>>15,-2073254261);
const ab=f(f((aa^aa>>>16)>>>8>>>0)/16777216);
const ac=f(f(f(C[23]-19)*32)+.10000000149011612)|0;
const ad=(ac&4)!==0;
const ae=ad?f(2+f(8*ab)):0;
const af=f(S[o+3]-ae);
ag=true&&af>=0;
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[7];
{
if(aj>f(ah*1.0010000467300415)){
l2:{
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=most(f(sqrt(an*an+ap*ap+aq*aq)),.00009999999747378752);
const av=f(ap/au);
const aw=f(1-f(av*av));
const ax=f(cos(am));
const ay=f(av*.9900000095367432);
const az=f(ax*ax);
const ba=f(sin(am));
const bb=f(f(f(.019321000203490257*ba)*ba)+az);
const bc=f(f(f(ax*ay)+f(sqrt(most(f(f(f(az*ay)*ay)-f(bb*f(f(ay*ay)-f(f(aw*.13899999856948853)*.13899999856948853)))),0))))/bb);
{
if(aw<.019999999552965164||bc<.00009999999747378752){
k=am;
q=unit(bc);
break l2;
}
}
const bd=f(an/au);
const be=f(aq/au);
const bf=f(-ba*bc);
const bg=f(ax*bc);
const bh=f(S[o+0]-C[1]);
const bj=f(S[o+1]-C[2]);
const bk=f(S[o+2]-C[3]);
const bm=f(f(bg-ay)/.13899999856948853);
const bn=f(f(f(bf*bd)+f(bm*be))/aw);
const bp=f(f(f(bf*be)-f(bm*bd))/aw);
const bq=f(bh*-bp+bk*bn);
const bu=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bh*bh+bj*bj+bk*bk))))+f(bq*.9900000095367432))-f(bj*.13899999856948853)),1);
const bv=f(f(bm*.9900000095367432)-f(av*.13899999856948853));
const bw=f(bf-f(f(f(bh*bn+bk*bp)/bu)*bv));
const bx=f(bg-f(f(f(f(bq*.13899999856948853)+f(bj*.9900000095367432))/bu)*bv));
k=f(atan2(-bw,bx));
q=least(f(sqrt(bw*bw+bx*bx)),1);
}
j=k;
c=ak;
b=f(ah+f(f(aj-ah)*q));
a=ah;
}else{
j=am;
c=ak;
b=aj;
a=ah;
}
}
const bz=C[15];
const ca=C[16];
const cb=C[17];
const cc=(ac&8)!==0;
const cd=L[4];
const ce=L[5];
const cf=L[6];
{
if(cc||(ac&16)!==0){
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc?.20000000298023224:.5;
m=f(cf*f(f(1*(1-ck)+cj*ck)/cj));
n=f(ce*f(f(1*(1-ck)+ch*ck)/ch));
p=f(cd*f(f(1*(1-ck)+cg*ck)/cg));
}else{
m=cf;
n=ce;
p=cd;
}
}
{
if((ac&2)!==0){
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=L[3];
{
if(ad){
h=f(cq*f(unit(f(f(af*22)+.3499999940395355))*unit(f(f(1-unit(f(af/most(f(S[o+7]-ae),.0010000000474974513))))*2.5999999046325684))));
}else{
h=cq;
}
}
const cu=u+-1640531527|0;
const cv=u+1013904242|0;
const cw=imul(cu^cu>>>16,2146121005);
const cx=imul(cv^cv>>>16,2146121005);
const cy=imul(cw^cw>>>15,-2073254261);
const cz=imul(cx^cx>>>15,-2073254261);
const da=f(f((cz^cz>>>16)>>>8>>>0)/16777216);
const db=f(.550000011920929+f(f(.8999999761581421*da)*da));
dc=f(a*db);
dd=f(b*db);
de=f(c*db);
const df=f(.75+f(.25*f(sin(f(f(af*f(9+f(13*f(f((cy^cy>>>16)>>>8>>>0)/16777216))))+f(6.2831854820251465*ab))))));
dg=f(d*df);
dh=f(e*df);
dj=f(g*df);
}
L[0]=dc;
L[1]=dd;
L[2]=de;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=h;
L[7]=j;
return ag;
}
function spawn20(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,ab=0,am=0;
l0:{
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-20)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=C[27];
{
ab=f(aa+.029999999329447746);
}
const ac=asInt(n);
const ad=(ac+1374496523|0)+2027808484|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
const ag=f(f((af^af>>>16)>>>8>>>0)/16777216);
{
const ah=(ac+0|0)+-1640531527|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
am=f(f(aa*f(f((ak^ak>>>16)>>>8>>>0)/16777216))+f(.029999999329447746*ag));
}
const an=(v&4)!==0?f(2+f(8*ag)):0;
g=true;
e=f(most(f(h-ab),.10000000149011612)+an);
d=f(an-am);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update20(S,o,R,i,C,t){
let az=0,ba=0,bd=0;
const a=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const b=f(S[o+3]+a);
{
const c=C[25];
const d=C[28];
const e=C[30];
const g=asInt(S[o+10]);
const h=g+0|0;
const j=h+-1640531527|0;
const k=h+2027808484|0;
const m=imul(j^j>>>16,2146121005);
const n=imul(k^k>>>16,2146121005);
const p=imul(m^m>>>15,-2073254261);
const q=imul(n^n>>>15,-2073254261);
const u=f(f((p^p>>>16)>>>8>>>0)/16777216);
const v=f(f((q^q>>>16)>>>8>>>0)/16777216);
const w=g+1374496523|0;
const aa=w+-1640531527|0;
const ab=w+1013904242|0;
const ac=w+-626627285|0;
const ad=w+2027808484|0;
const ae=imul(aa^aa>>>16,2146121005);
const af=imul(ab^ab>>>16,2146121005);
const ag=imul(ac^ac>>>16,2146121005);
const ah=imul(ad^ad>>>16,2146121005);
const aj=imul(ae^ae>>>15,-2073254261);
const ak=imul(af^af>>>15,-2073254261);
const am=imul(ag^ag>>>15,-2073254261);
const an=imul(ah^ah>>>15,-2073254261);
const ap=f(f((am^am>>>16)>>>8>>>0)/16777216);
const aq=f(f((an^an>>>16)>>>8>>>0)/16777216);
const au=((f(f(f(C[23]-20)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*aq)):0;
const av=f(b-au);
const aw=unit(f(most(f(av+0),0)/most(f(C[27]*f(f(1.649999976158142+f(.25*aq))-u)),.05000000074505806)));
const ax=f(f(1*(1-u)+C[29]*u)*f(1-f(aw*aw)));
const ay=f(f(6.2831854820251465*(d<.5?v:f(f(f(floor(f(v*d))+.5)+f(e*f(f(f((ak^ak>>>16)>>>8>>>0)/16777216)-.5)))/d)))+f(C[26]*ax));
az=f(f(f(f(cos(ay))*c)*ax)+f(f(f(f(f(f((aj^aj>>>16)>>>8>>>0)/16777216)-.5)*.10000000149011612)*c)*e));
ba=f(f(f(f(sin(ay))*c)*ax)+f(f(f(f(ap-.5)*.10000000149011612)*c)*e));
const bb=unit(f(av*9));
const bc=unit(f(f(unit(f(av/most(f(S[o+7]-au),.0010000000474974513)))*2)-1));
bd=f(f(.41999998688697815*C[24])*f(f(f(.699999988079071+f(.6000000238418579*ap))*f(.6000000238418579*(1-f(f(bb*bb)*f(3-f(2*bb))))+1*f(f(bb*bb)*f(3-f(2*bb)))))*f(1*(1-f(f(bc*bc)*f(3-f(2*bc))))+.550000011920929*f(f(bc*bc)*f(3-f(2*bc))))));
}
const be=C[4];
const bf=C[5];
const bg=C[6];
const bh=C[7];
const bj=f(az+0);
const bk=f(bd+0);
const bm=f(ba+0);
const bn=f(f(bf*bm-bg*bk)+f(bj*bh));
const bp=f(f(bg*bj-be*bm)+f(bk*bh));
const bq=f(f(be*bk-bf*bj)+f(bm*bh));
const bu=f(C[8]*C[19]);
const bv=f(f(bf*0-bg*0)+0);
const bw=f(f(bg*0-be*0)+0);
const bx=f(f(be*0-bf*0)+0);
const bz=f(C[1]+f(f(bj+f(f(bf*bq-bg*bp)*2))*bu));
const ca=f(C[2]+f(f(bk+f(f(bg*bn-be*bq)*2))*bu));
const cb=f(C[3]+f(f(bm+f(f(be*bp-bf*bn)*2))*bu));
const cc=f(f(0+f(f(bf*bx-bg*bw)*2))*bu);
const cd=f(f(0+f(f(bg*bv-be*bx)*2))*bu);
const ce=f(f(0+f(f(be*bw-bf*bv)*2))*bu);
const cf=f(S[o+8]+f(S[o+9]*a));
S[o+0]=bz;
S[o+1]=ca;
S[o+2]=cb;
S[o+4]=cc;
S[o+5]=cd;
S[o+6]=ce;
S[o+3]=b;
S[o+8]=cf;
return true;
}
function draw20(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ah=false,dj=0,dk=0,dm=0,dq=0,du=0,dv=0,dx=0;
{
const u=asInt(S[o+10]);
const v=u+1374496523|0;
const w=v+2027808484|0;
const aa=imul(w^w>>>16,2146121005);
const ab=imul(aa^aa>>>15,-2073254261);
const ac=f(f((ab^ab>>>16)>>>8>>>0)/16777216);
const ad=f(f(f(C[23]-20)*32)+.10000000149011612)|0;
const ae=(ad&4)!==0;
const af=ae?f(2+f(8*ac)):0;
const ag=f(S[o+3]-af);
ah=true&&ag>=0;
const aj=L[0];
const ak=L[1];
const am=L[2];
const an=L[7];
{
if(ak>f(aj*1.0010000467300415)){
l2:{
const ap=S[o+4];
const aq=S[o+5];
const au=S[o+6];
const av=most(f(sqrt(ap*ap+aq*aq+au*au)),.00009999999747378752);
const aw=f(aq/av);
const ax=f(1-f(aw*aw));
const ay=f(cos(an));
const az=f(aw*.9900000095367432);
const ba=f(ay*ay);
const bb=f(sin(an));
const bc=f(f(f(.019321000203490257*bb)*bb)+ba);
const bd=f(f(f(ay*az)+f(sqrt(most(f(f(f(ba*az)*az)-f(bc*f(f(az*az)-f(f(ax*.13899999856948853)*.13899999856948853)))),0))))/bc);
{
if(ax<.019999999552965164||bd<.00009999999747378752){
k=an;
q=unit(bd);
break l2;
}
}
const be=f(ap/av);
const bf=f(au/av);
const bg=f(-bb*bd);
const bh=f(ay*bd);
const bj=f(S[o+0]-C[1]);
const bk=f(S[o+1]-C[2]);
const bm=f(S[o+2]-C[3]);
const bn=f(f(bh-az)/.13899999856948853);
const bp=f(f(f(bg*be)+f(bn*bf))/ax);
const bq=f(f(f(bg*bf)-f(bn*be))/ax);
const bu=f(bj*-bq+bm*bp);
const bv=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bj*bj+bk*bk+bm*bm))))+f(bu*.9900000095367432))-f(bk*.13899999856948853)),1);
const bw=f(f(bn*.9900000095367432)-f(aw*.13899999856948853));
const bx=f(bg-f(f(f(bj*bp+bm*bq)/bv)*bw));
const bz=f(bh-f(f(f(f(bu*.13899999856948853)+f(bk*.9900000095367432))/bv)*bw));
k=f(atan2(-bx,bz));
q=least(f(sqrt(bx*bx+bz*bz)),1);
}
j=k;
c=am;
b=f(aj+f(f(ak-aj)*q));
a=aj;
}else{
j=an;
c=am;
b=ak;
a=aj;
}
}
const ca=C[15];
const cb=C[16];
const cc=C[17];
const cd=(ad&8)!==0;
const ce=L[4];
const cf=L[5];
const cg=L[6];
{
if(cd||(ad&16)!==0){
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
if((ad&2)!==0){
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
const cu=unit(f(ag/most(f(S[o+7]-af),.0010000000474974513)));
const cv=L[3];
{
if(ae){
h=f(cv*f(unit(f(f(ag*22)+.3499999940395355))*unit(f(f(1-cu)*2.5999999046325684))));
}else{
h=cv;
}
}
const cw=(u+0|0)+-1640531527|0;
const cx=imul(cw^cw>>>16,2146121005);
const cy=imul(cx^cx>>>15,-2073254261);
const cz=v+1013904242|0;
const da=v+-626627285|0;
const db=imul(cz^cz>>>16,2146121005);
const dc=imul(da^da>>>16,2146121005);
const dd=imul(db^db>>>15,-2073254261);
const de=imul(dc^dc>>>15,-2073254261);
const df=unit(f(ag*9));
const dg=unit(f(f(cu*2)-1));
const dh=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((de^de>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(df*df)*f(3-f(2*df))))+1*f(f(df*df)*f(3-f(2*df)))))*f(1*(1-f(f(dg*dg)*f(3-f(2*dg))))+.550000011920929*f(f(dg*dg)*f(3-f(2*dg)))))*1);
dj=f(a*dh);
dk=f(b*dh);
dm=f(c*dh);
const dn=unit(f(f(cu*1.25)-.20000000298023224));
const dp=f(f(.44999998807907104*(1-f(f((dd^dd>>>16)>>>8>>>0)/16777216))+1.350000023841858*f(f((dd^dd>>>16)>>>8>>>0)/16777216))*f(1.149999976158142*(1-f(f(dn*dn)*f(3-f(2*dn))))+.4000000059604645*f(f(dn*dn)*f(3-f(2*dn)))));
dq=f(d*dp);
du=f(e*dp);
dv=f(g*dp);
const dw=unit(f(f(unit(f(ag/most(f(C[27]*f(f(1.649999976158142+f(.25*ac))-f(f((cy^cy>>>16)>>>8>>>0)/16777216))),.05000000074505806)))-.800000011920929)*5));
dx=f(h*f(1-f(f(dw*dw)*f(3-f(2*dw)))));
}
L[0]=dj;
L[1]=dk;
L[2]=dm;
L[4]=dq;
L[5]=du;
L[6]=dv;
L[3]=dx;
L[7]=j;
return ah;
}
function spawn21(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,ab=0,ag=0;
l0:{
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
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=C[27];
{
ab=true?aa:0;
}
const ac=asInt(n);
{
const ad=(ac+0|0)+-1640531527|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
ag=f(aa*f(f((af^af>>>16)>>>8>>>0)/16777216));
}
const ah=(ac+1374496523|0)+2027808484|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=(v&4)!==0?f(2+f(8*f(f((ak^ak>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-ab),.10000000149011612)+am);
d=f(am-ag);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update21(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,be=false,bg=0,bh=0,cf=0;
const h=C[24];
const j=C[26];
const k=C[30];
const m=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const n=f(S[o+3]+m);
const p=asInt(S[o+10]);
const q=p+1374496523|0;
const u=q+1013904242|0;
const v=q+-626627285|0;
const w=q+2027808484|0;
const aa=imul(u^u>>>16,2146121005);
const ab=imul(v^v>>>16,2146121005);
const ac=imul(w^w>>>16,2146121005);
const ad=imul(aa^aa>>>15,-2073254261);
const ae=imul(ab^ab>>>15,-2073254261);
const af=imul(ac^ac>>>15,-2073254261);
const ag=f(f((ad^ad>>>16)>>>8>>>0)/16777216);
const ah=f(f((ae^ae>>>16)>>>8>>>0)/16777216);
const aj=f(f((af^af>>>16)>>>8>>>0)/16777216);
const ak=((f(f(f(C[23]-21)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*aj)):0;
const am=f(n-ak);
const an=most(f(S[o+7]-ak),.0010000000474974513);
const ap=unit(f(am/an));
l0:{
const aq=p+0|0;
const au=aq+-1640531527|0;
const av=aq+2027808484|0;
const aw=imul(au^au>>>16,2146121005);
const ax=imul(av^av>>>16,2146121005);
const ay=imul(aw^aw>>>15,-2073254261);
const az=imul(ax^ax>>>15,-2073254261);
const ba=f(f((ay^ay>>>16)>>>8>>>0)/16777216);
const bb=q+-1640531527|0;
const bc=imul(bb^bb>>>16,2146121005);
const bd=imul(bc^bc>>>15,-2073254261);
be=k<=0;
const bf=C[29]>1?C[29]:1;
bg=f(6.2831854820251465*f(f(f(f(floor(f(f(f((az^az>>>16)>>>8>>>0)/16777216)*bf))+.5)/bf)+f(j*ba))+f(.05000000074505806*f(ag-.5))));
bh=f(f(C[25]*f(1*(1-ba)+C[28]*ba))*f(.8799999952316284+f(.23999999463558197*f(f((bd^bd>>>16)>>>8>>>0)/16777216))));
{
if(be){
const bj=unit(f(am*9));
const bk=unit(f(f(ap*2)-1));
c=f(f(cos(bg))*bh);
b=f(f(.41999998688697815*h)*f(f(f(.699999988079071+f(.6000000238418579*ah))*f(.6000000238418579*(1-f(f(bj*bj)*f(3-f(2*bj))))+1*f(f(bj*bj)*f(3-f(2*bj)))))*f(1*(1-f(f(bk*bk)*f(3-f(2*bk))))+.550000011920929*f(f(bk*bk)*f(3-f(2*bk))))));
a=f(f(sin(bg))*bh);
break l0;
}
}
const bm=most(f(am+0),0);
const bn=f(bg+f(f(f(sign(j)*2.5999999046325684)*f(f(1-f(exp(f(-1.399999976158142*bm))))/1.399999976158142))*f(.6000000238418579+f(.800000011920929*ah))));
const bp=unit(f(bm/an));
const bq=unit(f(bp*1.2999999523162842));
const bu=f(bh*f(1*(1-f(f(bq*bq)*f(3-f(2*bq))))+.550000011920929*f(f(bq*bq)*f(3-f(2*bq)))));
const bv=unit(f(bp*2));
c=f(f(cos(bn))*bu);
b=f(f(.05000000074505806+f(.25*aj))+f(f(f(k*f(.5+f(.8999999761581421*ag)))*bm)*f(.550000011920929+f(.44999998807907104*f(f(bv*bv)*f(3-f(2*bv)))))));
a=f(f(sin(bn))*bu);
}
l2:{
{
if(be){
const bw=unit(f(am*9));
const bx=unit(f(f(ap*2)-1));
g=f(f(cos(bg))*bh);
e=f(f(sin(bg))*bh);
d=f(f(.41999998688697815*h)*f(f(f(.699999988079071+f(.6000000238418579*ah))*f(.6000000238418579*(1-f(f(bw*bw)*f(3-f(2*bw))))+1*f(f(bw*bw)*f(3-f(2*bw)))))*f(1*(1-f(f(bx*bx)*f(3-f(2*bx))))+.550000011920929*f(f(bx*bx)*f(3-f(2*bx))))));
break l2;
}
}
const bz=most(f(am+.00800000037997961),0);
const ca=f(bg+f(f(f(sign(j)*2.5999999046325684)*f(f(1-f(exp(f(-1.399999976158142*bz))))/1.399999976158142))*f(.6000000238418579+f(.800000011920929*ah))));
const cb=unit(f(bz/an));
const cc=unit(f(cb*1.2999999523162842));
const cd=f(bh*f(1*(1-f(f(cc*cc)*f(3-f(2*cc))))+.550000011920929*f(f(cc*cc)*f(3-f(2*cc)))));
const ce=unit(f(cb*2));
g=f(f(cos(ca))*cd);
e=f(f(sin(ca))*cd);
d=f(f(.05000000074505806+f(.25*aj))+f(f(f(k*f(.5+f(.8999999761581421*ag)))*bz)*f(.550000011920929+f(.44999998807907104*f(f(ce*ce)*f(3-f(2*ce)))))));
}
{
cf=true&&k>0?f(.10000000149011612*ap):0;
}
const cg=C[4];
const ch=C[5];
const cj=C[6];
const ck=C[7];
const cm=f(5*aj);
const cn=f(f(f(c*.8999999761581421)+cm)+0);
const cp=f(f(f(b*.8999999761581421)+cm)+f(f((am>0?am:0)*1.600000023841858)*.30000001192092896));
const cq=f(f(f(a*.8999999761581421)+cm)+0);
const cu=f(cn+0);
const cv=f(cp+0);
const cw=f(cq+13.699999809265137);
const cx=f(cn+0);
const cy=f(cp+47.20000076293945);
const cz=f(cq+0);
const da=f(cn+31.399999618530273);
const db=f(cp+0);
const dc=f(cq+0);
const dd=f(c+f(f(f(f(noise(f(cu+0),f(cv+.10000000149011612),f(cw+0))-noise(f(cu-0),f(cv-.10000000149011612),f(cw-0)))-f(noise(f(cx+0),f(cy+0),f(cz+.10000000149011612))-noise(f(cx-0),f(cy-0),f(cz-.10000000149011612))))/.20000000298023224)*cf));
const de=f(b+f(f(f(f(noise(f(da+0),f(db+0),f(dc+.10000000149011612))-noise(f(da-0),f(db-0),f(dc-.10000000149011612)))-f(noise(f(cu+.10000000149011612),f(cv+0),f(cw+0))-noise(f(cu-.10000000149011612),f(cv-0),f(cw-0))))/.20000000298023224)*cf));
const df=f(a+f(f(f(f(noise(f(cx+.10000000149011612),f(cy+0),f(cz+0))-noise(f(cx-.10000000149011612),f(cy-0),f(cz-0)))-f(noise(f(da+0),f(db+.10000000149011612),f(dc+0))-noise(f(da-0),f(db-.10000000149011612),f(dc-0))))/.20000000298023224)*cf));
const dg=f(f(ch*df-cj*de)+f(dd*ck));
const dh=f(f(cj*dd-cg*df)+f(de*ck));
const dj=f(f(cg*de-ch*dd)+f(df*ck));
const dk=f(C[8]*C[19]);
const dm=f(f(g-c)*125);
const dn=f(f(d-b)*125);
const dp=f(f(e-a)*125);
const dq=f(f(ch*dp-cj*dn)+f(dm*ck));
const du=f(f(cj*dm-cg*dp)+f(dn*ck));
const dv=f(f(cg*dn-ch*dm)+f(dp*ck));
const dw=f(C[1]+f(f(dd+f(f(ch*dj-cj*dh)*2))*dk));
const dx=f(C[2]+f(f(de+f(f(cj*dg-cg*dj)*2))*dk));
const dy=f(C[3]+f(f(df+f(f(cg*dh-ch*dg)*2))*dk));
const dz=f(f(dm+f(f(ch*dv-cj*du)*2))*dk);
const ea=f(f(dn+f(f(cj*dq-cg*dv)*2))*dk);
const eb=f(f(dp+f(f(cg*du-ch*dq)*2))*dk);
const ec=f(S[o+8]+f(S[o+9]*m));
S[o+0]=dw;
S[o+1]=dx;
S[o+2]=dy;
S[o+4]=dz;
S[o+5]=ea;
S[o+6]=eb;
S[o+3]=n;
S[o+8]=ec;
return true;
}
function draw21(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,ab=0,ac=0,ap=false;
l0:{
const ad=asInt(S[o+10])+1374496523|0;
const ae=ad+2027808484|0;
const af=imul(ae^ae>>>16,2146121005);
const ag=imul(af^af>>>15,-2073254261);
const ah=f(f((ag^ag>>>16)>>>8>>>0)/16777216);
const aj=f(f(f(C[23]-21)*32)+.10000000149011612)|0;
const ak=(aj&4)!==0;
const am=ak?f(2+f(8*ah)):0;
const an=f(S[o+3]-am);
ap=true&&an>=0;
const aq=L[0];
const au=L[1];
const av=L[2];
const aw=L[7];
{
if(au>f(aq*1.0010000467300415)){
l2:{
const ax=S[o+4];
const ay=S[o+5];
const az=S[o+6];
const ba=most(f(sqrt(ax*ax+ay*ay+az*az)),.00009999999747378752);
const bb=f(ay/ba);
const bc=f(1-f(bb*bb));
const bd=f(cos(aw));
const be=f(bb*.9900000095367432);
const bf=f(bd*bd);
const bg=f(sin(aw));
const bh=f(f(f(.019321000203490257*bg)*bg)+bf);
const bj=f(f(f(bd*be)+f(sqrt(most(f(f(f(bf*be)*be)-f(bh*f(f(be*be)-f(f(bc*.13899999856948853)*.13899999856948853)))),0))))/bh);
{
if(bc<.019999999552965164||bj<.00009999999747378752){
k=aw;
ab=unit(bj);
break l2;
}
}
const bk=f(ax/ba);
const bm=f(az/ba);
const bn=f(-bg*bj);
const bp=f(bd*bj);
const bq=f(S[o+0]-C[1]);
const bu=f(S[o+1]-C[2]);
const bv=f(S[o+2]-C[3]);
const bw=f(f(bp-be)/.13899999856948853);
const bx=f(f(f(bn*bk)+f(bw*bm))/bc);
const bz=f(f(f(bn*bm)-f(bw*bk))/bc);
const ca=f(bq*-bz+bv*bx);
const cb=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bq*bq+bu*bu+bv*bv))))+f(ca*.9900000095367432))-f(bu*.13899999856948853)),1);
const cc=f(f(bw*.9900000095367432)-f(bb*.13899999856948853));
const cd=f(bn-f(f(f(bq*bx+bv*bz)/cb)*cc));
const ce=f(bp-f(f(f(f(ca*.13899999856948853)+f(bu*.9900000095367432))/cb)*cc));
k=f(atan2(-cd,ce));
ab=least(f(sqrt(cd*cd+ce*ce)),1);
}
j=k;
w=av;
aa=f(aq+f(f(au-aq)*ab));
ac=aq;
}else{
j=aw;
w=av;
aa=au;
ac=aq;
}
}
const cf=C[15];
const cg=C[16];
const ch=C[17];
const cj=(aj&8)!==0;
const ck=L[4];
const cm=L[5];
const cn=L[6];
{
if(cj||(aj&16)!==0){
const cp=cf>.019999999552965164?cf:.019999999552965164;
const cq=cg>.019999999552965164?cg:.019999999552965164;
const cu=ch>.019999999552965164?ch:.019999999552965164;
const cv=cj?.20000000298023224:.5;
n=f(cn*f(f(1*(1-cv)+cu*cv)/cu));
q=f(cm*f(f(1*(1-cv)+cq*cv)/cq));
v=f(ck*f(f(1*(1-cv)+cp*cv)/cp));
}else{
n=cn;
q=cm;
v=ck;
}
}
{
if((aj&2)!==0){
const cw=cf>.0020000000949949026?cf:.0020000000949949026;
const cx=cg>.0020000000949949026?cg:.0020000000949949026;
const cy=ch>.0020000000949949026?ch:.0020000000949949026;
m=f(n*f(f(pow(f(cy/.027000000700354576),.6000000238418579))/cy));
p=f(q*f(f(pow(f(cx/.19499999284744263),.6000000238418579))/cx));
u=f(v*f(f(pow(f(cw/1),.6000000238418579))/cw));
}else{
m=n;
p=q;
u=v;
}
}
const cz=unit(f(an/most(f(S[o+7]-am),.0010000000474974513)));
const da=L[3];
{
if(ak){
h=f(da*f(unit(f(f(an*22)+.3499999940395355))*unit(f(f(1-cz)*2.5999999046325684))));
}else{
h=da;
}
}
const db=ad+1013904242|0;
const dc=imul(db^db>>>16,2146121005);
const dd=imul(dc^dc>>>15,-2073254261);
const de=f(f((dd^dd>>>16)>>>8>>>0)/16777216);
{
if(false||true&&C[30]<=0){
const df=ad+-626627285|0;
const dg=imul(df^df>>>16,2146121005);
const dh=imul(dg^dg>>>15,-2073254261);
const dj=unit(f(f(cz*1.25)-.20000000298023224));
const dk=f(f(.44999998807907104*(1-de)+1.350000023841858*de)*f(1.149999976158142*(1-f(f(dj*dj)*f(3-f(2*dj))))+.4000000059604645*f(f(dj*dj)*f(3-f(2*dj)))));
const dm=unit(f(an*9));
const dn=unit(f(f(cz*2)-1));
const dp=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((dh^dh>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(dm*dm)*f(3-f(2*dm))))+1*f(f(dm*dm)*f(3-f(2*dm)))))*f(1*(1-f(f(dn*dn)*f(3-f(2*dn))))+.550000011920929*f(f(dn*dn)*f(3-f(2*dn)))))*1);
g=f(m*dk);
e=f(p*dk);
d=f(u*dk);
c=f(w*dp);
b=f(aa*dp);
a=f(ac*dp);
break l0;
}
}
const dq=ad+-1640531527|0;
const du=imul(dq^dq>>>16,2146121005);
const dv=imul(du^du>>>15,-2073254261);
const dw=f(.75+f(.25*f(sin(f(f(an*f(9+f(13*f(f((dv^dv>>>16)>>>8>>>0)/16777216))))+f(6.2831854820251465*ah))))));
const dx=f(.550000011920929+f(f(.8999999761581421*de)*de));
g=f(m*dw);
e=f(p*dw);
d=f(u*dw);
c=f(w*dx);
b=f(aa*dx);
a=f(ac*dx);
}
L[0]=a;
L[1]=b;
L[2]=c;
L[4]=d;
L[5]=e;
L[6]=g;
L[3]=h;
L[7]=j;
return ap;
}
function spawn22(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0,ab=0,ag=0;
l0:{
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-22)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=C[29];
{
ab=false?C[27]:true?aa:0;
}
const ac=asInt(n);
{
const ad=(ac+0|0)+-1640531527|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
ag=f(aa*f(f((af^af>>>16)>>>8>>>0)/16777216));
}
const ah=(ac+1374496523|0)+2027808484|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=(v&4)!==0?f(2+f(8*f(f((ak^ak>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-ab),.10000000149011612)+am);
d=f(am-ag);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update22(S,o,R,i,C,t){
let av=0,ax=0,ba=0,bb=0,bc=0,be=0,bf=0,bg=0,bn=0,bp=0;
const a=C[25];
const b=C[26];
const c=C[30];
const d=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const e=f(S[o+3]+d);
const g=asInt(S[o+10]);
const h=g+1374496523|0;
const j=h+2027808484|0;
const k=imul(j^j>>>16,2146121005);
const m=imul(k^k>>>15,-2073254261);
const n=f(e-(((f(f(f(C[23]-22)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*f(f((m^m>>>16)>>>8>>>0)/16777216))):0));
{
const p=C[24];
const q=C[28];
const u=g+0|0;
const v=u+-1640531527|0;
const w=u+2027808484|0;
const aa=imul(v^v>>>16,2146121005);
const ab=imul(w^w>>>16,2146121005);
const ac=imul(aa^aa>>>15,-2073254261);
const ad=imul(ab^ab>>>15,-2073254261);
const ae=f(f((ac^ac>>>16)>>>8>>>0)/16777216);
const af=f(f((ad^ad>>>16)>>>8>>>0)/16777216);
const ag=h+-1640531527|0;
const ah=h+1013904242|0;
const aj=h+-626627285|0;
const ak=imul(ag^ag>>>16,2146121005);
const am=imul(ah^ah>>>16,2146121005);
const an=imul(aj^aj>>>16,2146121005);
const ap=imul(ak^ak>>>15,-2073254261);
const aq=imul(am^am>>>15,-2073254261);
const au=imul(an^an>>>15,-2073254261);
av=f(6.2831854820251465*(q<.5?af:f(f(f(floor(f(af*q))+.5)+f(.03999999910593033*f(f(f((aq^aq>>>16)>>>8>>>0)/16777216)-.5)))/q)));
const aw=most(f(n+0),0);
ax=C[27]>.009999999776482582?C[27]:.009999999776482582;
const ay=f(1-unit(f(aw/ax)));
const az=f(av+f(b*ay));
ba=f(f(f(f(f(f((au^au>>>16)>>>8>>>0)/16777216)-.5)*.30000001192092896)*p)*f(.30000001192092896+ae));
bb=f(.10000000149011612*p);
bc=f(6.2831854820251465*f(f(af*q)+f(.6000000238418579*ae)));
const bd=f(f(a*f(c*(1-ay)+1*ay))+f(ba+f(bb*f(sin(f(f(11*aw)+bc))))));
be=f(f(cos(az))*bd);
bf=f(f(.12999999523162842+f(f(.1599999964237213*f(f((ap^ap>>>16)>>>8>>>0)/16777216))*ae))*p);
bg=f(f(sin(az))*bd);
}
{
const bh=most(f(n+.00800000037997961),0);
const bj=f(1-unit(f(bh/ax)));
const bk=f(av+f(b*bj));
const bm=f(f(a*f(c*(1-bj)+1*bj))+f(ba+f(bb*f(sin(f(f(11*bh)+bc))))));
bn=f(f(cos(bk))*bm);
bp=f(f(sin(bk))*bm);
}
const bq=C[4];
const bu=C[5];
const bv=C[6];
const bw=C[7];
const bx=f(be+0);
const bz=f(bf+0);
const ca=f(bg+0);
const cb=f(f(bu*ca-bv*bz)+f(bx*bw));
const cc=f(f(bv*bx-bq*ca)+f(bz*bw));
const cd=f(f(bq*bz-bu*bx)+f(ca*bw));
const ce=f(C[8]*C[19]);
const cf=f(f(bn-be)*125);
const cg=f(f(bf-bf)*125);
const ch=f(f(bp-bg)*125);
const cj=f(f(bu*ch-bv*cg)+f(cf*bw));
const ck=f(f(bv*cf-bq*ch)+f(cg*bw));
const cm=f(f(bq*cg-bu*cf)+f(ch*bw));
const cn=f(C[1]+f(f(bx+f(f(bu*cd-bv*cc)*2))*ce));
const cp=f(C[2]+f(f(bz+f(f(bv*cb-bq*cd)*2))*ce));
const cq=f(C[3]+f(f(ca+f(f(bq*cc-bu*cb)*2))*ce));
const cu=f(f(cf+f(f(bu*cm-bv*ck)*2))*ce);
const cv=f(f(cg+f(f(bv*cj-bq*cm)*2))*ce);
const cw=f(f(ch+f(f(bq*ck-bu*cj)*2))*ce);
const cx=f(S[o+8]+f(S[o+9]*d));
S[o+0]=cn;
S[o+1]=cp;
S[o+2]=cq;
S[o+4]=cu;
S[o+5]=cv;
S[o+6]=cw;
S[o+3]=e;
S[o+8]=cx;
return true;
}
function draw22(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,ag=false,dc=0,dd=0,de=0,dg=0,dh=0,dj=0,dm=0,dn=0;
{
const u=asInt(S[o+10]);
const v=u+1374496523|0;
const w=v+2027808484|0;
const aa=imul(w^w>>>16,2146121005);
const ab=imul(aa^aa>>>15,-2073254261);
const ac=f(f(f(C[23]-22)*32)+.10000000149011612)|0;
const ad=(ac&4)!==0;
const ae=ad?f(2+f(8*f(f((ab^ab>>>16)>>>8>>>0)/16777216))):0;
const af=f(S[o+3]-ae);
ag=true&&af>=0;
const ah=L[0];
const aj=L[1];
const ak=L[2];
const am=L[7];
{
if(aj>f(ah*1.0010000467300415)){
l2:{
const an=S[o+4];
const ap=S[o+5];
const aq=S[o+6];
const au=most(f(sqrt(an*an+ap*ap+aq*aq)),.00009999999747378752);
const av=f(ap/au);
const aw=f(1-f(av*av));
const ax=f(cos(am));
const ay=f(av*.9900000095367432);
const az=f(ax*ax);
const ba=f(sin(am));
const bb=f(f(f(.019321000203490257*ba)*ba)+az);
const bc=f(f(f(ax*ay)+f(sqrt(most(f(f(f(az*ay)*ay)-f(bb*f(f(ay*ay)-f(f(aw*.13899999856948853)*.13899999856948853)))),0))))/bb);
{
if(aw<.019999999552965164||bc<.00009999999747378752){
k=am;
q=unit(bc);
break l2;
}
}
const bd=f(an/au);
const be=f(aq/au);
const bf=f(-ba*bc);
const bg=f(ax*bc);
const bh=f(S[o+0]-C[1]);
const bj=f(S[o+1]-C[2]);
const bk=f(S[o+2]-C[3]);
const bm=f(f(bg-ay)/.13899999856948853);
const bn=f(f(f(bf*bd)+f(bm*be))/aw);
const bp=f(f(f(bf*be)-f(bm*bd))/aw);
const bq=f(bh*-bp+bk*bn);
const bu=most(f(f(f(6+f(1.2000000476837158*f(sqrt(bh*bh+bj*bj+bk*bk))))+f(bq*.9900000095367432))-f(bj*.13899999856948853)),1);
const bv=f(f(bm*.9900000095367432)-f(av*.13899999856948853));
const bw=f(bf-f(f(f(bh*bn+bk*bp)/bu)*bv));
const bx=f(bg-f(f(f(f(bq*.13899999856948853)+f(bj*.9900000095367432))/bu)*bv));
k=f(atan2(-bw,bx));
q=least(f(sqrt(bw*bw+bx*bx)),1);
}
j=k;
c=ak;
b=f(ah+f(f(aj-ah)*q));
a=ah;
}else{
j=am;
c=ak;
b=aj;
a=ah;
}
}
const bz=C[15];
const ca=C[16];
const cb=C[17];
const cc=(ac&8)!==0;
const cd=L[4];
const ce=L[5];
const cf=L[6];
{
if(cc||(ac&16)!==0){
const cg=bz>.019999999552965164?bz:.019999999552965164;
const ch=ca>.019999999552965164?ca:.019999999552965164;
const cj=cb>.019999999552965164?cb:.019999999552965164;
const ck=cc?.20000000298023224:.5;
m=f(cf*f(f(1*(1-ck)+cj*ck)/cj));
n=f(ce*f(f(1*(1-ck)+ch*ck)/ch));
p=f(cd*f(f(1*(1-ck)+cg*ck)/cg));
}else{
m=cf;
n=ce;
p=cd;
}
}
{
if((ac&2)!==0){
const cm=bz>.0020000000949949026?bz:.0020000000949949026;
const cn=ca>.0020000000949949026?ca:.0020000000949949026;
const cp=cb>.0020000000949949026?cb:.0020000000949949026;
g=f(m*f(f(pow(f(cp/.027000000700354576),.6000000238418579))/cp));
e=f(n*f(f(pow(f(cn/.19499999284744263),.6000000238418579))/cn));
d=f(p*f(f(pow(f(cm/1),.6000000238418579))/cm));
}else{
g=m;
e=n;
d=p;
}
}
const cq=L[3];
{
if(ad){
h=f(cq*f(unit(f(f(af*22)+.3499999940395355))*unit(f(f(1-unit(f(af/most(f(S[o+7]-ae),.0010000000474974513))))*2.5999999046325684))));
}else{
h=cq;
}
}
const cu=(u+0|0)+-1640531527|0;
const cv=imul(cu^cu>>>16,2146121005);
const cw=imul(cv^cv>>>15,-2073254261);
const cx=f(f((cw^cw>>>16)>>>8>>>0)/16777216);
const cy=v+1013904242|0;
const cz=imul(cy^cy>>>16,2146121005);
const da=imul(cz^cz>>>15,-2073254261);
const db=f(f(1*(1-cx)+.3799999952316284*cx)*f(.6499999761581421+f(.6000000238418579*f(f((da^da>>>16)>>>8>>>0)/16777216))));
dc=f(a*db);
dd=f(b*db);
de=f(c*db);
const df=f(1.149999976158142*(1-cx)+.550000011920929*cx);
dg=f(d*df);
dh=f(e*df);
dj=f(g*df);
const dk=unit(f(f(f(af/(C[27]>.009999999776482582?C[27]:.009999999776482582))-.9200000166893005)*10));
dm=f(h*f(1-f(f(dk*dk)*f(3-f(2*dk)))));
dn=f(j+3.1415927410125732);
}
L[0]=dc;
L[1]=dd;
L[2]=de;
L[4]=dg;
L[5]=dh;
L[6]=dj;
L[3]=dm;
L[7]=dn;
return ag;
}
function spawn23(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=false,k=0,n=0;
l0:{
const h=S[o+7];
const j=R[i];
k=imul(j,747796405)+-1403630843|0;
const m=imul((j>>>(((j>>>28)+4|0)&31)|0)^j,277803737);
n=f(f((m>>>22^m)>>>0)*2.3283064365386963e-10);
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-23)*32)+.10000000149011612)|0;
const w=p>q&&q>u&&p>f(2.5*u);
{
if((v&2)!==0&&!w||(v&1)!==0&&w){
g=false;
e=h;
d=S[o+3];
c=S[o+6];
b=S[o+5];
a=S[o+4];
break l0;
}
}
const aa=(asInt(n)+1374496523|0)+2027808484|0;
const ab=imul(aa^aa>>>16,2146121005);
const ac=imul(ab^ab>>>15,-2073254261);
const ad=(v&4)!==0?f(2+f(8*f(f((ac^ac>>>16)>>>8>>>0)/16777216))):0;
g=true;
e=f(most(f(h-0),.10000000149011612)+ad);
d=f(ad-0);
c=0;
b=0;
a=0;
}
S[o+4]=a;
S[o+5]=b;
S[o+6]=c;
S[o+3]=d;
S[o+7]=e;
S[o+10]=n;
R[i]=k;
return g;
}
function update23(S,o,R,i,C,t){
let au=0,ax=0,ay=0;
const a=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const b=f(S[o+3]+a);
{
const c=C[26];
const d=asInt(S[o+10]);
const e=d+0|0;
const g=e+-1640531527|0;
const h=e+1013904242|0;
const j=e+2027808484|0;
const k=imul(g^g>>>16,2146121005);
const m=imul(h^h>>>16,2146121005);
const n=imul(j^j>>>16,2146121005);
const p=imul(k^k>>>15,-2073254261);
const q=imul(m^m>>>15,-2073254261);
const u=imul(n^n>>>15,-2073254261);
const v=f(f((p^p>>>16)>>>8>>>0)/16777216);
const w=d+1374496523|0;
const aa=w+-626627285|0;
const ab=w+2027808484|0;
const ac=imul(aa^aa>>>16,2146121005);
const ad=imul(ab^ab>>>16,2146121005);
const ae=imul(ac^ac>>>15,-2073254261);
const af=imul(ad^ad>>>15,-2073254261);
const ag=((f(f(f(C[23]-23)*32)+.10000000149011612)|0)&4)!==0?f(2+f(8*f(f((af^af>>>16)>>>8>>>0)/16777216))):0;
const ah=f(b-ag);
const aj=floor(f(f(f((u^u>>>16)>>>8>>>0)/16777216)*c));
const ak=f(aj*12.989800453186035);
const am=f(f(2.4000000953674316*aj)+f(.800000011920929*f(part(f(f(sin(f(ak+1.5169999599456787)))*437.5849914550781)))));
const an=f(f(C[25]*f(sqrt(f(f(aj+.3499999940395355)/c))))*f(.8500000238418579+f(.25*f(part(f(f(sin(f(ak+2.9109997749328613)))*437.5849914550781))))));
const ap=f(6.2831854820251465*f(f((q^q>>>16)>>>8>>>0)/16777216));
const aq=f(C[27]*f(sqrt(v)));
au=f(f(f(cos(am))*an)+f(f(cos(ap))*aq));
const av=unit(f(ah*9));
const aw=unit(f(f(unit(f(ah/most(f(S[o+7]-ag),.0010000000474974513)))*2)-1));
ax=f(f(.029999999329447746+f(.009999999776482582*v))+f(f(f(C[28]*C[24])*f(f(f(.699999988079071+f(.6000000238418579*f(f((ae^ae>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(av*av)*f(3-f(2*av))))+1*f(f(av*av)*f(3-f(2*av)))))*f(1*(1-f(f(aw*aw)*f(3-f(2*aw))))+.550000011920929*f(f(aw*aw)*f(3-f(2*aw))))))*f(f(.6000000238418579+f(.75*f(part(f(f(sin(f(ak+2.172999858856201)))*437.5849914550781)))))*(1-C[29])+1*C[29])));
ay=f(f(f(sin(am))*an)+f(f(sin(ap))*aq));
}
const az=C[4];
const ba=C[5];
const bb=C[6];
const bc=C[7];
const bd=f(au+0);
const be=f(ax+0);
const bf=f(ay+0);
const bg=f(f(ba*bf-bb*be)+f(bd*bc));
const bh=f(f(bb*bd-az*bf)+f(be*bc));
const bj=f(f(az*be-ba*bd)+f(bf*bc));
const bk=f(C[8]*C[19]);
const bm=f(f(ba*0-bb*0)+0);
const bn=f(f(bb*0-az*0)+0);
const bp=f(f(az*0-ba*0)+0);
const bq=f(C[1]+f(f(bd+f(f(ba*bj-bb*bh)*2))*bk));
const bu=f(C[2]+f(f(be+f(f(bb*bg-az*bj)*2))*bk));
const bv=f(C[3]+f(f(bf+f(f(az*bh-ba*bg)*2))*bk));
const bw=f(f(0+f(f(ba*bp-bb*bn)*2))*bk);
const bx=f(f(0+f(f(bb*bm-az*bp)*2))*bk);
const bz=f(f(0+f(f(az*bn-ba*bm)*2))*bk);
const ca=f(S[o+8]+f(S[o+9]*a));
S[o+0]=bq;
S[o+1]=bu;
S[o+2]=bv;
S[o+4]=bw;
S[o+5]=bx;
S[o+6]=bz;
S[o+3]=b;
S[o+8]=ca;
return true;
}
function draw23(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0,aa=0,az=false,ea=0,eb=0,ec=0,ef=0,eg=0,eh=0;
{
const ab=asInt(S[o+10]);
const ac=ab+0|0;
{
const ad=ac+-626627285|0;
const ae=imul(ad^ad>>>16,2146121005);
const af=imul(ae^ae>>>15,-2073254261);
const ag=f(f((af^af>>>16)>>>8>>>0)/16777216);
{
if(ag<.4099999964237213){
a=.8600000143051147;
}else{
const ah=ac+-1640531527|0;
const aj=imul(ah^ah>>>16,2146121005);
const ak=imul(aj^aj>>>15,-2073254261);
const am=f(f((ak^ak>>>16)>>>8>>>0)/16777216);
{
if(ag<.5699999928474426){
v=f(.949999988079071*(1-am)+.800000011920929*am);
}else{
{
if(ag<.6499999761581421){
w=.6800000071525574;
}else{
{
if(ag<.6899999976158142){
aa=.41999998688697815;
}else{
aa=f(.46000000834465027*(1-am)+.6399999856948853*am);
}
}
w=aa;
}
}
v=w;
}
}
a=v;
}
}
}
const an=ab+1374496523|0;
const ap=an+2027808484|0;
const aq=imul(ap^ap>>>16,2146121005);
const au=imul(aq^aq>>>15,-2073254261);
const av=f(f(f(C[23]-23)*32)+.10000000149011612)|0;
const aw=(av&4)!==0;
const ax=aw?f(2+f(8*f(f((au^au>>>16)>>>8>>>0)/16777216))):0;
const ay=f(S[o+3]-ax);
az=true&&ay>=0;
const ba=L[0];
const bb=L[1];
const bc=L[2];
const bd=L[7];
{
if(bb>f(ba*1.0010000467300415)){
l7:{
const be=S[o+4];
const bf=S[o+5];
const bg=S[o+6];
const bh=most(f(sqrt(be*be+bf*bf+bg*bg)),.00009999999747378752);
const bj=f(bf/bh);
const bk=f(1-f(bj*bj));
const bm=f(cos(bd));
const bn=f(bj*.9900000095367432);
const bp=f(bm*bm);
const bq=f(sin(bd));
const bu=f(f(f(.019321000203490257*bq)*bq)+bp);
const bv=f(f(f(bm*bn)+f(sqrt(most(f(f(f(bp*bn)*bn)-f(bu*f(f(bn*bn)-f(f(bk*.13899999856948853)*.13899999856948853)))),0))))/bu);
{
if(bk<.019999999552965164||bv<.00009999999747378752){
m=bd;
u=unit(bv);
break l7;
}
}
const bw=f(be/bh);
const bx=f(bg/bh);
const bz=f(-bq*bv);
const ca=f(bm*bv);
const cb=f(S[o+0]-C[1]);
const cc=f(S[o+1]-C[2]);
const cd=f(S[o+2]-C[3]);
const ce=f(f(ca-bn)/.13899999856948853);
const cf=f(f(f(bz*bw)+f(ce*bx))/bk);
const cg=f(f(f(bz*bx)-f(ce*bw))/bk);
const ch=f(cb*-cg+cd*cf);
const cj=most(f(f(f(6+f(1.2000000476837158*f(sqrt(cb*cb+cc*cc+cd*cd))))+f(ch*.9900000095367432))-f(cc*.13899999856948853)),1);
const ck=f(f(ce*.9900000095367432)-f(bj*.13899999856948853));
const cm=f(bz-f(f(f(cb*cf+cd*cg)/cj)*ck));
const cn=f(ca-f(f(f(f(ch*.13899999856948853)+f(cc*.9900000095367432))/cj)*ck));
m=f(atan2(-cm,cn));
u=least(f(sqrt(cm*cm+cn*cn)),1);
}
k=m;
d=bc;
c=f(ba+f(f(bb-ba)*u));
b=ba;
}else{
k=bd;
d=bc;
c=bb;
b=ba;
}
}
const cp=C[15];
const cq=C[16];
const cu=C[17];
const cv=(av&8)!==0;
const cw=L[4];
const cx=L[5];
const cy=L[6];
{
if(cv||(av&16)!==0){
const cz=cp>.019999999552965164?cp:.019999999552965164;
const da=cq>.019999999552965164?cq:.019999999552965164;
const db=cu>.019999999552965164?cu:.019999999552965164;
const dc=cv?.20000000298023224:.5;
n=f(cy*f(f(1*(1-dc)+db*dc)/db));
p=f(cx*f(f(1*(1-dc)+da*dc)/da));
q=f(cw*f(f(1*(1-dc)+cz*dc)/cz));
}else{
n=cy;
p=cx;
q=cw;
}
}
{
if((av&2)!==0){
const dd=cp>.0020000000949949026?cp:.0020000000949949026;
const de=cq>.0020000000949949026?cq:.0020000000949949026;
const df=cu>.0020000000949949026?cu:.0020000000949949026;
h=f(n*f(f(pow(f(df/.027000000700354576),.6000000238418579))/df));
g=f(p*f(f(pow(f(de/.19499999284744263),.6000000238418579))/de));
e=f(q*f(f(pow(f(dd/1),.6000000238418579))/dd));
}else{
h=n;
g=p;
e=q;
}
}
const dg=unit(f(ay/most(f(S[o+7]-ax),.0010000000474974513)));
const dh=L[3];
{
if(aw){
j=f(dh*f(unit(f(f(ay*22)+.3499999940395355))*unit(f(f(1-dg)*2.5999999046325684))));
}else{
j=dh;
}
}
const dj=ac+2027808484|0;
const dk=imul(dj^dj>>>16,2146121005);
const dm=imul(dk^dk>>>15,-2073254261);
const dn=an+1013904242|0;
const dp=an+-626627285|0;
const dq=imul(dn^dn>>>16,2146121005);
const du=imul(dp^dp>>>16,2146121005);
const dv=imul(dq^dq>>>15,-2073254261);
const dw=imul(du^du>>>15,-2073254261);
const dx=unit(f(ay*9));
const dy=unit(f(f(dg*2)-1));
const dz=f(f(f(f(.699999988079071+f(.6000000238418579*f(f((dw^dw>>>16)>>>8>>>0)/16777216)))*f(.6000000238418579*(1-f(f(dx*dx)*f(3-f(2*dx))))+1*f(f(dx*dx)*f(3-f(2*dx)))))*f(1*(1-f(f(dy*dy)*f(3-f(2*dy))))+.550000011920929*f(f(dy*dy)*f(3-f(2*dy)))))*(false?a:true?f(f(.6000000238418579+f(.75*f(part(f(f(sin(f(f(floor(f(f(f((dm^dm>>>16)>>>8>>>0)/16777216)*C[26]))*12.989800453186035)+2.172999858856201)))*437.5849914550781)))))*(1-C[29])+1*C[29]):1));
ea=f(b*dz);
eb=f(c*dz);
ec=f(d*dz);
const ed=unit(f(f(dg*1.25)-.20000000298023224));
const ee=f(f(.44999998807907104*(1-f(f((dv^dv>>>16)>>>8>>>0)/16777216))+1.350000023841858*f(f((dv^dv>>>16)>>>8>>>0)/16777216))*f(1.149999976158142*(1-f(f(ed*ed)*f(3-f(2*ed))))+.4000000059604645*f(f(ed*ed)*f(3-f(2*ed)))));
ef=f(e*ee);
eg=f(g*ee);
eh=f(h*ee);
}
L[0]=ea;
L[1]=eb;
L[2]=ec;
L[4]=ef;
L[5]=eg;
L[6]=eh;
L[3]=j;
L[7]=k;
return az;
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
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn1,update1,draw1],2:[spawn2,update2,draw2],3:[spawn3,update3,draw3],4:[spawn4,update4,draw4],5:[spawn5,update5,draw5],6:[spawn6,update6,draw6],7:[spawn7,update7,draw7],16:[spawn16,update16,draw16],17:[spawn17,update17,draw17],18:[spawn18,update18,draw18],19:[spawn19,update19,draw19],20:[spawn20,update20,draw20],21:[spawn21,update21,draw21],22:[spawn22,update22,draw22],23:[spawn23,update23,draw23]};
