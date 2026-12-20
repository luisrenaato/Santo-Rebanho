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

/* ---------- sons (Web Audio, tudo sintetizado: nenhum arquivo para baixar) ----------
   O navegador só libera o áudio depois de um toque ou tecla, por isso o contexto nasce no primeiro gesto.
   O botão de som no topo liga/desliga e a escolha fica salva no aparelho. */
const SFX=(()=>{const MK_='santo-rebanho-som';let ac=null,out=null,amb=null,muted=false,birdT=0,stepPh=0,beepT=0;
 try{muted=localStorage.getItem(MK_)==='0'}catch(e){}
 const AC=window.AudioContext||window.webkitAudioContext;
 function ctx(){if(!AC)return null;if(!ac){try{ac=new AC();out=ac.createGain();out.gain.value=muted?0:.9;out.connect(ac.destination)}catch(e){ac=null;return null}}if(ac.state==='suspended')ac.resume().catch(()=>{});return ac}
 ['pointerdown','keydown','touchend'].forEach(n=>addEventListener(n,()=>{ctx()},{capture:true,passive:true}));
 /* nota simples com envelope suave: tipo de onda, frequência inicial/final, duração, volume e atraso */
 function tone(type,f0,f1,dur,vol,delay){const a=ctx();if(!a||muted)return;const t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05)}
 let nb=null;function noiseBuf(a){if(nb)return nb;nb=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return nb}
 function noise(dur,freq,q,vol,type){const a=ctx();if(!a||muted)return;const t=a.currentTime,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noiseBuf(a);
  f.type=type||'lowpass';f.frequency.value=freq;f.Q.value=q||.7;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+dur+.02)}
 /* fundo do curral: vento bem baixinho */
 function ambient(onOff){const a=ctx();if(!a)return;if(onOff&&!amb){const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noiseBuf(a);s.loop=true;f.type='lowpass';f.frequency.value=420;g.gain.value=0;
   s.connect(f);f.connect(g);g.connect(out);s.start();g.gain.linearRampToValueAtTime(.035,a.currentTime+1.5);amb={s,g}}
  else if(!onOff&&amb){const x=amb;amb=null;x.g.gain.linearRampToValueAtTime(0,a.currentTime+.4);setTimeout(()=>{try{x.s.stop()}catch(e){}},500)}}
 function bird(){const b=1900+Math.random()*900,n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)tone('sine',b,b*1.35,.09,.035,i*.13)}
 return{
  get muted(){return muted},
  setMuted(m){muted=m;try{localStorage.setItem(MK_,m?'0':'1')}catch(e){}if(out&&ac)out.gain.setTargetAtTime(m?0:.9,ac.currentTime,.05);if(m)ambient(false)},
  pick(){tone('sine',520,880,.12,.22);tone('triangle',1040,1320,.08,.08,.03)},
  done(){tone('sine',784,784,.18,.2);tone('sine',1175,1175,.34,.2,.11);tone('triangle',1568,1568,.3,.05,.11)},
  warn(){tone('triangle',330,262,.22,.14)},
  tick(){tone('square',1400,1400,.025,.05)},
  day(){tone('sine',660,990,.1,.14)},
  win(){[523,659,784,1047,1319].forEach((f,i)=>tone('sine',f,f,.5,.16,i*.1));tone('triangle',2093,2093,.8,.05,.5)},
  star(i){const f=[880,1109,1319][i]||880;tone('sine',f,f*1.5,.25,.2);tone('triangle',f*2,f*2,.2,.05,.04)},
  /* por quadro: passos ao andar, bipe do ultrassom ao segurar e passarinhos no curral */
  frame(dt,o){if(!ac||muted){if(amb&&(!o.on||o.world!=='campo'))ambient(false);return}
   const field=o.on&&o.world==='campo';ambient(field);
   if(field){birdT-=dt;if(birdT<=0){birdT=3+Math.random()*6;bird()}}
   if(o.mv>.2){stepPh+=dt*o.mv*(o.run?2.4:1.75);if(stepPh>=1){stepPh=0;noise(.09,o.world==='lab'?900:520,1,.09)}}else stepPh=.6;
   if(o.hold>0&&o.hold<1){beepT-=dt;if(beepT<=0){beepT=.32-o.hold*.18;tone('sine',700+o.hold*700,700+o.hold*700,.06,.09)}}else beepT=0}}})();

/* ---------- partículas de comemoração: bolinhas nas cores da marca saindo do alvo ao concluir uma etapa ----------
   Um único InstancedMesh preso à cena (fora do grupo G, que é limpo a cada troca de cenário) */
const FX=(()=>{if(NOGL)return{burst(){},step(){}};
 const N=60,PAL=[0x0077c8,0x41b6e6,0xa4d65e,0xffffff],ps=[];let im=null,live=0;
 const m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),sc=new THREE.Vector3(),pp=new THREE.Vector3(),col=new THREE.Color();
 function init(){im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),N);
  im.frustumCulled=false;im.renderOrder=5;im.userData.lin=1;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<N;i++){ps.push({t:1,life:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:0});m4.makeScale(0,0,0);im.setMatrixAt(i,m4);im.setColorAt(i,col.setHex(0xffffff))}
  S.add(im)}
 let next=0;
 return{
  burst(p,n,k){if(!im)init();n=n||30;k=k||1;for(let k=0;k<n;k++){const o=ps[next],i=next;next=(next+1)%N;const a=Math.random()*Math.PI*2,h=(.9+Math.random()*1.6)*k;
    o.x=p.x;o.y=p.y;o.z=p.z;o.g=k;o.vx=Math.cos(a)*h;o.vz=Math.sin(a)*h;o.vy=(1.6+Math.random()*2.2)*k;o.t=0;o.life=.8+Math.random()*.6;o.s=(.012+Math.random()*.02)*k;
    im.setColorAt(i,col.setHex(PAL[k%PAL.length]).convertSRGBToLinear())}
   im.instanceColor.needsUpdate=true;live=1},
  step(dt){if(!live||!im)return;let any=0;for(let i=0;i<N;i++){const o=ps[i];if(o.t>=o.life){continue}o.t+=dt;any=1;
    o.vy-=6*dt*o.g;o.vx*=1-1.8*dt;o.vz*=1-1.8*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;const k=Math.min(1,o.t/o.life),s=o.t>=o.life?0:o.s*(1-k*k)*(k<.12?k/.12:1);
    m4.compose(pp.set(o.x,o.y,o.z),qq,sc.set(s,s,s));im.setMatrixAt(i,m4)}
   im.instanceMatrix.needsUpdate=true;if(!any)live=0}}})();

/* ---------- missões ---------- */
const MIS={
piv:{t:'Produzir um embrião',items:['sonda'],tube:1,tasks:[
 {w:'campo',act:'choice',o:['Alta produção de leite','Ganho de peso para corte','Rusticidade e resistência'],txt:'Escolha a doadora',sub:'As doadoras estão no curral de espera. Toque na placa do perfil que você quer multiplicar.',ok:'Boa escolha! Esse perfil será multiplicado nos bezerros.'},
 {act:'pick',item:'sonda',txt:'Pegue a sonda de aspiração',sub:'Ela está na mesa de materiais. Siga a seta.'},
 {act:'hold',tgt:'rear',mode:'opu',txt:'Segure para aspirar os oócitos',sub:'Com a doadora contida no tronco, fique atrás dela e acompanhe os folículos no monitor do ultrassom.',ok:'Oócitos coletados. A doadora segue sua rotina normalmente.'},
 {act:'pick',item:'tubo',txt:'Pegue o tubo com os oócitos',sub:'Ele está no carrinho do ultrassom.'},
 {act:'go',tgt:'labDoor',txt:'Leve o tubo ao laboratório',sub:'Siga a seta até o prédio de vidro.'},
 {w:'lab',act:'use',tgt:'incubadora',txt:'Coloque o tubo na estufa',sub:'Os oócitos ficam cerca de 24 horas amadurecendo.',btn:'Colocar'},
 {act:'temp',tgt:'incubadora',txt:'Ajuste a estufa para 38,5 °C',sub:'Toque na estufa, ajuste a temperatura e confirme.',ok:'Temperatura certa! Os oócitos amadureceram.'},
 {act:'pick',item:'pipeta',txt:'Pegue a pipeta com o sêmen',sub:'Ela está na caixa térmica da bancada, com o sêmen do touro escolhido.'},
 {act:'micro',tgt:'microscopio',scene:'fiv',dur:12000,txt:'Fertilize no microscópio',sub:'Toque no microscópio para adicionar o sêmen e observe.',btn:'Olhar',ok:'Fertilização concluída. Nasce o zigoto.'},
 {act:'micro',tgt:'incubadora',scene:'emb',dur:36000,skip:1,txt:'Cultive o embrião na estufa',sub:'Toque na estufa e acompanhe os 7 dias de desenvolvimento.',btn:'Abrir',ok:'Dia 7: blastocisto, pronto para transferir.'},
 {act:'pick',item:'palheta',txt:'Pegue a palheta com o embrião',sub:'Ela está na caixa térmica, ao lado do microscópio.'},
 {act:'go',tgt:'porta',txt:'Leve o embrião para o curral',sub:'Saia pela porta do laboratório.'},
 {w:'campo',act:'hold',tgt:'rear',mode:'tr',txt:'Segure para inovular a receptora',sub:'Com a receptora contida no tronco, o embrião é depositado no útero dela, que vai gestar o bezerro.',ok:'Embrião transferido. A gestação começa.'}],
 end:'De uma única doadora, ciclos repetidos de PIV podem gerar centenas de bezerros selecionados.'},
iatf:{t:'Conduzir uma inseminação',items:['implante','aplicador','transdutor'],cal:10,tasks:[
 {w:'campo',act:'choice',o:['Rebanho de leite','Rebanho de corte'],txt:'Defina o objetivo do lote',sub:'Toque na placa que representa o seu rebanho.',ok:'Objetivo definido. O sêmen será escolhido para ele.'},
 {act:'pick',item:'implante',txt:'Pegue o implante hormonal',sub:'Ele está na mesa de materiais. O protocolo começa no D0.'},
 {act:'use',tgt:'rear',txt:'Aplique o implante na vaca',sub:'Com a vaca contida no tronco, fique atrás dela e toque para aplicar.',btn:'Aplicar'},
 {act:'days',tgt:'calendario',max:10,pick:1,txt:'Escolha o dia da inseminação',sub:'Abra o calendário da mesa, avance o protocolo e marque o dia certo de inseminar.',btn:'Abrir',ok:'Dia certo! Fêmeas sincronizadas e prontas.'},
 {act:'pick',item:'aplicador',txt:'Pegue o aplicador com o sêmen',sub:'É o sêmen do touro escolhido, descongelado do botijão.'},
 {act:'hold',tgt:'rear',mode:'ai',txt:'Segure para inseminar',sub:'O sêmen é depositado no momento certo.',ok:'Inseminação realizada.'},
 {act:'pick',item:'transdutor',txt:'Pegue o transdutor do ultrassom',sub:'Cerca de 30 dias depois, é hora do diagnóstico.'},
 {act:'hold',tgt:'rear',mode:'us',txt:'Segure para fazer o ultrassom',sub:'Acompanhe a imagem no monitor.',ok:'Gestação confirmada!'}],
 end:'Com o protocolo em dia, a inseminação acontece no momento certo, em todo o lote.'},
te:{t:'Preparar uma receptora',items:['implante','palheta','transdutor'],cal:7,tasks:[
 {w:'campo',act:'choice',r:0,thin:[0,1,0],o:['Boa condição corporal e ciclando','Muito magra','Sem ciclo regular'],txt:'Escolha a receptora',sub:'As receptoras estão no curral de espera. Qual tem mais chance de gestar o embrião?',ok:'Isso! Saúde e ciclo regular elevam a chance de prenhez.',no:[0,'Muito magra: com a condição corporal baixa, ela tem pouca reserva para manter a gestação. Escolha outra.','Sem ciclo regular: o útero dela não acompanha o estágio do embrião. Escolha outra.']},
 {act:'pick',item:'implante',txt:'Pegue o implante hormonal',sub:'Ele está na mesa de materiais.'},
 {act:'use',tgt:'rear',txt:'Aplique o implante na receptora',sub:'Com a receptora contida no tronco, fique atrás dela e toque para aplicar.',btn:'Aplicar'},
 {act:'days',tgt:'calendario',max:7,pick:1,txt:'Sincronize o ciclo da receptora',sub:'Abra o calendário da mesa e marque o dia em que o ciclo dela acompanha o embrião de 7 dias.',btn:'Abrir',ok:'Ciclo sincronizado com o embrião.'},
 {act:'pick',item:'palheta',txt:'Pegue a palheta com o embrião',sub:'Ela está na caixa térmica da mesa.'},
 {act:'hold',tgt:'rear',mode:'tr',txt:'Segure para inovular o embrião',sub:'O embrião é depositado no útero com uma pipeta fina.',ok:'Embrião transferido.'},
 {act:'pick',item:'transdutor',txt:'Pegue o transdutor do ultrassom',sub:'Cerca de 30 dias depois, é hora do diagnóstico.'},
 {act:'hold',tgt:'rear',mode:'us',txt:'Segure para fazer o ultrassom',sub:'Acompanhe a imagem no monitor.',ok:'Prenhez confirmada!'}],
 end:'Uma boa receptora, bem preparada, faz o embrião de alto valor genético virar bezerro.'}};
Object.values(MIS).forEach(m=>{let w='campo';m.tasks.forEach(t=>{t.w=t.w||w;w=t.w})});

/* ---------- estado ---------- */
let on=false,mis=null,ti=0,tk=null,world=null,mode='off',busy=true,t0=0,lastT=0,microT0=0,microEnd=0,skipNow=0,microEl=0,microLast=0,ffOn=0;
const P={x:0,z:7.5,yaw:0,pitch:-.12,bob:0,moved:0};
const keys={},joy={x:0,y:0};let holding=0,runId=0,mist=0;/* runId: muda ao sair ou começar, para timers antigos não agirem na partida errada */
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
function lin(root){root.traverse(o=>{const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if(!m||m===GL||m.isMeshBasicMaterial||m.map||!m.color||m.userData.lin)return;m.color.convertSRGBToLinear();if(m.emissive)m.emissive.convertSRGBToLinear();m.userData.lin=1})})}
/* ---------- luva branca (primeira pessoa, só a mão direita) ----------
   Malha real de luva (luva.js: 34 mil triângulos, 16 ossos) com pele (skinning). Tecido branco liso, sem o pontilhado da palma.
   Só o formato da mão aparece (o punho fica fora da tela). Cada mão tem vida própria: respiração, tremor fino,
   espasmos de dedos, ondas de "tamborilar" e apertos curtos, tudo dentro da faixa de dobra em que a malha não deforma. */
let GLD=null,GLM=null;
function gloveData(){if(GLD)return GLD;const L=window.LUVA,bin=atob(L.d),n=L.n,m=L.m,u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
 let o=0;const take=len=>{const b=u8.buffer.slice(o,o+len);o+=len;return b};
 GLD={L,n,m,P:new Int16Array(take(n*6)),U:new Uint16Array(take(n*4)),D:new Uint8Array(take(n)),SI:new Uint8Array(take(n*4)),SW:new Uint8Array(take(n*4)),F:new Uint16Array(take(m*6))};return GLD}
function gloveMat(){if(GLM)return GLM;GLM=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.62,metalness:0,reflectivity:.3,clearcoat:0,envMapIntensity:.7,side:THREE.DoubleSide});GLM.skinning=true;GLM.userData.lin=1;return GLM}
/* quanto mais forte o sol da cena, mais fosca fica a luva (sem reflexo estourado) */
function gloveSun(){if(!GLM)return;const k=Math.max(0,Math.min(1,(dl.intensity-1)/1.1));GLM.roughness=lerp(.62,.9,k);GLM.envMapIntensity=lerp(.7,.14,k);GLM.reflectivity=lerp(.3,.1,k);GLM.bumpScale=lerp(.14,.08,k)}
/* side: +1 direita, -1 esquerda (espelhada em x, com a ordem dos triângulos invertida) */
function buildGlove(side){const d=gloveData(),L=d.L,n=d.n,m=d.m;
 const pos=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),sw=new Float32Array(n*4),si=new Uint16Array(n*4),Fi=new Uint16Array(m*3);
 const FAB=new THREE.Color(0xeceff1).convertSRGBToLinear(),PLT=FAB;
 for(let i=0;i<n;i++){pos[3*i]=d.P[3*i]*1e-4*side;pos[3*i+1]=d.P[3*i+1]*1e-4;pos[3*i+2]=d.P[3*i+2]*1e-4;uv[2*i]=d.U[2*i]/40000-.2;uv[2*i+1]=d.U[2*i+1]/40000-.2;
  const c=d.D[i]?PLT:FAB;col[3*i]=c.r;col[3*i+1]=c.g;col[3*i+2]=c.b}
 for(let i=0;i<n*4;i++){si[i]=d.SI[i];sw[i]=d.SW[i]/255}
 for(let i=0;i<m;i++){Fi[3*i]=d.F[3*i];Fi[3*i+1]=d.F[3*i+(side>0?1:2)];Fi[3*i+2]=d.F[3*i+(side>0?2:1)]}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(col,3));
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));g.setIndex(new THREE.BufferAttribute(Fi,1));g.computeVertexNormals();
 const bones=[];for(let i=0;i<L.bones.length;i++){const b=new THREE.Bone(),p=L.bones[i],pi=L.par[i],pp=pi>=0?L.bones[pi]:[0,0,0];b.position.set((p[0]-pp[0])*side,p[1]-pp[1],p[2]-pp[2]);if(pi>=0)bones[pi].add(b);bones.push(b)}
 const grp=new THREE.Group(),hd=new THREE.Group();grp.add(hd);
 const G=new THREE.Group();G.scale.setScalar(1.1);G.position.set(0,0,.15);hd.add(G);
 const sm=new THREE.SkinnedMesh(g,gloveMat());sm.add(bones[0]);G.add(sm);
 hd.rotation.set(.95,.32*side,-.12*side);
 return{grp,hd,bones,side,sm,st:{fp:[0,0,0,0,0],fv:[0,0,0,0,0],next:.6+Math.random(),rip:3+Math.random()*4,ripT:-1,sq:2+Math.random()*3,sqT:-1,t:0,ph:[0,1.7,3.1,4.4,5.6].map(v=>v+(side<0?.9:0))}}}
/* celular: a luva ganha cano longo (como a luva de palpação usada na inseminação), que sai pela borda da tela;
   assim, quando a mão se move, nunca aparece o corte do punho, e parece um braço de verdade */
function addSleeve(R){const d=gloveData(),L=d.L,n=d.n,b0=new V3(...L.bones[0]),f=new V3();for(let i=1;i<L.bones.length;i++)f.add(new V3(...L.bones[i]).sub(b0));f.normalize();
 const pos=R.sm.geometry.attributes.position,v=new V3();let tmin=0,rad=0;
 for(let i=0;i<n;i++){v.fromBufferAttribute(pos,i).sub(b0);const t=v.dot(f);if(t<tmin)tmin=t}
 for(let i=0;i<n;i++){v.fromBufferAttribute(pos,i).sub(b0);const t=v.dot(f);if(t<tmin+.025){rad=Math.max(rad,v.clone().addScaledVector(f,-t).length())}}
 const len=.75,g=new THREE.CylinderGeometry(rad*.97,rad*1.18,len,28,6,true);g.translate(0,-len/2,0);
 const m=new THREE.MeshPhysicalMaterial({color:new THREE.Color(0xeceff1).convertSRGBToLinear(),roughness:.62,metalness:0,envMapIntensity:.7,side:THREE.DoubleSide});m.userData.lin=1;
 const s=new THREE.Mesh(g,m);s.quaternion.setFromUnitVectors(new V3(0,1,0),f);s.position.copy(f).multiplyScalar(tmin+.012);s.castShadow=s.receiveShadow=false;s.frustumCulled=false;R.bones[0].add(s)}
function makeHand(){
 if(!window.LUVA||NOGL)return{visible:true,userData:{rest:new V3(.21,-.2,-.48),curl:0,glove:0,hd:{add(){}}},position:{set(){},copy(){}},scale:{setScalar(){}}};
 const R=buildGlove(1),h=new THREE.Group();h.add(R.grp);
 if(TOUCH)addSleeve(R);C.add(h);if(!C.parent)S.add(C);h.updateMatrixWorld(true);R.sm.bind(new THREE.Skeleton(R.bones));
 h.traverse(o=>{o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false});lin(h);
 h.userData={rest:new V3(.19,-.12,-.48),glove:1,R,hd:R.hd,curl:0};h.position.copy(h.userData.rest);poseHand(0,h);return h}
const sm01=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
let applyT=0;
/* pose de uma mão: k=0 relaxada e viva, k=1 punho firme. g = gesto (empurrar/encaixar, girar, varrer, apertar) */
function poseOne(H,k,reachV,dipV,T,dt,lag,g){const B=H.bones,fs=H.st,sd=H.side,ez=sm01,calm=1-k*.8;
 fs.next-=dt;if(fs.next<=0){const nn=Math.random()<.35?2:1;for(let q=0;q<nn;q++){const i=(Math.random()*5)|0;fs.fv[i]+=(Math.random()<.85?-1:.4)*(2.6+Math.random()*1.7)*calm;if(i===0)fs.fv[4]-=1.3*calm}fs.next=.3+Math.random()*1.1}
 fs.rip-=dt;if(fs.rip<=0&&fs.ripT<0){fs.ripT=0;fs.rip=4+Math.random()*5}
 if(fs.ripT>=0){const a=fs.ripT;fs.ripT+=dt;for(let i=0;i<4;i++){const ts=i*.11;if(a<ts&&fs.ripT>=ts)fs.fv[i]-=3.8*calm}if(fs.ripT>.7)fs.ripT=-1}
 fs.sq-=dt;if(fs.sq<=0&&fs.sqT<0){fs.sqT=0;fs.sq=3+Math.random()*4}
 let sqz=0;if(fs.sqT>=0){fs.sqT+=dt/1.4;sqz=Math.sin(Math.min(1,fs.sqT)*Math.PI)*.4*calm;if(fs.sqT>=1)fs.sqT=-1}
 fs.rl=(fs.rl===undefined?5+Math.random()*4:fs.rl);let rl=0;if(fs.rlT>=0){fs.rlT+=dt/2.2;rl=Math.sin(Math.min(1,fs.rlT)*Math.PI);if(fs.rlT>=1)fs.rlT=-1}else{fs.rl-=dt;if(fs.rl<=0){fs.rlT=0;fs.rl=6+Math.random()*5}}
 for(let i=0;i<5;i++){const a=-150*fs.fp[i]-9.5*fs.fv[i];fs.fv[i]+=a*dt;fs.fp[i]+=fs.fv[i]*dt;fs.fp[i]=Math.max(-.5,Math.min(.18,fs.fp[i]))}
 const REST=[[.05,.06,.04],[.05,.07,.04],[.06,.07,.05],[.06,.08,.05]],GRIP=[[-.16,-.3,-.18],[-.18,-.34,-.2],[-.22,-.38,-.22],[-.26,-.42,-.24]],WJ=[1,.95,.7];
 const pick=Math.sin(Math.min(1,dipV)*Math.PI)*.35,kk=k+sqz+pick+g.pulse*.18;
 for(let i=0;i<4;i++){const ki=ez(kk*1.35-i*.09),ph=fs.ph[i],drift=Math.sin(T*.55+ph)*.03+Math.sin(T*1.3+ph*2)*.015;
  for(let j=0;j<3;j++){const tr=Math.sin(T*9.5+ph+j)*.005*calm;
   B[1+3*i+j].rotation.x=lerp(REST[i][j],GRIP[i][j],Math.min(1,ki))+drift*(j+1)*.6*calm+fs.fp[i]*WJ[j]-reachV*(j===0?.16:.08)+tr+Math.sin(T*8+i*1.7)*.01*reachV}
  B[1+3*i].rotation.y=sd*((i-1.5)*.04*(1-k)+Math.sin(T*.7+ph)*.01+fs.fp[i]*.05)}
 const tk2=ez(k*1.2+sqz*.6+g.pulse*.3);B[13].rotation.x=lerp(.06,-.05,tk2)+Math.sin(T*1.1+lag)*.01+fs.fp[4]*.3;B[13].rotation.y=sd*(lerp(.03,-.1,tk2)+Math.sin(T*.8+1+lag)*.015);
 B[14].rotation.x=lerp(.08,-.1,tk2)+fs.fp[4]*.55-g.pulse*.15;B[15].rotation.x=lerp(.06,-.14,tk2)+Math.sin(T*1.4+1+lag)*.012+fs.fp[4]*.8-g.pulse*.2;
 H.hd.rotation.x=.95+Math.sin(T*1.05+lag)*.012+Math.sin(T*2.3+lag)*.005-reachV*.1+g.tilt+rl*.03;
 H.hd.rotation.y=sd*(.32+Math.sin(T*.62+2+lag)*.01);
 H.hd.rotation.z=sd*(-.12+Math.sin(T*.8+1+lag)*.01+Math.sin(T*1.9+lag)*.004+rl*.09)+g.roll;
 H.hd.position.set(g.sx,Math.sin(T*1.6+lag)*.002+g.py,-g.push*.1)}
function poseHand(k,hh){const hn=hh||hand,u=hn.userData;if(!u.glove)return;
 const T=performance.now()/1000,dt=Math.min(.05,Math.max(0,T-(u.tp||T)));u.tp=T;gloveSun();
 /* gestos de encaixe: empurrar o aparelho, girar, varrer (ultrassom) e apertar o êmbolo */
 const mode=tk&&tk.act==='hold'?tk.mode:null,want=mode&&holding&&near()?1:0;u.ins=lerp(u.ins||0,want,Math.min(1,dt*5));
 const ins=u.ins,p=st.p||0,a=sm01(p/.2),stroke=.5+.5*Math.sin(T*5.5),fin=sm01((p-.88)/.12);
 if(applyT>0)applyT=Math.max(0,applyT-dt/.95);const q=applyT>0?1-applyT:0,ap=applyT>0?Math.sin(q*Math.PI):0;
 let push=0,roll=0,sx=0,tilt=0,pulse=0;
 if(mode==='opu'){push=a*(.5+.4*stroke);roll=Math.sin(T*2.2)*.1;tilt=.04}
 else if(mode==='tr'){const adv=sm01((p-.12)/.6);push=a*(.35+.65*adv)*(1-.7*fin);roll=Math.sin(T*1.6)*.07+adv*.12;tilt=.03}
 else if(mode==='ai'){push=a*(.4+.6*sm01((p-.1)/.55))*(1-.7*fin);pulse=sm01((p-.62)/.1)*(1-sm01((p-.78)/.1));roll=Math.sin(T*1.4)*.05;tilt=.03}
 else if(mode==='us'){push=a*.3;sx=Math.sin(T*2.4)*.03*a;roll=Math.sin(T*2.4)*.14*a;tilt=-.05}
 push*=ins;roll*=ins;sx*=ins;tilt*=ins;pulse*=ins;
 push+=ap*.9;roll+=ap*Math.sin(q*Math.PI*2)*.2;pulse+=ap*(q>.4&&q<.75?1:0);tilt+=ap*.05;
 poseOne(u.R,k,reach,dip,T,dt,0,{push,roll,sx,tilt,pulse,py:0});}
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
/* pega de cada material: preso entre o polegar e o indicador (pinça em torno de -0,07; -0,055; -0,08 no espaço da mão),
   um pouco para fora dos dedos, para que fique sempre à vista e não escondido dentro da palma */
const HOLD={sonda:{p:[-.075,-.05,-.07],r:[0,0,0],s:1},tubo:{p:[-.088,-.04,-.11],r:[-.35,0,.25],s:1.05},pipeta:{p:[-.08,-.05,-.08],r:[0,0,0],s:1.1},
 implante:{p:[-.095,-.045,-.12],r:[0,.15,0],s:1.25},aplicador:{p:[-.075,-.05,-.06],r:[0,0,0],s:1},transdutor:{p:[-.1,-.05,-.13],r:[.2,.15,0],s:1.25},palheta:{p:[-.085,-.05,-.09],r:[0,0,0],s:1.25}};
function holdItem(kind){if(held){held.parent&&held.parent.remove(held);held=null}heldKind=kind;if(!kind||!hand.userData.glove)return;held=item(kind);const H=HOLD[kind]||HOLD.sonda;
 held.position.set(H.p[0],H.p[1],H.p[2]);held.rotation.set(H.r[0],H.r[1],H.r[2]);held.scale.setScalar(H.s);held.traverse(o=>{o.castShadow=false;o.frustumCulled=false;o.renderOrder=3});lin(held);hand.userData.hd.add(held)}

/* ---------- vacas ---------- */
/* textura da vaca suavizada (sem o relevo granulado que gerava "quadradinhos") */
/* pelagem Nelore: textura do modelo Brahman já clareada para branco-gelo (ver cowMat no index.html) */
function cowTex(){return cowMat().map}
/* olho simples e brilhante, sem cílios */
const EYEM=M(0x080707,{roughness:.32,envMapIntensity:.08});EYEM.color.convertSRGBToLinear();const EYEH=new THREE.MeshBasicMaterial({color:0xffffff});
const LIDM=new THREE.MeshStandardMaterial({color:new THREE.Color(0x4a4541).convertSRGBToLinear(),roughness:.85});LIDM.userData.lin=1;
function cowEye(s){const root=new THREE.Group(),b=new THREE.Mesh(new THREE.SphereGeometry(.03,24,18),EYEM);b.scale.set(1.05,1.05,.95);root.add(b);
 const hl=new THREE.Mesh(new THREE.SphereGeometry(.0055,10,8),EYEH);hl.position.set(.011,.01,s*.026);root.add(hl);
 /* fundo escuro da órbita: fecha o vão da malha em volta do olho menor */
 const sk=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),LIDM);sk.scale.set(.046,.044,.02);root.add(sk);return{m:root,up:new THREE.Object3D()}}
/* brinco de identificação: bandeira numerada numa orelha e botão eletrônico na outra; cada animal tem cor e número próprios */
const TAGS=[{c:'#f4c430',t:'#3a2a00',n:'0142'},{c:'#f4c430',t:'#3a2a00',n:'0275'},{c:'#f4c430',t:'#3a2a00',n:'0318'},{c:'#f4c430',t:'#3a2a00',n:'0421'}];
/* brinco: mantido igual à v12 na junção v13 */
const TAGG=(()=>{const s=new THREE.Shape(),w0=.013,w1=.032,h=.078,r=.012;s.moveTo(-w0,0);s.lineTo(w0,0);s.lineTo(w1,-h+r);s.quadraticCurveTo(w1,-h,w1-r,-h);s.lineTo(-w1+r,-h);s.quadraticCurveTo(-w1,-h,-w1,-h+r);s.closePath();
 const g=new THREE.ShapeGeometry(s,6),uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+w1)/(2*w1),(p.getY(i)+h)/h);return g})();
const TAGM={};
function tagMat(k){if(TAGM[k])return TAGM[k];const d=TAGS[k%TAGS.length];const s=canvasTex(128,160,(x,W,H)=>{x.fillStyle=d.c;x.fillRect(0,0,W,H);
 x.fillStyle='rgba(255,255,255,.25)';x.fillRect(0,0,W,10);x.fillStyle=d.t;x.textAlign='center';x.textBaseline='middle';x.font='800 40px Inter,Segoe UI,sans-serif';x.fillText(d.n.slice(0,2),W/2,H*.56);x.fillText(d.n.slice(2),W/2,H*.82);
 x.font='700 15px Inter,Segoe UI,sans-serif';x.globalAlpha=.75;x.fillText('SR',W/2,H*.33)});
 const bm=M(new THREE.Color(d.c).getHex(),{roughness:.45});bm.color.convertSRGBToLinear();bm.userData.lin=1;
 const fm=new THREE.MeshStandardMaterial({map:s.t,roughness:.45,metalness:0});fm.userData.shared=1;bm.userData.shared=1;return TAGM[k]={f:fm,b:bm}}
function cowTag(ci,k){const m=tagMat(k),f=new THREE.Group();[1,-1].forEach(s=>{const o=new THREE.Mesh(TAGG,m.f);o.rotation.y=s*Math.PI/2;o.position.x=s*.003;f.add(o)});
 /* bandeira amarela na orelha direita: acompanha a orelha quando ela mexe */
 const pin=new THREE.Mesh(Sp(.009,12,8),m.b);pin.position.set(0,-.004,0);f.add(pin);f.scale.setScalar(1.35);f.rotation.x=-.12;f.position.set(.81,1.64,.315);f.traverse(o=>{o.castShadow=false});ci.ears[0].k.add(f)}
function makeCow(x,z,ry,thin,tag){const g=new THREE.Group();g.visible=true;g.position.set(x,0,z);g.rotation.y=ry;G.add(g);const b=new THREE.Group();g.add(b);if(thin)b.scale.set(1,.97,.74);
 const ci=cowMesh(),cm=ci.m;cm.visible=true;cm.frustumCulled=false;cm.material.transparent=false;cm.material.opacity=1;cm.material.side=THREE.DoubleSide;b.add(cm);g.userData.ci=ci;
 cowTag(ci,tag||0);
 const ra=new THREE.Object3D();ra.position.set(-1.25,1.0,0);g.add(ra);g.userData.rear=ra;return g}
function fadeOut(g,dur){const ms=[];g.traverse(o=>{if(o.material){o.material.transparent=true;ms.push(o.material)}});tween(dur,k=>ms.forEach(m=>m.opacity=1-k),()=>{G.remove(g)})}

/* ---------- campo ---------- */
const ENV0=S.environment;
function envField(){S.environment=skyEnv();S.background=new THREE.Color(0x9fc6e8);S.fog=new THREE.FogExp2(new THREE.Color(0xa9cbe8).convertSRGBToLinear(),.0042);R.toneMappingExposure=.96;CIN=null;setCap(0);setFlash(0);
 dl.color.setHex(0xfff1dc);dl.intensity=1.5;dl.position.set(-16,13,-2);HL.color.setHex(0xcfe2ff);HL.groundColor.setHex(0x66854c);HL.intensity=.52}
function envLab(){S.environment=null;S.background=new THREE.Color(0xf3eee6);S.fog=null;R.toneMappingExposure=1;CIN=null;setCap(0);setFlash(0);
 dl.color.setHex(0xffeacc);dl.intensity=.95;dl.position.set(-6,5,1);HL.color.setHex(0xfff3e0);HL.groundColor.setHex(0xb89a7a);HL.intensity=.85}
/* texturas de madeira e azulejo (canvas, sem arquivos extras) */
let WOODT=null,TILET=null;
function woodTex(){if(WOODT)return WOODT;const c=canvasTex(256,256,x=>{for(let i=0;i<8;i++){x.fillStyle=`hsl(${27+Math.random()*6},${42+Math.random()*10}%,${48+Math.random()*10}%)`;x.fillRect(i*32,0,32,256);x.fillStyle='rgba(80,45,20,.4)';x.fillRect(i*32+31,0,1,256)}
 for(let k=0;k<420;k++){x.fillStyle=`rgba(100,60,30,${.05+Math.random()*.08})`;x.fillRect(Math.random()*256,Math.random()*256,1,18+Math.random()*50)}});c.t.wrapS=c.t.wrapT=THREE.RepeatWrapping;return WOODT=c.t}
function tileTex(){if(TILET)return TILET;const c=canvasTex(256,128,x=>{x.fillStyle='#f7fbfb';x.fillRect(0,0,256,128);for(let r=0;r<4;r++)for(let k=0;k<8;k++){x.fillStyle=`hsl(${182+Math.random()*8},${38+Math.random()*10}%,${80+Math.random()*6}%)`;x.fillRect(k*32+(r%2)*16+1.5,r*32+1.5,29,29)}});c.t.wrapS=c.t.wrapT=THREE.RepeatWrapping;return TILET=c.t}
function bush(par,x,y,z,s){if(window.cozyBush){cozyBush(par,x,y+s*.15,z,s*.62);return}const m=M(0x5e9a3a,{roughness:.9});[[0,0,0,1],[.5,-.15,.2,.75],[-.45,-.1,-.15,.8],[.1,.25,-.3,.7]].forEach(b=>{const o=mesh(Sp(s*b[3],14,10),m,x+b[0]*s,y+b[1]*s,z+b[2]*s,par);o.scale.y=.85})}
function plant(par,x,y,z,s){return nicePlant(par,x,y,z,s,0xc9744a)}
/* flores e nuvens: detalhes que deixam o campo mais acolhedor */
function flowers(){const fg=new THREE.CylinderGeometry(.03,.012,.012,7);fg.translate(0,0,0);const n=700,im=new THREE.InstancedMesh(fg,M(0xffffff,{roughness:.85}),n),d=new THREE.Object3D(),c=new THREE.Color(),cols=[0xffe066,0xff9fb6,0xc9a7ff,0xffffff,0xffb86b,0xffe066];
 for(let i=0;i<n;i++){let x,z;do{const a=Math.random()*6.283,r=9+Math.random()*13;x=Math.cos(a)*r;z=Math.sin(a)*r}while(inCurral(x,z,.6)||(x>6&&x<12&&z>0&&z<8));d.position.set(x,.2+Math.random()*.22,z);d.rotation.set((Math.random()-.5)*.6,0,(Math.random()-.5)*.6);d.scale.setScalar(.6+Math.random()*.6);d.updateMatrix();im.setMatrixAt(i,d.matrix);c.setHex(cols[i%cols.length]).convertSRGBToLinear();im.setColorAt(i,c)}
 im.castShadow=false;im.frustumCulled=false;G.add(im);
 const cm=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.92});[[-30,18,-52],[14,21,-58],[42,17,-40],[-50,20,-20]].forEach((p,j)=>{const g=new THREE.Group();g.position.set(p[0],p[1],p[2]);G.add(g);
  for(let k=0;k<5;k++){const o=mesh(Sp(3+Math.random()*2.5,14,10),cm,(k-2)*3.2,Math.random()*1.5,Math.random()*2,g);o.scale.y=.6;o.castShadow=false}})}
/* ---------- curral de manejo ----------
   Montado como os currais de fazendas e centrais de IATF/TE: área de trabalho coberta com piso de concreto,
   tronco de contenção metálico (pescoceira na frente, porteira traseira tipo guilhotina, laterais com portinholas
   e piso emborrachado), curral de espera com frente em tubos, cercas de réguas em mourões de eucalipto,
   botijão de sêmen ao lado da mesa e laboratório anexo. */
const CUR={x0:-7.6,x1:6.5,z0:-7.9,z1:9.6},TRC={x:-2.6,z:-.6},PEN={x0:-.6,z1:-3.4},ROOF={x0:-4.7,x1:1.5,z0:-2.9,z1:3.7,h0:3.45,h1:3.0};
/* baias do curral de espera: limites em x (frente de tubos de PEN.x0 até CUR.x1, dividida em três) */
/* baias do curral de espera: uma por animal da missão (3 na PIV e na TE, 2 na IATF) */
const penB=n=>Array.from({length:n+1},(_,i)=>PEN.x0+(CUR.x1-PEN.x0)*i/n),penC=n=>{const b=penB(n);return b.slice(0,n).map((x,i)=>(x+b[i+1])/2)};
const nPens=()=>{const o=mis&&mis.tasks&&mis.tasks[0]&&mis.tasks[0].o;return o&&o.length>=2?o.length:3};
function inCurral(x,z,m){m=m||0;return x>CUR.x0-m&&x<CUR.x1+m&&z>CUR.z0-m&&z<CUR.z1+m}
window.GRASS_HOLE=[CUR.x0-.35,CUR.x1+.35,CUR.z0-.35,CUR.z1+.35];
/* texturas suaves em canvas (gradientes que se repetem sem emenda, sem ruído duro que serrilha) */
function blob(x,cx,cy,r,col,W,H){const c0=col.replace(/[\d.]+\)$/,'0)');for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const px=cx+i*W,py=cy+j*H;if(px+r<0||px-r>W||py+r<0||py-r>H)continue;const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,col);g.addColorStop(1,c0);x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r)}}
function tileT(w,h,draw){const c=canvasTex(w,h,draw);c.t.wrapS=c.t.wrapT=THREE.RepeatWrapping;c.t.anisotropy=8;return c.t}
const TX={};
function soilT(){return TX.soil||(TX.soil=tileT(512,512,(x,W,H)=>{x.fillStyle='#7d5636';x.fillRect(0,0,W,H);
 for(let i=0;i<90;i++)blob(x,Math.random()*W,Math.random()*H,30+Math.random()*90,Math.random()<.5?'rgba(204,182,146,.30)':'rgba(118,92,64,.22)',W,H);
 for(let i=0;i<70;i++)blob(x,Math.random()*W,Math.random()*H,5+Math.random()*12,'rgba(206,176,98,.32)',W,H);
 for(let i=0;i<1400;i++){x.fillStyle=Math.random()<.5?'rgba(84,64,44,.2)':'rgba(236,218,190,.22)';x.beginPath();x.arc(Math.random()*W,Math.random()*H,.8+Math.random()*1.6,0,7);x.fill()}}))}
function concT(){return TX.conc||(TX.conc=tileT(512,512,(x,W,H)=>{x.fillStyle='#d2cdc4';x.fillRect(0,0,W,H);
 for(let i=0;i<70;i++)blob(x,Math.random()*W,Math.random()*H,30+Math.random()*80,Math.random()<.5?'rgba(238,234,228,.35)':'rgba(150,144,134,.16)',W,H);
 for(let i=0;i<900;i++){x.fillStyle=Math.random()<.5?'rgba(110,104,96,.16)':'rgba(250,248,244,.24)';x.beginPath();x.arc(Math.random()*W,Math.random()*H,.6+Math.random()*1.2,0,7);x.fill()}
 x.fillStyle='rgba(105,99,90,.5)';x.fillRect(0,0,W,3);x.fillRect(0,0,3,H)}))}
/* textura fotográfica pronta (ambientCG, CC0) por cima do canvas: se o arquivo não carregar
   (ex.: abrir por file://), o canvas de reserva continua e nada fica preto */
function fotoPBR(mat,nome,repX,repY,forca){
 const loader=new THREE.TextureLoader();
 const liga=(sufixo,slot,srgb)=>loader.load('texturas/'+nome+'-'+sufixo+'.jpg',t=>{
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repX,repY);t.anisotropy=8;
  if(srgb)t.encoding=THREE.sRGBEncoding;
  mat[slot]=t;if(slot==='normalMap')mat.normalScale=new THREE.Vector2(forca,forca);
  mat.needsUpdate=true;
 },undefined,()=>{});
 liga('cor','map',true);liga('normal','normalMap',false);liga('rugosidade','roughnessMap',false);
}
function boardT(){return TX.board||(TX.board=tileT(512,64,(x,W,H)=>{x.fillStyle='#a57c53';x.fillRect(0,0,W,H);
 for(let i=0;i<46;i++){const y=Math.random()*H,a=.06+Math.random()*.14;x.strokeStyle=Math.random()<.6?`rgba(92,60,34,${a})`:`rgba(220,186,144,${a})`;x.lineWidth=.8+Math.random()*1.8;x.beginPath();x.moveTo(0,y);for(let k=1;k<=8;k++)x.lineTo(k*W/8,y+(k<8?Math.sin(k*1.3+i)*1.6:0));x.stroke()}
 for(let i=0;i<4;i++)blob(x,Math.random()*W,12+Math.random()*40,5+Math.random()*5,'rgba(90,56,30,.42)',W,H);
 const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.16)');x.fillStyle=g;x.fillRect(0,0,W,H)}))}
function roofT(){return TX.roof||(TX.roof=tileT(64,8,(x,W,H)=>{const g=x.createLinearGradient(0,0,W,0);[[0,'#9aa3aa'],[.25,'#cdd3d8'],[.5,'#f0f2f4'],[.75,'#cdd3d8'],[1,'#9aa3aa']].forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,W,H)}))}
let LOGOT=null;function logoT(){if(!LOGOT){LOGOT=new THREE.TextureLoader().load(LOGO_SRC);LOGOT.encoding=THREE.sRGBEncoding;LOGOT.anisotropy=8}return LOGOT}
/* caixa longa com a textura repetida ao longo do comprimento (réguas de madeira) */
function longBox(len,h,d,m){const g=new THREE.BoxGeometry(len,h,d),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/2.4);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
/* cerca: réguas de madeira (ou tubos galvanizados) presas por dentro dos mourões */
let POSTS=[];
function fence(par,mt,x0,z0,x1,z1,kind,seg){const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),a=Math.atan2(-dz,dx),n=seg||Math.max(1,Math.round(L/2.3));
 for(let i=0;i<=n;i++){const px=x0+dx*i/n,pz=z0+dz*i/n;if(!POSTS.some(p=>Math.abs(p[0]-px)<.3&&Math.abs(p[1]-pz)<.3))POSTS.push([px,pz])}
 let nx=-dz/L,nz=dx/L;const mx=(x0+x1)/2,mz=(z0+z1)/2;if(nx*(-.5-mx)+nz*(1-mz)<0){nx=-nx;nz=-nz}const off=kind==='pipe'?0:.11;
 (kind==='pipe'?[.42,.78,1.12,1.44]:[.36,.72,1.08,1.44]).forEach(y=>{let o;if(kind==='pipe'){o=mesh(Cy(.032,.032,L,10),mt.pipe,mx,y,mz,par);o.rotation.set(0,a,Math.PI/2)}
  else{o=longBox(L,.17,.045,mt.board);o.position.set(mx+nx*off,y,mz+nz*off);o.rotation.y=a;par.add(o)}});
 rects.push([Math.min(x0,x1)-.12,Math.max(x0,x1)+.12,Math.min(z0,z1)-.12,Math.max(z0,z1)+.12])}
/* tronco de contenção: vaca de frente para -z, operador atrás (+z) */
function tronco(par,cx,cz){const g=new THREE.Group();g.position.set(cx,0,cz);par.add(g);
 const BK=M(0x2a2e33,{metalness:.5,roughness:.45}),SH=M(0x3a4148,{metalness:.4,roughness:.55}),RD=M(0xc9252d,{metalness:.2,roughness:.4,clearcoat:.5,clearcoatRoughness:.3}),
  YL=M(0xf2b21b,{metalness:.15,roughness:.4,clearcoat:.4}),RB=M(0x1d1f21,{roughness:.9}),ST=M(0xd0d6db,{metalness:.9,roughness:.25});
 const bx=(w,h,d,m,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p||g);
 const W=.6,F=-.97,Bk=1.62,H=2.05,L=Bk-F,Zm=(F+Bk)/2;
 bx(1.28,.04,L+.1,RB,0,.02,Zm).castShadow=false;bx(1.5,.03,1.25,RB,0,.015,Bk+.75).castShadow=false;
 [-1,1].forEach(s=>{const x=s*W;
  [.32,Bk].forEach(z=>bx(.1,H,.1,BK,x,H/2,z));bx(.08,.08,L,BK,x,H,Zm);bx(.07,.07,L,BK,x,.12,Zm);
  bx(.03,.64,L-.12,SH,x,.5,Zm);[.24,.56,.82].forEach(y=>bx(.05,.05,L-.12,BK,x+s*.02,y,Zm));
  for(let i=0;i<4;i++){const f=bx(.05,.32,.25,RB,x+s*.045,1.07,F+.34+i*.3);f.rotation.z=-s*.14}
  bx(.06,.05,L-.12,BK,x+s*.02,1.28,Zm);[1.52,1.8].forEach(y=>{const t=mesh(Cy(.03,.03,L,12),BK,x,y,Zm,g);t.rotation.x=Math.PI/2});
  const c1=mesh(Cy(.042,.042,.55,16),YL,x+s*.1,.2,Bk-.5,g);c1.rotation.x=Math.PI/2;const c2=mesh(Cy(.016,.016,.45,10),ST,x+s*.1,.2,Bk-1,g);c2.rotation.x=Math.PI/2;
  bx(.04,.3,.04,YL,x+s*.07,1.66,Bk-.2);
  /* pescoceira: coluna vermelha e folha com vão para o pescoço */
  bx(.2,H+.12,.12,RD,s*(W+.02),(H+.12)/2,F);bx(.28,1.3,.05,RD,s*.37,1,F);bx(.3,.06,.07,BK,s*.37,.36,F);bx(.3,.06,.07,BK,s*.37,1.66,F);bx(.05,.05,.22,YL,s*.5,1.25,F+.12);
  /* guias da porteira traseira */
  bx(.08,.95,.08,BK,x,H+.45,Bk)});
 bx(1.44,.14,.14,RD,0,H+.05,F);const arm=bx(.05,.05,.9,YL,.35,H+.25,F+.35);arm.rotation.x=-.45;
 bx(1.3,.08,.08,BK,0,H,Bk);bx(1.3,.08,.08,BK,0,H+.95,Bk);
 /* porteira traseira tipo guilhotina, erguida para o trabalho do inseminador */
 const gt=new THREE.Group();gt.position.set(0,H+.45,Bk-.07);g.add(gt);[.33,-.33].forEach(y=>bx(1.12,.06,.05,RD,0,y,0,gt));[-.53,.53].forEach(x=>bx(.06,.72,.05,RD,x,0,0,gt));for(let i=-2;i<=2;i++)bx(.035,.6,.03,BK,i*.2,0,0,gt);
 rects.push([cx-.74,cx+.74,cz+F-.09,cz+Bk+.06]);return g}
/* botijão criogênico de sêmen */
function botijao(par,x,z){const g=new THREE.Group();g.position.set(x,0,z);par.add(g);const al=M(0xd3d8dc,{metalness:.85,roughness:.3}),bl=M(0x0077c8,{roughness:.45}),dk=M(0x2a2e33,{roughness:.6});
 mesh(Cy(.25,.25,.05,28),dk,0,.025,0,g);mesh(Cy(.24,.235,.56,32),al,0,.33,0,g);const sh=mesh(new THREE.SphereGeometry(.24,32,12,0,6.2832,0,Math.PI/2),al,0,.61,0,g);sh.scale.y=.42;
 mesh(Cy(.245,.245,.07,32),bl,0,.42,0,g);mesh(Cy(.07,.075,.12,20),al,0,.75,0,g);mesh(Cy(.095,.09,.07,24),bl,0,.84,0,g);
 [-1,1].forEach(s=>{const h=mesh(new THREE.TorusGeometry(.06,.012,8,20,Math.PI),dk,s*.2,.66,0,g);h.rotation.y=Math.PI/2});
 if(window.hexLogoTex){const lm=new THREE.MeshStandardMaterial({map:hexLogoTex(true),transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2});lm.userData.lin=1;const st=mesh(new THREE.CylinderGeometry(.2415,.2415,.13,16,1,true,-.27,.54),lm,0,.25,0,g);st.castShadow=false}
 rects.push([x-.3,x+.3,z-.3,z+.3])}
function curral(){const cg=new THREE.Group();G.add(cg);POSTS=[];
 const mt={board:M(0xffffff,{map:boardT(),roughness:.85}),pipe:M(0x9fb0b8,{metalness:.55,roughness:.42,envMapIntensity:.45}),post:M(0x6f5643,{roughness:.92})};
 /* pisos sem sobreposição: a terra batida contorna a laje de concreto (camadas empilhadas brigavam pela
    profundidade e uma cunha de terra aparecia "andando" com o jogador); o pasto fica 3 cm abaixo */
 const R=ROOF,rw=R.x1-R.x0,rd=R.z1-R.z0,cT=concT();cT.repeat.set((rw+.4)/2,(rd+.4)/2);
 const sT=soilT();sT.repeat.set(1,1);const sM=M(0xffffff,{map:sT,roughness:1,envMapIntensity:.35});
 sM.color.setHex(0x8a6448).convertSRGBToLinear();fotoPBR(sM,'terra',1,1,.65); /* v8: barro com profundidade - cor/normal/rugosidade gerados do mesmo relevo (torroes, pedras, casco, umidade), UV em metros/2,6. Piso do tronco (laje de concreto) intocado. */
 /* variacao em escala grande por posicao no mundo: quebra a repeticao do tile
    (umidade e tom mudam ao longo do curral, sem parecer um PNG repetido) */
 /* v16: terra uniforme, toda no marrom escuro (sem manchas claras nem variação por posição) */
 const sx0=CUR.x0-.25,sx1=CUR.x1+.25,sz0=CUR.z0-.25,sz1=CUR.z1+.25,cx0=R.x0-.2,cx1=R.x1+.2,cz0=R.z0-.2,cz1=R.z1+.2;
 /* v14: terra só dentro das baias, embaixo dos animais; o resto do curral é piso de tábuas de madeira */
 const px0=PEN.x0,pz1=PEN.z1+.08;
 {const g=new THREE.PlaneGeometry(sx1-px0,pz1-sz0);g.rotateX(-Math.PI/2);g.translate((px0+sx1)/2,.012,(sz0+pz1)/2);
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2.6,-p.getZ(i)/2.6);const o=mesh(g,sM,0,0,0,cg);o.castShadow=false}
 const dT=woodTex().clone();dT.needsUpdate=true;dT.anisotropy=8;
 const dM=M(0xdcd2c6,{map:dT,roughness:.78,envMapIntensity:.3,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}); /* por cima do caminho de terra da casa, que entrava no curral */
 [[sx0,px0,sz0,cz0],[px0,sx1,pz1,cz0],[sx0,cx0,cz0,cz1],[cx1,sx1,cz0,cz1],[sx0,sx1,cz1,sz1]].forEach(r=>{if(r[1]-r[0]<.01||r[3]-r[2]<.01)return;
  const g=new THREE.PlaneGeometry(r[1]-r[0],r[3]-r[2]);g.rotateX(-Math.PI/2);g.translate((r[0]+r[1])/2,.03,(r[2]+r[3])/2);
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getZ(i)/1.25,p.getX(i)/1.25); /* tábuas de ~15 cm no sentido do comprimento do curral */
  const o=mesh(g,dM,0,0,0,cg);o.castShadow=false});
 /* tufos de capim só nas baias: na frente, onde a vaca abaixa para comer, e alguns em volta das patas */
 {const cs=penC(nPens()),cl=new THREE.InstancedMesh(clumpGeo(),grassMat(),cs.length*7),d=new THREE.Object3D(),c=new THREE.Color();let k=0,sd=777;const rr=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  cs.forEach(x=>{for(let j=0;j<7;j++){const front=j<3,a=rr()*6.283,dd=.6+rr()*.8;
    const X=front?x+(rr()-.5)*1.4:x+Math.cos(a)*dd,Z=front?PEN.z1-.4-rr()*.45:PENZ+Math.sin(a)*dd*1.3;
    d.position.set(Math.max(px0+.75,Math.min(CUR.x1-.6,X)),0,Math.max(CUR.z0+.6,Math.min(PEN.z1-.7,Z))); /* v16: tufo inteiro dentro da terra, longe das tábuas */d.rotation.set(0,rr()*6.283,0);const s=.2+rr()*.14;d.scale.set(s,s*(1.1+rr()*.5),s); /* tufo pequeno (o modelo tem ~1,7 m de raio) */d.updateMatrix();cl.setMatrixAt(k,d.matrix);
    const v=.62+rr()*.28;c.setRGB(v*.66,v*.95,v*.5);cl.setColorAt(k++,c)}});
  cl.count=k;cl.receiveShadow=true;cl.castShadow=false;if(typeof instBounds==='function')instBounds(cl);cg.add(cl)}
 const cM=M(0xffffff,{map:cT,roughness:.92,envMapIntensity:.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 fotoPBR(cM,'concreto',cT.repeat.x,cT.repeat.y,.35);
 /* v6: laje de verdade (caixa de 3,5 cm) em vez de plano 4 mm acima da terra:
    o plano brigava em profundidade com a terra e com as manchas (bug no chao
    do tronco). Topo limpo de concreto, borda lateral visivel, transicao nitida. */
 const cc=mesh(new THREE.BoxGeometry(cx1-cx0,.035,cz1-cz0),cM,(cx0+cx1)/2,.0175,(cz0+cz1)/2,cg);cc.castShadow=false;
 /* manchas de umidade e desgaste espalhadas: quebram a repetição da textura do barro */
 const dampT=canvasTex(128,128,x=>{const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(52,36,20,.5)');g.addColorStop(.6,'rgba(52,36,20,.28)');g.addColorStop(1,'rgba(52,36,20,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}).t;
 const dampM=new THREE.MeshBasicMaterial({map:dampT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 for(let i=0;i<0;i++){const sc=.7+rnd()*1.1,dx=px0+sc/2+rnd()*(sx1-px0-sc),dz=sz0+sc/2+rnd()*(pz1-sz0-sc); /* v14: manchas de umidade só na terra das baias */
  const o=mesh(new THREE.PlaneGeometry(sc,sc*(.55+rnd()*.5)),dampM,dx,.0145,dz,cg);o.rotation.x=-Math.PI/2;o.rotation.z=rnd()*6.28;o.castShadow=false;o.receiveShadow=false}
 /* área de trabalho coberta: pilares, terças e telhado metálico (sem pilar no meio da frente, para não cortar a placa) */
 const col=M(0x46515b,{metalness:.55,roughness:.45}),hz=z=>R.h0+(R.h1-R.h0)*(z-R.z0)/rd;
 [[R.x0,R.z0],[R.x1,R.z0],[R.x0,R.z1],[R.x1,R.z1],[(R.x0+R.x1)/2,R.z0]].forEach(p=>{const h=hz(p[1]);mesh(new THREE.BoxGeometry(.16,h,.16),col,p[0],h/2,p[1],cg);mesh(new THREE.BoxGeometry(.3,.04,.3),col,p[0],.02,p[1],cg);rects.push([p[0]-.14,p[0]+.14,p[1]-.14,p[1]+.14])});
 [R.z0,R.z1].forEach(z=>mesh(new THREE.BoxGeometry(rw+.3,.16,.12),col,(R.x0+R.x1)/2,hz(z)-.02,z,cg));
 const th=Math.atan((R.h0-R.h1)/rd),rl=rd/Math.cos(th)+.7;
 for(let x=R.x0;x<=R.x1+.01;x+=rw/4){const r=mesh(new THREE.BoxGeometry(.08,.12,rl),col,x,(R.h0+R.h1)/2+.05,(R.z0+R.z1)/2,cg);r.rotation.x=th}
 const rT=roofT();rT.repeat.set((rw+.8)/.16,1);const rg=new THREE.PlaneGeometry(rw+.8,rl);rg.rotateX(-Math.PI/2);
 const roof=mesh(rg,M(0xffffff,{map:rT,metalness:.5,roughness:.42,side:THREE.DoubleSide,envMapIntensity:.6}),(R.x0+R.x1)/2,(R.h0+R.h1)/2+.13,(R.z0+R.z1)/2,cg);roof.rotation.x=th;
 /* luminárias de LED sob o telhado */
 const led=M(0xffffff,{emissive:0xfff4e0,emissiveIntensity:1.1});[-2.6,-.2].forEach(x=>[-.6,2].forEach(z=>{const o=mesh(new THREE.BoxGeometry(1.1,.04,.12),led,x,hz(z)-.1,z,cg);o.castShadow=false}));
 /* faixa azul e placa da marca na frente da cobertura */
 mesh(new THREE.BoxGeometry(rw+.8,.24,.05),M(0x0077c8,{roughness:.5}),(R.x0+R.x1)/2,R.h1+.02,R.z1+.37,cg);
 /* placa branca da marca fixada no centro da faixa azul: fundo sem sombreamento para não ficar acinzentado */
 const bd=new THREE.Group();bd.position.set((R.x0+R.x1)/2,R.h1+.02,R.z1+.41);cg.add(bd);
 mesh(new THREE.BoxGeometry(1.86,.56,.03),M(0x0b4f86,{roughness:.5}),0,0,-.005,bd).castShadow=false;
 const bw=mesh(new THREE.PlaneGeometry(1.8,.5),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),0,0,.012,bd);bw.castShadow=false;
 const lg=mesh(new THREE.PlaneGeometry(1.64,.44),new THREE.MeshBasicMaterial({map:logoT(),transparent:true,toneMapped:false}),0,0,.016,bd);lg.castShadow=false;
 /* câmera de segurança no pilar da cobertura, voltada para o tronco */
 bulletCam(cg,R.x1-.09,hz(R.z1)-.45,R.z1,-Math.PI*.72,.4);
 tronco(cg,TRC.x,TRC.z);botijao(cg,1.05,2.95);
 /* cercas: perímetro de réguas, porteira de tubos na entrada e curral de espera com frente em tubos */
 const X0=CUR.x0,X1=CUR.x1,Z0=CUR.z0,Z1=CUR.z1;
 fence(cg,mt,X0,Z0,X1,Z0,'wood');fence(cg,mt,X0,Z0,X0,Z1,'wood');fence(cg,mt,X0,Z1,-1.4,Z1,'wood');fence(cg,mt,-1.4,Z1,1.4,Z1,'pipe');fence(cg,mt,1.4,Z1,X1,Z1,'wood');
 fence(cg,mt,X1,Z0,X1,1.0,'wood');fence(cg,mt,X1,7.0,X1,Z1,'wood');
 /* frente das baias: mourões só nos cantos e em cada divisória */
 {const pb=penB(nPens());for(let i=0;i<pb.length-1;i++)fence(cg,mt,pb[i],PEN.z1,pb[i+1],PEN.z1,'pipe',1)}fence(cg,mt,PEN.x0,Z0,PEN.x0,PEN.z1,'wood');
 /* curral de espera dividido em baias, uma para cada animal, com divisórias de tubo */
 penB(nPens()).slice(1,-1).forEach(x=>fence(cg,mt,x,Z0,x,PEN.z1,'pipe'));
 {const br=mesh(Cy(.028,.028,2.95,8),mt.pipe,0,.93,Z1,cg);br.rotation.z=-Math.atan2(2.8,1.02)}
 const pm=new THREE.InstancedMesh(Cy(.085,.1,1.78,12),mt.post,POSTS.length),d=new THREE.Object3D();
 POSTS.forEach((p,i)=>{d.position.set(p[0],.89,p[1]);d.rotation.set((Math.random()-.5)*.03,Math.random()*6.28,(Math.random()-.5)*.03);d.updateMatrix();pm.setMatrixAt(i,d.matrix)});pm.castShadow=pm.receiveShadow=true;cg.add(pm);
 lin(cg);return cg}
function labBuilding(){const g=new THREE.Group();g.position.set(9,0,4);G.add(g);
 const wl=M(0xf4efe6,{roughness:.9}),wd=M(0xffffff,{map:woodTex(),roughness:.8}),gl=M(0xa9d9dc,{roughness:.1,metalness:.1,emissive:0xffd49a,emissiveIntensity:.32,clearcoat:.8}),fr=M(0x3d4a52,{roughness:.6}),rf=M(0x55616a,{roughness:.85});
 mesh(new THREE.BoxGeometry(4.8,3,5.6),wl,0,1.5,0,g);mesh(new THREE.BoxGeometry(5.6,.24,6.4),rf,0,3.1,0,g);mesh(new THREE.BoxGeometry(5.62,.1,6.42),wd,0,2.95,0,g);
 [-2.25,2.25].forEach(z=>mesh(new THREE.BoxGeometry(.06,2.9,1.1),wd,-2.43,1.45,z,g));
 [-1.2,1.2].forEach(z=>{mesh(new THREE.BoxGeometry(.05,1.25,1),gl,-2.43,1.675,z,g);mesh(new THREE.BoxGeometry(.08,.07,1.08),fr,-2.45,1.03,z,g);mesh(new THREE.BoxGeometry(.08,.07,1.08),fr,-2.45,2.32,z,g);mesh(new THREE.BoxGeometry(.08,1.35,.05),fr,-2.45,1.675,z,g)}) /* v15: peitoril a 1,05 m, igual ao de dentro */;
 mesh(new THREE.BoxGeometry(.05,2.2,1.2),M(0xbfe8ec,{roughness:.05,emissive:0xffd9a8,emissiveIntensity:.5}),-2.43,1.1,0,g);
 [-.63,.63].forEach(z=>mesh(new THREE.BoxGeometry(.09,2.28,.07),fr,-2.46,1.14,z,g));{const ix=M(0xc9d0d6,{metalness:.9,roughness:.25});mesh(Cy(.014,.014,.7,12),ix,-2.53,1.08,.42,g);[-.3,.3].forEach(y=>mesh(new THREE.BoxGeometry(.08,.03,.03),ix,-2.49,1.08+y,.42,g))}mesh(new THREE.BoxGeometry(.09,.08,1.33),fr,-2.46,2.26,0,g);
 mesh(new THREE.BoxGeometry(.9,.08,1.7),wd,-2.85,2.34,0,g);
 const lt=new THREE.TextureLoader().load(LOGO_SRC);lt.encoding=THREE.sRGBEncoding;lt.anisotropy=4;const lg=mesh(new THREE.PlaneGeometry(1.1,.3),new THREE.MeshBasicMaterial({map:lt,transparent:true,toneMapped:false}),-2.49,2.62,0,g);lg.rotation.y=-Math.PI/2;lg.castShadow=false;
 mesh(new THREE.BoxGeometry(.03,.38,1.26),M(0xffffff,{roughness:.6}),-2.465,2.62,0,g);
 /* dois vasos de Spathiphyllum na entrada, simetricos dos dois lados da porta
    (relevo de madeira), sem bloquear passagem nem interacao com a porta */
 [-1.12,1.12].forEach(z=>nicePlant(g,-3.02,0,z,.85,0xc9744a));
 /* pedras do caminho com textura de pedra de verdade (cor/normal/rugosidade),
    cada uma com tom, giro e tamanho proprios - nada de pedra lisa */
 for(let i=0;i<6;i++){const pm=M([0xffffff,0xe8e2d4,0xd8d2c4,0xf2ead8][i%4],{roughness:.95,envMapIntensity:.35});
  fotoPBR(pm,'pedra',1.6,1.6,.7);
  const s=mesh(Cy(.30,.35,.07,24),pm,-3.5-i*.75,.035,(i%2?.18:-.12),g);s.castShadow=false;
  s.scale.set(.92+((i*37)%5)*.05,1,.74+((i*53)%5)*.05);s.rotation.y=i*1.13}
 /* condensadora do ar-condicionado em mãos-francesas na fachada, com tubulação em canaleta, e câmera de segurança na quina */
 {const c=new THREE.Group();c.position.set(-2.46,0,2.2);c.rotation.y=-Math.PI/2;g.add(c);const wh=M(0xeef0f1,{roughness:.45}),gy=M(0x6d757b,{metalness:.6,roughness:.4}),dk=M(0x2a2f34,{roughness:.6});
  [-.3,.3].forEach(x=>{mesh(new THREE.BoxGeometry(.04,.04,.42),gy,x,.5,.21,c);const d=mesh(new THREE.BoxGeometry(.03,.03,.5),gy,x,.33,.17,c);d.rotation.x=-.75});
  mesh(new THREE.BoxGeometry(.82,.56,.3),wh,0,.8,.21,c);const fan=mesh(Cy(.2,.2,.01,32),dk,-.1,.8,.365,c);fan.rotation.x=Math.PI/2;
  for(let i=0;i<7;i++)mesh(new THREE.BoxGeometry(.42,.012,.012),wh,-.1,.62+i*.06,.372,c);for(let i=0;i<10;i++)mesh(new THREE.BoxGeometry(.012,.4,.012),gy,.26,.8,.07+i*.028,c);
  mesh(new THREE.BoxGeometry(.06,1.75,.05),wh,.32,1.98,.025,c);mesh(new THREE.BoxGeometry(.06,.3,.05),wh,.32,1.02,.08,c).rotation.x=.0}
 bulletCam(g,-2.47,2.72,-2.7,-Math.PI/2,.45);
 lin(g);const d=new THREE.Object3D();d.position.set(-2.9,1,0);g.add(d);OBJ.labDoor={o:d,r:1.5,h:1.5};rects.push([6.45,11.5,1.1,6.9])}function fieldTable(){const g=new THREE.Group();g.position.set(-.25,0,2.35);g.rotation.y=.18;G.add(g);
 const tp=M(0xffffff,{map:woodTex(),roughness:.75}),st=M(0x6b5a48,{roughness:.7});
 mesh(new THREE.BoxGeometry(1.7,.05,.8),tp,0,.9,0,g);mesh(new THREE.BoxGeometry(1.6,.03,.7),tp,0,.3,0,g);
 [[-.8,-.36],[.8,-.36],[-.8,.36],[.8,.36]].forEach(c=>mesh(Cy(.022,.022,.9,10),st,c[0],.45,c[1],g));
 const its=mis.items.filter(k=>!G2.gone.has(k)&&heldKind!==k),xs=[-.55,0,.55];
 its.forEach((k,i)=>{const hd=new THREE.Group();hd.position.set(xs[i]||0,.925,0);g.add(hd);let y=.025;if(k==='palheta'){thermoBox(hd,0,0,0,0,null);y=.11}const it=item(k);it.position.set(0,y,0);it.rotation.y=Math.PI/2+.25;hd.add(it);OBJ['item:'+k]={o:hd,r:1.75,h:.6}});
 if(mis.cal){const c=new THREE.Group();c.position.set(.62,.92,-.25);c.rotation.y=-.2;g.add(c);calT=canvasTex(256,256,()=>{});drawCal();
  const cm2=new THREE.MeshBasicMaterial({map:calT.t,toneMapped:false});mesh(new THREE.PlaneGeometry(.34,.34),cm2,0,.2,.012,c);mesh(new THREE.PlaneGeometry(.34,.34),cm2,0,.2,-.012,c).rotation.y=Math.PI;mesh(new THREE.BoxGeometry(.37,.37,.02),M(0xffffff),0,.2,0,c);
  OBJ.calendario={o:c,r:1.75,h:.75}}
 lin(g);const p=wp(g);rects.push([p.x-.95,p.x+.95,p.z-.62,p.z+.62]);return g}
function drawCal(){if(!calT)return;const x=calT.x;x.fillStyle='#fff';x.fillRect(0,0,256,256);x.fillStyle='#0077c8';x.fillRect(0,0,256,64);
 x.fillStyle='#fff';x.font='700 30px Inter,sans-serif';x.textAlign='center';x.fillText(mis===MIS.te?'CICLO':'PROTOCOLO',128,44);x.fillStyle='#0b2b45';x.font='800 120px Inter,sans-serif';x.fillText('D'+calDay,128,200);
 x.fillStyle='#41b6e6';const m=Math.max(mis.cal,tk&&tk.pick?calCfg().max:0,calDay),sp=Math.min(20,228/m);for(let i=0;i<=m;i++){x.globalAlpha=i<=calDay?1:.25;x.beginPath();x.arc(128+(i-m/2)*sp,236,Math.min(6,sp*.32),0,7);x.fill()}x.globalAlpha=1;x.textAlign='left';calT.t.needsUpdate=true}
function ensureCart(){if(cart||!chosen)return;rig=chosen;mon=cartUS();cart=rig.children[rig.children.length-1];chosen.remove(cart);G.add(cart);
 /* carrinho do ultrassom ao lado do tronco, com o monitor virado para quem trabalha atrás da vaca */
 cart.position.set(TRC.x-1.22,0,TRC.z+1.25);cart.rotation.y=.85;cart.scale.setScalar(1.1);drawUS(mon,mis.tube?'opu':'us',0,0);
 if(mis.tube&&!G2.gone.has('tubo')&&heldKind!=='tubo'){const tb=item('tubo');tb.position.set(.2,.72,.08);cart.add(tb);OBJ['item:tubo']={o:tb,r:1.8,h:.6}}}
/* posições das vacas no curral de espera (de frente para a cerca de tubos) */
/* placa de identificação em chapa de aço escovado (o mesmo metal da cerca), presa ao tubo por abraçadeiras */
function metalSign(txt,par,x,y,z,ry,w){w=w||.8;const h=.32,g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;par.add(g);
 const s=canvasTex(512,Math.round(512*h/w),(c,W,H)=>{let gr=c.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#d9dfe3');gr.addColorStop(.5,'#c3cbd0');gr.addColorStop(1,'#d3d9dd');c.fillStyle=gr;c.fillRect(0,0,W,H);
  for(let i=0;i<H;i+=2){c.fillStyle=`rgba(${Math.random()<.5?255:90},${Math.random()<.5?255:100},${Math.random()<.5?255:110},${.04+Math.random()*.05})`;c.fillRect(0,i,W,1)}
  c.strokeStyle='rgba(60,70,78,.55)';c.lineWidth=4;c.strokeRect(10,10,W-20,H-20);
  [[24,24],[W-24,24],[24,H-24],[W-24,H-24]].forEach(p=>{const q=c.createRadialGradient(p[0]-2,p[1]-2,1,p[0],p[1],8);q.addColorStop(0,'#f4f6f7');q.addColorStop(1,'#7d878e');c.fillStyle=q;c.beginPath();c.arc(p[0],p[1],7,0,7);c.fill()});
  c.fillStyle='#14324d';let fs=50,L;do{c.font='800 '+fs+'px Inter,Segoe UI,sans-serif';L=wrap(c,txt.toUpperCase(),W-90);fs-=2}while((L.length*fs*1.18>H-46||L.some(l=>c.measureText(l).width>W-90))&&fs>20);
  c.textAlign='center';c.textBaseline='middle';const lh=fs*1.2,y0=H/2-(L.length-1)*lh/2;L.forEach((l,i)=>c.fillText(l,W/2,y0+i*lh))});
 const m=new THREE.MeshStandardMaterial({map:s.t,metalness:.45,roughness:.38,envMapIntensity:.8});
 mesh(new THREE.BoxGeometry(w,h,.01),M(0xb8c0c6,{metalness:.7,roughness:.35}),0,0,-.006,g).castShadow=false;const b=mesh(new THREE.PlaneGeometry(w,h),m,0,0,.003,g);b.castShadow=false;
 const cl=M(0x8f989e,{metalness:.8,roughness:.3});[-w*.32,w*.32].forEach(px=>{mesh(new THREE.BoxGeometry(.035,.09,.03),cl,px,h/2+.02,-.012,g)});return b}
const penXs=n=>penC(n),PENZ=-5.8;
function buildField(){clearG();upd=()=>{};envField();pasture();if(typeof ENVG!=='undefined'&&ENVG){ENVG.position.set(0,0,0);ENVG.rotation.y=0;ENVG.children.forEach(o=>{if(o.userData.hills)o.visible=true});ENVG.traverse(o=>{if(o.userData.cs0!==undefined){o.castShadow=o.userData.cs0;delete o.userData.cs0}if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.isShaderMaterial)return;m.clippingPlanes=[];m.clipIntersection=false;m.clipShadows=false})})}EYES=[];OBJ={};rects=[];circles=[];cows=[];cart=null;mon=null;chosen=null;calT=null;
 B=[CUR.x0+.35,CUR.x1-.35,CUR.z0+.35,CUR.z1-.35];curral();labBuilding();fieldTable();flowers();
 const ch=mis.tasks[0],xs=penXs(ch.o.length),c=G2.cow;
 /* placas de aço presas na frente de tubos de cada baia, abaixo da cabeça do animal */
 const plate=(t,i)=>metalSign(t,G,xs[i],.6,PEN.z1+.06,0,.86);
 if(c){chosen=makeCow(TRC.x,TRC.z,Math.PI/2,c.thin,c.tag);cows=[chosen];ensureCart();
  if(c.label)metalSign(c.label,G,TRC.x+.76,1.02,TRC.z+.45,Math.PI/2,.62);
  /* o restante do lote segue no curral de espera, cada um na sua baia */
  ch.o.forEach((t,i)=>{if(c.label||i!==c.i)makeCow(xs[i],PENZ,-Math.PI/2+(i-1)*.06,ch.thin&&ch.thin[i],i);if(!c.label)plate(t,i)})}
 else ch.o.forEach((t,i)=>{const cw=makeCow(xs[i],PENZ,-Math.PI/2+(i-1)*.06,ch.thin&&ch.thin[i],i);cw.userData.i=i;cows.push(cw);
  const s=plate(t,i);OBJ['sign:'+i]={o:s,r:2.1,h:.35,i}});
 if(chosen)OBJ.rear={o:chosen.userData.rear,r:1.7,h:.75};world='campo'}

/* ---------- laboratório ---------- */
/* ---------- detalhes de ambiente (laboratório e curral) ---------- */
/* paisagem vista pela janela: céu, morros, pasto e cerca, pintada em canvas */
function landT(){return TX.land||(TX.land=(()=>{const c=canvasTex(1024,320,(x,W,H)=>{let g=x.createLinearGradient(0,0,0,H*.62);g.addColorStop(0,'#5f9fd8');g.addColorStop(.7,'#a9cdee');g.addColorStop(1,'#ece7cc');x.fillStyle=g;x.fillRect(0,0,W,H);
 [[180,60,90],[420,40,70],[760,70,110],[930,45,60]].forEach(n=>{for(let k=0;k<5;k++)blob(x,n[0]+(k-2)*n[2]*.45,n[1]+Math.sin(k*2)*8,n[2]*(.5+.12*(k%3)),'rgba(255,255,255,.85)',W,H)});
 const hill=(y0,amp,col,ph)=>{x.fillStyle=col;x.beginPath();x.moveTo(0,H);for(let i=0;i<=64;i++){const px=i/64*W;x.lineTo(px,y0-amp*(.6*Math.sin(px/W*6.3+ph)+.4*Math.sin(px/W*15+ph*2)))}x.lineTo(W,H);x.fill()};
 hill(H*.6,14,'#9fb59a',0);hill(H*.66,10,'#7fa063',1.7);g=x.createLinearGradient(0,H*.66,0,H);g.addColorStop(0,'#86b04e');g.addColorStop(1,'#5d8a35');x.fillStyle=g;x.fillRect(0,H*.7,W,H*.3);
 [[150,.62,30],[330,.6,22],[880,.61,26]].forEach(t=>{x.fillStyle='#5b4632';x.fillRect(t[0]-3,H*t[1],6,26);for(let k=0;k<6;k++)blob(x,t[0]+(k-2.5)*9,H*t[1]-6+Math.sin(k)*6,t[2]*.55,'rgba(70,110,46,.95)',W,H)});
 x.fillStyle='#8a6a48';for(let px=10;px<W;px+=58)x.fillRect(px,H*.74,5,30);x.fillRect(0,H*.765,W,4);x.fillRect(0,H*.81,W,4)});return c.t})())}
/* reflexo do vidro: faixas diagonais suaves */
function glassT(){return TX.glass||(TX.glass=canvasTex(256,256,(x,W,H)=>{x.clearRect(0,0,W,H);[[60,40,.28],[130,18,.18],[200,10,.12]].forEach(s=>{x.save();x.translate(s[0],H/2);x.rotate(-.5);const g=x.createLinearGradient(-s[1],0,s[1],0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,`rgba(255,255,255,${s[2]})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-s[1],-H,2*s[1],2*H);x.restore()})}).t)}
/* folha de planta: forma pontuda, levemente curvada, com nervura central */
let LEAFG=null;const LEAFM={};
function leafGeo(){if(LEAFG)return LEAFG;const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.13,.04,.13,.33,0,.35);s.bezierCurveTo(-.13,.33,-.13,.04,0,0);
 const g=new THREE.ShapeGeometry(s,10),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i);uv.setXY(i,X/.2+.5,Y/.36);p.setZ(i,.5*Y*Y+.6*X*X)}g.computeVertexNormals();return LEAFG=g}
function leafMat(k){if(LEAFM[k])return LEAFM[k];const tn=[0xffffff,0xd6e6cf,0xf2ffe6][k%3],q=[[0,.5],[.5,.5],[0,0]][k%3];
 /* folha real da Gleditsia (mesmas texturas das árvores): cor + máscara de recorte, um ramo do atlas por tipo de folha */
 const L=(src,c)=>{const t=new THREE.TextureLoader().load(src);if(c)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.repeat.set(.5,.5);t.offset.set(q[0],q[1]);return t};
 const m=new THREE.MeshStandardMaterial({map:L(TREE_TX.leafC,1),alphaMap:L(TREE_TX.leafA),alphaTest:.42,color:tn,roughness:.6,side:THREE.DoubleSide});m.color.convertSRGBToLinear();m.userData.lin=1;return LEAFM[k]=m}
/* planta de vaso: lírio-da-paz (Spathiphyllum do Luis) em planos cruzados curvos sobre vaso 3D */
let SPATHM=null;
function spathMat(){if(SPATHM)return SPATHM;const t=new THREE.TextureLoader().load('texturas/spathiphyllum-folhagem.png');t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
 SPATHM=new THREE.MeshStandardMaterial({map:t,alphaTest:.42,side:THREE.DoubleSide,roughness:.62,metalness:0});SPATHM.userData.lin=1;return SPATHM}
function nicePlant(par,x,y,z,s,pot){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);par.add(g);
 /* vaso com borda, prato e terra com relevo */
 const pr=[[0,.015],[.13,.015],[.155,.04],[.185,.27],[.205,.29],[.205,.335],[.185,.335],[.175,.30],[0,.30]].map(p=>new THREE.Vector2(p[0],p[1]));
 const pm=M(pot||0xf2efe9,{roughness:.42,clearcoat:.35}),vs=new THREE.Mesh(new THREE.LatheGeometry(pr,40),pm);vs.castShadow=vs.receiveShadow=true;g.add(vs);
 const saucer=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.16,0],[.21,.025],[.215,.04],[.19,.04],[.15,.018],[0,.018]].map(p=>new THREE.Vector2(p[0],p[1])),40),pm);saucer.castShadow=saucer.receiveShadow=true;g.add(saucer);
 mesh(Cy(.172,.172,.025,36),M(0x3d2b1c,{roughness:1}),0,.298,0,g);
 for(let i=0;i<26;i++){const a=i*2.399,r=.03+.13*((i*37)%10)/10,o=mesh(Sp(.012+((i*13)%5)*.003,8,6),M(i%3?0x4a3626:0x5d4630,{roughness:1}),Math.cos(a)*r,.312,Math.sin(a)*r,g);o.scale.y=.55;o.castShadow=false}
 /* folhagem real: 3 planos cruzados levemente curvos (volume de qualquer ângulo, leve) */
 const fg=new THREE.PlaneGeometry(.98,1.04,12,1),fp=fg.attributes.position;
 for(let i=0;i<fp.count;i++){const X=fp.getX(i);fp.setZ(i,-.16*X*X*2.2)}fg.computeVertexNormals();
 [0,Math.PI/3,2*Math.PI/3].forEach((ry,i)=>{const lf=new THREE.Mesh(fg,spathMat());lf.position.y=.80;lf.rotation.y=ry+i*.12;lf.castShadow=true;g.add(lf)});
 return g}
/* caixa térmica (isopor revestido, tampa aberta) com o material dentro */
function thermoBox(par,x,y,z,ry,kind){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;par.add(g);const bd=M(0x0a6fb8,{roughness:.45,clearcoat:.3}),wh=M(0xf3f5f6,{roughness:.6}),fo=M(0xdfe6ea,{roughness:.95});
 const W=.38,D=.26,H=.15,t=.025;
 mesh(new THREE.BoxGeometry(W,.02,D),bd,0,.01,0,g);[[0,D/2-t/2,W,t],[0,-D/2+t/2,W,t]].forEach(s=>mesh(new THREE.BoxGeometry(s[2],H,s[3]),bd,s[0],H/2,s[1],g));[-1,1].forEach(s=>mesh(new THREE.BoxGeometry(t,H,D),bd,s*(W/2-t/2),H/2,0,g));
 mesh(new THREE.BoxGeometry(W-2*t,.04,D-2*t),fo,0,.04,0,g);[-1,1].forEach(s=>{mesh(new THREE.BoxGeometry(W+.01,.012,t+.005),wh,0,H,s*(D/2-t/2),g);mesh(new THREE.BoxGeometry(t+.005,.012,D+.01),wh,s*(W/2-t/2),H,0,g)});
 [-1,1].forEach(s=>mesh(new THREE.BoxGeometry(t-.006,H-.03,D-2*t),fo,s*(W/2-t-.002),H/2+.01,0,g));
 const lid=new THREE.Group();lid.position.set(0,H+.005,-D/2);lid.rotation.x=-1.85;g.add(lid);mesh(new THREE.BoxGeometry(W+.01,.03,D+.01),wh,0,.015,D/2,lid);mesh(new THREE.BoxGeometry(W-.06,.012,D-.06),fo,0,-.004,D/2,lid);
 const lb=canvasTex(256,96,c=>{c.fillStyle='#fff';c.fillRect(0,0,256,96);c.fillStyle='#0b2b45';c.font='800 30px Inter,Segoe UI,sans-serif';c.textAlign='center';c.fillText('MATERIAL',128,42);c.fillStyle='#0077c8';c.font='700 24px Inter,Segoe UI,sans-serif';c.fillText('BIOLÓGICO',128,74)});
 const lp=mesh(new THREE.PlaneGeometry(.16,.06),new THREE.MeshBasicMaterial({map:lb.t,toneMapped:false}),0,H*.55,D/2+.001,g);lp.castShadow=false;
 if(kind){const it=item(kind);it.userData.item=kind;it.position.set(.02,.15,0);it.rotation.set(-.3,Math.PI/2+.45,0,"YXZ");g.add(it)}return g}
/* ar-condicionado split (evaporadora) com visor */
function acUnit(par,x,y,z,ry){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);const wh=M(0xf7f8f8,{roughness:.35,clearcoat:.4}),gr=M(0xc9ced2,{roughness:.5});
 const b=mesh(new THREE.BoxGeometry(.95,.3,.22),wh,0,0,.11,g);mesh(new THREE.BoxGeometry(.9,.03,.05),gr,0,-.13,.2,g);mesh(new THREE.BoxGeometry(.86,.012,.02),M(0x30363b),0,-.115,.222,g);
 const d=canvasTex(64,32,x=>{x.fillStyle='#101418';x.fillRect(0,0,64,32);x.fillStyle='#7fd6ff';x.font='bold 20px monospace';x.fillText('22°',8,24)});mesh(new THREE.PlaneGeometry(.07,.035),new THREE.MeshBasicMaterial({map:d.t}),.33,.05,.222,g).castShadow=false;
 return g}
/* câmera de segurança: domo de teto ou câmera tubular de parede com suporte */
function domeCam(par,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);par.add(g);mesh(Cy(.08,.09,.03,24),M(0xf2f3f4,{roughness:.4}),0,-.015,0,g);
 const d=mesh(new THREE.SphereGeometry(.065,24,12,0,6.2832,Math.PI/2,Math.PI/2),M(0x1b2026,{roughness:.08,metalness:.3,clearcoat:1,transparent:true,opacity:.88}),0,-.03,0,g);mesh(Sp(.006,8,6),M(0xff3030,{emissive:0xff2020,emissiveIntensity:2}),.05,-.035,0,g);return g}
function bulletCam(par,x,y,z,ry,tilt){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);const wh=M(0xf2f3f4,{roughness:.4});
 mesh(Cy(.05,.05,.02,20),wh,0,0,0,g).rotation.x=Math.PI/2;const arm=mesh(Cy(.015,.015,.14,10),wh,0,-.03,.07,g);arm.rotation.x=Math.PI/2+.4;
 const hd=new THREE.Group();hd.position.set(0,-.06,.16);hd.rotation.x=tilt||.35;g.add(hd);const bd=mesh(Cy(.045,.045,.22,20),wh,0,0,.06,hd);bd.rotation.x=Math.PI/2;
 const hood=mesh(new THREE.BoxGeometry(.11,.012,.2),wh,0,.052,.08,hd);mesh(Cy(.032,.032,.01,20),M(0x0d1014,{roughness:.1,clearcoat:1}),0,0,.172,hd).rotation.x=Math.PI/2;mesh(Sp(.005,8,6),M(0x30ff60,{emissive:0x30ff60,emissiveIntensity:2}),.03,-.03,.17,hd);return g}
/* relógio de parede 3D seguindo o horário real do aparelho */
let RELOGIO=null;
function relogio3D(par,x,y,z,ry){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);
 const body=mesh(Cy(.24,.24,.055,48),M(0x24313c,{roughness:.35,metalness:.25,clearcoat:.5}),0,0,0,g);body.rotation.x=Math.PI/2;
 const aro=mesh(new THREE.TorusGeometry(.225,.018,14,56),M(0x0b2b45,{roughness:.3,metalness:.35,clearcoat:.6}),0,0,.03,g);
 const face=canvasTex(512,512,c=>{c.fillStyle='#fffdf6';c.beginPath();c.arc(256,256,250,0,7);c.fill();
  for(let i=0;i<60;i++){const a=i*Math.PI/30,big=i%5===0;c.strokeStyle=big?'#0b2b45':'#9db3c0';c.lineWidth=big?10:4;c.beginPath();
   c.moveTo(256+Math.sin(a)*(big?205:220),256-Math.cos(a)*(big?205:220));c.lineTo(256+Math.sin(a)*238,256-Math.cos(a)*238);c.stroke()}
  c.fillStyle='#0b2b45';c.font='800 64px Inter,Segoe UI,sans-serif';c.textAlign='center';c.textBaseline='middle';
  [[12,0,-158],[3,158,0],[6,0,158],[9,-158,0]].forEach(n=>c.fillText(n[0],256+n[1],256+n[2]));
  c.fillStyle='#0077c8';c.font='700 30px Inter,Segoe UI,sans-serif';c.fillText('SANTO REBANHO',256,330)});
 const fc=mesh(new THREE.CircleGeometry(.218,48),new THREE.MeshBasicMaterial({map:face.t,toneMapped:false}),0,0,.029,g);fc.castShadow=false;
 const hand=(len,w,col,zo,tail)=>{const p=new THREE.Group();p.position.z=zo;g.add(p);
  const h=mesh(new THREE.BoxGeometry(w,len,.008),M(col,{roughness:.4}),0,len/2-(tail||0),0,p);h.castShadow=false;
  const tip=mesh(new THREE.ConeGeometry(w*.9,.035,4),M(col,{roughness:.4}),0,len-(tail||0)+.012,0,p);tip.rotation.y=Math.PI/4;tip.castShadow=false;return p};
 const hh=hand(.115,.02,0x0b2b45,.04),mh=hand(.17,.014,0x0b2b45,.048),sh=hand(.185,.006,0xc9252d,.056,.045);
 mesh(Sp(.016,16,12),M(0xc9252d,{roughness:.35,clearcoat:.6}),0,0,.06,g).castShadow=false;
 const glass=mesh(new THREE.CircleGeometry(.215,48),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.10,roughness:.05,clearcoat:1}),0,0,.066,g);glass.castShadow=false;
 RELOGIO={hh,mh,sh};tickRelogio();return g}
function tickRelogio(){if(!RELOGIO)return;const d=new Date(),s=d.getSeconds()+d.getMilliseconds()/1000,m=d.getMinutes()+s/60,h=(d.getHours()%12)+m/60;
 RELOGIO.sh.rotation.z=-s/60*6.2832;RELOGIO.mh.rotation.z=-m/60*6.2832;RELOGIO.hh.rotation.z=-h/12*6.2832}
setInterval(tickRelogio,200);
/* parede plana voltada para dentro da sala */
function wall(par,w,h,m,x,y,z,ry){const o=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,par);o.rotation.y=ry;o.castShadow=false;return o}

/* v8: janela do laboratorio mostra o CENARIO ANTERIOR de verdade, nao vista
   generica. O cenario externo inteiro (pasto/grama/ceu/arvores do ENVG em
   cache + curral com tronco/cercas/laje + vacas no mesmo estado da missao +
   mesa, flores, pedras e vasos da entrada) e remontado atras do vidro com
   translacao 1:1 das coordenadas do campo para as do laboratorio:
   campo (X,Z) -> lab (X-10,6 , Z-3,5). Assim a fachada oeste do predio
   (X=6,6) cai no plano da janela (x=-4), o centro do predio (Z=4) cai no
   centro do vao (z=0,5), o tronco (X=-2,6,Z=-0,6) fica 9,2 m alem do vidro
   a esquerda e as baias (Z=-5,8) ao fundo a esquerda: perspectiva e posicao
   reais de quem olha de dentro para o curral de onde veio.
   ENVG fica filho direto de G (clearG o preserva); o resto vai num grupo
   deslocado e e descartado/reconstruido a cada entrada, como no campo. */
function vistaJanela(){
 /* v15: a porta e as janelas da frente ficam na parede x=+4, como na fachada. Mapeamento girado 180 graus:
    lab (x,z) = (10,85 - X , 4 - Z). A fachada (X=6,57) cai 25 cm além do vidro (espessura da parede) e o centro
    do prédio (Z=4) cai no centro da porta (z=0). A janela do fundo (x=-4) mostra a paisagem real atrás do prédio. */
 const fora=new THREE.Group();fora.position.set(10.85,0,4);fora.rotation.y=Math.PI;G.add(fora);
 pasture();if(typeof ENVG!=='undefined'&&ENVG){ENVG.position.set(10.85,0,4);ENVG.rotation.y=Math.PI;
  /* v12: grama/pasto do cenario externo nao vaza para dentro do laboratorio:
     corte no plano da parede da janela (x=-4,05), so aparece fora do vidro */
  R.localClippingEnabled=true;const pl=[new THREE.Plane(new THREE.Vector3(1,0,0),-4.05),new THREE.Plane(new THREE.Vector3(-1,0,0),-4.05)];
  /* v15: sem clonar materiais (o clone do céu perdia a textura e o céu ficava preto, até no campo). O corte vale só
     enquanto se está no laboratório; buildField desfaz. Sombras do cenário externo desligadas aqui dentro (não aparecem). */
  ENVG.children.forEach(o=>{if(o.userData.hills)o.visible=false}); /* v16: sem morros vistos de dentro do laboratório */
  ENVG.traverse(o=>{if(o.isMesh||o.isInstancedMesh){if(o.userData.cs0===undefined)o.userData.cs0=o.castShadow;o.castShadow=false}
   if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.isShaderMaterial)return;m.clippingPlanes=pl;m.clipIntersection=true;m.clipShadows=false})})}
 const rects0=rects,OBJ0=OBJ,chosen0=chosen,cart0=cart,mon0=mon;
 rects=[];OBJ={};
 const cg=curral();fora.add(cg);
 const antes=G.children.slice();flowers();G.children.slice().forEach(o=>{if(!antes.includes(o))fora.add(o)});
 const mesa=fieldTable();fora.add(mesa);
 /* entrada do predio vista de dentro: pedras do caminho e vasos dos dois
    lados da porta, nas mesmas posicoes do campo (labBuilding em 9,4) */
 [-1.12,1.12].forEach(z=>nicePlant(fora,9-3.02,0,4+z,.85,0xc9744a));
 for(let i=0;i<6;i++){const pm=M([0xffffff,0xe8e2d4,0xd8d2c4,0xf2ead8][i%4],{roughness:.95,envMapIntensity:.35});
  fotoPBR(pm,'pedra',1.6,1.6,.7);
  const st=mesh(Cy(.30,.35,.07,24),pm,9-3.5-i*.75,.035,4+(i%2?.18:-.12),fora);st.castShadow=false;
  st.scale.set(.92+((i*37)%5)*.05,1,.74+((i*53)%5)*.05);st.rotation.y=i*1.13}
 /* vacas no mesmo estado em que estavam no campo: escolhida no tronco com o
    carrinho do ultrassom ao lado, restante do lote nas baias com as placas */
 const ch=mis.tasks[0],xs=penXs(ch.o.length),c=G2.cow;
 const plate=(t,i)=>metalSign(t,fora,xs[i],.6,PEN.z1+.06,0,.86);
 if(c){chosen=makeCow(TRC.x,TRC.z,Math.PI/2,c.thin,c.tag);fora.add(chosen);cows=[chosen];ensureCart();
  if(cart)fora.add(cart);
  if(c.label)metalSign(c.label,fora,TRC.x+.76,1.02,TRC.z+.45,Math.PI/2,.62);
  ch.o.forEach((t,i)=>{if(c.label||i!==c.i){const cw=makeCow(xs[i],PENZ,-Math.PI/2+(i-1)*.06,ch.thin&&ch.thin[i],i);fora.add(cw);cows.push(cw)}if(!c.label)plate(t,i)})}
 else ch.o.forEach((t,i)=>{const cw=makeCow(xs[i],PENZ,-Math.PI/2+(i-1)*.06,ch.thin&&ch.thin[i],i);fora.add(cw);cows.push(cw);plate(t,i)});
 rects=rects0;OBJ=OBJ0;chosen=chosen0;cart=cart0;mon=mon0;
 lin(fora);return fora}
function buildLab(){clearG();upd=()=>{};envLab();EYES=[];OBJ={};rects=[];circles=[];cows=[];cart=null;mon=null;chosen=null;calT=null;B=[-3.45,3.45,-2.4,3.15];
 /* sala: paredes azul-acinzentadas, lambri azul-petróleo até meia altura (contraste com a luva branca) e teto claro */
 const WC=M(0xa6cad6,{roughness:.9}),WN=M(0x3f7387,{roughness:.7}),RL=M(0xf7f7f5,{roughness:.5}),CE=M(0xf7f5f0,{roughness:.95});
 const WY0=1.1,WY1=2.5,WZ0=-1.1,WZ1=2.1;
 wall(G,8,3.1,WC,0,1.55,-3.5,0);wall(G,8,3.1,WC,0,1.55,3.5,Math.PI);
 /* v15: parede da porta igual à fachada: porta no centro e uma janela dividida de cada lado (z ±1,2, 1 m de largura) */
 const FY0=1.05,FY1=2.3,FZ=[-1.2,1.2];
 [[-3.5,-1.7],[1.7,3.5],[-.7,.7]].forEach(r=>wall(G,r[1]-r[0],3.1,WC,4,1.55,(r[0]+r[1])/2,-Math.PI/2));
 FZ.forEach(z=>{wall(G,1,FY0,WC,4,FY0/2,z,-Math.PI/2);wall(G,1,3.1-FY1,WC,4,(FY1+3.1)/2,z,-Math.PI/2)});
 /* parede da janela, montada em volta do vão */
 wall(G,WZ0+3.5,3.1,WC,-4,1.55,(WZ0-3.5)/2,Math.PI/2);wall(G,3.5-WZ1,3.1,WC,-4,1.55,(WZ1+3.5)/2,Math.PI/2);wall(G,WZ1-WZ0,WY0,WC,-4,WY0/2,(WZ0+WZ1)/2,Math.PI/2);wall(G,WZ1-WZ0,3.1-WY1,WC,-4,(WY1+3.1)/2,(WZ0+WZ1)/2,Math.PI/2);
 const ce=mesh(new THREE.PlaneGeometry(8,7),CE,0,3.1,0);ce.rotation.x=Math.PI/2;ce.castShadow=false;
 /* lambri, faixa branca e rodapé nas paredes laterais e da frente */
 [[7,0,3.49,Math.PI],[7,3.99,0,-Math.PI/2],[7,-3.99,0,Math.PI/2]].forEach(w=>{const g=new THREE.Group();g.position.set(w[1],0,w[2]);g.rotation.y=w[3];G.add(g);const L=w[3]===Math.PI?8:w[0];
  mesh(new THREE.BoxGeometry(L,1.02,.02),WN,0,.51,0,g).castShadow=false;mesh(new THREE.BoxGeometry(L,.05,.04),RL,0,1.03,0,g).castShadow=false;mesh(new THREE.BoxGeometry(L,.1,.03),M(0x2c3b44,{roughness:.6}),0,.05,.006,g).castShadow=false});
 /* piso de madeira clara e tapete */
 const fw=woodTex().clone();fw.needsUpdate=true;fw.repeat.set(3,2.6);fw.rotation=Math.PI/2;
 const fl=mesh(new THREE.PlaneGeometry(8,7),M(0xffffff,{map:fw,roughness:.7}),0,.002,0);fl.rotation.x=-Math.PI/2;fl.castShadow=false;
 const rug=mesh(new THREE.CircleGeometry(1,40),M(0x2f6f86,{roughness:1}),.2,.006,.6);rug.rotation.x=-Math.PI/2;rug.scale.set(1.5,1,1);rug.castShadow=false;
 const rug2=mesh(new THREE.RingGeometry(.86,.93,40),M(0xa4d65e,{roughness:1}),.2,.008,.6);rug2.rotation.x=-Math.PI/2;rug2.scale.set(1.5,1,1);rug2.castShadow=false;
 /* azulejos atrás da bancada */
 const tt=tileTex().clone();tt.needsUpdate=true;tt.repeat.set(7,1);const bs=mesh(new THREE.PlaneGeometry(7.3,.95),M(0xffffff,{map:tt,roughness:.5}),0,1.39,-3.485);bs.castShadow=false;
 /* janela de vidro de verdade: vao na parede com o cenario anterior remontado atras do vidro (vistaJanela), caixilho de aluminio, reflexo e peitoril */
 vistaJanela();
 const fr=M(0xe9edf0,{metalness:.5,roughness:.35}),wz=WZ1-WZ0,wy=WY1-WY0,zc=(WZ0+WZ1)/2,yc=(WY0+WY1)/2;
 [[-4.02,.18]].forEach(()=>{});
 mesh(new THREE.BoxGeometry(.2,.02,wz),RL,-3.99,WY0,zc);mesh(new THREE.BoxGeometry(.2,.02,wz),RL,-3.99,WY1,zc);mesh(new THREE.BoxGeometry(.2,wy,.02),RL,-3.99,yc,WZ0);mesh(new THREE.BoxGeometry(.2,wy,.02),RL,-3.99,yc,WZ1);
 [WY0+.03,WY1-.03].forEach(y=>mesh(new THREE.BoxGeometry(.07,.06,wz),fr,-4.02,y,zc));[WZ0+.03,zc,WZ1-.03].forEach(z=>mesh(new THREE.BoxGeometry(.07,wy,.06),fr,-4.02,yc,z));
 const gp=mesh(new THREE.PlaneGeometry(wz,wy),new THREE.MeshPhysicalMaterial({color:0xd6ecf2,transparent:true,opacity:.16,roughness:.05,metalness:0,depthWrite:false}),-4.03,yc,zc);gp.rotation.y=Math.PI/2;gp.castShadow=false;
 const gr=mesh(new THREE.PlaneGeometry(wz,wy),new THREE.MeshBasicMaterial({map:glassT(),transparent:true,depthWrite:false,toneMapped:false}),-4.025,yc,zc);gr.rotation.y=Math.PI/2;gr.castShadow=false;
 mesh(new THREE.BoxGeometry(.3,.05,wz+.2),M(0xf1efea,{roughness:.4}),-3.86,WY0-.02,zc);
 const sun=new THREE.PointLight(0xfff1d8,.35,7,2);sun.position.set(-3.4,2,zc);G.add(sun);
 /* v15: janelas da frente, ao lado da porta, com o mesmo mecanismo: o curral de verdade aparece atrás do vidro */
 {const fz=1,fy=FY1-FY0,fyc=(FY0+FY1)/2,jm=M(0x3d4a52,{roughness:.6});
  FZ.forEach(z=>{mesh(new THREE.BoxGeometry(.2,.02,fz),RL,3.99,FY0,z);mesh(new THREE.BoxGeometry(.2,.02,fz),RL,3.99,FY1,z);[z-fz/2,z+fz/2].forEach(e=>mesh(new THREE.BoxGeometry(.2,fy,.02),RL,3.99,fyc,e));
   [FY0+.03,FY1-.03].forEach(y=>mesh(new THREE.BoxGeometry(.07,.06,fz),jm,4.02,y,z));[z-fz/2+.03,z,z+fz/2-.03].forEach(e=>mesh(new THREE.BoxGeometry(.07,fy,.05),jm,4.02,fyc,e));
   const g1=mesh(new THREE.PlaneGeometry(fz,fy),new THREE.MeshPhysicalMaterial({color:0xd6ecf2,transparent:true,opacity:.16,roughness:.05,metalness:0,depthWrite:false}),4.03,fyc,z);g1.rotation.y=-Math.PI/2;g1.castShadow=false;
   const g2=mesh(new THREE.PlaneGeometry(fz,fy),new THREE.MeshBasicMaterial({map:glassT(),transparent:true,depthWrite:false,toneMapped:false}),4.025,fyc,z);g2.rotation.y=-Math.PI/2;g2.castShadow=false;
   mesh(new THREE.BoxGeometry(.3,.05,fz+.16),M(0xf1efea,{roughness:.4}),3.86,FY0-.02,z)})}
 /* luminárias pendentes com luz quente */
 [-2.3,0,2.3].forEach(x=>{mesh(Cy(.006,.006,.62,6),M(0x333333),x,2.79,-2.75);const sh=mesh(new THREE.CylinderGeometry(.09,.22,.22,28,1,true),M(0x2f8f9d,{roughness:.6,side:THREE.DoubleSide}),x,2.37,-2.75);sh.castShadow=false;
  mesh(Sp(.06,14,10),M(0xfff1d6,{emissive:0xffd7a0,emissiveIntensity:1.6}),x,2.29,-2.75);const pl=new THREE.PointLight(0xffd7a0,.42,4.5,2);pl.position.set(x,2.2,-2.75);G.add(pl)});
 const pc=new THREE.PointLight(0xfff0dc,.35,10);pc.position.set(0,2.8,.8);G.add(pc);
 /* easter egg: quadro com a logo da equipe na parede da porta. Moldura de madeira clara e paspatur creme, iguais ao quadro da marca,
    e arte em tons do próprio laboratório (azul-acinzentado e petróleo) com morrinhos verdes suaves, para combinar com a sala */
 if(window.hexLogoTex){const f=new THREE.Group();f.position.set(.9,1.8,3.47);f.rotation.y=Math.PI;G.add(f); /* v15: na parede ao lado da porta */
  const fw2=woodTex().clone();fw2.needsUpdate=true;fw2.repeat.set(.4,.5);
  const fr2=mesh(new THREE.BoxGeometry(.52,.64,.035),M(0xffffff,{map:fw2,roughness:.75}),0,0,0,f);fr2.castShadow=false;
  const lg=hexLogoTex(true).image,art=canvasTex(400,512,(x,W,H)=>{
   x.fillStyle='#f6f2ea';x.fillRect(0,0,W,H);
   const ax=34,ay=34,aw=W-68,ah=H-68;x.save();x.beginPath();x.rect(ax,ay,aw,ah);x.clip();
   let g=x.createLinearGradient(0,ay,0,ay+ah);g.addColorStop(0,'#dcebee');g.addColorStop(.62,'#c3dde3');g.addColorStop(1,'#b5d3da');x.fillStyle=g;x.fillRect(ax,ay,aw,ah);
   x.fillStyle='rgba(255,246,222,.75)';x.beginPath();x.arc(ax+aw*.74,ay+ah*.2,30,0,7);x.fill();
   [['#a9c99a',.73,.05],['#8db783',.8,.08],['#3f7387',.9,.06]].forEach(([c,h,a],i)=>{x.fillStyle=c;x.beginPath();x.moveTo(ax,ay+ah);
    for(let k=0;k<=20;k++){const u=k/20;x.lineTo(ax+u*aw,ay+ah*h-Math.sin(u*Math.PI*(1.2+i*.5)+i)*ah*a)}x.lineTo(ax+aw,ay+ah);x.closePath();x.fill()});
   x.restore();
   const L=150,lx=W/2-L/2,ly=ay+ah*.36-L/2;x.fillStyle='rgba(255,255,255,.92)';x.beginPath();x.arc(W/2,ly+L/2,L*.62,0,7);x.fill();
   x.drawImage(lg,lx,ly,L,L);
   x.fillStyle='#3f7387';x.font='600 17px Inter,Segoe UI,sans-serif';x.textAlign='center';x.fillText('feito com carinho pela equipe',W/2,ay+ah-18)});
  const ap=mesh(new THREE.PlaneGeometry(.46,.58),M(0xffffff,{map:art.t,roughness:.85}),0,0,.0185,f);ap.material.userData.lin=1;ap.castShadow=false}
 /* bancada: armários de madeira, puxadores e tampo escuro */
 mesh(new THREE.BoxGeometry(7.2,.86,.66),M(0xffffff,{map:woodTex(),roughness:.75}),0,.43,-3.15);mesh(new THREE.BoxGeometry(7.3,.05,.74),M(0x3f4d58,{roughness:.45,clearcoat:.4}),0,.885,-3.13);
 for(let i=-3;i<=3;i++){mesh(new THREE.BoxGeometry(.012,.7,.01),M(0x7a5532),i,.45,-2.815);mesh(new THREE.BoxGeometry(.12,.02,.025),M(0xc9a24a,{metalness:.8,roughness:.35}),i-.3,.72,-2.8)}
 /* prateleiras com frascos, livros e uma planta pequena */
 [1.85,2.3].forEach(y=>mesh(new THREE.BoxGeometry(2.4,.04,.26),M(0xffffff,{map:woodTex(),roughness:.8}),-2.25,y,-3.37));
 [0x41b6e6,0xa4d65e,0xf2c230,0x0077c8,0xe88a6a].forEach((c,i)=>{mesh(Cy(.06,.06,.18,16),T(0xeaf6ff,.5),-3.2+i*.32,1.96,-3.37);mesh(Cy(.062,.062,.04,16),M(c),-3.2+i*.32,2.07,-3.37)});
 [0x0b2b45,0x41b6e6,0xa4d65e,0xe7dfcf,0x2f8f9d].forEach((c,i)=>{const b=mesh(new THREE.BoxGeometry(.05,.24-(i%2)*.04,.18),M(c,{roughness:.8}),-3.25+i*.06,2.44,-3.37);b.rotation.z=i===4?.2:0});
 nicePlant(G,-1.55,2.32,-3.37,.42,0x2f6f86);
 /* quadro da marca acima do microscópio */
 const pst=canvasTex(512,320,x=>{x.fillStyle='#fffdf8';x.fillRect(0,0,512,320);[[150,165,70,'#0077c8'],[255,140,48,'#41b6e6'],[230,225,56,'#a4d65e']].forEach(c=>{x.fillStyle=c[3];x.beginPath();x.arc(c[0],c[1],c[2],0,7);x.fill()});
  x.strokeStyle='#41b6e6';x.lineWidth=6;x.beginPath();x.arc(205,180,128,0,7);x.stroke();x.fillStyle='#0b2b45';let fs=34;do{x.font='800 '+fs+'px Inter,Segoe UI,sans-serif';fs--}while(x.measureText('laboratório').width>512-350-22&&fs>14);const lh=fs*1.25;['Do campo','ao','laboratório'].forEach((t,i)=>x.fillText(t,350,182-lh+i*lh))});
 const pf=mesh(new THREE.BoxGeometry(1.32,.86,.04),M(0xffffff,{map:woodTex(),roughness:.8}),.1,2.2,-3.47);const pp2=mesh(new THREE.PlaneGeometry(1.2,.75),new THREE.MeshBasicMaterial({map:pst.t,toneMapped:false}),.1,2.2,-3.445);pp2.castShadow=false;
 /* relógio, planta grande no canto, ar-condicionado e câmera de segurança */
 relogio3D(G,.05,2.35,3.46,Math.PI); /* v15: junto do quadro */
 nicePlant(G,-3.35,0,2.85,1.55,0xf2efe9);rects.push([-3.75,-2.85,2.35,3.5]);
 acUnit(G,3.99,2.68,-2.2,-Math.PI/2);domeCam(G,-3.3,3.1,-3.0);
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
 /* estante de tubos e caixa térmica com a pipeta de sêmen */
 const rk=new THREE.Group();rk.position.set(-2.2,.91,-3.1);G.add(rk);mesh(new THREE.BoxGeometry(.5,.08,.16),M(0x0077c8,{roughness:.4}),0,.12,0,rk);
 for(let i=0;i<5;i++){mesh(Cy(.018,.012,.16,12),T(0xeaf6ff,.45),-.2+i*.1,.16,0,rk);mesh(Cy(.02,.02,.025,12),M(i%2?0xa4d65e:0x41b6e6),-.2+i*.1,.25,0,rk)}
 const hasP=!G2.gone.has('pipeta')&&heldKind!=='pipeta',tb=thermoBox(G,-1.35,.91,-3.05,.15,hasP?'pipeta':null);if(hasP)OBJ['item:pipeta']={o:tb,r:1.8,h:.45};
 /* caixa térmica com a palheta (só depois do cultivo) */
 if(G2.embReady&&!G2.gone.has('palheta')&&heldKind!=='palheta'){const pb=thermoBox(G,.85,.91,-3.05,-.1,'palheta');OBJ['item:palheta']={o:pb,r:1.8,h:.4}}
 /* porta para o campo: a mesma porta de vidro da fachada do laboratório, vista por dentro. Batente grafite com as mesmas medidas,
    vidro fumê de corpo inteiro com reflexo, puxador vertical e placa de saída */
 const dr=new THREE.Group();dr.position.set(3.97,0,0);G.add(dr);const jm=M(0x3d4a52,{roughness:.6});
 [-.63,.63].forEach(z=>mesh(new THREE.BoxGeometry(.09,2.28,.07),jm,-.02,1.14,z,dr));mesh(new THREE.BoxGeometry(.09,.08,1.33),jm,-.02,2.26,0,dr);
 mesh(new THREE.BoxGeometry(.07,.04,1.2),jm,-.02,.02,0,dr);
 /* vidro fumê escuro, como a porta aparece vista de fora, com reflexos suaves */
 const dg=mesh(new THREE.BoxGeometry(.02,2.2,1.19),M(0x1c262d,{roughness:.08,metalness:.35,clearcoat:1,envMapIntensity:1.2}),-.01,1.12,0,dr);dg.castShadow=false;
 const dgr=mesh(new THREE.PlaneGeometry(1.19,2.2),new THREE.MeshBasicMaterial({map:glassT(),transparent:true,opacity:.55,depthWrite:false,toneMapped:false}),-.025,1.12,0,dr);dgr.rotation.y=-Math.PI/2;dgr.castShadow=false;
 const inox=M(0xc9d0d6,{metalness:.9,roughness:.25});mesh(Cy(.014,.014,.7,12),inox,-.1,1.08,-.42,dr);[-.3,.3].forEach(y=>mesh(new THREE.BoxGeometry(.08,.03,.03),inox,-.06,1.08+y,-.42,dr));
 const ex=canvasTex(256,96,x=>{x.fillStyle='#16a34a';x.fillRect(0,0,256,96);x.fillStyle='#fff';x.font='800 46px Inter,Segoe UI,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SAÍDA',128,50)});
 const es=mesh(new THREE.PlaneGeometry(.5,.19),new THREE.MeshBasicMaterial({map:ex.t,toneMapped:false}),-.08,2.55,0,dr);es.rotation.y=-Math.PI/2;es.castShadow=false;mesh(new THREE.BoxGeometry(.06,.21,.52),M(0xffffff),-.04,2.55,0,dr);
 const dd=new THREE.Object3D();dd.position.set(-.4,1,0);dr.add(dd);OBJ.porta={o:dd,r:1.4,h:1.4};
 lin(G);world='lab'}
function drawIncS(v){if(!incS)return;const x=incS.x,ok=Math.abs(v-38.5)<=.4;x.fillStyle='#03130d';x.fillRect(0,0,256,96);x.fillStyle=ok?'#7cf3a0':'#ffb86b';x.font='bold 40px monospace';x.fillText(v.toFixed(1).replace('.',',')+' °C',14,50);
 x.fillStyle='#9ac';x.font='16px monospace';x.fillText('ESTUFA',14,82);incS.t.needsUpdate=true}

/* ---------- alvos e setas ---------- */
/* v15: porta livre. O jogador entra e sai do laboratório quando quiser; se a tarefa atual é do outro lado, a seta aponta a porta */
const wrongW=()=>!!(tk&&tk.w&&world!==tk.w&&(world==='lab'||world==='campo'));
function doorNear(){const d=world==='lab'?OBJ.porta:world==='campo'?OBJ.labDoor:null;if(!d||mode!=='walk')return null;if(tk&&tk.act==='go'&&OBJ[tk.tgt]===d)return null;
 const p=wp(d.o);return Math.hypot(p.x-P.x,p.z-P.z)<=d.r?d:null}
function freeSwitch(){if(busy)return;busy=true;holding=0;releaseAll();const from=world,to=from==='lab'?'campo':'lab',r0=runId;
 markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];
 fade(()=>{if(!on||r0!==runId)return;to==='lab'?buildLab():buildField();spawn(to,from);setMarkers();
  if(wrongW())toast(tk.w==='lab'?'A tarefa atual é no laboratório: siga a seta até a porta.':'A tarefa atual é no curral: siga a seta até a porta.','info');
  setTimeout(()=>{if(r0===runId)busy=false},450)})}
function targets(){if(!tk)return[];if(wrongW()){const d=world==='lab'?OBJ.porta:OBJ.labDoor;return d?[d]:[]}if(tk.act==='choice')return cows.map((c,i)=>OBJ['sign:'+i]).filter(Boolean);const k=tk.act==='pick'?'item:'+tk.item:tk.tgt;return OBJ[k]?[OBJ[k]]:[]}
/* campo de visão adaptado à tela: ângulo vertical base (maior no celular) e, em telas estreitas, abre até manter
   pelo menos 70° na horizontal (antes, com o celular em pé, a visão era de ~20° e tudo parecia com zoom) */
const FOV0=42;function walkFov(){const base=TOUCH?52:48,need=2*Math.atan(Math.tan(35*Math.PI/180)/C.aspect)*180/Math.PI;return Math.min(100,Math.max(base,need))}
function camFov(v){if(Math.abs(C.fov-v)>.01){C.fov=v;C.updateProjectionMatrix()}}
const AMC=new THREE.Color(0x0a86c9).convertSRGBToLinear(),AM=()=>new THREE.MeshBasicMaterial({color:AMC,toneMapped:false});
/* seta azul com contorno branco (casca invertida, um pouco maior, atrás da seta) para destacar em qualquer fundo */
const OUTM=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,toneMapped:false});
function setMarkers(){markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];if(mode!=='walk')return;targets().forEach(o=>{const a=new THREE.Group();G.add(a);
 const c=mesh(new THREE.ConeGeometry(.13,.28,24),AM(),0,0,0,a);c.rotation.x=Math.PI;c.castShadow=false;const s=mesh(new THREE.CylinderGeometry(.045,.045,.18,12),AM(),0,.22,0,a);s.castShadow=false;
 const co=mesh(new THREE.ConeGeometry(.165,.34,24),OUTM,0,-.012,0,a);co.rotation.x=Math.PI;co.castShadow=false;const so=mesh(new THREE.CylinderGeometry(.075,.075,.23,12),OUTM,0,.225,0,a);so.castShadow=false;
 const r=mesh(new THREE.TorusGeometry(.55,.035,8,48),new THREE.MeshBasicMaterial({color:AMC,toneMapped:false,transparent:true,opacity:.9}),0,0,0);r.rotation.x=Math.PI/2;r.castShadow=false;
 const ro=mesh(new THREE.TorusGeometry(.55,.06,8,48),OUTM,0,0,0,r);ro.castShadow=false;markers.push({a,r,o})})}
function near(){if(wrongW())return null;let best=null,bd=1e9;targets().forEach(o=>{const p=wp(o.o),d=Math.hypot(p.x-P.x,p.z-P.z);if(d<=o.r&&d<bd){bd=d;best=o}});return NOGL&&!best?targets()[0]||{}:best}

/* ---------- interface ---------- */
let sayTimer=0;
function sayIn(){const s=q('#say');s.innerHTML=`<div class="say-f"><small><i></i>Tarefa ${ti+1} de ${mis.tasks.length}</small><b>${tk.txt}</b>${tk.sub?`<span>${tk.sub}</span>`:''}</div>`;s.className='say';void s.offsetWidth;s.className='say in';q('#kk').textContent=`Tarefa ${ti+1}/${mis.tasks.length}`}
function sayOut(){const s=q('#say');s.className='say ok';setTimeout(()=>{s.className='say ok out'},420)}
let toastT=0;function toast(m,k){if(k==='warn')SFX.warn();{const c=q('#ctrl');if(c)c.classList.add('off')}const e=q('#toast');e.textContent=m;e.className='toast '+(k||'');void e.offsetWidth;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),Math.max(k==='warn'?2600:3000,m.length*55))}
function fade(fn){const f=q('#fade');f.classList.add('on');setTimeout(()=>{fn();setTimeout(()=>f.classList.remove('on'),60)},320)}
const ACT={pick:'Pegar',use:'Usar',hold:'Segure',choice:'Escolher',days:'+1 dia',temp:'Ajustar',micro:'Usar'};
function actUI(){const b=q('#act'),dn=mode==='walk'&&!busy&&tk&&!(tk.act!=='go'&&near())&&doorNear(),n=dn||mode==='walk'&&!busy&&tk&&tk.act!=='go'&&near();if(!n||q('#tp').hidden===false||(q('#cp')&&q('#cp').hidden===false)){b.hidden=true;return}
 const l=dn?(world==='lab'?'Sair':'Entrar'):NOGL?'Concluir':(tk.btn||ACT[tk.act]);if(b.dataset.l!==l){b.dataset.l=l;b.querySelector('span').innerHTML=l+(TOUCH?'':'<kbd>tecla E</kbd>')}b.hidden=false;
 b.querySelector('circle').style.strokeDashoffset=tk.act==='hold'&&!dn?301.6*(1-st.p):301.6}

/* ---------- progresso salvo (retomar de onde parou) ---------- */
const PK='santo-rebanho-progresso';let MK=null;
function loadP(){try{return JSON.parse(localStorage.getItem(PK))||{}}catch(e){return{}}}
function saveP(o){try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}}
function saveTask(){if(!MK)return;const a=loadP(),p=a[MK]||{};p.ti=ti;p.st={gone:[...G2.gone],cow:G2.cow,tubeFill:G2.tubeFill,embReady:G2.embReady,temp:G2.temp,held:heldKind};a[MK]=p;saveP(a)}
window.renderProgress=function(){const a=loadP();document.querySelectorAll('#cards .mc').forEach(b=>{const k=b.dataset.k,m=MIS[k];if(!m)return;const p=a[k]||{},n=m.tasks.length,run=(p.ti||0)>0,fr=run?p.ti/n:(p.done?1:0);
 const rf=b.querySelector('.rf');if(rf)rf.style.strokeDashoffset=213.6*(1-fr);const s=b.querySelector('.mst');if(s)s.textContent=run?`Em andamento · tarefa ${p.ti+1}/${n}`:(p.done?'Concluída · '+'★'.repeat(p.stars||1)+'☆'.repeat(3-(p.stars||1)):'');
 const pl=b.querySelector('.mpl');if(pl)pl.textContent=run?'Continuar':(p.done?'Jogar novamente':'Jogar');b.classList.toggle('again',!run&&!!p.done)})};
/* missão em andamento: a tela de seleção pergunta se o jogador quer continuar ou reiniciar */
window.missionProgress=function(k){const m=MIS[k],p=loadP()[k];return m&&p&&p.ti>0&&p.ti<m.tasks.length&&p.st?{ti:p.ti,n:m.tasks.length,t:m.t}:null};
window.resetMission=function(k){const a=loadP();a[k]={done:!!(a[k]&&a[k].done),ti:0};saveP(a)};
/* ---------- tela cheia (celular) ---------- */
const DE=document.documentElement,fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement,
 FSOK=!!(DE.requestFullscreen||DE.webkitRequestFullscreen),IOS=/iP(hone|od|ad)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),
 STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,LAND=()=>innerWidth>innerHeight;
function goFull(){if(fsEl())return;try{const r=DE.requestFullscreen?DE.requestFullscreen({navigationUI:'hide'}):DE.webkitRequestFullscreen();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function fsUI(){const b=q('#fs');if(!b)return;const show=TOUCH&&on&&!STANDALONE&&!fsEl()&&(FSOK||IOS);b.hidden=!show;b.classList.toggle('pulse',show&&LAND());if(!show)q('#fsTip').hidden=true}
q('#fs').addEventListener('click',()=>{if(FSOK)goFull();else{const t=q('#fsTip');t.hidden=!t.hidden}});
q('#fsTipX').addEventListener('click',()=>{q('#fsTip').hidden=true});
['fullscreenchange','webkitfullscreenchange','resize','orientationchange'].forEach(n=>addEventListener(n,()=>setTimeout(fsUI,120)));
document.addEventListener('fullscreenchange',fsUI);document.addEventListener('webkitfullscreenchange',fsUI);
/* ao virar o celular na horizontal, o primeiro toque na cena já expande a tela (o navegador exige um toque) */
let autoFs=false;addEventListener('orientationchange',()=>{autoFs=false});
q('#stage').addEventListener('pointerdown',()=>{if(!TOUCH||!FSOK||autoFs||fsEl()||!on||!LAND())return;autoFs=true;goFull()},true);
/* ---------- fluxo das tarefas ---------- */
function spawn(w,from){if(w==='lab'){P.x=2.0;P.z=.3;P.yaw=.93;P.pitch=-.1}else if(from==='lab'){P.x=5.6;P.z=4;P.yaw=Math.PI/2+.35;P.pitch=-.1}else{P.x=.3;P.z=7.4;P.yaw=0;P.pitch=-.1}}
function goTask(i){ti=i;tk=mis.tasks[i];st.p=0;busy=true;saveTask();if(tk.act==='days'){calDay=0;drawCal()}
 const show=()=>{mode='walk';if(!targets().length&&tk.act!=='go'&&world===tk.w){tk.w==='lab'?buildLab():buildField()}setMarkers();sayIn();setTimeout(()=>{busy=false},450)};
 if(world!==tk.w){const from=world,r0=runId;fade(()=>{if(!on||r0!==runId)return;tk.w==='lab'?buildLab():buildField();if(from!=='micro'||tk.w!=='lab')spawn(tk.w,from);show()})}else show()}
function done(){if(busy)return;busy=true;holding=0;if(tk.ok)toast(tk.ok);sayOut();SFX.done();celebrate();
 if(['use','hold','micro'].includes(tk.act)&&heldKind){G2.gone.add(heldKind);holdItem(null)}
 if(tk.scene==='emb')G2.embReady=1;
 if(tk.act==='go'&&tk.tgt==='porta'&&mis===MIS.piv)G2.cow={label:'Receptora',tag:3};
 markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];
 const r0=runId;setTimeout(()=>{if(!on||r0!==runId)return;ti+1<mis.tasks.length?goTask(ti+1):fim()},tk.act==='go'?350:1100)}
/* escolha de placa: vale a placa para onde o jogador está olhando (entre as que estão ao alcance), não só a mais próxima,
   para não selecionar a vaca do lado sem querer */
function aimed(){const f=new V3(0,0,-1).applyQuaternion(C.quaternion);let best=null,ba=9;targets().forEach(o=>{const p=wp(o.o),d=Math.hypot(p.x-P.x,p.z-P.z);if(d>o.r)return;
 const v=p.sub(C.position).normalize(),a=Math.acos(Math.max(-1,Math.min(1,v.dot(f))));if(a<ba){ba=a;best=o}});return best}
function press(pick){if(!on||mode!=='walk'||busy||!tk)return;if(wrongW()&&!NOGL){if(doorNear())freeSwitch();else toast('Siga a seta azul até a porta.','warn');return}const n=pick||(tk.act==='choice'?aimed():near());
 if(!pick&&!NOGL&&(!n||tk.act==='go')&&doorNear()){freeSwitch();return}
 if(NOGL){if(tk.act==='choice'&&tk.r!==undefined)chooseCow(tk.r);else done();return}
 if(!n){if(tk.act!=='go')toast('Chegue mais perto: siga a seta azul.','warn');return}
 dip=1;
 if(tk.act==='pick'){const o=n.o,it=o.userData.item?o:o.children.find(c=>c.userData.item);if(it&&it.parent)it.parent.remove(it);
  delete OBJ['item:'+tk.item];holdItem(tk.item);SFX.pick();if(held&&held.userData.liq)held.userData.liq.scale.y=Math.max(.05,G2.tubeFill);done()}
 else if(tk.act==='use'){if(tk.tgt==='rear')glow(wp(n.o));if(hand.userData.glove&&heldKind){if(applyT>0)return;applyT=1;busy=true;const r0=runId;setTimeout(()=>{if(!on||r0!==runId)return;busy=false;done()},900)}else done()}
 else if(tk.act==='choice')chooseCow(n.i);
 else if(tk.act==='days')openCal(); /* v16: todo calendário abre o painel central */
 else if(tk.act==='temp')openTemp();
 else if(tk.act==='micro')enterMicro()}
/* comemoração da etapa: partículas saindo do alvo; sem alvo (item já na mão, porta), sai logo à frente da câmera */
function celebrate(){if(NOGL||tk.act==='go')return;try{let p=null,bd=1e9;const ts=targets();if(ts.length){ts.forEach(o=>{const w=wp(o.o),d=Math.hypot(w.x-P.x,w.z-P.z);if(d<bd){bd=d;p=w;p.y+=Math.min(.5,o.h||.3)}})}
 if(!p||bd>4){const f=new V3(0,.05,-1).applyQuaternion(C.quaternion);p=C.position.clone().addScaledVector(f,1.4)}
 const dc=p.distanceTo(C.position);FX.burst(p,tk.act==='pick'?22:34,Math.max(.35,Math.min(1.3,dc/2.6)))}catch(e){}}
function chooseCow(i){if(tk.r!==undefined&&i!==tk.r){mist++;toast(Array.isArray(tk.no)?tk.no[i]:tk.no,'warn');return}
 const c=cows[i];G2.cow={thin:tk.thin&&tk.thin[i],i,tag:i};if(!c){done();return}
 Object.keys(OBJ).forEach(k=>{if(k.startsWith('sign:'))delete OBJ[k]});done();
 /* o animal escolhido é conduzido do curral de espera ao tronco de contenção */
 const m0=mis;setTimeout(()=>{if(!on||mis!==m0||world!=='campo')return;fade(()=>{buildField();setMarkers()});setTimeout(()=>{if(on&&mis===m0)toast('Animal conduzido ao tronco de contenção.','info')},2700)},520)}
function glow(p){const g=mesh(Sp(.07,16,12),GL,p.x,p.y,p.z);tween(1.2,k=>{g.scale.setScalar(1+k*2.5);g.material.opacity=1-k;g.material.transparent=true},()=>G.remove(g))}
/* calendário da IATF: o jogador avança e volta os dias do protocolo e marca o dia da inseminação.
   Cada dia mostra o que acontece no protocolo; marcar o dia errado conta como erro e explica por quê */
/* v16: todo calendário abre o mesmo painel central com fundo desfocado. Cada missão tem o seu protocolo:
   IATF = dias do protocolo hormonal (inseminar no D10); TE = dias do ciclo da receptora contados do cio (transferir no D7) */
const CALS={
 iatf:{t:'Protocolo de IATF',max:14,keys:[0,8],ok:d=>'Inseminar no D'+d,
  ev:d=>d===0?'Implante de progesterona colocado e hormônio para começar uma nova onda de folículos.':
   d<8?'O implante segura o ciclo. As fêmeas do lote vão ficando sincronizadas.':
   d===8?'Implante retirado e hormônios aplicados para induzir o cio e a ovulação.':
   d===9?'Folículo crescendo. A ovulação vem cerca de 2 dias depois da retirada do implante.':
   d===10?'Cerca de 48 horas depois da retirada do implante.':'Já se passaram '+(d-8)+' dias desde a retirada do implante.',
  early:'Cedo demais: a fêmea ainda está longe da ovulação e o sêmen perde a força antes do óvulo ser liberado. Avance mais.',
  late:'Tarde demais: a ovulação já passou e o óvulo não pode mais ser fertilizado. Volte alguns dias.'},
 te:{t:'Ciclo da receptora',max:12,keys:[0,7],ok:d=>'Transferir no D'+d,
  ev:d=>d===0?'Cio da receptora: é o dia zero do ciclo dela.':
   d<=2?'Ovulação. No lugar do folículo começa a se formar o corpo lúteo.':
   d<7?'O corpo lúteo cresce e produz progesterona. O útero vai se preparando.':
   d===7?'Sete dias depois do cio.':'Já se passaram '+d+' dias desde o cio.',
  early:'Cedo demais: o útero da receptora ainda não chegou ao estágio do embrião de 7 dias. Avance mais.',
  late:'Tarde demais: o ciclo da receptora já passou do estágio do embrião de 7 dias. Volte alguns dias.'}};
const calCfg=()=>mis===MIS.te?CALS.te:CALS.iatf;
let CALMAX=14;
function openCal(){const p=q('#cp');if(!p){calDay=Math.min(tk.max,calDay+1);drawCal();if(calDay>=tk.max)done();return}
 const cf=calCfg();CALMAX=cf.max;q('#cpT').textContent=cf.t;
 const msg=q('#cpMsg'),ui=()=>{q('#cpD').textContent='D'+calDay;q('#cpE').textContent=cf.ev(calDay);q('#cpOk').textContent=cf.ok(calDay);
  q('#cpM').disabled=calDay<=0;q('#cpP').disabled=calDay>=CALMAX;
  q('#cpL').innerHTML=Array.from({length:CALMAX+1},(_,i)=>`<i class="${i<calDay?'p':''}${i===calDay?' c':''}${cf.keys.includes(i)?' k':''}"><span>${cf.keys.includes(i)?'D'+i:''}</span></i>`).join('');drawCal()};
 const step=d=>{const n=Math.max(0,Math.min(CALMAX,calDay+d));if(n===calDay)return;calDay=n;msg.hidden=true;SFX.day();ui()};
 q('#cpM').onclick=()=>step(-1);q('#cpP').onclick=()=>step(1);
 q('#cpOk').onclick=()=>{if(calDay===tk.max){closeCal();done();return}
  mist++;SFX.warn();msg.textContent=calDay<tk.max?cf.early:cf.late;
  msg.hidden=false;msg.classList.remove('shake');void msg.offsetWidth;msg.classList.add('shake')};
 q('#cpX').onclick=closeCal;msg.hidden=true;releaseAll();p.hidden=false;q('#cpBg').hidden=false;q('#stage').classList.add('cal');ui();setTimeout(()=>q('#cpP').focus({preventScroll:true}),50)}
addEventListener('keydown',e=>{if(e.key==='Escape'&&q('#stage').classList.contains('cal'))closeCal()});
function closeCal(){const p=q('#cp');if(!p)return;p.hidden=true;q('#cpBg').hidden=true;q('#stage').classList.remove('cal')}
function openTemp(){const tp=q('#tp'),r=q('#tpR'),o=q('#tpV');tp.hidden=false;r.value=37;const msg=q('#tpMsg');if(msg)msg.hidden=true;const up=()=>{const v=+r.value;o.textContent=v.toFixed(1).replace('.',',')+' °C';drawIncS(v);if(msg)msg.hidden=true};up();r.oninput=up;r.focus();
 q('#tpOk').onclick=()=>{const v=+r.value;if(Math.abs(v-38.5)<=.4){G2.temp=v;tp.hidden=true;done()}else{mist++;SFX.warn();const t=v>38.5?'Quente demais: os oócitos não amadurecem direito. Reduza.':'Frio demais: a maturação fica lenta. Aumente.';
  /* o aviso aparece dentro do próprio painel, logo acima do botão, para não ficar escondido atrás dele */
  const m2=q('#tpMsg');if(m2){m2.textContent=t;m2.hidden=false;m2.classList.remove('shake');void m2.offsetWidth;m2.classList.add('shake')}else toast(t,'warn')}}}
function enterMicro(){camFov(FOV0);mode='micro';busy=true;microEnd=1;markers.forEach(m=>{G.remove(m.a);G.remove(m.r)});markers=[];const s=q('#say');s.className='say out';
 q('#act').hidden=true;q('#edge').hidden=true;
 const r0=runId;fade(()=>{if(!on||r0!==runId)return;q('#stage').classList.add('micro');hand.visible=false;S.environment=ENV0;build(tk.scene);world='micro';st.p=0;microT0=performance.now();microEl=0;microLast=microT0;ffOn=0;microEnd=0;skipNow=0;q('#skip').hidden=!tk.skip})}
function leaveMicro(){if(tk.scene==='emb')G2.embReady=1;const r0=runId;fade(()=>{if(!on||r0!==runId)return;q('#stage').classList.remove('micro');q('#skip').hidden=true;hand.visible=true;setCap(0);setFlash(0);mode='walk';buildLab();P.x=0;P.z=2.2;P.yaw=0;P.pitch=-.15;busy=false;
 if(heldKind==='pipeta'){G2.gone.add('pipeta');holdItem(null)}if(tk.scene==='emb')G2.embReady=1;done()})}
/* ---------- estrelas e certificado ----------
   3 estrelas menos 1 por erro técnico (mínimo 1). O tempo não tira estrela: só vale como recorde pessoal.
   O recorde fica salvo junto com o progresso e aparece nos cartões da tela de missões. */
const MSUB={piv:'Produção in vitro de embriões (PIV)',iatf:'Inseminação artificial em tempo fixo (IATF)',te:'Transferência de embriões (TE)'};
function parSecs(m){return Math.round(m.tasks.reduce((a,t)=>a+25+(t.act==='micro'?(t.skip?8:t.dur/1000):0),0)/10)*10}
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';
let lastRun=null;
function showStars(n,secs,par){const box=q('#fimStars');if(!box)return;box.innerHTML=[0,1,2].map(i=>`<i class="${i<n?'on':''}" style="animation-delay:${.55+i*.28}s">${STAR}</i>`).join('');
 for(let i=0;i<n;i++)setTimeout(()=>SFX.star(i),550+i*280);
 const h=q('#fimHint');if(h)h.textContent=(n===3?'Perfeito! Nenhum erro técnico.':`${mist} ${mist>1?'erros':'erro'}: cada erro tira uma estrela. Tente de novo sem errar!`)+(showStars.best?(showStars.secs<showStars.best?' · Novo recorde de tempo!':` · Seu melhor tempo: ${mmss(showStars.best)}`):'')}
function certificate(){if(!lastRun)return;const r=lastRun,W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const nm=(q('#fimName')&&q('#fimName').value||'').trim().slice(0,40);
 const draw=logo=>{x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'#0065ab');g.addColorStop(1,'#41b6e6');x.fillStyle=g;x.fillRect(0,0,W,250);
  /* bolinhas da marca, como as da tela final */
  [[90,1240,70,'#a4d65e',.35],[980,1180,110,'#41b6e6',.18],[1010,330,46,'#a4d65e',.5],[60,380,30,'#0077c8',.25],[930,1290,34,'#0077c8',.3]].forEach(([cx,cy,r0,cl,o])=>{x.globalAlpha=o;x.fillStyle=cl;x.beginPath();x.arc(cx,cy,r0,0,7);x.fill()});x.globalAlpha=1;
  if(logo){const lh=120,lw=logo.width*lh/logo.height;x.fillStyle='#fff';x.beginPath();x.roundRect?x.roundRect(W/2-lw/2-36,190,lw+72,lh+48,32):x.rect(W/2-lw/2-36,190,lw+72,lh+48);x.fill();x.drawImage(logo,W/2-lw/2,214,lw,lh)}
  x.textAlign='center';x.fillStyle='#4a8a1c';x.font='700 30px Inter, system-ui, sans-serif';x.fillText('CERTIFICADO DE CONCLUSÃO',W/2,450);
  x.fillStyle='#4a6377';x.font='400 30px Inter, system-ui, sans-serif';x.fillText(nm?'Concedido a':'Missão concluída no simulador',W/2,520);
  if(nm){x.fillStyle='#0b2b45';x.font='800 64px Inter, system-ui, sans-serif';x.fillText(nm,W/2,600,W-140)}
  const y0=nm?700:600;x.fillStyle='#0077c8';x.font='800 58px Inter, system-ui, sans-serif';x.fillText(r.t,W/2,y0,W-120);
  x.fillStyle='#4a6377';x.font='400 32px Inter, system-ui, sans-serif';x.fillText(MSUB[r.k]||'',W/2,y0+56,W-120);
  /* estrelas */
  const sy=y0+170;for(let i=0;i<3;i++){const cx=W/2+(i-1)*130;x.save();x.translate(cx,sy);x.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,rr=j%2?27:60;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}x.closePath();
   x.fillStyle=i<r.stars?'#f6b73c':'#e3edf3';x.fill();x.restore()}
  x.fillStyle='#0b2b45';x.font='700 34px Inter, system-ui, sans-serif';x.fillText(`${r.n} etapas  ·  ${mmss(r.secs)} de jogo`,W/2,sy+130);
  x.fillStyle='#4a6377';x.font='400 28px Inter, system-ui, sans-serif';x.fillText(new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'}),W/2,sy+180);
  x.fillStyle='#0b2b45';x.font='700 34px Inter, system-ui, sans-serif';x.fillText('santorebanho.com',W/2,H-110);
  x.fillStyle='#7d93a3';x.font='400 22px Inter, system-ui, sans-serif';x.fillText('Simulação educativa de reprodução bovina',W/2,H-68);
  c.toBlob(async b=>{if(!b)return;const fn='certificado-santo-rebanho-'+r.k+'.png',file=new File([b],fn,{type:'image/png'});
   try{if(TOUCH&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Santo Rebanho',text:'Concluí a missão "'+r.t+'" no simulador da Santo Rebanho! santorebanho.com'});return}}catch(e){if(e&&e.name==='AbortError')return}
   const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Certificado salvo nos downloads','info')},'image/png')};
 const go=()=>{const src=typeof LOGO_SRC==='string'?LOGO_SRC:null;if(!src){draw(null);return}const im=new Image();im.onload=()=>draw(im);im.onerror=()=>draw(null);im.src=src};
 (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go,go)}
function fim(){mode='fim';on=true;releaseAll();SFX.win();{const a=loadP(),o=a[MK]||{};a[MK]={done:true,ti:0,stars:o.stars,best:o.best};saveP(a)}q('#act').hidden=true;q('#joy').hidden=true;q('#edge').hidden=true;q('#say').className='say hide';const secs=Math.round((performance.now()-t0)/1000);
 q('#fimT').textContent=mis.t;q('#fimD').textContent=mis.end;q('#fimN').textContent=mis.tasks.length;q('#fimS').textContent=mmss(secs);
 /* regra única: 3 estrelas menos 1 por erro, mínimo 1. O tempo não tira estrela: vira recorde pessoal */
 const par=parSecs(mis),stars=Math.max(1,3-mist),prevBest=(loadP()[MK]||{}).best;lastRun={k:MK,t:mis.t,n:mis.tasks.length,secs,stars};
 {const a=loadP(),p=a[MK]||{};p.stars=Math.max(p.stars||0,stars);p.best=p.best?Math.min(p.best,secs):secs;a[MK]=p;saveP(a)}showStars.best=prevBest||0;showStars.secs=secs;showStars(stars,secs,par);
 const d=q('#fimDots');d.innerHTML=Array.from({length:22},(_,i)=>{const c=['#41b6e6','#a4d65e','#0077c8'][i%3],s=10+Math.random()*34,ring=i%4===0;return`<i style="left:${Math.random()*100}%;width:${s}px;height:${s}px;${ring?`border:3px solid ${c}`:`background:${c}`};opacity:${.35+Math.random()*.5};animation-duration:${7+Math.random()*9}s;animation-delay:-${Math.random()*10}s"></i>`}).join('');
 q('#fim').hidden=false;setTimeout(()=>q('#fimGo').focus({preventScroll:true}),700)}

/* ---------- entrada ---------- */
const cv=q('#cv');let look=null;
cv.addEventListener('pointerdown',e=>{if(!on||mode==='fim')return;look={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!look||e.pointerId!==look.id||mode!=='walk')return;if(e.pointerType==='mouse'&&!e.buttons){look=null;return}const k=TOUCH?.0065:.0048;P.yaw-=(e.clientX-look.x)*k;P.pitch=Math.max(-1.1,Math.min(.9,P.pitch-(e.clientY-look.y)*k));look.x=e.clientX;look.y=e.clientY;P.moved=1});
cv.addEventListener('pointerup',e=>{if(!look||e.pointerId!==look.id)return;const tap=Math.hypot(e.clientX-look.x0,e.clientY-look.y0)<8&&performance.now()-look.t<400;look=null;if(tap&&mode==='walk')tapAt(e)});
cv.addEventListener('pointercancel',()=>{look=null});cv.addEventListener('lostpointercapture',e=>{if(look&&e.pointerId===look.id)look=null});
function tapAt(e){const ts=targets();if(!ts.length||tk.act==='hold'||tk.act==='go')return;const r=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},C);
 const hit=ray.intersectObjects(ts.map(o=>o.o),true)[0];if(!hit)return;
 /* vale o alvo que foi tocado de fato */
 const ht=ts.find(o=>{let x=hit.object;while(x){if(x===o.o)return true;x=x.parent}return false});
 if(ht){const p=wp(ht.o);if(Math.hypot(p.x-P.x,p.z-P.z)<=ht.r){press(ht);return}}
 const n=near();if(n&&!ht)press();else toast('Chegue mais perto: siga a seta azul.','warn')}
const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{const tg=e.target.tagName;if(!on||mode==='fim'||tg==='INPUT')return;if(KM[e.code]&&!e.metaKey&&!e.ctrlKey&&!e.altKey){keys[KM[e.code]]=1;e.preventDefault();P.moved=1}
 if(e.code==='KeyE'||(e.code==='Space'||e.code==='Enter')&&tg!=='BUTTON'&&tg!=='A'){e.preventDefault();if(e.repeat)return;if(tk&&tk.act==='hold'&&!(doorNear()&&!near()))holding=1;else press()}
 if(e.code==='ShiftLeft')keys.run=1});
addEventListener('keyup',e=>{if(e.key==='Meta'||e.key==='OS'){releaseAll();return}if(KM[e.code])keys[KM[e.code]]=0;if(e.code==='KeyE'||e.code==='Space'||e.code==='Enter')holding=0;if(e.code==='ShiftLeft')keys.run=0});
/* trava de segurança: solta tudo (teclas, joystick, botão de ação e olhar) quando o jogador sai da janela,
   troca de aba, abre o menu de contexto ou muda a tela cheia; assim o personagem nunca fica andando sozinho */
function releaseAll(){Object.keys(keys).forEach(k=>keys[k]=0);holding=0;look=null;ffOn=0;jid=null;joy.x=joy.y=0;jk.style.transform=''}
addEventListener('blur',releaseAll);addEventListener('pagehide',releaseAll);addEventListener('contextmenu',releaseAll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});
['fullscreenchange','webkitfullscreenchange'].forEach(n=>document.addEventListener(n,releaseAll));
const ab=q('#act');ab.addEventListener('pointerdown',e=>{e.preventDefault();ab.setPointerCapture(e.pointerId);if(tk&&tk.act==='hold'&&!NOGL&&!(doorNear()&&!near()))holding=1;else press()});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>ab.addEventListener(n,()=>{holding=0}));ab.addEventListener('contextmenu',e=>e.preventDefault());
ab.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();if(e.repeat)return;if(tk&&tk.act==='hold'&&!(doorNear()&&!near()))holding=1;else press()}});ab.addEventListener('keyup',()=>{holding=0});
const jb=q('#joy'),jk=jb.querySelector('i');let jid=null;
const jm=e=>{const r=jb.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;jk.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`;P.moved=1};
jb.addEventListener('pointerdown',e=>{e.preventDefault();jid=e.pointerId;jb.setPointerCapture(jid);jm(e)});jb.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;if(e.pointerType==='mouse'&&!e.buttons){joyOff();return}jm(e)});
const joyOff=()=>{jid=null;joy.x=joy.y=0;jk.style.transform=''};
['pointerup','pointercancel','lostpointercapture'].forEach(n=>jb.addEventListener(n,e=>{if(jid===null||e.pointerId===jid)joyOff()}));
/* reforço: se o dedo/mouse for solto fora do joystick ou o navegador perder o evento, para do mesmo jeito */
['pointerup','pointercancel'].forEach(n=>addEventListener(n,e=>{if(e.pointerId===jid)joyOff()},true));
['touchend','touchcancel'].forEach(n=>document.addEventListener(n,e=>{if(!e.touches.length){if(jid!==null)joyOff();holding=0}},{capture:true,passive:true}));
q('#skip').onclick=()=>{skipNow=1};
/* microscópio: segurar a faixa direita da tela acelera a cena em 2x (no centro nada acontece) */
const ff=document.createElement('div');ff.id='ff';ff.className='ff';ff.hidden=true;ff.setAttribute('aria-hidden','true');
ff.innerHTML='<span class="ff-c"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6l8 6-8 6zM12 6l8 6-8 6z" fill="currentColor"/></svg><b>2x</b><small>Segure para acelerar</small></span>';q('#stage').appendChild(ff);
function ffUI(show){if(ff.hidden===!show)return;ff.hidden=!show;if(!show){ffOn=0;ff.classList.remove('on')}}
const ffSet=v=>{ffOn=v?1:0;ff.classList.toggle('on',!!v)};
ff.addEventListener('pointerdown',e=>{e.preventDefault();try{ff.setPointerCapture(e.pointerId)}catch(_){}ffSet(1)});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>ff.addEventListener(n,()=>ffSet(0)));ff.addEventListener('contextmenu',e=>e.preventDefault());q('#tpR').addEventListener('keydown',e=>e.stopPropagation());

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
/* vitrine da tela de missões: a própria cena do jogo (curral, tronco e lote Nelore) com a câmera passeando devagar,
   para o jogador ver o visual real antes de escolher; a mão e as setas não aparecem */
let menuOn=false;
const MCAM={p:new THREE.Vector3(4.9,1.8,-1.3),t:new THREE.Vector3(1.9,1.1,-5.7)};
window.menuScene={start(){if(NOGL||on)return false;if(world==='menu'&&cows.length){menuOn=true;if(hand)hand.visible=false;return true}try{mis=MIS.piv;G2.gone=new Set();G2.cow=null;G2.tubeFill=0;G2.embReady=0;G2.temp=0;heldKind=null;
  mode='off';markers=[];buildField();OBJ={};world='menu';if(hand)hand.visible=false;menuOn=true;return true}catch(e){menuOn=false;return false}},
 stop(){menuOn=false;if(world==='menu')world=null}};
function menuTick(t){if(world==='campo'||world==='menu'){if(cows.length)cowAnim(cowGeo(),t,false)}
 const a=Math.sin(t*.1)*.2,d=Math.sin(t*.07)*.6,ox=MCAM.p.x-MCAM.t.x,oz=MCAM.p.z-MCAM.t.z,c=Math.cos(a),s=Math.sin(a);
 camFov(Math.min(70,Math.max(40,2*Math.atan(Math.tan(32*Math.PI/180)/C.aspect)*180/Math.PI)));
 C.position.set(MCAM.t.x+(ox*c-oz*s)*(1+d*.05),MCAM.p.y+Math.sin(t*.13)*.12,MCAM.t.z+(ox*s+oz*c)*(1+d*.05));C.lookAt(MCAM.t);C.updateMatrixWorld()}
function tick(t){if(!on){SFX.frame(0,{on:false});if(menuOn)menuTick(t);return}const dt=Math.min(.1,Math.max(0,t-lastT));lastT=t; /* v14: limite maior para o passo não ficar lento quando o aparelho cai de quadros */FX.step(dt);
 if(mode!=='walk')SFX.frame(dt,{on:true,world,mv:0,hold:0});
 tw=tw.filter(o=>{o.t+=dt;const k=Math.min(1,o.t/o.dur);o.fn(k);if(k>=1){o.end&&o.end();return false}return true});
 if(mode==='micro'){ffUI(!microEnd);if(!microEnd){const nw=performance.now();microEl+=Math.min(250,nw-microLast)*(ffOn?2:1);microLast=nw;st.p=skipNow?1:Math.min(1,microEl/tk.dur);if(st.p>=1){microEnd=1;q('#skip').hidden=true;const mt=tk;setTimeout(()=>{if(mode==='micro'&&tk===mt)leaveMicro()},1300)}}return}
 if(world==='campo'||world==='lab'){if(cows.length)cowAnim(cowGeo(),t,false)}
 if(mode==='walk'||mode==='fim'){const calOpen=q('#stage').classList.contains('cal');
  let f=calOpen?0:(keys.f?1:0)-(keys.b?1:0)-joy.y,s=calOpen?0:(keys.r?1:0)-(keys.l?1:0)+joy.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}
  if(mode==='fim'){f=s=0}const sp=(keys.run?4.6:3.1)*dt,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
  P.x+=(-sy*f+cy*s)*sp;P.z+=(-cy*f-sy*s)*sp;const mv=Math.hypot(f,s);P.bob+=mv*dt*9;collide();
  if(mode==='walk')SFX.frame(dt,{on:true,world,mv,run:keys.run,hold:tk&&tk.act==='hold'&&holding&&!busy&&near()?Math.max(.01,st.p):0});
  camFov(walkFov());C.position.set(P.x,1.62+Math.sin(P.bob)*.025*Math.min(1,mv),P.z);C.rotation.set(P.pitch,P.yaw,0,'YXZ');C.updateMatrixWorld();
  if(tk&&tk.act==='hold'&&mode==='walk'&&!busy){const n=near();if(holding&&n){st.p=Math.min(1,st.p+dt/2.6);if(st.p>=1)done()}}
  if(tk&&tk.act==='go'&&mode==='walk'&&!busy&&near())done();
  if(tk&&tk.act==='hold'&&mon&&(tk.mode==='opu'||tk.mode==='us')&&(holding||st.p>0)&&st.p<1.01)drawUS(mon,tk.mode,st.p,t);
  if(tk&&tk.mode==='opu'&&cart){G2.tubeFill=Math.max(G2.tubeFill,st.p);const tb=OBJ['item:tubo'];if(tb&&tb.o.userData.liq)tb.o.userData.liq.scale.y=Math.max(.05,G2.tubeFill)}
  /* mão: balanço ao andar, gesto ao pegar e alcance durante o procedimento */
  const r=hand.userData.rest,hh=.44*Math.tan(C.fov*Math.PI/360);const nar=C.aspect<.85;r.set(nar?hh*C.aspect*.95:Math.min(.2,hh*C.aspect*.62),-hh*(nar?.8:.72)-(TOUCH?hh*.06:0),-.48);reach=lerp(reach,tk&&tk.act==='hold'&&holding&&near()?1:0,Math.min(1,dt*5));dip=Math.max(0,dip-dt*3.5);const u=hand.userData;u.curl=lerp(u.curl,heldKind?1:0,Math.min(1,dt*7));poseHand(u.curl);
  let tx=r.x+Math.sin(P.bob*.5)*.012*mv,ty=r.y+Math.abs(Math.cos(P.bob*.5))*.01*mv-Math.sin(dip*Math.PI)*.06,tz=r.z-Math.sin(dip*Math.PI)*.08;
  if(reach>.01&&OBJ.rear){const lp=C.worldToLocal(wp(OBJ.rear.o));lp.clampLength(0,.85);tx=lerp(tx,lp.x*.55+.05,reach);ty=lerp(ty,lp.y*.55-.06,reach);tz=lerp(tz,Math.max(-.85,lp.z*.7),reach)}
  hand.position.set(tx,ty,tz);hand.scale.setScalar((C.aspect<.85?.5:.66)*(TOUCH?1.06:1));
  markers.forEach((m,i)=>{const p=wp(m.o.o);m.a.position.set(p.x,p.y+m.o.h+.18+Math.sin(t*3+i)*.08,p.z);m.a.rotation.y=t*1.5;m.r.position.set(p.x,.04,p.z);const k=.85+.15*Math.sin(t*4+i);m.r.scale.set(k,k,k)});
  actUI();edgeArrow();
  if(P.moved&&!q('#ctrl').classList.contains('off')){P.moved=0;clearTimeout(tick.h);tick.h=setTimeout(()=>q('#ctrl').classList.add('off'),4500)}}}

/* ---------- iniciar e sair ---------- */
/* pré-aquecimento: enquanto a abertura está na tela, monta o curral da vitrine, compila os shaders e envia as texturas à placa de vídeo,
   em etapas curtas. Assim "Vamos começar" abre a tela de missões quase na hora, sem a pausa do primeiro quadro */
(function prewarm(){if(NOGL)return;const idle=fn=>(window.requestIdleCallback?requestIdleCallback(fn,{timeout:700}):setTimeout(fn,60));
 const go=()=>{if(on||world)return;idle(()=>{if(on||world)return;try{if(!menuScene.start())return;menuOn=false;
   C.position.copy(MCAM.p);C.lookAt(MCAM.t);C.updateMatrixWorld();
   idle(()=>{if(world!=='menu')return;try{R.compile(S,C)}catch(e){}
    idle(()=>{if(world!=='menu')return;try{const cv=R.domElement;if(!cv.clientWidth){R.setSize(320,200,false);C.aspect=1.6;C.updateProjectionMatrix();R.render(S,C)}}catch(e){}})})}catch(e){}})};
 if(document.readyState==='complete')setTimeout(go,700);else addEventListener('load',()=>setTimeout(go,700))})();
window.GAME={tick,input:()=>({keys:{...keys},joy:{...joy},holding,look:!!look})};
try{renderProgress()}catch(e){}
window.startGame=function(k){mis=MIS[k];if(!mis)return;menuOn=false;camFov(FOV0);if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();on=true;mode='walk';t0=performance.now();lastT=0;tw=[];G2.gone=new Set();G2.cow=null;G2.tubeFill=0;G2.embReady=0;G2.temp=0;world=null;
 MK=k;runId++;mist=0;releaseAll();if(!hand)hand=makeHand();hand.visible=true;holdItem(null);reach=0;st.p=0;
 const sv=loadP()[k];let start=0;if(sv&&sv.ti>0&&sv.st&&sv.ti<mis.tasks.length){start=sv.ti;const s=sv.st;G2.gone=new Set(s.gone||[]);G2.cow=s.cow||null;G2.tubeFill=s.tubeFill||0;G2.embReady=s.embReady||0;G2.temp=s.temp||0;holdItem(s.held||null)}
 spawn(mis.tasks[start].w);
 ['#act','#edge'].forEach(s=>q(s).hidden=true);q('#joy').hidden=!TOUCH||NOGL;q('#fim').hidden=true;q('#tp').hidden=true;closeCal();q('#skip').hidden=true;q('#stage').classList.remove('micro');
 const c=q('#ctrl');c.textContent=NOGL?'Modo simplificado: toque em Concluir para avançar':TOUCH?'Use o controle para andar · arraste a tela para olhar':'WASD ou setas para andar · arraste para olhar · E para interagir';c.classList.remove('off');
 q('#nogl').hidden=!NOGL;autoFs=false;fsUI();setTimeout(fsUI,600);goTask(start);if(start)setTimeout(()=>toast('Continuando de onde você parou','info'),1000)};
window.stopGame=function(){runId++;closeCal();ffUI(false);camFov(FOV0);on=false;mode='off';releaseAll();q('#fs').hidden=true;q('#fsTip').hidden=true;Object.keys(keys).forEach(k=>keys[k]=0);markers=[];q('#fim').hidden=true;q('#tp').hidden=true;q('#skip').hidden=true;q('#stage').classList.remove('micro');q('#say').className='say hide'};
q('#fimBack').onclick=()=>q('#back').click();
{const c=q('#fimCert');if(c)c.onclick=certificate;const n=q('#fimName');if(n)n.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')certificate()})}
/* botão de som no topo, ao lado da tela cheia */
{const top=q('#sim .top2'),b=document.createElement('button');b.id='snd';b.className='fsb snd';b.type='button';
 const ui=()=>{const m=SFX.muted;b.setAttribute('aria-label',m?'Ligar o som':'Desligar o som');b.setAttribute('aria-pressed',String(!m));
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke-width="1.6"/>'+(m?'<path d="M16 9.5l5 5M21 9.5l-5 5"/>':'<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>')+'</svg>'};
 ui();b.onclick=()=>{SFX.setMuted(!SFX.muted);ui();if(!SFX.muted)SFX.tick()};const fs=q('#fs');if(top&&fs)fs.after(b);else if(top)top.appendChild(b)}
q('#fimGo').href=SITE;
})();
