// @ts-nocheck
// Written by tools/effect-builder/import.mjs from the library's shaders/build/motion-flow.spv. Do not edit.
const f=Math.fround;
const sin=Math.sin;
const cos=Math.cos;
const atan2=Math.atan2;
const pow=Math.pow;
const sqrt=Math.sqrt;
const floor=Math.floor;
const imul=Math.imul;
const part=(x)=>x-Math.floor(x);
const unit=(x)=>x>0?x<1?x:1:0;
const most=(x,y)=>x>y||y!==y?x:y;
const least=(x,y)=>x<y||y!==y?x:y;
function spawn0(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=false,q=0,v=0;
l0:{
const n=S[o+7];
const p=R[i];
q=imul(p,747796405)+-1403630843|0;
const u=imul((p>>>(((p>>>28)+4|0)&31)|0)^p,277803737);
v=f(f((u>>>22^u)>>>0)*2.3283064365386963e-10);
const w=C[15];
const aa=C[16];
const ab=C[17];
const ac=f(f(f(C[23]-0)*32)+.10000000149011612)|0;
const ad=w>aa&&aa>ab&&w>f(2.5*ab);
{
if((ac&2)!==0&&!ad||(ac&1)!==0&&ad){
m=false;
k=S[o+9];
j=n;
h=S[o+3];
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const ae=f(part(f(v*2309.429931640625)));
const af=C[24];
const ag=C[28];
const ah=false?ag>0?f(floor(f(4*ae))*ag):f(f(floor(f(16*ae))*100)+.5):(ac&4)!==0?f(8*ae):0;
const aj=f(6.2831854820251465*v);
const ak=f(sqrt(f(part(f(v*127.62999725341797)))));
const am=f(C[8]*C[19]);
m=true;
k=0;
j=f(n+ah);
h=ah;
g=0;
e=0;
d=0;
c=f(C[3]+f(f(f(f(sin(aj))*af)*ak)*am));
b=f(C[2]+f(C[25]*am));
a=f(C[1]+f(f(f(f(cos(aj))*af)*ak)*am));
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
S[o+10]=v;
R[i]=q;
return m;
}
function update0(S,o,R,i,C,t){
const a=S[o+9];
const b=S[o+10];
const c=C[0];
const d=C[20];
const e=C[28];
const g=f(c*f((d>.05000000074505806?d:.05000000074505806)-1));
const h=f(S[o+3]+g);
const j=f(part(f(b*2309.429931640625)));
const k=false?e>0?f(floor(f(4*j))*e):f(f(floor(f(16*j))*100)+.5):((f(f(f(C[23]-0)*32)+.10000000149011612)|0)&4)!==0?f(8*j):0;
const m=most(f(h-k),0);
const n=unit(f(m/most(f(S[o+7]-k),.0010000000474974513)));
const p=f(f(f(.41999998688697815*C[29])*f(.6499999761581421+f(.699999988079071*f(part(f(f(b*41.16999816894531)+f(f(part(f(b*127.62999725341797)))*3.0999999046325684)))))))*f(1-f(f(.3499999940395355*(1-unit(f(m/(C[27]>.009999999776482582?C[27]:.009999999776482582))))+1*unit(f(m/(C[27]>.009999999776482582?C[27]:.009999999776482582))))*f(1*(1-f(n*n))+e*f(n*n)))));
const q=f(S[o+1]+f(f(f(f(C[26]*(d>.05000000074505806?d:.05000000074505806))*c)-f(p-a))*f(C[8]*C[19])));
const u=f(S[o+8]+f(a*g));
S[o+1]=q;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=h;
S[o+8]=u;
S[o+9]=p;
return true;
}
function draw0(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0;
const j=L[4];
const k=L[5];
const m=L[6];
const n=C[15];
const p=C[16];
const q=C[17];
const u=f(f(f(C[23]-0)*32)+.10000000149011612)|0;
const v=(u&8)!==0;
{
if(v||(u&16)!==0){
const w=n>.019999999552965164?n:.019999999552965164;
const aa=p>.019999999552965164?p:.019999999552965164;
const ab=q>.019999999552965164?q:.019999999552965164;
const ac=v?.20000000298023224:.5;
e=f(m*f(f(1*(1-ac)+ab*ac)/ab));
g=f(k*f(f(1*(1-ac)+aa*ac)/aa));
h=f(j*f(f(1*(1-ac)+w*ac)/w));
}else{
e=m;
g=k;
h=j;
}
}
const ad=(u&2)!==0;
{
if(ad){
const ae=n>.0020000000949949026?n:.0020000000949949026;
const af=p>.0020000000949949026?p:.0020000000949949026;
const ag=q>.0020000000949949026?q:.0020000000949949026;
c=f(e*f(f(pow(f(ag/.027000000700354576),.6000000238418579))/ag));
b=f(g*f(f(pow(f(af/.19499999284744263),.6000000238418579))/af));
a=f(h*f(f(pow(f(ae/1),.6000000238418579))/ae));
}else{
c=e;
b=g;
a=h;
}
}
const ah=L[3];
const aj=S[o+10];
const ak=f(part(f(aj*2309.429931640625)));
const am=C[27];
const an=C[28];
const ap=(u&4)!==0;
const aq=false?an>0?f(floor(f(4*ak))*an):f(f(floor(f(16*ak))*100)+.5):ap?f(8*ak):0;
const au=most(f(S[o+3]-aq),0);
const av=unit(f(au/most(f(S[o+7]-aq),.0010000000474974513)));
{
if(ap||ad||(u&1)!==0||v){
d=f(ah*f(unit(f(unit(f(au/(am>.009999999776482582?am:.009999999776482582)))*2))*unit(f(f(1-av)*3))));
}else{
d=ah;
}
}
const aw=f(part(f(aj*127.62999725341797)));
const ax=f(f(.6499999761581421+f(.699999988079071*f(part(f(f(aj*41.16999816894531)+f(aw*3.0999999046325684))))))*f(f(.3499999940395355*(1-unit(f(au/(am>.009999999776482582?am:.009999999776482582))))+1*unit(f(au/(am>.009999999776482582?am:.009999999776482582))))*f(1*(1-f(av*av))+an*f(av*av))));
const ay=f(.800000011920929+f(.4000000059604645*aw));
const az=f(L[0]*ax);
const ba=f(L[1]*ax);
const bb=f(L[2]*ax);
const bc=f(a*ay);
const bd=f(b*ay);
const be=f(c*ay);
L[0]=az;
L[1]=ba;
L[2]=bb;
L[4]=bc;
L[5]=bd;
L[6]=be;
L[3]=d;
return true;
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
const aa=f(part(f(n*2309.429931640625)));
const ab=C[28];
const ac=true?ab>0?f(floor(f(4*aa))*ab):f(f(floor(f(16*aa))*100)+.5):(v&4)!==0?f(8*aa):0;
g=true;
e=f(h+ac);
d=ac;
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
const a=S[o+10];
const b=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const c=f(part(f(a*127.62999725341797)));
const d=f(6.2831854820251465*a);
const e=f(cos(d));
const g=C[28]<.00009999999747378752?0:1;
const h=f(C[24]*f(1*(1-g)+f(.8999999761581421+f(.14000000059604645*f(sin(f(2.9000000953674316*c)))))*g));
const j=f(sin(d));
const k=f(C[8]*C[19]);
const m=f(C[1]+f(f(e*h)*k));
const n=f(C[2]+f(f(C[25]+f(C[26]*c))*k));
const p=f(C[3]+f(f(j*h)*k));
const q=f(e*g);
const u=f(0*g);
const v=f(j*g);
const w=f(S[o+3]+b);
const aa=f(S[o+8]+f(S[o+9]*b));
S[o+0]=m;
S[o+1]=n;
S[o+2]=p;
S[o+4]=q;
S[o+5]=u;
S[o+6]=v;
S[o+3]=w;
S[o+8]=aa;
return true;
}
function draw1(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=0,n=0,p=0,q=0,u=0,v=0,w=0;
l0:{
const aa=C[15];
const ab=C[16];
const ac=C[17];
const ad=f(f(f(C[23]-1)*32)+.10000000149011612)|0;
const ae=(ad&8)!==0;
const af=L[4];
const ag=L[5];
const ah=L[6];
{
if(ae||(ad&16)!==0){
const aj=aa>.019999999552965164?aa:.019999999552965164;
const ak=ab>.019999999552965164?ab:.019999999552965164;
const am=ac>.019999999552965164?ac:.019999999552965164;
const an=ae?.20000000298023224:.5;
n=f(ah*f(f(1*(1-an)+am*an)/am));
q=f(ag*f(f(1*(1-an)+ak*an)/ak));
v=f(af*f(f(1*(1-an)+aj*an)/aj));
}else{
n=ah;
q=ag;
v=af;
}
}
{
if((ad&2)!==0){
const ap=aa>.0020000000949949026?aa:.0020000000949949026;
const aq=ab>.0020000000949949026?ab:.0020000000949949026;
const au=ac>.0020000000949949026?ac:.0020000000949949026;
m=f(n*f(f(pow(f(au/.027000000700354576),.6000000238418579))/au));
p=f(q*f(f(pow(f(aq/.19499999284744263),.6000000238418579))/aq));
u=f(v*f(f(pow(f(ap/1),.6000000238418579))/ap));
}else{
m=n;
p=q;
u=v;
}
}
const av=S[o+10];
const aw=f(part(f(av*127.62999725341797)));
const ax=f(part(f(av*2309.429931640625)));
const ay=f(part(f(f(av*41.16999816894531)+f(aw*3.0999999046325684))));
const az=C[28];
const ba=true?az>0?f(floor(f(4*ax))*az):f(f(floor(f(16*ax))*100)+.5):(ad&4)!==0?f(8*ax):0;
const bb=unit(f(most(f(S[o+3]-ba),0)/most(f(S[o+7]-ba),.0010000000474974513)));
const bc=L[0];
const bd=L[3];
const be=L[7];
{
if(az>0){
l4:{
const bf=S[o+4];
const bg=S[o+5];
const bh=S[o+6];
const bj=most(f(sqrt(bf*bf+bg*bg+bh*bh)),.00009999999747378752);
const bk=f(bg/bj);
const bm=f(1-f(bk*bk));
const bn=f(cos(be));
const bp=f(bk*.9900000095367432);
const bq=f(bn*bn);
const bu=f(sin(be));
const bv=f(f(f(.019321000203490257*bu)*bu)+bq);
const bw=f(f(f(bn*bp)+f(sqrt(most(f(f(f(bq*bp)*bp)-f(bv*f(f(bp*bp)-f(f(bm*.13899999856948853)*.13899999856948853)))),0))))/bv);
{
if(bm<.019999999552965164||bw<.00009999999747378752){
k=be;
w=unit(bw);
break l4;
}
}
const bx=f(bf/bj);
const bz=f(bh/bj);
const ca=f(-bu*bw);
const cb=f(bn*bw);
const cc=f(S[o+0]-C[1]);
const cd=f(S[o+1]-C[2]);
const ce=f(S[o+2]-C[3]);
const cf=f(f(cb-bp)/.13899999856948853);
const cg=f(f(f(ca*bx)+f(cf*bz))/bm);
const ch=f(f(f(ca*bz)-f(cf*bx))/bm);
const cj=f(cc*-ch+ce*cg);
const ck=most(f(f(f(6+f(1.2000000476837158*f(sqrt(cc*cc+cd*cd+ce*ce))))+f(cj*.9900000095367432))-f(cd*.13899999856948853)),1);
const cm=f(f(cf*.9900000095367432)-f(bk*.13899999856948853));
const cn=f(ca-f(f(f(cc*cg+ce*ch)/ck)*cm));
const cp=f(cb-f(f(f(f(cj*.13899999856948853)+f(cd*.9900000095367432))/ck)*cm));
k=f(atan2(-cn,cp));
w=least(f(sqrt(cn*cn+cp*cp)),1);
}
const cq=f(.8500000238418579+f(.30000001192092896*aw));
const cu=f(bc*f(.75+f(.5*ay)));
j=k;
h=f(bd*f(unit(f(bb*4))*unit(f(f(1-bb)*4))));
g=f(m*cq);
e=f(p*cq);
d=f(u*cq);
c=cu;
b=f(cu*f(1*(1-f(w*w))+.14000000059604645*f(w*w)));
a=cu;
break l0;
}
}
const cv=f(sin(f(3.141590118408203*bb)));
const cw=f(cv*cv);
const cx=f(f(C[27]*cw)*cw);
const cy=f(.699999988079071+f(.6000000238418579*ay));
j=f(be+f(f(ay-.5)*1.2000000476837158));
h=f(bd*unit(f(cw*2.200000047683716)));
g=f(m*f(f(.05000000074505806*(1-cw)+1*cw)+f(.8999999761581421*cx)));
e=f(p*f(f(.10000000149011612*(1-cw)+1*cw)+f(.6000000238418579*cx)));
d=f(u*f(f(.3499999940395355*(1-cw)+1*cw)+f(.20000000298023224*cx)));
c=f(L[2]*cy);
b=f(L[1]*cy);
a=f(bc*cy);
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
function spawn2(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=false,q=0,v=0;
l0:{
const n=S[o+7];
const p=R[i];
q=imul(p,747796405)+-1403630843|0;
const u=imul((p>>>(((p>>>28)+4|0)&31)|0)^p,277803737);
v=f(f((u>>>22^u)>>>0)*2.3283064365386963e-10);
const w=C[15];
const aa=C[16];
const ab=C[17];
const ac=f(f(f(C[23]-2)*32)+.10000000149011612)|0;
const ad=w>aa&&aa>ab&&w>f(2.5*ab);
{
if((ac&2)!==0&&!ad||(ac&1)!==0&&ad){
m=false;
k=S[o+9];
j=n;
h=S[o+3];
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const ae=f(part(f(v*2309.429931640625)));
const af=C[28];
const ag=false?af>0?f(floor(f(4*ae))*af):f(f(floor(f(16*ae))*100)+.5):(ac&4)!==0?f(8*ae):0;
m=true;
k=0;
j=f(n+ag);
h=ag;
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
S[o+10]=v;
R[i]=q;
return m;
}
function update2(S,o,R,i,C,t){
let a=0,b=false,c=false,m=0,n=0,v=0,w=0,aa=0;
{
const d=C[0];
const e=C[20];
const g=C[28];
const h=S[o+9];
const j=S[o+10];
const k=f(d*f((e>.05000000074505806?e:.05000000074505806)-1));
m=f(S[o+3]+k);
n=f(S[o+8]+f(h*k));
const p=f(part(f(j*2309.429931640625)));
const q=f(f(6.2831854820251465*j)+f(5*most(f(m-(false?g>0?f(floor(f(4*p))*g):f(f(floor(f(16*p))*100)+.5):((f(f(f(C[23]-2)*32)+.10000000149011612)|0)&4)!==0?f(8*p):0)),0)));
const u=f(C[8]*C[19]);
v=f(C[1]+f(f(f(cos(q))*g)*u));
w=f(C[2]+f(f(C[24]+f(.009999999776482582*j))*u));
aa=f(C[3]+f(f(f(sin(q))*g)*u));
{
if(C[25]>.5&&d>0){
const ab=f(v-S[o+0]);
const ac=f(w-S[o+1]);
const ad=f(aa-S[o+2]);
const ae=f(sqrt(ab*ab+ac*ac+ad*ad))<f(.004000000189989805+f(f(f(f(6*g)*u)*(e>.05000000074505806?e:.05000000074505806))*d))?f(h+d):0;
{
if(ae>1){
c=false;
}else{
c=true;
}
}
b=c;
a=ae;
}else{
b=true;
a=h;
}
}
}
S[o+0]=v;
S[o+1]=w;
S[o+2]=aa;
S[o+4]=0;
S[o+5]=0;
S[o+6]=0;
S[o+3]=m;
S[o+8]=n;
S[o+9]=a;
return b;
}
function draw2(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,an=0,ap=0,aq=0,au=0,av=0,aw=false;
{
const h=L[4];
const j=L[5];
const k=L[6];
const m=C[15];
const n=C[16];
const p=C[17];
const q=f(f(f(C[23]-2)*32)+.10000000149011612)|0;
const u=(q&8)!==0;
{
if(u||(q&16)!==0){
const v=m>.019999999552965164?m:.019999999552965164;
const w=n>.019999999552965164?n:.019999999552965164;
const aa=p>.019999999552965164?p:.019999999552965164;
const ab=u?.20000000298023224:.5;
d=f(k*f(f(1*(1-ab)+aa*ab)/aa));
e=f(j*f(f(1*(1-ab)+w*ab)/w));
g=f(h*f(f(1*(1-ab)+v*ab)/v));
}else{
d=k;
e=j;
g=h;
}
}
{
if((q&2)!==0){
const ac=m>.0020000000949949026?m:.0020000000949949026;
const ad=n>.0020000000949949026?n:.0020000000949949026;
const ae=p>.0020000000949949026?p:.0020000000949949026;
c=f(d*f(f(pow(f(ae/.027000000700354576),.6000000238418579))/ae));
b=f(e*f(f(pow(f(ad/.19499999284744263),.6000000238418579))/ad));
a=f(g*f(f(pow(f(ac/1),.6000000238418579))/ac));
}else{
c=d;
b=e;
a=g;
}
}
const af=f(part(f(S[o+10]*2309.429931640625)));
const ag=C[26];
const ah=C[28];
const aj=false?ah>0?f(floor(f(4*af))*ah):f(f(floor(f(16*af))*100)+.5):(q&4)!==0?f(8*af):0;
const ak=most(f(S[o+3]-aj),0);
const am=f(.4000000059604645*(1-(ag>0?unit(f(ak/ag)):1))+1*(ag>0?unit(f(ak/ag)):1));
an=f(L[0]*am);
ap=f(L[1]*am);
aq=f(L[2]*am);
au=f(L[3]*f(unit(f(ak*25))*unit(f(f(most(f(S[o+7]-aj),.0010000000474974513)-ak)*8))));
av=f(L[7]+f(C[27]*ak));
aw=true&&!(C[25]>.5&&S[o+9]>.07999999821186066);
}
L[0]=an;
L[1]=ap;
L[2]=aq;
L[4]=a;
L[5]=b;
L[6]=c;
L[3]=au;
L[7]=av;
return aw;
}
function spawn3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=false,q=0,v=0;
l0:{
const n=S[o+7];
const p=R[i];
q=imul(p,747796405)+-1403630843|0;
const u=imul((p>>>(((p>>>28)+4|0)&31)|0)^p,277803737);
v=f(f((u>>>22^u)>>>0)*2.3283064365386963e-10);
const w=C[15];
const aa=C[16];
const ab=C[17];
const ac=f(f(f(C[23]-3)*32)+.10000000149011612)|0;
const ad=w>aa&&aa>ab&&w>f(2.5*ab);
{
if((ac&2)!==0&&!ad||(ac&1)!==0&&ad){
m=false;
k=S[o+9];
j=n;
h=S[o+3];
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const ae=f(part(f(v*2309.429931640625)));
const af=C[4];
const ag=C[5];
const ah=C[6];
const aj=C[7];
const ak=C[24];
const am=C[28];
const an=false?am>0?f(floor(f(4*ae))*am):f(f(floor(f(16*ae))*100)+.5):(ac&4)!==0?f(8*ae):0;
const ap=f(f(ag*-1-ah*0)+f(0*aj));
const aq=f(f(ah*0-af*-1)+f(0*aj));
const au=f(f(af*0-ag*0)+f(-1*aj));
const av=f(0+f(f(ag*au-ah*aq)*2));
const aw=f(0+f(f(ah*ap-af*au)*2));
const ax=f(-1+f(f(af*aq-ag*ap)*2));
const ay=f(C[8]*C[19]);
m=true;
k=.10000000149011612;
j=f(n+an);
h=an;
g=ax;
e=aw;
d=av;
c=f(C[3]+f(f(ax*ak)*ay));
b=f(C[2]+f(f(aw*ak)*ay));
a=f(C[1]+f(f(av*ak)*ay));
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
S[o+10]=v;
R[i]=q;
return m;
}
function update3(S,o,R,i,C,t){
let a=0,b=0,c=0,d=false,v=0,w=0,ba=0,bb=0,bc=0,bd=0,be=0,bf=0,bg=0;
{
const e=C[0];
const g=C[1];
const h=C[2];
const j=C[3];
const k=C[24];
const m=S[o+4];
const n=S[o+5];
const p=S[o+6];
const q=S[o+9];
const u=f(e*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
v=f(S[o+3]+u);
w=f(S[o+8]+f(q*u));
const aa=f(C[8]*C[19]);
const ab=sqrt(m*m+n*n+p*p);
const ac=-f(m/ab);
const ad=-f(n/ab);
const ae=-f(p/ab);
const af=f(g-f(S[o+0]+f(f(ac*k)*aa)));
const ag=f(h-f(S[o+1]+f(f(ad*k)*aa)));
const ah=f(j-f(S[o+2]+f(f(ae*k)*aa)));
const aj=f(sqrt(af*af+ag*ag+ah*ah));
{
if(aj>.009999999776482582){
const ak=q>.05000000074505806;
const am=f(af/aj);
const an=f(ag/aj);
const ap=f(ah/aj);
const aq=f(ac*0.5+am*.5);
const au=f(ad*0.5+an*.5);
const av=f(ae*0.5+ap*.5);
const aw=sqrt(aq*aq+au*au+av*av);
c=ak?ap:f(av/aw);
b=ak?an:f(au/aw);
a=ak?am:f(aq/aw);
}else{
c=ae;
b=ad;
a=ac;
}
}
const ax=f(af+f(m*e));
const ay=f(ag+f(n*e));
const az=f(ah+f(p*e));
ba=f(sqrt(ax*ax+ay*ay+az*az))>.009999999776482582||e<=0?0:f(q+e);
{
if(C[25]>.5&&ba>1){
d=false;
}else{
d=true;
}
}
bb=f(g-f(f(a*k)*aa));
bc=f(h-f(f(b*k)*aa));
bd=f(j-f(f(c*k)*aa));
be=-a;
bf=-b;
bg=-c;
}
S[o+0]=bb;
S[o+1]=bc;
S[o+2]=bd;
S[o+4]=be;
S[o+5]=bf;
S[o+6]=bg;
S[o+3]=v;
S[o+8]=w;
S[o+9]=ba;
return d;
}
function draw3(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,cd=0,ce=0,cf=0,cg=0,ch=false;
{
const k=L[4];
const m=L[5];
const n=L[6];
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-3)*32)+.10000000149011612)|0;
const w=(v&8)!==0;
{
if(w||(v&16)!==0){
const aa=p>.019999999552965164?p:.019999999552965164;
const ab=q>.019999999552965164?q:.019999999552965164;
const ac=u>.019999999552965164?u:.019999999552965164;
const ad=w?.20000000298023224:.5;
g=f(n*f(f(1*(1-ad)+ac*ad)/ac));
h=f(m*f(f(1*(1-ad)+ab*ad)/ab));
j=f(k*f(f(1*(1-ad)+aa*ad)/aa));
}else{
g=n;
h=m;
j=k;
}
}
{
if((v&2)!==0){
const ae=p>.0020000000949949026?p:.0020000000949949026;
const af=q>.0020000000949949026?q:.0020000000949949026;
const ag=u>.0020000000949949026?u:.0020000000949949026;
d=f(g*f(f(pow(f(ag/.027000000700354576),.6000000238418579))/ag));
c=f(h*f(f(pow(f(af/.19499999284744263),.6000000238418579))/af));
b=f(j*f(f(pow(f(ae/1),.6000000238418579))/ae));
}else{
d=g;
c=h;
b=j;
}
}
l3:{
const ah=L[7];
const aj=S[o+4];
const ak=S[o+5];
const am=S[o+6];
const an=most(f(sqrt(aj*aj+ak*ak+am*am)),.00009999999747378752);
const ap=f(ak/an);
const aq=f(1-f(ap*ap));
const au=f(cos(ah));
const av=f(ap*.9900000095367432);
const aw=f(au*au);
const ax=f(sin(ah));
const ay=f(f(f(.019321000203490257*ax)*ax)+aw);
const az=f(f(f(au*av)+f(sqrt(most(f(f(f(aw*av)*av)-f(ay*f(f(av*av)-f(f(aq*.13899999856948853)*.13899999856948853)))),0))))/ay);
{
if(aq<.019999999552965164||az<.00009999999747378752){
e=ah;
a=unit(az);
break l3;
}
}
const ba=f(aj/an);
const bb=f(am/an);
const bc=f(-ax*az);
const bd=f(au*az);
const be=f(S[o+0]-C[1]);
const bf=f(S[o+1]-C[2]);
const bg=f(S[o+2]-C[3]);
const bh=f(f(bd-av)/.13899999856948853);
const bj=f(f(f(bc*ba)+f(bh*bb))/aq);
const bk=f(f(f(bc*bb)-f(bh*ba))/aq);
const bm=f(be*-bk+bg*bj);
const bn=most(f(f(f(6+f(1.2000000476837158*f(sqrt(be*be+bf*bf+bg*bg))))+f(bm*.9900000095367432))-f(bf*.13899999856948853)),1);
const bp=f(f(bh*.9900000095367432)-f(ap*.13899999856948853));
const bq=f(bc-f(f(f(be*bj+bg*bk)/bn)*bp));
const bu=f(bd-f(f(f(f(bm*.13899999856948853)+f(bf*.9900000095367432))/bn)*bp));
e=f(atan2(-bq,bu));
a=least(f(sqrt(bq*bq+bu*bu)),1);
}
const bv=L[0];
const bw=f(part(f(S[o+10]*2309.429931640625)));
const bx=C[26];
const bz=C[28];
const ca=false?bz>0?f(floor(f(4*bw))*bz):f(f(floor(f(16*bw))*100)+.5):(v&4)!==0?f(8*bw):0;
const cb=most(f(S[o+3]-ca),0);
const cc=f(.4000000059604645*(1-(bx>0?unit(f(cb/bx)):1))+1*(bx>0?unit(f(cb/bx)):1));
cd=f(bv*cc);
ce=f(f(f(bv*f(C[27]*(1-a)+1*a))*f(1+f(.11999999731779099*f(sin(f(19*cb))))))*cc);
cf=f(L[2]*cc);
cg=f(L[3]*unit(f(f(most(f(S[o+7]-ca),.0010000000474974513)-cb)*8)));
ch=true&&S[o+9]<.07999999821186066;
}
L[0]=cd;
L[1]=ce;
L[2]=cf;
L[4]=b;
L[5]=c;
L[6]=d;
L[3]=cg;
L[7]=e;
return ch;
}
function spawn4(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,k=0,m=false,q=0,v=0;
l0:{
const n=S[o+7];
const p=R[i];
q=imul(p,747796405)+-1403630843|0;
const u=imul((p>>>(((p>>>28)+4|0)&31)|0)^p,277803737);
v=f(f((u>>>22^u)>>>0)*2.3283064365386963e-10);
const w=C[15];
const aa=C[16];
const ab=C[17];
const ac=f(f(f(C[23]-4)*32)+.10000000149011612)|0;
const ad=w>aa&&aa>ab&&w>f(2.5*ab);
{
if((ac&2)!==0&&!ad||(ac&1)!==0&&ad){
m=false;
k=S[o+9];
j=n;
h=S[o+3];
g=S[o+6];
e=S[o+5];
d=S[o+4];
c=S[o+2];
b=S[o+1];
a=S[o+0];
break l0;
}
}
const ae=f(part(f(v*2309.429931640625)));
const af=C[4];
const ag=C[5];
const ah=C[6];
const aj=C[7];
const ak=C[28];
const am=false?ak>0?f(floor(f(4*ae))*ak):f(f(floor(f(16*ae))*100)+.5):(ac&4)!==0?f(8*ae):0;
const an=f(f(ag*-1-ah*0)+f(0*aj));
const ap=f(f(ah*0-af*-1)+f(0*aj));
const aq=f(f(af*0-ag*0)+f(-1*aj));
m=true;
k=.10000000149011612;
j=f(n+am);
h=am;
g=f(-1+f(f(af*ap-ag*an)*2));
e=f(0+f(f(ah*an-af*aq)*2));
d=f(0+f(f(ag*aq-ah*ap)*2));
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
S[o+10]=v;
R[i]=q;
return m;
}
function update4(S,o,R,i,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,ab=0,ac=0;
l0:{
const j=S[o+0];
const k=S[o+1];
const m=S[o+2];
const n=S[o+4];
const p=S[o+5];
const q=S[o+6];
const u=S[o+9];
const v=C[0];
const w=C[20];
const aa=f(v*f((w>.05000000074505806?w:.05000000074505806)-1));
ab=f(S[o+3]+aa);
ac=f(S[o+8]+f(u*aa));
{
if(u>.05000000074505806){
const ad=C[1];
const ae=C[2];
const af=C[3];
const ag=f(ad-j);
const ah=f(ae-k);
const aj=f(af-m);
const ak=f(sqrt(ag*ag+ah*ah+aj*aj));
{
if(ak<.009999999776482582||v<=0){
h=u;
g=q;
e=p;
d=n;
c=m;
b=k;
a=j;
break l0;
}
}
const am=f(-ag/ak);
const an=f(-ah/ak);
const ap=f(-aj/ak);
const aq=f(f(C[25]*f(C[8]*C[19]))+f(C[24]*.5));
h=0;
g=ap;
e=an;
d=am;
c=f(af+f(ap*aq));
b=f(ae+f(an*aq));
a=f(ad+f(am*aq));
break l0;
}
}
const au=C[28];
const av=f(part(f(S[o+10]*2309.429931640625)));
h=u;
g=q;
e=p;
d=n;
c=m;
b=f(k-f(f(f(C[26]*most(f(ab-(false?au>0?f(floor(f(4*av))*au):f(f(floor(f(16*av))*100)+.5):((f(f(f(C[23]-4)*32)+.10000000149011612)|0)&4)!==0?f(8*av):0)),0))*(w>.05000000074505806?w:.05000000074505806))*v));
a=j;
}
S[o+0]=a;
S[o+1]=b;
S[o+2]=c;
S[o+4]=d;
S[o+5]=e;
S[o+6]=g;
S[o+3]=ab;
S[o+8]=ac;
S[o+9]=h;
return true;
}
function draw4(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0,bv=0,bw=false;
{
const k=L[4];
const m=L[5];
const n=L[6];
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-4)*32)+.10000000149011612)|0;
const w=(v&8)!==0;
{
if(w||(v&16)!==0){
const aa=p>.019999999552965164?p:.019999999552965164;
const ab=q>.019999999552965164?q:.019999999552965164;
const ac=u>.019999999552965164?u:.019999999552965164;
const ad=w?.20000000298023224:.5;
g=f(n*f(f(1*(1-ad)+ac*ad)/ac));
h=f(m*f(f(1*(1-ad)+ab*ad)/ab));
j=f(k*f(f(1*(1-ad)+aa*ad)/aa));
}else{
g=n;
h=m;
j=k;
}
}
{
if((v&2)!==0){
const ae=p>.0020000000949949026?p:.0020000000949949026;
const af=q>.0020000000949949026?q:.0020000000949949026;
const ag=u>.0020000000949949026?u:.0020000000949949026;
d=f(g*f(f(pow(f(ag/.027000000700354576),.6000000238418579))/ag));
c=f(h*f(f(pow(f(af/.19499999284744263),.6000000238418579))/af));
b=f(j*f(f(pow(f(ae/1),.6000000238418579))/ae));
}else{
d=g;
c=h;
b=j;
}
}
l3:{
const ah=L[7];
const aj=S[o+4];
const ak=S[o+5];
const am=S[o+6];
const an=most(f(sqrt(aj*aj+ak*ak+am*am)),.00009999999747378752);
const ap=f(ak/an);
const aq=f(1-f(ap*ap));
const au=f(cos(ah));
const av=f(ap*.9900000095367432);
const aw=f(au*au);
const ax=f(sin(ah));
const ay=f(f(f(.019321000203490257*ax)*ax)+aw);
const az=f(f(f(au*av)+f(sqrt(most(f(f(f(aw*av)*av)-f(ay*f(f(av*av)-f(f(aq*.13899999856948853)*.13899999856948853)))),0))))/ay);
{
if(aq<.019999999552965164||az<.00009999999747378752){
e=ah;
a=unit(az);
break l3;
}
}
const ba=f(aj/an);
const bb=f(am/an);
const bc=f(-ax*az);
const bd=f(au*az);
const be=f(S[o+0]-C[1]);
const bf=f(S[o+1]-C[2]);
const bg=f(S[o+2]-C[3]);
const bh=f(f(bd-av)/.13899999856948853);
const bj=f(f(f(bc*ba)+f(bh*bb))/aq);
const bk=f(f(f(bc*bb)-f(bh*ba))/aq);
const bm=f(be*-bk+bg*bj);
const bn=most(f(f(f(6+f(1.2000000476837158*f(sqrt(be*be+bf*bf+bg*bg))))+f(bm*.9900000095367432))-f(bf*.13899999856948853)),1);
const bp=f(f(bh*.9900000095367432)-f(ap*.13899999856948853));
const bq=f(bc-f(f(f(be*bj+bg*bk)/bn)*bp));
const bu=f(bd-f(f(f(f(bm*.13899999856948853)+f(bf*.9900000095367432))/bn)*bp));
e=f(atan2(-bq,bu));
a=least(f(sqrt(bq*bq+bu*bu)),1);
}
bv=most(f(f(C[24]*1.0399999618530273)*a),f(L[0]*.20000000298023224));
bw=true&&S[o+9]<.07999999821186066;
}
L[1]=bv;
L[4]=b;
L[5]=c;
L[6]=d;
L[7]=e;
return bw;
}
function spawn5(S,o,R,i,C,t){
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
const aa=f(part(f(n*2309.429931640625)));
const ab=C[28];
const ac=false?ab>0?f(floor(f(4*aa))*ab):f(f(floor(f(16*aa))*100)+.5):(v&4)!==0?f(8*aa):0;
g=true;
e=f(h+ac);
d=ac;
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
const a=C[4];
const b=C[5];
const c=C[6];
const d=C[7];
const e=C[24];
const g=C[25];
const h=C[26];
const j=C[28];
const k=C[29];
const m=S[o+10];
const n=f(C[0]*f((C[20]>.05000000074505806?C[20]:.05000000074505806)-1));
const p=f(S[o+3]+n);
const q=f(part(f(m*127.62999725341797)));
const u=f(part(f(m*2309.429931640625)));
const v=false?j>0?f(floor(f(4*u))*j):f(f(floor(f(16*u))*100)+.5):((f(f(f(C[23]-5)*32)+.10000000149011612)|0)&4)!==0?f(8*u):0;
const w=unit(f(most(f(p-v),0)/most(f(S[o+7]-v),.0010000000474974513)));
const aa=f(2*m);
const ab=f(aa-1);
const ac=f(.6000000238418579+f(1.7999999523162842*f(part(f(f(m*41.16999816894531)+f(q*3.0999999046325684))))));
const ad=f(e*f(.41999998688697815+f(.5799999833106995*u)));
const ae=f(1-w);
const af=f(ac+f(ad*f(1-f(ae*ae))));
const ag=e>.10000000149011612?e:.10000000149011612;
const ah=f(f(ab*f(g*(1-unit(f(af/ag)))+h*unit(f(af/ag))))+f(k*f(sin(f(.550000011920929*af)))));
const aj=f(C[27]+f(f(f(2*q)-1)*j));
const ak=f(.4000000059604645*k);
const am=most(f(aj+f(ak*f(sin(f(f(.4000000059604645*af)+aa))))),-.800000011920929);
const an=f(f(b*af-c*am)+f(ah*d));
const ap=f(f(c*ah-a*af)+f(am*d));
const aq=f(f(a*am-b*ah)+f(af*d));
const au=f(C[8]*C[19]);
const av=f(1-f(w-.029999999329447746));
const aw=f(ac+f(ad*f(1-f(av*av))));
const ax=f(ah-f(f(ab*f(g*(1-unit(f(aw/ag)))+h*unit(f(aw/ag))))+f(k*f(sin(f(.550000011920929*aw))))));
const ay=f(am-most(f(aj+f(ak*f(sin(f(f(.4000000059604645*aw)+aa))))),-.800000011920929));
const az=f(af-aw);
const ba=f(f(b*az-c*ay)+f(ax*d));
const bb=f(f(c*ax-a*az)+f(ay*d));
const bc=f(f(a*ay-b*ax)+f(az*d));
const bd=f(ax+f(f(b*bc-c*bb)*2));
const be=f(ay+f(f(c*ba-a*bc)*2));
const bf=f(az+f(f(a*bb-b*ba)*2));
const bg=sqrt(bd*bd+be*be+bf*bf);
const bh=f(C[1]+f(f(ah+f(f(b*aq-c*ap)*2))*au));
const bj=f(C[2]+f(f(am+f(f(c*an-a*aq)*2))*au));
const bk=f(C[3]+f(f(af+f(f(a*ap-b*an)*2))*au));
const bm=f(bd/bg);
const bn=f(be/bg);
const bp=f(bf/bg);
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
function draw5(L,S,o,C,t){
let a=0,b=0,c=0,d=0,e=0,g=0,h=0,j=0;
const k=L[4];
const m=L[5];
const n=L[6];
const p=C[15];
const q=C[16];
const u=C[17];
const v=f(f(f(C[23]-5)*32)+.10000000149011612)|0;
const w=(v&8)!==0;
{
if(w||(v&16)!==0){
const aa=p>.019999999552965164?p:.019999999552965164;
const ab=q>.019999999552965164?q:.019999999552965164;
const ac=u>.019999999552965164?u:.019999999552965164;
const ad=w?.20000000298023224:.5;
g=f(n*f(f(1*(1-ad)+ac*ad)/ac));
h=f(m*f(f(1*(1-ad)+ab*ad)/ab));
j=f(k*f(f(1*(1-ad)+aa*ad)/aa));
}else{
g=n;
h=m;
j=k;
}
}
{
if((v&2)!==0){
const ae=p>.0020000000949949026?p:.0020000000949949026;
const af=q>.0020000000949949026?q:.0020000000949949026;
const ag=u>.0020000000949949026?u:.0020000000949949026;
d=f(g*f(f(pow(f(ag/.027000000700354576),.6000000238418579))/ag));
c=f(h*f(f(pow(f(af/.19499999284744263),.6000000238418579))/af));
b=f(j*f(f(pow(f(ae/1),.6000000238418579))/ae));
}else{
d=g;
c=h;
b=j;
}
}
l2:{
const ah=L[7];
const aj=S[o+4];
const ak=S[o+5];
const am=S[o+6];
const an=most(f(sqrt(aj*aj+ak*ak+am*am)),.00009999999747378752);
const ap=f(ak/an);
const aq=f(1-f(ap*ap));
const au=f(cos(ah));
const av=f(ap*.9900000095367432);
const aw=f(au*au);
const ax=f(sin(ah));
const ay=f(f(f(.019321000203490257*ax)*ax)+aw);
const az=f(f(f(au*av)+f(sqrt(most(f(f(f(aw*av)*av)-f(ay*f(f(av*av)-f(f(aq*.13899999856948853)*.13899999856948853)))),0))))/ay);
{
if(aq<.019999999552965164||az<.00009999999747378752){
e=ah;
a=unit(az);
break l2;
}
}
const ba=f(aj/an);
const bb=f(am/an);
const bc=f(-ax*az);
const bd=f(au*az);
const be=f(S[o+0]-C[1]);
const bf=f(S[o+1]-C[2]);
const bg=f(S[o+2]-C[3]);
const bh=f(f(bd-av)/.13899999856948853);
const bj=f(f(f(bc*ba)+f(bh*bb))/aq);
const bk=f(f(f(bc*bb)-f(bh*ba))/aq);
const bm=f(be*-bk+bg*bj);
const bn=most(f(f(f(6+f(1.2000000476837158*f(sqrt(be*be+bf*bf+bg*bg))))+f(bm*.9900000095367432))-f(bf*.13899999856948853)),1);
const bp=f(f(bh*.9900000095367432)-f(ap*.13899999856948853));
const bq=f(bc-f(f(f(be*bj+bg*bk)/bn)*bp));
const bu=f(bd-f(f(f(f(bm*.13899999856948853)+f(bf*.9900000095367432))/bn)*bp));
e=f(atan2(-bq,bu));
a=least(f(sqrt(bq*bq+bu*bu)),1);
}
const bv=S[o+10];
const bw=f(part(f(bv*127.62999725341797)));
const bx=f(part(f(bv*2309.429931640625)));
const bz=C[28];
const ca=false?bz>0?f(floor(f(4*bx))*bz):f(f(floor(f(16*bx))*100)+.5):(v&4)!==0?f(8*bx):0;
const cb=f(L[0]*f(.699999988079071+f(.6000000238418579*f(part(f(f(bv*41.16999816894531)+f(bw*3.0999999046325684)))))));
const cc=most(f(f(f(f(f(C[30]*C[8])*C[19])*f(.699999988079071+f(.6000000238418579*bw)))*unit(f(.3499999940395355+f(3*unit(f(most(f(S[o+3]-ca),0)/most(f(S[o+7]-ca),.0010000000474974513)))))))*a),f(cb*.4000000059604645));
L[0]=cb;
L[1]=cc;
L[4]=b;
L[5]=c;
L[6]=d;
L[7]=e;
return true;
}
export const motions: Record<number, any> = {0:[spawn0,update0,draw0],1:[spawn1,update1,draw1],2:[spawn2,update2,draw2],3:[spawn3,update3,draw3],4:[spawn4,update4,draw4],5:[spawn5,update5,draw5]};
