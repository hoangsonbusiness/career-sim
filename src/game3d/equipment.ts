import * as THREE from "three";
// Dụng cụ theo loại, độc lập với nghề. Mặt trước là +Z trong hệ tọa độ cục bộ.
import { Kit, PI, brass, ink, paper, red, slate } from "./kit";
import { doorPost } from "./navigation";
import type { Feature } from "./types";

const blue=0x224c70,green=0x366e57,grey=0x828d90,black=0x1b2025;
const swatches=[0x347a8d,0xe39f46,0xe0daca,0x99504c,0x447865,0x304970];

function display(k:Kit,kind:string,caption:string,x:number){
  k.box(ink,x,1.15,-.15,.73,.45,.049);
  k.box(k.chrome,x,.91,-.18,.038,.27,.042);
  k.box(k.chrome,x,.785,-.128,.262,.02,.175);
  k.label(x,1.15,-.123,.684,.391,0,(c,w,h)=>{
    const night=kind==="code"||kind==="chart"||kind==="design";
    c.fillStyle=night?"#16252e":"#eeeae0";c.fillRect(0,0,w,h);
    c.fillStyle=k.map.accent;c.fillRect(0,0,w,39);
    c.font="bold 21px sans-serif";c.fillStyle="white";c.fillText(caption,22,27,w-50);
    if(kind==="chart"){
      for(let i=0;i<13;i++){
        c.fillStyle=i===6?"#de794d":"#70cbaa";
        c.fillRect(37+i*33,87+i%3*27-k.random()*24,21,143-i%3*27);
      }
    }else if(kind==="design"){
      c.fillStyle="#f0c16b";c.fillRect(127,59,232,202);c.fillStyle="#ac5035";
      c.beginPath();c.arc(237,142,67,0,2*PI);c.fill();
      c.fillStyle="#fff5e1";c.font="bold 42px serif";c.fillText("Mộc",199,158);
    }else{
      for(let i=0;i<12;i++){
        c.fillStyle=night?["#7bbdda","#ecac69","#5eaf8c"][i%3]:"#405262";
        c.fillRect(23+30*(night?i%3:0),57+i*18,87+k.random()*210,6);
        if(kind==="ledger")c.fillRect(380,57+i*18,80,6);
      }
    }
  });
}

function screenDesk(k:Kit,{kind,label}:Feature){
  const b=k.box.bind(k);
  b(k.wood,0,.74,0,1.76,.064,.8);
  for(const side of [-1,1]){
    b(k.chrome,side*.79,.364,0,.044,.72,.69);
    b(k.chrome,side*.65,.66,0,.22,.08,.72);
  }
  b(k.accent,0,.492,-.33,1.57,.35,.04);
  if(kind==="drawing"){
    b(paper,0,.78,.01,1.19,.02,.66);
    for(let i=0;i<6;i++){
      b(blue,-.44+.17*i,.792,.05,.004,.002,.42);
      b(blue,-.04,.792,-.185+.08*i,.83,.002,.005);
    }
    for(const x of [-.64,.64])k.rod(paper,[x,.83,-.35],[x,.83,.35],.061);
    b(brass,.21,.801,.19,.57,.012,.038,.14);
  }else{
    const dual=kind==="chart"||kind==="code";
    display(k,kind,label??"Công việc",dual?-.38:0);
    if(dual)display(k,kind==="chart"?"ledger":"code",kind==="code"?"Kiểm thử":"Dữ liệu",.38);
    b(ink,.02,.79,.191,.51,.033,.163);
    for(let j=0;j<4;j++)for(let i=0;i<13;i++)b(0x45505b,-.216+i*.036,.81,.136+j*.034,.029,.011,.027);
    k.ellipse(ink,.427,.801,.193,.045,.036,.073);
    for(let i=0;i<3;i++)b(i===2?paper:k.accent,-.62,.789+i*.032,.173,.28,.028,.36,i*.083);
  }
  if(kind==="press"){
    b(ink,-.62,.942,.15,.201,.13,.11);
    k.rod(black,[-.62,.94,.17],[-.62,.94,.343],.063);
  }else k.rod(k.accent,[.73,.777,.227],[.73,.955,.227],.066,.075);
}

function board(k:Kit,feature:Feature){
  const {kind,label}=feature,poster=kind==="poster";
  const w=poster?1.25:2.38,h=poster?1.83:1.32;
  k.box(k.wood,0,1.41,0,w+.082,h+.082,.085);
  for(const dx of [-1,1])k.box(k.chrome,dx*w*.4,.51,0,.037,1,.053);
  k.label(0,1.41,.046,w,h,0,(c,W,H)=>{
    c.fillStyle=poster?k.map.accent:"#ece5d2";c.fillRect(0,0,W,H);
    c.font="bold 26px sans-serif";c.fillStyle=poster?"white":k.map.accent;
    c.fillText(label??"Thông báo",27,42,W-58);
    if(poster){
      c.fillStyle="#eedba7";c.beginPath();c.arc(W*.6,H*.56,W*.32,0,2*PI);c.fill();
      c.fillStyle="#bd654e";c.fillRect(W*.21,H*.42,W*.31,H*.45);
      c.fillStyle="#305b57";c.fillRect(W*.5,H*.61,W*.49,H*.36);
      return;
    }
    for(let i=0;i<12;i++){
      const x=30+i%4*119,y=62+Math.floor(i/4)*75;
      c.fillStyle=["#d6ad70","#d87f71","#97b3ad","#fefbf2"][i%4];
      c.fillRect(x,y,102,58);c.fillStyle="#50544b";
      for(let j=0;j<4;j++)c.fillRect(x+9,y+10+j*10,k.random()*44+27,3);
    }
  });
}

function vehicle(k:Kit,kind:string){
  const b=k.box.bind(k),car=kind==="car"||kind==="lift",bus=kind==="bus",fire=kind==="engine";
  const color=fire?0xbe231e:bus?0xf4ebd4:kind==="car"?0x306179:kind==="lift"?0xb94931:0x24668c;
  const h=kind==="lift"?1.08:0, d=car?4.07:bus?6.3:5.53, w=car?1.86:2.36;
  for(const side of [-1,1]){
    for(const z of [d*.31,-d*.31]){
      const y=(car?.34:.45)+h;
      k.rod(0x171b1f,[side*(w*.5-.27),y,z],[side*w*.505,y,z],car?.33:.44,undefined,24);
      k.rod(k.steel,[side*w*.505,y,z],[side*w*.514,y,z],car?.206:.289,undefined,20);
      k.rod(k.chrome,[side*w*.51,y,z],[side*w*.52,y,z],.092);
      for(let i=0;i<6;i++){
        const t=i*PI/3;
        k.rod(black,[side*w*.51,y+.128*Math.cos(t),z+.128*Math.sin(t)],[side*w*.525,y+.128*Math.cos(t),z+.128*Math.sin(t)],.021);
      }
    }
    if(kind==="lift"){
      b(blue,side*1.43,1.65,0,.28,3.3,.41);
      b(k.chrome,side*1.43,.04,0,.46,.08,.79);
      b(0xe2a12d,side*1.43,1.24,0,.31,.35,.44);
      b(brass,side*.98,1.32,0,.89,.17,.28);
    }
  }
  b(color,0,h+(car?.7:.98),0,w,car?.63:1.02,d);
  b(black,0,h+(car?.469:.62),d/2+.027,w+.02,.18,.106);
  b(paper,0,h+(car?.551:.74),d/2+.085,.44,.147,.024);
  for(const side of [-1,1]){
    b(k.light,side*w*.354,h+(car?.835:1.05),d/2+.02,.45,.163,.045);
    b(red,side*w*.374,h+(car?.861:1.083),-d/2-.022,.391,.208,.046);
    b(ink,side*(w/2+.058),h+(car?1.115:1.77),car?.84:1.98,.19,.136,.229);
  }
  if(car){
    b(0x223e48,0,h+1.22,-.14,1.66,.57,2.14);
    b(color,0,h+1.528,-.14,1.68,.091,2.22);
    for(const i of [-1,1])for(const j of [-1,1]){
      b(color,.832*i,h+1.209,j*1.048-.14,.072,.6,.062);
      b(k.steel,.942*i,h+.896,j*.62,.025,.036,.157);
    }
  }else{
    b(0x203742,0,1.95,bus?0:1.66,2.29,1.11,bus?d:2.15);
    b(color,0,2.61,bus?0:1.66,w,.28,bus?d:2.17);
    for(const i of [-1,1]){
      for(let j=0;j<(bus?6:2);j++)b(color,1.146*i,1.96,d/2-.08-j*1.21,.11,1.11,.096);
      b(color,1.13*i,1.96,bus?-3:-.32,.088,1.11,.085);
    }
    if(bus){
      for(const s of [-1,1])b(k.accent,s*1.185,1.14,0,.028,.36,6.24);
      k.sign(0,2.562,d/2+.016,1.77,.258,0,"LỮ HÀNH MÂY XANH");
    }else{
      b(fire?color:0xe3e1ce,0,2.04,-1.064,2.34,1.72,3.35);
      for(const side of [-1,1]){
        for(let j=0;j<14;j++)b(j%2===0?grey:0xa6adba,1.18*side,1.245+j*.113,-1.11,.021,.105,2.94);
        b(fire?paper:blue,side*1.185,1.04,0,.022,.127,5.43);
        b(fire?red:blue,side*.64,2.85,1.64,.62,.18,.32);
      }
      if(fire){
        k.sign(0,1.263,d/2+.028,1.5,.296,0,"CỨU HỎA","#a42116");
        for(const dx of [-.33,.33])b(k.steel,dx,2.989,-.94,.072,.1,3.56);
        for(let i=0;i<13;i++)b(k.steel,0,2.99,-2.57+i*.26,.71,.072,.069);
      }
    }
  }
}

function equipment(k:Kit,f:Feature){
  const {kind,label}=f;
  const b=k.box.bind(k),steel=k.steel;
  switch(kind){
    case "drugs":case "library":case "plates":{
      const w=kind==="drugs"?2.52:kind==="plates"?1.57:2.14, lib=kind==="library";
      b(lib?k.wood:steel,0,1.034,-.17,w,2.06,.05);
      for(const s of [-1,1])b(lib?k.wood:paper,s*w/2,1.03,0,.046,2.06,.4);
      for(let j=0;j<6;j++){
        const y=.061+j*.329;
        b(lib?k.wood:paper,0,y,0,w,.034,.4);
        if(kind==="plates"){
          for(const x of [-.48,0,.48])for(let n=0;n<4;n++)
            k.rod(paper,[x,y+.013+n*.045,0],[x,y+.059+n*.045,0],.127,.169,14);
        }else for(let i=0;i<15;i++){
          const x=w*((i+.5)/15-.5),c=swatches[(j*13+i)%6],h=(lib?.21:.133)+k.random()*.075;
          b(lib?c:paper,x,y+.02+h/2,0,w/16,h,.26);
          b(lib?paper:c,x,y+.074, .133,w/17,.052,.01);
        }
      }
      b(k.accent,0,2.08,0,w+.08,.226,.422);
      k.sign(0,2.08,.22,w,.216,0,lib?"HỒ SƠ":kind==="drugs"?"DƯỢC PHẨM":"DỤNG CỤ",k.map.accent);
      break;
    }
    case "cold":case "locker":case "server":case "power":case "vault":{
      const vault=kind==="vault",tech=kind==="server",iron=kind==="power";
      const n=kind==="locker"?4:vault?1:2, w=vault?1.63:iron?1.68:tech?1.8:kind==="locker"?1.94:1.41;
      const d=tech||vault?.86:kind==="cold"?.74:.48;
      b(tech?ink:steel,0,1.026,0,w,2.052,d);
      for(let i=0;i<n;i++){
        const x=w*((i+.5)/n-.5);
        b(tech?black:iron?0xdedfdc:grey,x,1.02,d/2,w/n-.032,1.947,.052);
        if(tech){
          for(let j=0;j<16;j++){
            b(slate,x,.14+j*.114,.471,.831,.082,.056);
            for(let t=0;t<3;t++)b(t===0?0x64dacc:brass,x-.306+.083*t,.14+j*.114,.501,.034,.016,.02);
          }
        }else if(vault){
          k.rod(k.chrome,[0,1.05,d/2],[0,1.05,d/2+.082],.665,undefined,32);
          k.rod(steel,[0,1.05,.503],[0,1.05,.54],.561,undefined,32);
          for(let s=0;s<8;s++)b(black,.47*Math.sin(s*PI/4),1.05+.47*Math.cos(s*PI/4),.55,.082,.082,.032);
          b(brass,0,1.05,.56,.42,.046,.038);
        }else{
          b(ink,x+w/n*.34,.978,d/2+.055,.044,.322,.055);
          for(let j=0;j<5;j++)b(k.chrome,x,1.831-.05*j,d/2+.029,w/n*.69,.018,.012);
          if(iron){
            for(let j=0;j<3;j++)b([red,green,brass][j],x+.128*j-.15,1.44,d/2+.06,.059,.059,.029);
            k.sign(x,1.146,d/2+.052,.381,.24,0,"ĐIỆN","#ad4821");
          }else b(paper,x,1.49,d/2+.032,.228,.106,.016);
        }
      }
      break;
    }
    case "counter":
      b(k.accent,0,.477,0,3.14,.954,.767);b(paper,0,.959,0,3.2,.067,.84);
      b(brass,0,.18,.39,3.13,.047,.029);
      k.sign(0,.6,.39,1.92,.31,0,label??"TIẾP ĐÓN",k.map.accent);
      b(ink,.71,1.17,0,.532,.329,.094);
      b(paper,-.69,1.02,.06,.43,.058,.47);
      b(blue,-.48,1.05,.114,.021,.013,.231);break;
    case "cart":
      for(const s of [-1,1])for(const t of [-1,1]){
        b(steel,s*.36,.568,t*.21,.027,.903,.029);
        k.rod(black,[s*.36-.037,.079,t*.21],[s*.36+.037,.079,t*.21],.075);
      }
      for(const y of [.17,.53,.91])b(steel,0,y,0,.774,.049,.496);
      for(const x of [-.23,-.11,.03,.13]){
        k.rod(paper,[x,.935,0],[x,1.08,0],.047);
        k.rod(blue,[x,1.08,0],[x,1.104,0],.039);
      }break;

    case "patient":case "bed":{
      const patient=kind==="patient", w=patient?1:1.64;
      b(patient?steel:k.wood,0,.316,0,w,.284,2.078);b(paper,0,.549,0,w,.205,2.08);
      b(patient?0x91cacc:0x718987,0,.657,.31,w+.012,.101,1.36);
      b(patient?0xe8f2f0:k.wood,0,.58,-.99,w,.94,.089);
      k.ellipse(0xf9f7eb,0,.729,-.689,w*.393,.115,.228);
      if(patient){
        for(const x of [-.5,.5]) {
          b(steel,x,.847,.293,.038,.037,.98);
          for(const z of [-.16,.74]) b(steel,x,.612,z,.031,.489,.039);
        }
        k.sign(0,.956,-.939,.86,.214,0,label??"Giường bệnh",k.map.accent);
        b(steel,-.453,1.25,-.81,.026,1.66,.026);
        b(steel,-.343,2.074,-.81,.29,.026,.023);
        b(0xc8e4eb,-.265,1.894,-.81,.144,.287,.076);
      }break;
    }
    case "stove":case "sink":case "island":{
      b(steel,0,.434,0,2.06,.813,.756);
      b(steel,0,.883,0,2.14,.09,.817);
      for(let i=0;i<3;i++){
        b(grey,i*.669-.67,.466,.387,.65,.66,.055);
        b(k.chrome,i*.669-.67,.668,.446,.26,.024,.03);
      }
      if(kind==="stove"){
        b(steel,0,2.23,0,2.37,.325,.871);
        b(k.chrome,0,2.066,.02,2.07,.049,.71);
        b(steel,0,2.88,-.19,.79,1.12,.36);
        for(const x of [-.68,0,.68]){
          k.rod(black,[x,.929,0],[x,.956,0],.26);
          k.rod(steel,[x,.957,0],[x,1.19,0],.214);
          k.rod(k.chrome,[x,1.194,0],[x,1.208,0],.22);
          b(ink,x,1.23,0,.127,.047,.047);
        }
      }else if(kind==="sink"){
        for(const x of [-.42,.42]){
          b(k.chrome,x,.933,0,.709,.019,.472);
          k.rod(steel,[x,.93,-.3],[x,1.297,-.3],.022);
          k.rod(steel,[x,1.297,-.3],[x,1.297,.019],.022);
        }
      }else{
        b(k.wood,-.44,.947,.02,.712,.041,.449);
        for(let j=0;j<6;j++)k.ellipse(j%2?red:green,-.69+.103*j,1.022,0,.068,.067,.073);
        for(const x of [.19,.48,.77])k.rod(paper,[x,.934,0],[x,1.04,0],.067,.138);
      }break;
    }
    case "atm":
      b(k.accent,0,.87,0,.83,1.76,.774);b(grey,0,.908,.398,.754,1.34,.034);
      b(ink,0,1.22,.431,.5,.336,.038);b(k.chrome,0,.765,.435,.377,.044,.074);
      k.sign(0,1.69,.396,.73,.16,0,"ATM");break;
    case "screen":case "partition":case "fence":{
      const panel=kind==="screen",fence=kind==="fence";
      const w=panel?1.49:3.67,h=panel?1.82:fence?1.3:3.35;
      b(panel?0x88b6b8:fence?k.accent:k.glass,0,h/2,0,w,h,.038);
      for(let i=-1;i<=1;i++)b(k.chrome,w*i/2,h/2,0,.044,h,.096);
      for(const y of [.07,h-.04])b(k.chrome,0,y,0,w,.09,.092);
      if(!fence&&!panel)b(k.accent,0,1.31,0,w,.16,.05);
      break;
    }
    case "door":
      for(const s of [-1,1])b(k.accent,s*doorPost.offset,doorPost.h/2,0,doorPost.w,doorPost.h,doorPost.d);
      b(k.accent,0,2.48,0,1.86,.144,.13);
      k.sign(0,2.71,0,1.54,.317,0,label??"Cửa vào",k.map.accent);break;
    case "sofa":case "bench":{
      const couch=kind==="sofa";
      b(couch?k.accent:blue,0,.45,0,2,couch?.267:.091,couch?.84:.54);
      b(couch?k.accent:blue,0,.685,couch?-.39:-.24,2,.43,.131);
      for(const x of [-.86,.86]){
        b(k.chrome,x,.21,0,.082,.41,.46);
        if(couch)b(paper,x,.566,0,.232,.389,.81);
      }
      break;
    }
    case "conference":
      b(k.wood,0,.78,0,3.21,.062,1.13);
      for(const x of [-1.29,1.29])b(k.chrome,x,.38,0,.1,.77,.869);
      for(const i of [-1,0,1]){
        b(paper,i,.827,.16,.31,.024,.379,.074);
        k.rod(blue,[i-.262,.811,0],[i-.262,1.02,0],.037);
      }break;
    case "lamp":
      k.rod(ink,[0,0,0],[0,.048,0],.174);
      k.rod(brass,[0,.048,0],[0,1.57,0],.016);
      k.rod(k.light,[0,1.29,0],[0,1.62,0],.219,.131,24);break;
    case "printer":
      b(ink,0,.45,0,.61,.887,.56);b(paper,0,.99,0,.69,.21,.61);
      b(black,0,1.125,0,.578,.059,.589);b(paper,0,.762,.306,.333,.032,.181);break;
    default:return workshop(k,f);
  }
}

function workshop(k:Kit,f:Feature){
  const b=k.box.bind(k),steel=k.steel;
  const carton=(x:number,y:number,z:number)=>{
    b(0xb88b5b,x,y,z,.64,.475,.513);
    b(0xcfa773,x,y,z,.105,.478,.52);
    b(paper,x+.189,y+.056,z+.259,.194,.127,.01);
    for(let j=0;j<8;j++)b(black,x+.151+j*.014,y+.051,z+.266,.006,.068,.003);
  };
  switch(f.kind){
    case "rack":case "crates":{
      const rack=f.kind==="rack";
      if(rack)for(const x of [-1.55,1.55])for(const z of [-.56,.56])b(blue,x,1.5,z,.082,3,.069);
      for(let j=0;j<3;j++){
        const y=rack?.13+j*1:.044+j*.557;
        b(rack?0xd86828:k.wood,0,y,0,rack?3.2:2.16,.087,1.16);
        for(let i=0;i<(rack?4:3);i++)for(const z of [-.27,.27])if(k.random()>.16)carton((i-(rack?1.5:1))*.69,y+.283,z);
      }break;
    }
    case "tools":
      b(red,0,.459,0,1.94,.902,.591);b(k.chrome,0,1.48,-.241,1.93,1.149,.048);
      for(let i=0;i<10;i++){
        const x=-.843+i*.18;
        b(steel,x,1.52,-.178,.038,.36,.044);
        b(i%2?red:brass,x,1.31,-.174,.076,.16,.051);
        k.rod(steel,[x,1.74,-.208],[x,1.74,-.109],.058);
      }
      for(let j=0;j<4;j++)b(steel,0,.23+.17*j,.307,1.69,.032,.044);break;
    case "barrier":
      for(const s of [-1,1])b(k.chrome,s,.46,0,.086,.913,.123);
      for(let i=0;i<9;i++)b(i%2?paper:red,i*.26-1.04,.775,0,.26,.314,.084);break;
    case "steel":
      for(let i=0;i<4;i++)for(let j=0;j<6;j++)k.rod(i%2?k.chrome:steel,[-1.6,.081+i*.155,-.4+j*.16],[1.6,.081+i*.155,-.4+j*.16],.078);
      break;
    case "scaffold":
      for(const x of [-1.72,0,1.72])for(const z of [-.52,.52])k.rod(steel,[x,0,z],[x,4.56,z],.038);
      for(const y of [.18,1.97,3.78]){
        b(k.wood,0,y,0,3.51,.079,1.12);
        for(const z of [-.52,.52]){
          k.rod(steel,[-1.72,y+.61,z],[1.72,y+.61,z],.024);
          if(y<3)for(const x of [-1.72,0])k.rod(brass,[x,y,z],[x+1.72,y+1.78,z],.03);
        }
      }break;
    case "canopy":
      for(const x of [-2.5,2.5])for(const z of [-1.59,1.59])b(k.chrome,x,1.46,z,.14,2.92,.14);
      b(k.accent,0,2.95,0,5.23,.21,3.51);
      for(let i=0;i<17;i++)b(i%2?paper:k.accent,i*.305-2.44,2.81,1.72,.299,.22,.068);
      break;
    case "hose":
      b(red,0,.31,0,1.5,.266,.75);
      for(const x of [-.44,0,.44]){
        k.rod(paper,[x,.775,-.145],[x,.775,.143],.215);
        k.rod(red,[x,.775,.151],[x,.775,.166],.136);
        k.rod(k.chrome,[x,.775,.166],[x,.775,.2],.058);
      }break;
    case "sewing":
      b(k.wood,0,.81,0,1.44,.058,.68);
      for(const x of [-.625,.625])b(steel,x,.41,0,.04,.819,.58);
      b(paper,.231,1.031,0,.171,.381,.23);
      b(paper,0,1.182,0,.63,.111,.204);b(black,-.26,1.04,0,.014,.22,.014);b(red,-.267,.854,.06,.433,.033,.46);
      break;
    case "tripod":
      for(const x of [-.32,.32])k.rod(k.chrome,[x,0,.21],[0,1.22,0],.028);
      k.rod(k.chrome,[0,0,-.35],[0,1.22,0],.028);b(black,0,1.34,0,.35,.224,.18);
      k.rod(ink,[0,1.34,.068],[0,1.34,.291],.086);break;
    case "model":
      b(k.wood,0,.761,0,1.88,.064,1.13);b(ink,0,.37,0,1.59,.74,.74);
      for(let i=0;i<4;i++){
        b(paper,0,.85+i*.152,0,.76,.037,.805);
        b(0xbec8c8,0,.915+i*.152,-.046,.563,.119,.641);
        for(let l=-1;l<=1;l++)b(brass,l*.182,.915+i*.152,.286,.045,.119,.039);
      }
      for(const x of [-.63,.63])k.ellipse(green,x,.991,-.16,.139,.16,.139);
      break;
    default: garden(k,f);
  }
}

function garden(k:Kit,f:Feature){
  const b=k.box.bind(k);
  switch(f.kind){
    case "gate":
      for(const s of [-1,1]){
        b(k.stone,s*2.31,1.21,0,2.32,2.42,.62);
        b(red,s*2.31,2.53,0,2.48,.22,.82);
        for(const dx of [1.26,3.41]){
          b(k.stone,s*dx,1.85,0,.35,3.69,.739);
          b(brass,s*dx,3.63,0,.46,.15,.86);
        }
      }
      b(red,0,3.12,0,3.05,.63,.76);
      k.sign(0,3.13,.39,2.37,.415,0,f.label??"CỔNG CHÍNH","#682620");
      for(const s of [-1,1]){
        const g=new THREE.BoxGeometry(7.9,.156,1.11);
        k.add(g.rotateX(.51*s).translate(0,3.68,.454*s),0x712e23);
        for(let i=-22;i<=22;i++)k.rod(0xb14c30,[.17*i,3.97,0],[.17*i,3.42,s*1.03],.048,.063,7);
      }
      for(const s of [-1,1])k.rod(brass,[s*3.39,3.61,0],[s*4.06,4.07,0],.144,.037);
      break;
    case "bamboo":
      for(let j=0;j<7;j++){
        const x=k.random()*.46-.23,z=k.random()*.46-.23;
        k.rod(0x658135,[x,0,z],[x,2.1,z],.039);
        for(let i=0;i<6;i++)k.ellipse(i%2?green:0x84a14a,x+(i%2?-.13:.13),.82+i*.266,z,.197,.051,.079);
      }break;
    case "lantern":
      k.rod(k.wood,[0,0,0],[0,2.61,0],.05);
      k.ellipse(red,0,2.19,0,.27,.343,.27);b(brass,0,2.506,0,.28,.09,.28);break;
    case "stall":
      b(k.wood,0,.512,0,2.74,.974,1.161);
      for(let i=0;i<8;i++) {
        k.rod(swatches[i%6],[i*.31-1.03,1,0],[i*.31-1.03,1.204,0],.087,.059);
      }
      for(const x of [-1.27,1.27])b(ink,x,1.2,0,.079,2.42,.079);
      b(red,0,2.44,0,2.9,.172,1.29);
      k.sign(0,2.25,.627,1.624,.274,0,"LƯU NIỆM","#7b4124");break;
    case "kids":case "cot":
      b(f.kind==="cot"?paper:0xf5ac32,0,.373,0,f.kind==="cot"?.78:1.68,.128,f.kind==="cot"?1.53:.94);
      for(const x of [-.31,.31])for(const z of [-.33,.33])b(blue,x,.15,z,.067,.321,.068);
      break;
    case "toys":
      b(k.wood,0,.51,-.225,1.99,.974,.079);
      for(let j=0;j<3;j++){
        b(k.wood,0,.059+j*.359,0,1.99,.054,.505);
        for(let i=0;i<7;i++)b(swatches[(i+j)%6],i*.27-.831,.199+j*.359,0,.212,.213,.247);
      }break;
    case "slide":
      b(blue,-.708,.587,0,.79,1.12,.94);
      b(green,-.68,1.78,0,1.01,.18,1.09);
      for(const z of [-.43,.43])b(0xf2bc44,-.721,1.33,z,.05,.85,.06);
      k.add(new THREE.BoxGeometry(1.91,.125,.714).rotateZ(-.591).translate(.46,.596,0),red);
      break;
  }
}
export function furnish(k:Kit,f:Feature){
  switch(f.kind){
    case "desk":case "ledger":case "code":case "design":case "drawing":case "chart":case "press":
      return screenDesk(k,f);
    case "sign":
      k.sign(0,2.59,0,3.37,.396,0,f.label??k.map.title,k.map.accent);return;
    case "poster":case "notice":case "pinboard":return board(k,f);
    case "car":case "truck":case "engine":case "bus":case "lift":return vehicle(k,f.kind);
    default:equipment(k,f);
  }
}
