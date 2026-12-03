/* Santo Rebanho — modo jogo em primeira pessoa.
   Usa o motor 3D do index.html (THREE, S, C, R, G, mesh, M, T, Cy, Sp, cowGeo, cowAnim, cartUS, drawUS, build...).
   Controles: WASD/setas para andar, arrastar para olhar, E/Espaço para interagir (segurar quando pedir).
   No toque: joystick à esquerda, arrastar a tela para olhar e botão de ação à direita. */
(function(){
'use strict';
const q=s=>document.querySelector(s);
const V3=THREE.Vector3;
const NOGL=!!window.__NOGL;
const TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
const SITE='https://santorebanho.com';

/* ---------- missões ---------- */
const MIS={
piv:{t:'Produzir um embrião',items:['sonda'],tube:1,tasks:[
 {w:'campo',act:'choice',o:['Alta produção de leite','Ganho de peso para corte','Rusticidade e resistência'],txt:'Escolha a doadora',sub:'A genética da fêmea pesa tanto quanto a do touro. Toque na placa do perfil que você quer multiplicar.',ok:'Boa escolha! Esse perfil será multiplicado nos bezerros.'},
 {act:'pick',item:'sonda',txt:'Pegue a sonda de aspiração',sub:'Ela está na mesa de materiais. Siga a seta.'},
 {act:'hold',tgt:'rear',mode:'opu',txt:'Segure para aspirar os oócitos',sub:'Fique atrás da doadora e acompanhe os folículos no monitor do ultrassom.',ok:'Oócitos coletados. A doadora segue sua rotina normalmente.'},
 {act:'pick',item:'tubo',txt:'Pegue o tubo com os oócitos',sub:'Ele está no carrinho do ultrassom.'},
 {act:'go',tgt:'labDoor',txt:'Leve o tubo ao laboratório',sub:'Siga a seta até o prédio de vidro.'},
 {w:'lab',act:'use',tgt:'incubadora',txt:'Coloque o tubo na estufa',sub:'Os oócitos ficam cerca de 24 horas amadurecendo.',btn:'Colocar'},
 {act:'temp',tgt:'incubadora',txt:'Ajuste a estufa para 38,5 °C',sub:'Toque na estufa, ajuste a temperatura e confirme.',ok:'Temperatura certa! Os oócitos amadureceram.'},
 {act:'pick',item:'pipeta',txt:'Pegue a pipeta com o sêmen',sub:'Ela está na estante de tubos. É o sêmen do touro escolhido.'},
 {act:'micro',tgt:'microscopio',scene:'fiv',dur:12000,txt:'Fertilize no microscópio',sub:'Toque no microscópio para adicionar o sêmen e observe.',btn:'Olhar',ok:'Fertilização concluída. Nasce o zigoto.'},
 {act:'micro',tgt:'incubadora',scene:'emb',dur:36000,skip:1,txt:'Cultive o embrião na estufa',sub:'Toque na estufa e acompanhe os 7 dias de desenvolvimento.',btn:'Abrir',ok:'Dia 7: blastocisto, pronto para transferir.'},
 {act:'pick',item:'palheta',txt:'Pegue a palheta com o embrião',sub:'Ela está ao lado do microscópio.'},
 {act:'go',tgt:'porta',txt:'Leve o embrião para o campo',sub:'Saia pela porta do laboratório.'},
 {w:'campo',act:'hold',tgt:'rear',mode:'tr',txt:'Segure para inovular a receptora',sub:'No campo, o embrião é depositado no útero da receptora, que vai gestar o bezerro.',ok:'Embrião transferido. A gestação começa.'}],
 end:'De uma única doadora, ciclos repetidos de PIV podem gerar centenas de bezerros selecionados.'},
iatf:{t:'Conduzir uma inseminação',items:['implante','aplicador','transdutor'],cal:10,tasks:[
 {w:'campo',act:'choice',o:['Rebanho de leite','Rebanho de corte'],txt:'Defina o objetivo do lote',sub:'Toque na placa que representa o seu rebanho.',ok:'Objetivo definido. O sêmen será escolhido para ele.'},
 {act:'pick',item:'implante',txt:'Pegue o implante hormonal',sub:'Ele está na mesa de materiais. O protocolo começa no D0.'},
 {act:'use',tgt:'rear',txt:'Aplique o implante na vaca',sub:'Fique atrás dela e toque para aplicar.',btn:'Aplicar'},
 {act:'days',tgt:'calendario',max:10,txt:'Avance os dias até o D10',sub:'Toque no calendário da mesa. Os hormônios sincronizam o ciclo das fêmeas.',btn:'+1 dia',ok:'Fêmeas sincronizadas e prontas.'},
 {act:'pick',item:'aplicador',txt:'Pegue o aplicador com o sêmen',sub:'É o sêmen do touro escolhido para o lote.'},
 {act:'hold',tgt:'rear',mode:'ai',txt:'Segure para inseminar',sub:'O sêmen é depositado no momento certo.',ok:'Inseminação realizada.'},
 {act:'pick',item:'transdutor',txt:'Pegue o transdutor do ultrassom',sub:'Cerca de 30 dias depois, é hora do diagnóstico.'},
 {act:'hold',tgt:'rear',mode:'us',txt:'Segure para fazer o ultrassom',sub:'Acompanhe a imagem no monitor.',ok:'Gestação confirmada!'}],
 end:'Com o protocolo em dia, a inseminação acontece no momento certo, em todo o lote.'},
te:{t:'Preparar uma receptora',items:['implante','palheta','transdutor'],cal:7,tasks:[
 {w:'campo',act:'choice',r:0,thin:[0,1,0],o:['Boa condição corporal e ciclando','Muito magra','Sem ciclo regular'],txt:'Escolha a receptora',sub:'Ela vai gestar o embrião. Qual tem mais chance de sucesso?',ok:'Isso! Saúde e ciclo regular elevam a chance de prenhez.',no:'Essa tem menos chance. Tente outra receptora.'},
 {act:'pick',item:'implante',txt:'Pegue o implante hormonal',sub:'Ele está na mesa de materiais.'},
 {act:'use',tgt:'rear',txt:'Aplique o implante na receptora',sub:'Fique atrás dela e toque para aplicar.',btn:'Aplicar'},
 {act:'days',tgt:'calendario',max:7,txt:'Sincronize o ciclo até o D7',sub:'Toque no calendário. O ciclo da receptora precisa acompanhar o estágio do embrião.',btn:'+1 dia',ok:'Ciclo sincronizado com o embrião.'},
 {act:'pick',item:'palheta',txt:'Pegue a palheta com o embrião',sub:'Ela está na caixa térmica da mesa.'},
 {act:'hold',tgt:'rear',mode:'tr',txt:'Segure para inovular o embrião',sub:'O embrião é depositado no útero com uma pipeta fina.',ok:'Embrião transferido.'},
 {act:'pick',item:'transdutor',txt:'Pegue o transdutor do ultrassom',sub:'Cerca de 30 dias depois, é hora do diagnóstico.'},
 {act:'hold',tgt:'rear',mode:'us',txt:'Segure para fazer o ultrassom',sub:'Acompanhe a imagem no monitor.',ok:'Prenhez confirmada!'}],
 end:'Uma boa receptora, bem preparada, faz o embrião de alto valor genético virar bezerro.'}};
Object.values(MIS).forEach(m=>{let w='campo';m.tasks.forEach(t=>{t.w=t.w||w;w=t.w})});

/* ---------- estado ---------- */
let on=false,mis=null,ti=0,tk=null,world=null,mode='off',busy=true,t0=0,lastT=0,microT0=0,microEnd=0,skipNow=0;
const P={x:0,z:7.5,yaw:0,pitch:-.12,bob:0,moved:0};
const keys={},joy={x:0,y:0};let holding=0;
let OBJ={},rects=[],circles=[],B=null,markers=[],cows=[],chosen=null,mon=null,cart=null,liq=null,calT=null,calDay=0,incS=null,tw=[];
let hand=null,held=null,heldKind=null,reach=0,dip=0;
const G2={gone:new Set(),cow:null,tubeFill:0};
const ray=new THREE.Raycaster();

/* ---------- utilidades ---------- */
const wp=o=>o.getWorldPosition(new V3());
const lerp=(a,b,k)=>a+(b-a)*k;
function tween(dur,fn,end){tw.push({t:0,dur,fn,end})}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return{c,x,t}}
function rr(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
function wrap(x,txt,maxW){const w=txt.split(' '),L=[];let s='';w.forEach(p=>{const t=s?s+' '+p:p;if(x.measureText(t).width>maxW&&s){L.push(s);s=p}else s=t});if(s)L.push(s);return L}

/* placa com texto, no estilo da marca: fundo branco, texto azul-escuro e bolinhas de cor */
function sign(txt,par,x,y,z,ry,w){w=w||1.25;const h=w*.46,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry||0;par.add(g);
 const s=canvasTex(512,Math.round(512*h/w),(c,W,H)=>{c.fillStyle='#fff';rr(c,6,6,W-12,H-12,34);c.fill();c.lineWidth=6;c.strokeStyle='#41b6e6';c.stroke();
  [['#41b6e6',40],['#a4d65e',62],['#0077c8',84]].forEach(d=>{c.fillStyle=d[0];c.beginPath();c.arc(d[1],44,9,0,7);c.fill()});
  c.fillStyle='#0b2b45';c.font='700 46px Inter,Segoe UI,sans-serif';const L=wrap(c,txt,W-70);c.textBaseline='middle';const lh=54,y0=H/2+16-(L.length-1)*lh/2;L.forEach((l,i)=>c.fillText(l,36,y0+i*lh))});
 const b=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:s.t,toneMapped:false}),0,y,0,g);b.castShadow=false;
 mesh(new THREE.BoxGeometry(w+.04,h+.04,.03),new THREE.MeshBasicMaterial({color:0xdfe8ee}),0,y,-.02,g);
 mesh(Cy(.03,.03,y,10),M(0xc9d2d8,{metalness:.6,roughness:.4}),0,y/2,-.05,g);return g}

/* o motor trata cores hex como lineares; converte para que a cor exibida seja a escolhida */
function lin(root){root.traverse(o=>{const m=o.material;if(!m||m===GL||m.isMeshBasicMaterial||m.map||m.userData.lin)return;m.color.convertSRGBToLinear();if(m.emissive)m.emissive.convertSRGBToLinear();m.userData.lin=1})}
/* ---------- mão com luva (primeira pessoa) ---------- */
/* cápsula lisa ao longo de -z: base com raio r1, ponta com raio r2 */
function capsule(r1,r2,len,m,par){const p=[],n=6;for(let i=0;i<=n;i++){const a=-Math.PI/2+i/n*Math.PI/2;p.push(new THREE.Vector2(Math.max(1e-4,Math.cos(a)*r1),Math.sin(a)*r1))}
 for(let i=0;i<=n;i++){const a=i/n*Math.PI/2;p.push(new THREE.Vector2(Math.max(1e-4,Math.cos(a)*r2),len+Math.sin(a)*r2))}
 const g=new THREE.LatheGeometry(p,18);g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);par.add(o);return o}
/* mão direita aberta, palma para baixo, dedos juntos e esticados (fecham ao segurar um material) */
function makeHand(){const h=new THREE.Group();C.add(h);if(!C.parent)S.add(C);
 const gm=M(0x4aa6e6,{roughness:.45,clearcoat:.4,clearcoatRoughness:.35,envMapIntensity:.5}),coat=M(0xf1f4f6,{roughness:.9,envMapIntensity:.5});
 const hd=new THREE.Group();h.add(hd);
 /* palma: contorno de mão achatado, com bordas arredondadas */
 const s=new THREE.Shape();s.moveTo(-.031,0);s.lineTo(.031,0);s.quadraticCurveTo(.042,.003,.042,.028);s.lineTo(.043,.079);s.quadraticCurveTo(.042,.091,.03,.092);
 s.lineTo(-.031,.092);s.quadraticCurveTo(-.044,.091,-.044,.074);s.lineTo(-.04,.024);s.quadraticCurveTo(-.039,.002,-.031,0);
 const pg=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.008,bevelSize:.0075,bevelSegments:5,curveSegments:12});pg.translate(0,0,-.006);pg.rotateX(-Math.PI/2);pg.computeVertexNormals();
 const pm=new THREE.Mesh(pg,gm);hd.add(pm);
 const th0=mesh(Sp(1,20,14),gm,-.026,-.005,-.032,hd);th0.scale.set(.02,.011,.033);
 /* dedos: indicador, médio, anelar e mínimo, encostados um no outro */
 const F=[[-.029,.074,.0098,.03],[-.0097,.082,.01,0],[.0097,.077,.0097,-.02],[.0288,.062,.0088,-.05]],fj=[];
 F.forEach(f=>{const g=new THREE.Group();g.position.set(f[0],0,-.088);g.rotation.y=f[3]*.18;hd.add(g);const L=f[1],r=f[2],js=[g];
  const l1=L*.46,l2=L*.3,l3=L*.24;capsule(r,r*.96,l1,gm,g);const k1=new THREE.Group();k1.position.z=-l1;g.add(k1);capsule(r*.96,r*.9,l2,gm,k1);
  const k2=new THREE.Group();k2.position.z=-l2;k1.add(k2);capsule(r*.9,r*.82,l3,gm,k2);js.push(k1,k2);fj.push(js)});
 /* polegar ao lado do indicador */
 const tg=new THREE.Group();tg.position.set(-.036,-.006,-.026);tg.rotation.set(-.05,.62,.35);hd.add(tg);capsule(.0115,.0105,.04,gm,tg);
 const tk2=new THREE.Group();tk2.position.z=-.04;tk2.rotation.y=-.18;tg.add(tk2);capsule(.0105,.0092,.034,gm,tk2);
 /* punho da luva e manga do jaleco */
 const cf=capsule(.032,.03,.075,gm,hd);cf.position.set(0,-.002,.075);cf.scale.set(1.15,.72,1);
 const sl=mesh(Cy(.046,.054,.32,28),coat,0,-.004,.245,hd);sl.rotation.x=Math.PI/2;sl.scale.set(1.05,1,.82);
 const rim=mesh(new THREE.TorusGeometry(.046,.006,10,32),coat,0,-.004,.088,hd);rim.scale.set(1.05,.82,1);
 hd.rotation.set(.48,.42,-.22);
 h.traverse(o=>{o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false});lin(h);
 h.userData={rest:new V3(.21,-.2,-.44),fj,tg,tk2,hd,curl:0};h.position.copy(h.userData.rest);return h}
/* fecha os dedos em volta do material (k=0 aberta, k=1 segurando) */
function poseHand(k){const u=hand.userData;u.fj.forEach((js,i)=>{js[0].rotation.x=-k*(.95+i*.06);js[1].rotation.x=-k*1.15;js[2].rotation.x=-k*.75});
 u.tg.rotation.set(-.05-k*.35,.62-k*.4,.35+k*.2);u.tk2.rotation.x=-k*.5}
/* materiais que o jogador pega: o eixo longo aponta para a frente (-z) */
function item(kind){const g=new THREE.Group();g.userData.item=kind;const stl=M(0xd8dde3,{metalness:1,roughness:.22}),bl=M(0x0077c8,{roughness:.4}),wh=M(0xf4f6f7,{roughness:.35}),bk=M(0x1b1d20,{roughness:.5});
 const rod=(r1,r2,l,m,z,y)=>{const o=mesh(Cy(r1,r2,l,14),m,0,y||0,z,g);o.rotation.x=Math.PI/2;return o};
 if(kind==='sonda'){rod(.011,.011,.62,stl,-.2);mesh(new THREE.BoxGeometry(.05,.05,.17),bl,0,0,.16,g);rod(.004,.004,.08,stl,-.55)}
 else if(kind==='tubo'){const t=mesh(Cy(.022,.012,.13,18),T(0xeaf6ff,.45,{roughness:.05,clearcoat:1}),0,0,0,g);mesh(Cy(.024,.024,.03,18),bl,0,.08,0,g);
  const l=Cy(.019,.011,.11,18);l.translate(0,.055,0);const lm=mesh(l,T(0xf3a090,.85),0,-.062,0,g);lm.scale.y=Math.max(.05,G2.tubeFill);g.userData.liq=lm;t.renderOrder=2}
 else if(kind==='pipeta'){rod(.006,.003,.3,T(0xeaf6ff,.55,{roughness:.05,clearcoat:1}),-.08);mesh(Sp(.022,14,10),wh,0,0,.09,g);rod(.004,.004,.05,T(0xf4efe4,.95),-.17)}
 else if(kind==='implante'){mesh(new THREE.BoxGeometry(.035,.035,.14),wh,0,0,.03,g);rod(.006,.006,.12,stl,-.1);mesh(new THREE.BoxGeometry(.06,.012,.025),bl,0,0,.1,g)}
 else if(kind==='aplicador'){rod(.007,.007,.5,stl,-.15);rod(.016,.016,.12,wh,.15);mesh(Sp(.018,12,8),bl,0,0,.22,g)}
 else if(kind==='transdutor'){mesh(new THREE.BoxGeometry(.04,.035,.17),bk,0,0,.04,g);const hd=mesh(Sp(.035,16,12),M(0x9aa3ab,{roughness:.4}),0,0,-.06,g);hd.scale.set(1,.7,.8)}
 else if(kind==='palheta'){rod(.0045,.0045,.28,T(0xeaf6ff,.5,{roughness:.05}),-.06);mesh(Sp(.009,12,8),GL,0,0,-.17,g);rod(.006,.006,.03,M(0xf2c230),.09)}
 return g}
function holdItem(kind){if(held){held.parent&&held.parent.remove(held);held=null}heldKind=kind;if(!kind)return;held=item(kind);held.position.set(-.004,-.03,-.075);held.rotation.set(0,0,0);
 if(kind==='tubo'){held.position.set(-.004,-.035,-.07)}held.traverse(o=>{o.castShadow=false;o.frustumCulled=false});lin(held);hand.userData.hd.add(held)}

/* ---------- vacas ---------- */
function makeCow(x,z,ry,thin){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;G.add(g);const b=new THREE.Group();g.add(b);if(thin)b.scale.set(1,.97,.74);
 const cm=new THREE.Mesh(cowGeo(),new THREE.MeshStandardMaterial({map:tex('d',1),bumpMap:tex('b'),bumpScale:2.5,roughness:.8,metalness:0}));cm.castShadow=cm.receiveShadow=true;cm.frustumCulled=false;b.add(cm);
 [-1,1].forEach(s=>{const e=makeEye(s);e.m.position.set(1.4,1.44,s*.128);b.add(e.m);EYES.push({m:e.m,up:e.up,x:1.4,y:1.44,z:s*.128})});
 const ra=new THREE.Object3D();ra.position.set(-1.3,1.0,0);g.add(ra);g.userData.rear=ra;return g}
function fadeOut(g,dur){const ms=[];g.traverse(o=>{if(o.material){o.material.transparent=true;ms.push(o.material)}});tween(dur,k=>ms.forEach(m=>m.opacity=1-k),()=>{G.remove(g)})}

/* ---------- campo ---------- */
const ENV0=S.environment;
function envField(){S.environment=ENV0;S.background=new THREE.Color(0xf2c9a0);S.fog=new THREE.FogExp2(0xf2c9a0,.011);R.toneMappingExposure=1.08;CIN=null;setCap(0);setFlash(0);
 dl.color.setHex(0xffa860);dl.intensity=2.5;dl.position.set(-8,3.4,5);HL.color.setHex(0xffd9b0);HL.groundColor.setHex(0x4a6a30);HL.intensity=.65}
function envLab(){S.environment=null;S.background=new THREE.Color(0xdde6ec);S.fog=null;R.toneMappingExposure=1;CIN=null;setCap(0);setFlash(0);
 dl.color.setHex(0xfff6ea);dl.intensity=1.05;dl.position.set(-5,6,3);HL.color.setHex(0xf4f9ff);HL.groundColor.setHex(0xaab6bf);HL.intensity=.95}
function labBuilding(){const g=new THREE.Group();g.position.set(9,0,4);G.add(g);
 const wl=M(0xf1f4f5,{roughness:.8}),gl=M(0x7cc9d6,{roughness:.08,metalness:.2,emissive:0x2c8a9c,emissiveIntensity:.45,clearcoat:1}),fr=M(0x55606a,{roughness:.5,metalness:.4});
 mesh(new THREE.BoxGeometry(4.8,3.2,5.6),wl,0,1.6,0,g);mesh(new THREE.BoxGeometry(5.4,.22,6.2),M(0xe2e7ea),0,3.3,0,g);
 [[-1.85,2.2],[1.85,2.2]].forEach(w=>{mesh(new THREE.BoxGeometry(.04,1.7,w[1]),gl,-2.42,1.55,w[0],g)});
 mesh(new THREE.BoxGeometry(.05,2.25,1.3),M(0xa6e3ee,{roughness:.05,emissive:0x5cc6d8,emissiveIntensity:.7}),-2.43,1.13,0,g);
 [[-.68],[.68]].forEach(p=>mesh(new THREE.BoxGeometry(.08,2.3,.07),fr,-2.45,1.15,p[0],g));mesh(new THREE.BoxGeometry(.08,.08,1.44),fr,-2.45,2.3,0,g);
 sign('Laboratório',g,-2.5,2.62,0,-Math.PI/2,1.5).children.forEach(o=>{if(o.geometry&&o.geometry.type==='CylinderGeometry')o.visible=false});
 const d=new THREE.Object3D();d.position.set(-2.9,1,0);g.add(d);OBJ.labDoor={o:d,r:1.5,h:1.5};rects.push([6.45,11.5,1.1,6.9])}
function fieldTable(){const g=new THREE.Group();g.position.set(-2.6,0,3.3);g.rotation.y=.35;G.add(g);
 const tp=M(0xf4f6f7,{roughness:.35}),st=M(0xc9d2d8,{metalness:.7,roughness:.3});
 mesh(new THREE.BoxGeometry(1.7,.05,.8),tp,0,.9,0,g);mesh(new THREE.BoxGeometry(1.6,.03,.7),tp,0,.3,0,g);
 [[-.8,-.36],[.8,-.36],[-.8,.36],[.8,.36]].forEach(c=>mesh(Cy(.022,.022,.9,10),st,c[0],.45,c[1],g));
 const its=mis.items.filter(k=>!G2.gone.has(k)&&heldKind!==k),xs=[-.55,0,.55];
 its.forEach((k,i)=>{const hd=new THREE.Group();hd.position.set(xs[i]||0,.925,0);g.add(hd);let y=.025;if(k==='palheta'){mesh(new THREE.BoxGeometry(.3,.18,.22),M(0x2e8b57,{roughness:.5}),0,.09,0,hd);y=.2}const it=item(k);it.position.set(0,y,0);it.rotation.y=Math.PI/2+.25;hd.add(it);OBJ['item:'+k]={o:hd,r:1.75,h:.6}});
 if(mis.cal){const c=new THREE.Group();c.position.set(.62,.92,-.25);c.rotation.y=-.2;g.add(c);calT=canvasTex(256,256,()=>{});drawCal();
  const cm2=new THREE.MeshBasicMaterial({map:calT.t,toneMapped:false});mesh(new THREE.PlaneGeometry(.34,.34),cm2,0,.2,.012,c);mesh(new THREE.PlaneGeometry(.34,.34),cm2,0,.2,-.012,c).rotation.y=Math.PI;mesh(new THREE.BoxGeometry(.37,.37,.02),M(0xffffff),0,.2,0,c);
  OBJ.calendario={o:c,r:1.75,h:.75}}
 const p=wp(g);rects.push([p.x-.95,p.x+.95,p.z-.62,p.z+.62]);return g}
function drawCal(){if(!calT)return;const x=calT.x;x.fillStyle='#fff';x.fillRect(0,0,256,256);x.fillStyle='#0077c8';x.fillRect(0,0,256,64);
 x.fillStyle='#fff';x.font='700 30px Inter,sans-serif';x.textAlign='center';x.fillText('PROTOCOLO',128,44);x.fillStyle='#0b2b45';x.font='800 120px Inter,sans-serif';x.fillText('D'+calDay,128,200);
 x.fillStyle='#41b6e6';const m=mis.cal;for(let i=0;i<=m;i++){x.globalAlpha=i<=calDay?1:.25;x.beginPath();x.arc(128+(i-m/2)*20,236,6,0,7);x.fill()}x.globalAlpha=1;x.textAlign='left';calT.t.needsUpdate=true}
function ensureCart(){if(cart||!chosen)return;rig=chosen;mon=cartUS();cart=rig.children[rig.children.length-1];cart.position.set(-.45,0,-1.5);cart.rotation.y=-.95;cart.scale.setScalar(1.1);drawUS(mon,mis.tube?'opu':'us',0,0);
 if(mis.tube&&!G2.gone.has('tubo')&&heldKind!=='tubo'){const tb=item('tubo');tb.position.set(.2,.72,.08);cart.add(tb);OBJ['item:tubo']={o:tb,r:1.8,h:.6}}}
function buildField(){clearG();upd=()=>{};envField();pasture();EYES=[];OBJ={};rects=[];circles=[];cows=[];cart=null;mon=null;chosen=null;calT=null;
 B=[-10,10,-7.3,10];labBuilding();fieldTable();
 if(G2.cow){chosen=makeCow(G2.cow.x,G2.cow.z,G2.cow.ry,G2.cow.thin);cows=[chosen];ensureCart();if(G2.cow.label)sign(G2.cow.label,G,G2.cow.x+1.2,1.6,G2.cow.z+.5,-.2,1.1)}
 else{const ch=mis.tasks[0],n=ch.o.length,xs=n===2?[-2.2,2.6]:[-3.6,.4,4.4];ch.o.forEach((t,i)=>{const c=makeCow(xs[i],-1.4,-Math.PI/2+(i-1)*.12,ch.thin&&ch.thin[i]);c.userData.i=i;cows.push(c);
  const s=sign(t,G,xs[i]+1.25,1.62,-.7,-.15,1.15);c.userData.sign=s;OBJ['sign:'+i]={o:s.children[0],r:1.9,h:.6,i}})}
 if(chosen)OBJ.rear={o:chosen.userData.rear,r:1.7,h:.75};world='campo'}

/* ---------- laboratório ---------- */
function buildLab(){clearG();upd=()=>{};envLab();EYES=[];OBJ={};rects=[];circles=[];cows=[];cart=null;mon=null;chosen=null;calT=null;B=[-3.45,3.45,-2.4,3.15];
 const room=mesh(new THREE.BoxGeometry(8,3.1,7),M(0xeef2f5,{roughness:.95,side:THREE.BackSide}),0,1.55,0);room.castShadow=false;
 const ft=canvasTex(256,256,(x)=>{x.fillStyle='#b9c6cf';x.fillRect(0,0,256,256);x.strokeStyle='#a3b2bc';x.lineWidth=3;x.strokeRect(0,0,256,256)});ft.t.wrapS=ft.t.wrapT=THREE.RepeatWrapping;ft.t.repeat.set(8,7);
 const fl=mesh(new THREE.PlaneGeometry(8,7),M(0xffffff,{map:ft.t,roughness:.45,clearcoat:.4}),0,.002,0);fl.rotation.x=-Math.PI/2;fl.castShadow=false;
 mesh(new THREE.BoxGeometry(7.98,.08,.02),M(0x41b6e6,{emissive:0x41b6e6,emissiveIntensity:.3}),0,1.32,-3.49);
 mesh(new THREE.BoxGeometry(.02,.08,6.98),M(0xa4d65e,{emissive:0xa4d65e,emissiveIntensity:.25}),3.99,1.32,0);
 const wsky=canvasTex(4,128,(x)=>{const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#bfe3f5');g.addColorStop(.6,'#f3e6c6');g.addColorStop(.62,'#7fae5a');g.addColorStop(1,'#56863c');x.fillStyle=g;x.fillRect(0,0,4,128)});
 const win=mesh(new THREE.PlaneGeometry(4.4,1.4),new THREE.MeshBasicMaterial({map:wsky.t,toneMapped:false}),-3.985,1.85,.3);win.rotation.y=Math.PI/2;
 [-1.9,-.43,1.03,2.5].forEach(z=>mesh(new THREE.BoxGeometry(.06,1.5,.06),M(0xdfe5e9),-3.95,1.85,z));
 for(let i=-1;i<=1;i++)mesh(new THREE.BoxGeometry(1.4,.03,.6),M(0xffffff,{emissive:0xffffff,emissiveIntensity:.9}),i*2.4,3.085,0);
 const pl=new THREE.PointLight(0xffffff,.55,12);pl.position.set(0,2.8,0);G.add(pl);
 mesh(new THREE.BoxGeometry(7.2,.86,.66),M(0xd3dde4,{roughness:.6,envMapIntensity:.5}),0,.43,-3.15);mesh(new THREE.BoxGeometry(7.3,.05,.74),M(0x3f4d58,{roughness:.35,clearcoat:.6}),0,.885,-3.13);
 for(let i=-3;i<=3;i++)mesh(new THREE.BoxGeometry(.012,.7,.01),M(0x9fb0bc),i,.45,-2.815);
 /* estufa */
 const inc=new THREE.Group();inc.position.set(2.35,.91,-3.12);G.add(inc);mesh(new THREE.BoxGeometry(.95,.82,.62),M(0xc4cfd7,{roughness:.35,metalness:.35}),0,.41,0,inc);mesh(new THREE.BoxGeometry(.97,.06,.64),M(0x0077c8,{roughness:.4}),0,.8,0,inc);
 mesh(new THREE.BoxGeometry(.7,.55,.02),T(0x9fc2d0,.45,{roughness:.05,clearcoat:1}),-.08,.38,.315,inc);
 incS=screen(256,96);const ds=mesh(new THREE.PlaneGeometry(.3,.115),new THREE.MeshBasicMaterial({map:incS.t,toneMapped:false}),.32,.66,.315,inc);ds.castShadow=false;drawIncS(G2.temp||37);
 mesh(Sp(.018,10,8),GL,.32,.5,.32,inc);OBJ.incubadora={o:inc,r:1.8,h:.98};
 /* microscópio */
 const mc=new THREE.Group();mc.position.set(0,.91,-3.1);G.add(mc);const mw=M(0xeef2f4,{roughness:.35,envMapIntensity:.5}),md=M(0x2a2e33,{roughness:.45});
 mesh(new THREE.BoxGeometry(.32,.05,.3),mw,0,.025,0,mc);mesh(new THREE.BoxGeometry(.07,.42,.09),mw,0,.24,-.1,mc);mesh(new THREE.BoxGeometry(.2,.02,.18),md,0,.2,.03,mc);
 const hd=mesh(new THREE.BoxGeometry(.1,.1,.2),mw,0,.44,-.02,mc);hd.rotation.x=-.25;[-.035,.035].forEach(x=>{const e=mesh(Cy(.016,.016,.14,14),md,x,.54,.07,mc);e.rotation.x=-.7});
 mesh(Cy(.03,.03,.08,14),md,0,.33,.03,mc);mesh(Cy(.045,.045,.012,24),T(0xdff1ff,.5),0,.215,.03,mc);OBJ.microscopio={o:mc,r:1.8,h:.72};
 /* estante de tubos e pipeta */
 const rk=new THREE.Group();rk.position.set(-2.2,.91,-3.1);G.add(rk);mesh(new THREE.BoxGeometry(.5,.08,.16),M(0x0077c8,{roughness:.4}),0,.12,0,rk);
 for(let i=0;i<5;i++){mesh(Cy(.018,.012,.16,12),T(0xeaf6ff,.45),-.2+i*.1,.16,0,rk);mesh(Cy(.02,.02,.025,12),M(i%2?0xa4d65e:0x41b6e6),-.2+i*.1,.25,0,rk)}
 if(!G2.gone.has('pipeta')&&heldKind!=='pipeta'){const pp=item('pipeta');pp.position.set(0,.02,.22);pp.rotation.y=Math.PI/2;rk.add(pp);OBJ['item:pipeta']={o:rk,r:1.8,h:.45}}
 /* bancada lateral com a palheta (só depois do cultivo) */
 if(G2.embReady&&!G2.gone.has('palheta')&&heldKind!=='palheta'){const pb=new THREE.Group();pb.position.set(.75,.91,-3.05);G.add(pb);mesh(new THREE.BoxGeometry(.28,.16,.2),M(0x2e8b57,{roughness:.5}),0,.08,0,pb);const pa=item('palheta');pa.position.set(0,.2,0);pa.rotation.y=Math.PI/2;pb.add(pa);OBJ['item:palheta']={o:pb,r:1.8,h:.4}}
 /* porta para o campo */
 const dr=new THREE.Group();dr.position.set(3.98,0,1.9);G.add(dr);mesh(new THREE.BoxGeometry(.06,2.2,1.1),M(0xe8edf0,{roughness:.5}),0,1.1,0,dr);mesh(new THREE.BoxGeometry(.04,.12,.5),M(0xa4d65e,{emissive:0x6aa52e,emissiveIntensity:.6}),-.04,2.38,0,dr);
 mesh(new THREE.BoxGeometry(.05,.05,.25),M(0x8a949c,{metalness:.8}),-.06,1.05,-.38,dr);const dd=new THREE.Object3D();dd.position.set(-.4,1,0);dr.add(dd);OBJ.porta={o:dd,r:1.4,h:1.4};
 lin(G);world='lab'}
function drawIncS(v){if(!incS)return;const x=incS.x,ok=Math.abs(v-38.5)<=.4;x.fillStyle='#03130d';x.fillRect(0,0,256,96);x.fillStyle=ok?'#7cf3a0':'#ffb86b';x.font='bold 40px monospace';x.fillText(v.toFixed(1).replace('.',',')+' °C',14,50);
 x.fillStyle='#9ac';x.font='16px monospace';x.fillText('ESTUFA',14,82);incS.t.needsUpdate=true}

/* ---------- alvos e setas ---------- */
function targets(){if(!tk)return[];if(tk.act==='choice')return cows.map((c,i)=>OBJ['sign:'+i]).filter(Boolean);const k=tk.act==='pick'?'item:'+tk.item:tk.tgt;return OBJ[k]?[OBJ[k]]:[]}
const AM=()=>M(0x41b6e6,{emissive:0x1aa0dc,emissiveIntensity:.9,roughness:.3});
function setMarkers(){markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];if(mode!=='walk')return;targets().forEach(o=>{const a=new THREE.Group();G.add(a);
 const c=mesh(new THREE.ConeGeometry(.13,.28,24),AM(),0,0,0,a);c.rotation.x=Math.PI;c.castShadow=false;const s=mesh(new THREE.CylinderGeometry(.045,.045,.18,12),AM(),0,.22,0,a);s.castShadow=false;
 const r=mesh(new THREE.TorusGeometry(.55,.03,8,48),T(0x41b6e6,.75,{emissive:0x41b6e6,emissiveIntensity:.6}),0,0,0);r.rotation.x=Math.PI/2;r.castShadow=false;markers.push({a,r,o})})}
function near(){let best=null,bd=1e9;targets().forEach(o=>{const p=wp(o.o),d=Math.hypot(p.x-P.x,p.z-P.z);if(d<=o.r&&d<bd){bd=d;best=o}});return NOGL&&!best?targets()[0]||{}:best}

/* ---------- interface ---------- */
let sayTimer=0;
function sayIn(){const s=q('#say');s.innerHTML=`<div class="say-f"><small><i></i>Tarefa ${ti+1} de ${mis.tasks.length}</small><b>${tk.txt}</b>${tk.sub?`<span>${tk.sub}</span>`:''}</div>`;s.className='say';void s.offsetWidth;s.className='say in';q('#kk').textContent=`${mis.t} · tarefa ${ti+1} de ${mis.tasks.length}`}
function sayOut(){const s=q('#say');s.className='say ok';setTimeout(()=>{s.className='say ok out'},420)}
let toastT=0;function toast(m,k){const e=q('#toast');e.textContent=m;e.className='toast '+(k||'');void e.offsetWidth;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),k==='warn'?2600:3000)}
function fade(fn){const f=q('#fade');f.classList.add('on');setTimeout(()=>{fn();setTimeout(()=>f.classList.remove('on'),60)},320)}
const ACT={pick:'Pegar',use:'Usar',hold:'Segure',choice:'Escolher',days:'+1 dia',temp:'Ajustar',micro:'Usar'};
function actUI(){const b=q('#act'),n=mode==='walk'&&!busy&&tk&&tk.act!=='go'&&near();if(!n||q('#tp').hidden===false){b.hidden=true;return}
 const l=NOGL?'Concluir':(tk.btn||ACT[tk.act]);if(b.dataset.l!==l){b.dataset.l=l;b.querySelector('span').innerHTML=l+(TOUCH?'':'<kbd>tecla E</kbd>')}b.hidden=false;
 b.querySelector('circle').style.strokeDashoffset=tk.act==='hold'?301.6*(1-st.p):301.6}

/* ---------- fluxo das tarefas ---------- */
function spawn(w,from){if(w==='lab'){P.x=0;P.z=2.4;P.yaw=0;P.pitch=-.1}else if(from==='lab'){P.x=5.6;P.z=4;P.yaw=Math.PI/2+.35;P.pitch=-.1}else{P.x=.2;P.z=7.6;P.yaw=0;P.pitch=-.1}}
function goTask(i){ti=i;tk=mis.tasks[i];st.p=0;busy=true;if(tk.act==='days'){calDay=0;drawCal()}
 const show=()=>{mode='walk';if(!targets().length&&tk.act!=='go'&&world===tk.w){tk.w==='lab'?buildLab():buildField()}setMarkers();sayIn();setTimeout(()=>{busy=false},450)};
 if(world!==tk.w){const from=world;fade(()=>{tk.w==='lab'?buildLab():buildField();if(from!=='micro'||tk.w!=='lab')spawn(tk.w,from);show()})}else show()}
function done(){if(busy)return;busy=true;holding=0;if(tk.ok)toast(tk.ok);sayOut();
 if(['use','hold','micro'].includes(tk.act)&&heldKind){G2.gone.add(heldKind);holdItem(null)}
 if(tk.scene==='emb')G2.embReady=1;
 if(tk.act==='go'&&tk.tgt==='porta'&&mis===MIS.piv)G2.cow={x:0,z:-1.4,ry:-Math.PI/2,label:'Receptora'};
 markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];
 setTimeout(()=>{ti+1<mis.tasks.length?goTask(ti+1):fim()},tk.act==='go'?350:1100)}
function press(){if(!on||mode!=='walk'||busy||!tk)return;const n=near();
 if(NOGL){if(tk.act==='choice'&&tk.r!==undefined)chooseCow(tk.r);else done();return}
 if(!n){if(tk.act!=='go')toast('Chegue mais perto: siga a seta azul.','warn');return}
 dip=1;
 if(tk.act==='pick'){const o=n.o,it=o.userData.item?o:o.children.find(c=>c.userData.item);if(it&&it.parent)it.parent.remove(it);
  delete OBJ['item:'+tk.item];holdItem(tk.item);if(held&&held.userData.liq)held.userData.liq.scale.y=Math.max(.05,G2.tubeFill);done()}
 else if(tk.act==='use'){if(tk.tgt==='rear')glow(wp(n.o));done()}
 else if(tk.act==='choice')chooseCow(n.i);
 else if(tk.act==='days'){calDay=Math.min(tk.max,calDay+1);drawCal();toast('D'+calDay+(calDay<tk.max?' · continue avançando':''),'info');if(calDay>=tk.max)done()}
 else if(tk.act==='temp')openTemp();
 else if(tk.act==='micro')enterMicro()}
function chooseCow(i){if(tk.r!==undefined&&i!==tk.r){toast(tk.no,'warn');return}
 const c=cows[i];if(!c){done();return}chosen=c;G2.cow={x:c.position.x,z:c.position.z,ry:c.rotation.y,thin:tk.thin&&tk.thin[i]};
 cows.forEach((o,j)=>{if(j!==i){fadeOut(o,900);if(o.userData.sign)fadeOut(o.userData.sign,600)}else if(o.userData.sign)fadeOut(o.userData.sign,600)});cows=[c];
 Object.keys(OBJ).forEach(k=>{if(k.startsWith('sign:'))delete OBJ[k]});OBJ.rear={o:c.userData.rear,r:1.7,h:.75};ensureCart();done()}
function glow(p){const g=mesh(Sp(.07,16,12),GL,p.x,p.y,p.z);tween(1.2,k=>{g.scale.setScalar(1+k*2.5);g.material.opacity=1-k;g.material.transparent=true},()=>G.remove(g))}
function openTemp(){const tp=q('#tp'),r=q('#tpR'),o=q('#tpV');tp.hidden=false;r.value=37;const up=()=>{const v=+r.value;o.textContent=v.toFixed(1).replace('.',',')+' °C';drawIncS(v)};up();r.oninput=up;r.focus();
 q('#tpOk').onclick=()=>{const v=+r.value;if(Math.abs(v-38.5)<=.4){G2.temp=v;tp.hidden=true;done()}else toast(v>38.5?'Quente demais: os oócitos não amadurecem direito. Reduza.':'Frio demais: a maturação fica lenta. Aumente.','warn')}}
function enterMicro(){mode='micro';busy=true;microEnd=1;markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];const s=q('#say');s.className='say out';
 q('#act').hidden=true;q('#edge').hidden=true;
 fade(()=>{q('#stage').classList.add('micro');hand.visible=false;S.environment=ENV0;build(tk.scene);world='micro';st.p=0;microT0=performance.now();microEnd=0;skipNow=0;q('#skip').hidden=!tk.skip})}
function leaveMicro(){if(tk.scene==='emb')G2.embReady=1;fade(()=>{q('#stage').classList.remove('micro');q('#skip').hidden=true;hand.visible=true;setCap(0);setFlash(0);mode='walk';buildLab();P.x=0;P.z=2.2;P.yaw=0;P.pitch=-.15;busy=false;
 if(heldKind==='pipeta'){G2.gone.add('pipeta');holdItem(null)}if(tk.scene==='emb')G2.embReady=1;done()})}
function fim(){mode='fim';on=true;q('#act').hidden=true;q('#joy').hidden=true;q('#edge').hidden=true;q('#say').className='say hide';const secs=Math.round((performance.now()-t0)/1000);
 q('#fimT').textContent=mis.t;q('#fimD').textContent=mis.end;q('#fimN').textContent=mis.tasks.length;q('#fimS').textContent=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
 const d=q('#fimDots');d.innerHTML=Array.from({length:22},(_,i)=>{const c=['#41b6e6','#a4d65e','#0077c8'][i%3],s=10+Math.random()*34,ring=i%4===0;return`<i style="left:${Math.random()*100}%;width:${s}px;height:${s}px;${ring?`border:3px solid ${c}`:`background:${c}`};opacity:${.35+Math.random()*.5};animation-duration:${7+Math.random()*9}s;animation-delay:-${Math.random()*10}s"></i>`}).join('');
 q('#fim').hidden=false;setTimeout(()=>q('#fimGo').focus({preventScroll:true}),700)}

/* ---------- entrada ---------- */
const cv=q('#cv');let look=null;
cv.addEventListener('pointerdown',e=>{if(!on||mode==='fim')return;look={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()}});
cv.addEventListener('pointermove',e=>{if(!look||e.pointerId!==look.id||mode!=='walk')return;const k=TOUCH?.0065:.0048;P.yaw-=(e.clientX-look.x)*k;P.pitch=Math.max(-1.1,Math.min(.9,P.pitch-(e.clientY-look.y)*k));look.x=e.clientX;look.y=e.clientY;P.moved=1});
cv.addEventListener('pointerup',e=>{if(!look||e.pointerId!==look.id)return;const tap=Math.hypot(e.clientX-look.x0,e.clientY-look.y0)<8&&performance.now()-look.t<400;look=null;if(tap&&mode==='walk')tapAt(e)});
cv.addEventListener('pointercancel',()=>{look=null});
function tapAt(e){const ts=targets();if(!ts.length||tk.act==='hold'||tk.act==='go')return;const r=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},C);
 const hit=ray.intersectObjects(ts.map(o=>o.o),true)[0];if(!hit)return;const n=near();if(n)press();else toast('Chegue mais perto: siga a seta azul.','warn')}
const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{const tg=e.target.tagName;if(!on||mode==='fim'||tg==='INPUT')return;if(KM[e.code]){keys[KM[e.code]]=1;e.preventDefault();P.moved=1}
 if(e.code==='KeyE'||(e.code==='Space'||e.code==='Enter')&&tg!=='BUTTON'&&tg!=='A'){e.preventDefault();if(e.repeat)return;if(tk&&tk.act==='hold')holding=1;else press()}
 if(e.code==='ShiftLeft')keys.run=1});
addEventListener('keyup',e=>{if(KM[e.code])keys[KM[e.code]]=0;if(e.code==='KeyE'||e.code==='Space'||e.code==='Enter')holding=0;if(e.code==='ShiftLeft')keys.run=0});
addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=0);holding=0});
const ab=q('#act');ab.addEventListener('pointerdown',e=>{e.preventDefault();ab.setPointerCapture(e.pointerId);if(tk&&tk.act==='hold'&&!NOGL)holding=1;else press()});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>ab.addEventListener(n,()=>{holding=0}));ab.addEventListener('contextmenu',e=>e.preventDefault());
ab.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();if(e.repeat)return;if(tk&&tk.act==='hold')holding=1;else press()}});ab.addEventListener('keyup',()=>{holding=0});
const jb=q('#joy'),jk=jb.querySelector('i');let jid=null;
const jm=e=>{const r=jb.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;jk.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`;P.moved=1};
jb.addEventListener('pointerdown',e=>{e.preventDefault();jid=e.pointerId;jb.setPointerCapture(jid);jm(e)});jb.addEventListener('pointermove',e=>{if(e.pointerId===jid)jm(e)});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>jb.addEventListener(n,()=>{jid=null;joy.x=joy.y=0;jk.style.transform=''}));
q('#skip').onclick=()=>{skipNow=1};q('#tpR').addEventListener('keydown',e=>e.stopPropagation());

/* ---------- quadro a quadro ---------- */
const fwd=new V3();
function collide(){circles.length=0;cows.forEach(c=>{[-1.05,.15,1.3].forEach(x=>{const p=c.localToWorld(new V3(x,0,0));circles.push([p.x,p.z,.62])})});if(cart){const p=wp(cart);circles.push([p.x,p.z,.55])}
 const pr=.32;circles.forEach(c=>{const dx=P.x-c[0],dz=P.z-c[1],d=Math.hypot(dx,dz),m=c[2]+pr;if(d<m&&d>1e-4){P.x=c[0]+dx/d*m;P.z=c[1]+dz/d*m}});
 rects.forEach(r=>{const x0=r[0]-pr,x1=r[1]+pr,z0=r[2]-pr,z1=r[3]+pr;if(P.x>x0&&P.x<x1&&P.z>z0&&P.z<z1){const a=[P.x-x0,x1-P.x,P.z-z0,z1-P.z],m=Math.min(...a);if(m===a[0])P.x=x0;else if(m===a[1])P.x=x1;else if(m===a[2])P.z=z0;else P.z=z1}});
 if(B){P.x=Math.max(B[0],Math.min(B[1],P.x));P.z=Math.max(B[2],Math.min(B[3],P.z))}}
function edgeArrow(){const e=q('#edge'),ts=targets();if(mode!=='walk'||!ts.length||busy){e.hidden=true;return}
 let best=ts[0],bd=1e9;ts.forEach(o=>{const p=wp(o.o),d=Math.hypot(p.x-P.x,p.z-P.z);if(d<bd){bd=d;best=o}});
 const p=wp(best.o);const v=p.clone().project(C),st2=q('#stage'),w=st2.clientWidth,h=st2.clientHeight;let behind=v.z>1,x=(v.x+1)/2*w,y=(1-v.y)/2*h;
 if(!behind&&x>20&&x<w-20&&y>20&&y<h-20){e.hidden=true;return}if(behind){x=w-x;y=h-y}
 const cx=w/2,cy=h/2;let dx=x-cx,dy=y-cy;if(behind&&Math.abs(dy)<1)dy=1;const m=36,sx=(w/2-m)/Math.abs(dx||1e-6),sy=(h/2-m-50)/Math.abs(dy||1e-6),s=Math.min(sx,sy);
 e.hidden=false;e.style.transform=`translate(${cx+dx*s}px,${cy+dy*s+25}px)`;e.firstElementChild.style.transform=`rotate(${Math.atan2(dy,dx)}rad)`}
function tick(t){if(!on)return;const dt=Math.min(.05,Math.max(0,t-lastT));lastT=t;
 tw=tw.filter(o=>{o.t+=dt;const k=Math.min(1,o.t/o.dur);o.fn(k);if(k>=1){o.end&&o.end();return false}return true});
 if(mode==='micro'){if(!microEnd){st.p=skipNow?1:Math.min(1,(performance.now()-microT0)/tk.dur);if(st.p>=1){microEnd=1;q('#skip').hidden=true;const mt=tk;setTimeout(()=>{if(mode==='micro'&&tk===mt)leaveMicro()},1300)}}return}
 if(world==='campo'||world==='lab'){if(world==='campo'&&cows.length)cowAnim(cowGeo(),t,false)}
 if(mode==='walk'||mode==='fim'){
  let f=(keys.f?1:0)-(keys.b?1:0)-joy.y,s=(keys.r?1:0)-(keys.l?1:0)+joy.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}
  if(mode==='fim'){f=s=0}const sp=(keys.run?3.6:2.3)*dt,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
  P.x+=(-sy*f+cy*s)*sp;P.z+=(-cy*f-sy*s)*sp;const mv=Math.hypot(f,s);P.bob+=mv*dt*9;collide();
  C.position.set(P.x,1.62+Math.sin(P.bob)*.025*Math.min(1,mv),P.z);C.rotation.set(P.pitch,P.yaw,0,'YXZ');C.updateMatrixWorld();
  if(tk&&tk.act==='hold'&&mode==='walk'&&!busy){const n=near();if(holding&&n){st.p=Math.min(1,st.p+dt/2.6);if(st.p>=1)done()}}
  if(tk&&tk.act==='go'&&mode==='walk'&&!busy&&near())done();
  if(tk&&tk.act==='hold'&&mon&&(tk.mode==='opu'||tk.mode==='us')&&(holding||st.p>0)&&st.p<1.01)drawUS(mon,tk.mode,st.p,t);
  if(tk&&tk.mode==='opu'&&cart){G2.tubeFill=Math.max(G2.tubeFill,st.p);const tb=OBJ['item:tubo'];if(tb&&tb.o.userData.liq)tb.o.userData.liq.scale.y=Math.max(.05,G2.tubeFill)}
  /* mão: balanço ao andar, gesto ao pegar e alcance durante o procedimento */
  const r=hand.userData.rest,hh=.44*Math.tan(C.fov*Math.PI/360);r.set(Math.min(.2,hh*C.aspect*.6),-hh*.64,-.44);reach=lerp(reach,tk&&tk.act==='hold'&&holding&&near()?1:0,Math.min(1,dt*5));dip=Math.max(0,dip-dt*3.5);const u=hand.userData;u.curl=lerp(u.curl,heldKind?1:0,Math.min(1,dt*7));poseHand(u.curl);
  let tx=r.x+Math.sin(P.bob*.5)*.012*mv,ty=r.y+Math.abs(Math.cos(P.bob*.5))*.01*mv-Math.sin(dip*Math.PI)*.06,tz=r.z-Math.sin(dip*Math.PI)*.08;
  if(reach>.01&&OBJ.rear){const lp=C.worldToLocal(wp(OBJ.rear.o));lp.clampLength(0,.85);tx=lerp(tx,lp.x*.55+.05,reach);ty=lerp(ty,lp.y*.55-.06,reach);tz=lerp(tz,Math.max(-.85,lp.z*.7),reach)}
  hand.position.set(tx,ty,tz);hand.scale.setScalar(C.aspect<.85?.78:1);
  markers.forEach((m,i)=>{const p=wp(m.o.o);m.a.position.set(p.x,p.y+m.o.h+.18+Math.sin(t*3+i)*.08,p.z);m.a.rotation.y=t*1.5;m.r.position.set(p.x,.04,p.z);const k=.85+.15*Math.sin(t*4+i);m.r.scale.set(k,k,k)});
  actUI();edgeArrow();
  if(P.moved&&!q('#ctrl').classList.contains('off')){P.moved=0;clearTimeout(tick.h);tick.h=setTimeout(()=>q('#ctrl').classList.add('off'),4500)}}}

/* ---------- iniciar e sair ---------- */
window.GAME={tick};
window.startGame=function(k){mis=MIS[k];if(!mis)return;if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();on=true;mode='walk';t0=performance.now();lastT=0;tw=[];G2.gone=new Set();G2.cow=null;G2.tubeFill=0;G2.embReady=0;G2.temp=0;world=null;
 if(!hand)hand=makeHand();hand.visible=true;holdItem(null);reach=0;st.p=0;spawn('campo');
 ['#act','#edge'].forEach(s=>q(s).hidden=true);q('#joy').hidden=!TOUCH||NOGL;q('#fim').hidden=true;q('#tp').hidden=true;q('#skip').hidden=true;q('#stage').classList.remove('micro');
 const c=q('#ctrl');c.textContent=NOGL?'Modo simplificado: toque em Concluir para avançar':TOUCH?'Use o controle para andar · arraste a tela para olhar':'WASD ou setas para andar · arraste para olhar · E para interagir';c.classList.remove('off');
 q('#nogl').hidden=!NOGL;goTask(0)};
window.stopGame=function(){on=false;mode='off';holding=0;Object.keys(keys).forEach(k=>keys[k]=0);markers=[];q('#fim').hidden=true;q('#tp').hidden=true;q('#skip').hidden=true;q('#stage').classList.remove('micro');q('#say').className='say hide'};
q('#fimBack').onclick=()=>q('#back').click();
q('#fimGo').href=SITE;
})();
