// Adapted from xikhar/papercraft, MIT, pinned commit 30e9aaf. See LICENSE-PAPERCRAFT.txt.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import {gaitJoints,clipJoints,speechJoints,soleY} from './rig.mjs';
import {makeCard} from 'papercraft/lib/paperkit-3d.js';
const D=P2.draw2;
export const createGardener = (H, costume = {}) => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); body.name='torso-rig';g.add(body);
  const PROFILE = -Math.PI / 2;                                       // a profile card: its +x points forward (+z)
  const T = 0.05, GAP = 0.03, SIDE = 0.01;                            // card thickness; air between layers; beside each other
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;   // named: clips() reports by name
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  // a profile card's z so its front edge (its outline's +x, which faces forward) stays a gap behind a front card at z0
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {   // keep lo <= y (k 0: x) <= hi
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const appearance=costume.appearance??null;
  const jacket = costume.jacket || '#2f6f8a', jacketSide = P2.shade(jacket,-0.12), collar = '#efe2c4', hat = costume.hat || '#d9a33a', trousers = costume.trousers || '#3c5a3a', skin = appearance?.skin??'#edc49e', hair = appearance?.hairColor??(costume.model==='elder'?'#beb9ae':'#392b23');
  const model=costume.model||'gardener',rigged=costume.rigged===true;
  const knees=[],ankles=[],elbows=[],wrists=[];
  let jointPose=gaitJoints(0,0);
  // Overlapping printed segments keep a paper joint connected throughout flexion.
  const segment=(color,w,h,name)=>P2.drawnPiece((gg,ink)=>{gg.fillStyle=ink(color);D.rect(gg,-w/2,0,w,h,Math.min(w*.35,.08));gg.fillStyle=ink(P2.shade(color,-.15),'print');D.rect(gg,-w*.38,.04,w*.76,.035,.015)},{w:w+.04,h:h+.02,name});
  const pair=(parent,color,w,h,y,seed,name)=>{const a=segment(color,w,h,name),b=segment(P2.shade(color,-.08),w*.83,h,name+' profile');card(a,seed,{y,parent,name});card(b,seed+100,{y,z:behind(b,0),ry:PROFILE,parent,name:name+' profile'});};
  const pivot=(parent,name,y)=>{const n=new H.THREE.Group();n.name=name;n.position.y=y;parent.add(n);return n};
  // the layers, front to back: hat (z 0.16), face (0.08), jacket and arms (0), legs (-0.16); the profiles behind them
  const Z = { hat: 0.16, face: 0.08, jacket: 0, legs: -0.16 };
  // the torso: the jacket front (collar, buttons, a pocket) with its side (a seam, a side pocket) behind it; a plain back
  const jacketFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacket); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.22);
    gg.fillStyle = ink(collar); D.poly(gg, [[-0.26, 1.28], [0.26, 1.28], [0.1, 1.08], [-0.1, 1.08]]);
    gg.fillStyle = ink(P2.shade(jacket,-.22), 'print'); D.rect(gg, -0.3, 0.18, 0.2, 0.2, 0.04); D.rect(gg, -0.38, 0.62, 0.76, 0.04);
    if(model==='worker'){gg.fillStyle=ink('#f2d46e','print');D.rect(gg,-.37,.65,.74,.10);D.rect(gg,-.37,.40,.74,.10);}
    if(model==='student'){gg.fillStyle=ink('#a45143','print');D.poly(gg,[[-.09,1.14],[.09,1.14],[.04,.86],[0,.82],[-.04,.86]]);}
    if(appearance?.clothes==='stripe'){gg.fillStyle=ink(P2.shade(jacket,-.18),'print');for(let y=.1;y<1;y+=.19)D.rect(gg,-.32,y,.64,.055);}
    if(appearance?.clothes==='vest'){gg.fillStyle=ink(P2.shade(jacket,-.25));D.poly(gg,[[-.36,.06],[-.06,.06],[-.10,1.04],[-.28,1.18],[-.36,.9]]);D.poly(gg,[[.36,.06],[.06,.06],[.10,1.04],[.28,1.18],[.36,.9]]);}
    gg.fillStyle = ink('#e8c25a', 'print'); D.ell(gg, 0.04, 0.95, 0.035, 0.035); D.ell(gg, 0.04, 0.75, 0.035, 0.035); D.ell(gg, 0.04, 0.45, 0.035, 0.035);
  }, { w: 0.85, h: 1.3, name: 'jacket' });
  const jacketY = 0.78, jx = ext(jacketFront), jacketTop = jacketY + jx.y1;
  card(jacketFront, 301, { y: jacketY, z: Z.jacket, back: plain(P2.shade(jacket, -0.06)), name: 'jacket' });
  const jacketSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacketSide); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18);
    gg.fillStyle = ink('#1f5064', 'print'); D.rect(gg, -0.02, 0.05, 0.04, 1.1); D.rect(gg, 0.06, 0.2, 0.14, 0.16, 0.03);
  }, { w: 0.55, h: 1.3, name: 'jacket side' });
  const TORSO = 0.32;                                                 // the torso's depth: its side card trimmed to it
  const jacketSideZ = behind(jacketSidePiece, Z.jacket), jacketBack = Z.jacket - T / 2 - GAP - TORSO;
  card(jacketSidePiece, 302, { y: 0.8, z: jacketSideZ, ry: PROFILE, name: 'jacket side', cut: band(jacketSidePiece[0], jacketBack - jacketSideZ, 9, 0) });
  // legs: a frontal + a profile card per leg, from hip pivots set apart (the legs never overlap each other, nor the
  // jacket's side card) and a layer behind the jacket, deeper than the jacket's hem moves through when they swing
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink('#4a2a18'); D.rect(gg, -0.12, 0, 0.24, 0.22, 0.07); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink('#4a2a18'); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;                       // the inner edge clears the jacket's side card
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    if(rigged){
      hip.name='hip-'+i;
      const knee=pivot(hip,'knee-'+i,-.45),ankle=pivot(knee,'ankle-'+i,-.39);
      knees.push(knee);ankles.push(ankle);
      pair(hip,trousers,.23,.51,-.49,510+i,'thigh-'+i);
      pair(knee,trousers,.21,.45,-.43,520+i,'shin-'+i);
      const shoe=P2.drawnPiece((gg,ink)=>{gg.fillStyle=ink('#4a2a18');D.rect(gg,-.135,0,.27,.19,.07)},{w:.3,h:.21,name:'shoe'});
      const shoeSide=P2.drawnPiece((gg,ink)=>{gg.fillStyle=ink('#4a2a18');D.rect(gg,-.12,0,.32,.19,.07)},{w:.36,h:.21,name:'shoe profile'});
      card(shoe,530+i,{y:-.13,parent:ankle,name:'shoe-'+i});card(shoeSide,540+i,{y:-.13,z:behind(shoeSide,0),ry:PROFILE,parent:ankle,name:'shoe profile-'+i});
    }else{
      const side=legSide(i);
      card(legFront(i),310+i,{y:-.97,parent:hip,name:'leg '+i});
      card(side,320+i,{y:-.97,z:behind(side,0),ry:PROFILE,parent:hip,name:'leg '+i+' side'});
    }
    return hip;
  });
  // the head: a face in front of the jacket (hair printed on its back), its profile behind it, trimmed to the band
  // between the collar and the hat's brim so it shares the centre plane with neither the jacket's side nor the hat's
  const animated=costume.animatedFace===true;
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); if(appearance?.face==='square')D.rect(gg,-.32,.04,.64,.68,.19);else D.ell(gg,0,.38,appearance?.face==='oval'?.31:.36,.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.3, 0.5, 0.6, 0.12, 0.06);
    if(appearance?.hair==='swept')D.poly(gg,[[-.3,.62],[.32,.63],[.23,.41],[-.02,.52]]);
    if(['bob','long'].includes(appearance?.hair)){D.rect(gg,-.34,.12,.12,.49,.05);D.rect(gg,.22,.12,.12,.49,.05);}
    if(!animated){gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.35, 0.04, 0.05); D.ell(gg, 0.12, 0.35, 0.04, 0.05);}
    if(model==='elder'){gg.fillStyle=ink('#9b755c','print');for(const x of [-.23,.17])D.rect(gg,x,.43,.065,.012);D.rect(gg,-.04,.47,.08,.012);}
    gg.fillStyle = ink('#c9845a', 'print'); for (const fx of [-0.2, -0.16, 0.16, 0.2]) D.ell(gg, fx, 0.25, 0.015, 0.015);
    if(!animated){gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.03, 0.015);}
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 304, { y: 1.88, z: Z.face, back: plain(hair), name: 'face' });
  const hatY = 2.42, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    gg.fillStyle = ink('#e0b896', 'print'); D.ell(gg, 0.02, 0.36, 0.06, 0.08);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.22, 0.35, 0.03, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face), headBack = headSideZ + ext(headSide).x0;   // the back of the head (hair)
  card(headSide, 305, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side',
    cut: band(headSide[0], jacketTop + GAP - headY, hatY - GAP - headY) });
  // the knitted bobble hat: a frontal crown in front of the face, a profile crown behind it, a pompom on both
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    if(appearance){gg.fillStyle=ink(hair);D.ell(gg,0,.16,.34,.23);if(appearance.hair==='bun')D.ell(gg,.05,.39,.15,.15);if(appearance.hair==='swept')D.poly(gg,[[-.32,.19],[.32,.22],[.25,0],[-.06,.13]]);if(['bob','long'].includes(appearance.hair)){const h=appearance.hair==='long'?.42:.23;D.rect(gg,-.35,-h,.13,h+.24,.055);D.rect(gg,.22,-h,.13,h+.24,.055)}return;}
    if(model==='farmer'){gg.fillStyle=ink(c);D.poly(gg,[[-.63,.02],[0,.45],[.63,.02]]);gg.fillStyle=ink(P2.shade(c,-.25),'print');for(let j=1;j<=4;j++){const y=j*.07;D.rect(gg,-.60*(1-y/.45),y,1.20*(1-y/.45),.018)}return;}
    if(model==='worker'){gg.fillStyle=ink(c);D.rect(gg,-.37,.06,.74,.36,.18);D.rect(gg,-.46,0,.92,.10,.04);gg.fillStyle=ink(P2.shade(c,-.19),'print');D.rect(gg,-.05,.12,.10,.28,.02);return;}
    if(model==='student'||model==='elder'){gg.fillStyle=ink(hair);D.ell(gg,0,.17,.34,.23);gg.fillStyle=ink(P2.shade(hair,.16),'print');D.ell(gg,-.14,.22,.14,.055);return;}
    gg.fillStyle = ink(c); D.rect(gg, -0.34, 0, 0.68, 0.36, 0.16);
    gg.fillStyle = ink(P2.shade(c, -0.22)); D.rect(gg, -0.35, 0, 0.7, 0.1, 0.04);
    gg.fillStyle = ink('#c8452d', 'print'); D.rect(gg, -0.34, 0.18, 0.68, 0.05);
    gg.fillStyle = ink('#f3e6c8'); D.ell(gg, 0, 0.42, 0.13, 0.12);
  }, { w: model==='farmer'?1.35:model==='worker'?1:.80, h: appearance?1.1:0.6, name: 'hat' });
  card(hatPiece(hat), 306, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(P2.shade(hat, -0.06));
  card(hatSide, 307, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });
  // arms: a frontal + a profile card each, from shoulder pivots just outside the jacket (a swinging arm never sweeps
  // through the body); the right hand carries the watering can, hung just below the hand
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09); gg.fillStyle = ink(collar); D.rect(gg, -0.1, 0.12, 0.2, 0.09, 0.04); gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(jacket, 'arm')).x1 + SIDE;     // right against the jacket's edge, never over it
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.jacket); body.add(sh);
    if(rigged){
      sh.name='shoulder-'+i;
      const elbow=pivot(sh,'elbow-'+i,-.36),wrist=pivot(elbow,'wrist-'+i,-.30);
      elbows.push(elbow);wrists.push(wrist);
      pair(sh,jacket,.22,.42,-.40,550+i,'upper-arm-'+i);
      pair(elbow,jacket,.20,.36,-.34,560+i,'forearm-'+i);
      const hand=P2.drawnPiece((gg,ink)=>{gg.fillStyle=ink(collar);D.rect(gg,-.1,.12,.20,.08,.03);gg.fillStyle=ink(skin);D.ell(gg,0,.07,.09,.08)},{w:.23,h:.22,name:'hand'});
      card(hand,570+i,{y:-.14,parent:wrist,name:'hand-'+i});
      const grip=pivot(wrist,'grip-'+i,-.13);grip.position.z=.07;
    }else{
      const side=armArt(jacketSide,'arm '+i+' side');
      card(armArt(jacket,'arm '+i),330+i,{y:-.8,parent:sh,name:'arm '+i});
      card(side,340+i,{y:-.8,z:behind(side,0),ry:PROFILE,parent:sh,name:'arm '+i+' side'});
    }
    return sh;
  });
  const can = P2.drawnPiece((gg, ink) => {                           // the can, in profile: spout forward, a handle on top
    gg.fillStyle = ink('#9fb0b0'); D.rect(gg, -0.2, 0, 0.4, 0.36, 0.05); D.poly(gg, [[0.16, 0.12], [0.24, 0.16], [0.48, 0.44], [0.44, 0.48]]);
    gg.fillStyle = ink('#7c8c8c'); D.rect(gg, -0.12, 0.34, 0.24, 0.12, 0.04);
    gg.fillStyle = ink('#5f6d6d', 'print'); D.rect(gg, -0.2, 0.1, 0.4, 0.03); D.rect(gg, -0.2, 0.24, 0.4, 0.03);
  }, { w: 1.05, h: 0.55, name: 'watering can' });
  if(model==='gardener')card(can, 350, { y: (rigged?-.14:-.8) - GAP - ext(can).y1, ry: PROFILE, parent: rigged?wrists[1]:arms[1], name: 'watering can' });
  // the basket on the back: its side card right behind the torso's (a plane aside where it passes the head's profile),
  // its card behind both (seen from behind: the weave on its back); greens poke up at the shoulders
  const basket = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#3f7a3a'); for (const [x, a] of [[-0.18, -0.3], [-0.02, 0.1], [0.14, 0.4]]) D.poly(gg, [[x - 0.05, 0.8], [x + 0.05, 0.8], [x + Math.sin(a) * 0.3 + 0.03, 1.32], [x + Math.sin(a) * 0.3 - 0.03, 1.32]]);
    gg.fillStyle = ink(side ? '#a67c40' : '#b58a4a'); D.rect(gg, side ? -0.22 : -0.32, 0, side ? 0.44 : 0.64, 0.86, 0.1);
    gg.fillStyle = ink('#8a6230', 'print'); for (let k = 0; k < 4; k++) D.rect(gg, side ? -0.22 : -0.32, 0.12 + k * 0.18, side ? 0.44 : 0.64, 0.05);
  }, { w: 0.75, h: 1.4, name: 'basket' });
  const basketSide = basket(true), bs = ext(basketSide), basketY = 0.96, DEPTH = 0.25;   // its depth: the side card trimmed
  const basketSideZ = jacketBack - GAP - bs.x1, basketZ = basketSideZ + bs.x1 - DEPTH - GAP - T / 2;
  if(model==='gardener')card(basketSide, 361, { x: T + SIDE, y: basketY, z: basketSideZ, ry: PROFILE, name: 'basket side', cut: band(basketSide[0], bs.x1 - DEPTH, 9, 0) });
  if(model==='gardener')card(basket(false), 360, { y: basketY, z: Math.min(basketZ, headBack - T / 2 - GAP), name: 'basket' });
  if(model==='student'){
    const bag=P2.drawnPiece((gg,ink)=>{gg.fillStyle=ink('#45667d');D.rect(gg,-.29,0,.58,.8,.10);gg.fillStyle=ink('#76909c','print');D.rect(gg,-.22,.12,.44,.28,.05);D.rect(gg,-.20,.64,.40,.05);},{w:.64,h:.85,name:'school bag'});
    card(bag,370,{y:1.03,z:jacketBack-GAP-T/2,name:'school bag'});
  }
  if(appearance?appearance.accessory!=='none':model==='elder'){
    // Transparent ink on the face, not an extra thick card: draw two narrow ring meshes.
    const rim=new H.THREE.MeshBasicMaterial({color:'#51483c'});for(const x of [-.12,.12]){const m=new H.THREE.Mesh(new H.THREE.RingGeometry(.067,.080,appearance?.accessory==='square'?4:24),rim);m.position.set(x,2.23,Z.face+T/2+.004);m.name='face-detail';body.add(m)}
    const bridge=new H.THREE.Mesh(new H.THREE.PlaneGeometry(.075,.015),rim);bridge.position.set(0,2.23,Z.face+T/2+.004);bridge.name='face-detail';body.add(bridge);
  }
  g.userData.model=model;
  // the stride (motion.md section 8): the phase runs with the distance walked; in the stance a leg's angle is LINEAR in
  // distance, so the planted foot stays put; the swing eases forward; arms swing opposite the legs (the loaded arm
  // less); the body bobs twice per stride. Rotation only, never a scale.
  const legLen = 0.97 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  function applyJoints(p){
    jointPose=p;
    if(!rigged)return;
    p.forEach((a,i)=>{knees[i].rotation.set(a.knee,0,0);ankles[i].rotation.set(a.ankle,0,0);elbows[i].rotation.set(a.elbow,0,0);wrists[i].rotation.set(0,0,(i===0?-1:1)*a.wrist);wrists[i].getObjectByName('grip-'+i).position.z=.07});
  }
  if(rigged)g.userData.rigState=()=>({joints:[0,1].map(i=>({knee:knees[i].rotation.x,ankle:ankles[i].rotation.x,elbow:elbows[i].rotation.x,wrist:wrists[i].rotation.z,hip:legs[i].rotation.x,shoulder:arms[i].rotation.x,grip:wrists[i].children.some(n=>n.name==='grip-'+i)})),bodyY:body.position.y});
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    body.rotation.set(0,0,0);body.position.z=0;
    for(const a of arms){a.rotation.z=0;if(rigged)a.rotation.y=0;}
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;              // + forward = the foot toward +z
    arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7 * 0.3;   // opposite the leg on its side; the can arm swings less
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
    if(rigged){applyJoints(gaitJoints(walked,gait));if(gait>.001){const low=Math.min(...legs.map((l,i)=>soleY(l.rotation.x,knees[i].rotation.x,ankles[i].rotation.x)));body.position.y= -.02-low+Math.abs(Math.sin(ph))*.012*gait;}}
  };
  // Flat ink shapes on the same front face, not a detached floating mouth.
  if(animated){
    const disk=new H.THREE.CircleGeometry(1,24);
    const eyeInk=new H.THREE.MeshBasicMaterial({color:'#2a1608'});
    const mouthInk=new H.THREE.MeshBasicMaterial({color:'#8a3a22'});
    const mark=(x,y,mat,w,h)=>{const m=new H.THREE.Mesh(disk,mat);m.position.set(x,1.88+y,Z.face+T/2+.002);m.scale.set(w,h,1);m.name='face-detail';body.add(m);return m};
    const eyes=[mark(-.12,.35,eyeInk,.04,.05),mark(.12,.35,eyeInk,.04,.05)];
    const mouth=mark(0,.185,mouthInk,.07,.015);
    // Optional acting layers share the same head pivot as the original face.
    const acting=costume.acting===true;
    let whites=[],brows=[],smileDots=[];
    if(acting){
      const white=new H.THREE.MeshBasicMaterial({color:'#f8ead6'});
      whites=[mark(-.12,.35,white,.067,.065),mark(.12,.35,white,.067,.065)];
      whites.forEach(m=>m.position.z-=.001);
      eyes.forEach(m=>m.position.z+=.003);
      brows=[mark(-.12,.455,eyeInk,.062,.010),mark(.12,.455,eyeInk,.062,.010)];
      smileDots=Array.from({length:11},(_,i)=>mark(-.092+i*.0184,.185,mouthInk,.012,.010));
      smileDots.forEach(m=>m.position.z+=.003);
    }
    let faceOrigin=null;
    if(acting)g.userData.actFace=(e,speech,blink)=>{
      if(!faceOrigin)faceOrigin={eyeY:eyes[0].position.y,browY:brows[0].position.y,mouthY:mouth.position.y};
      const open=Math.max(0,Math.min(1,speech.mouth)),openness=Math.max(.10,1-.89*blink)*e.eye;
      const jaw=Math.max(open,e.jaw*.85),speaking=Math.min(1,open*2.8);
      for(let i=0;i<2;i++){
        const x=i===0?-.12:.12;
        const eyeSize=appearance?.eyes??1;whites[i].scale.set(.067*eyeSize,.065*openness*eyeSize,1);eyes[i].scale.set(.038*eyeSize,.048*openness*eyeSize,1);eyes[i].position.x=x+e.gaze*.020;
        brows[i].position.y=faceOrigin.browY+e.brow;brows[i].rotation.z=(i===0?-1:1)*e.browTilt;
      }
      mouth.scale.set(.060+.018*open-.012*e.jaw,.012+.055*jaw,1);
      mouth.visible=jaw>.075||Math.abs(e.smile)<.15;
      for(let i=0;i<smileDots.length;i++){
        const x=(i-5)/5,m=smileDots[i];m.position.y=faceOrigin.mouthY+e.smile*.037*x*x-.011*speaking;
        m.scale.set(.012,.009*(1-.6*speaking),1);m.visible=Math.abs(e.smile)>.08&&speaking<.65;
      }
      return {eyeHeight:eyes[0].scale.y,browHeight:brows[0].position.y-faceOrigin.browY,browTilt:brows[1].rotation.z,smile:e.smile,gaze:e.gaze,jaw,mouthHeight:mouth.scale.y,smileVisible:smileDots[5].visible};
    };
    g.userData.animateFace=(speech,blink)=>{
      const open=Math.max(0,Math.min(1,speech.mouth));
      mouth.scale.set(.07+.018*open,.015+.05*open,1);
      for(const eye of eyes){eye.scale.x=.04*(appearance?.eyes??1);eye.scale.y=.05*(1-.89*blink)*(appearance?.eyes??1);}
      // Outward rotation keeps the free arm away from the jacket.
      const w=speech.weight,t=speech.elapsed;
      arms[0].rotation.z=speech.gesture==='wave'?-(.3+.18*Math.sin(t*9))*w:speech.gesture==='talk'?-(.13+.15*open)*w:speech.gesture==='calm'?-.06*w:0;
      if(speech.gesture==='wave')arms[0].rotation.x-=.35*w;
      if(rigged)applyJoints(speechJoints(jointPose,speech));
      return {mouth:open,mouthHeight:mouth.scale.y,eyeHeight:eyes[0].scale.y,armAngle:arms[0].rotation.z};
    };
  }
  // Explicit action clips override only the body. Facial animation is kept.
  g.userData.actionPose=(a)=>{
    const w=a.weight,u=a.u,t=a.elapsed??0;
    if(a.type==='wave'){arms[0].rotation.z=-(1.35+.22*Math.sin(t*9))*w;arms[0].rotation.x=-.35*w;}
    if(a.type==='bow'){body.rotation.x=.55*Math.sin(Math.PI*u);arms[0].rotation.x=-.20*w;arms[1].rotation.x=-.20*w;}
    if(a.type==='jump'){const lift=4*u*(1-u);body.position.y=.80*lift;legs[0].rotation.x=-.38*lift;legs[1].rotation.x=.38*lift;arms[0].rotation.z=-.75*lift;arms[1].rotation.z=.75*lift;}
    if(a.type==='sit'){body.position.y=-.73*w;legs[0].rotation.x=-1.35*w;legs[1].rotation.x=-1.35*w;arms[0].rotation.x=-.40*w;arms[1].rotation.x=-.40*w;}
    if(a.type==='work'){body.rotation.x=.20*w;arms[0].rotation.x=-(.5+.34*Math.sin(t*6))*w;arms[1].rotation.x=-(.5+.34*Math.sin(t*6+Math.PI))*w;}
    if(a.type==='run'){body.rotation.x=.14*w;body.position.y+=.055*Math.abs(Math.sin(a.walked*4))*w;}
    if(rigged){applyJoints(clipJoints(a,jointPose));if(a.type==='sit')body.position.y=-.43*w;}
    return {bodyY:body.position.y,bodyPitch:body.rotation.x,leftArmZ:arms[0].rotation.z,leftArmX:arms[0].rotation.x,rightArmX:arms[1].rotation.x,leftLegX:legs[0].rotation.x};
  };
  if(rigged){
    const T=H.THREE,down=new T.Vector3(0,-1,0),V=()=>new T.Vector3();
    g.userData.grip=(side)=>{const i=side==='left'?0:1;return wrists[i].getObjectByName('grip-'+i)};
    // Two-link geometric solve in torso coordinates, with outward elbow pole.
    g.userData.reach=(side,target,weight)=>{
      const i=side==='left'?0:1,sh=arms[i],el=elbows[i],wr=wrists[i],gr=g.userData.grip(side);
      body.updateWorldMatrix(true,false);
      const start=sh.position.clone(),delta=body.worldToLocal(target.clone()).sub(start);
      const L=.36,M=.43,d=Math.max(.075,Math.min(L+M-.0001,delta.length())),dir=delta.lengthSq()>1e-8?delta.normalize():down.clone();
      const pole=new T.Vector3(i===0?-.45:.45,-1,.15);pole.addScaledVector(dir,-pole.dot(dir));
      if(pole.lengthSq()<1e-6)pole.set(0,0,1).addScaledVector(dir,-dir.z);
      pole.normalize();
      const along=(L*L+d*d-M*M)/(2*d),bend=Math.sqrt(Math.max(0,L*L-along*along));
      const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,bend);
      const lower=dir.clone().multiplyScalar(d).sub(upper);
      const qs=new T.Quaternion().setFromUnitVectors(down,upper.normalize());
      const qe=new T.Quaternion().setFromUnitVectors(down,lower.normalize().applyQuaternion(qs.clone().invert()));
      sh.quaternion.slerp(qs,weight);el.quaternion.slerp(qe,weight);wr.quaternion.slerp(new T.Quaternion(),weight);
      gr.position.z=.07*(1-weight);g.updateWorldMatrix(true,true);
      return gr.getWorldPosition(V()).distanceTo(target);
    };
    g.userData.seat=(height,weight)=>{
      body.position.y+=(height-.95-body.position.y)*weight;
      body.rotation.x*=1-weight;body.rotation.z*=1-weight;
      for(let i=0;i<2;i++){
        legs[i].rotation.x+=( -Math.PI/2-legs[i].rotation.x)*weight;
        knees[i].rotation.x+=(Math.PI/2-knees[i].rotation.x)*weight;
        ankles[i].rotation.x*=1-weight;
        arms[i].rotation.x+=(-.35-arms[i].rotation.x)*weight;
        elbows[i].rotation.x+=(-.5-elbows[i].rotation.x)*weight;
      }
    };
  }
  if(costume.natural||appearance||costume.visualStyle==='cinematic'){
    const head=new H.THREE.Group();head.name='head-rig';head.position.set(0,2.22,0);body.add(head);
    for(const n of [...body.children])if(['face','head side','hat','hat side','face-detail'].includes(n.name)){
      n.position.y-=2.22;head.add(n);
    }
    if(appearance){head.scale.setScalar(appearance.headSize);}
    g.userData.expressive=(e)=>{
      head.rotation.set(e.headPitch,e.headYaw,e.headRoll);
      body.position.y+=e.breath;body.rotation.z=e.lean;
      return {headPitch:head.rotation.x,headYaw:head.rotation.y,headRoll:head.rotation.z,bodyY:body.position.y,headParts:head.children.length};
    };
    if(costume.acting)g.userData.actBody=(e,action)=>{
      head.rotation.x+=e.head;head.rotation.z+=e.roll;
      // Body acting is additive only during idle; contact and locomotion take precedence.
      if(!action||action.type==='idle'){body.rotation.x+=e.lean;arms[0].rotation.z-=e.shoulder;arms[1].rotation.z+=e.shoulder;}
      return {headPitch:head.rotation.x,headRoll:head.rotation.z,bodyPitch:body.rotation.x,leftShoulder:arms[0].rotation.z};
    };
  }
  return g;
};
