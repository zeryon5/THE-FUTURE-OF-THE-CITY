import * as THREE from 'three'

// Free procedural fantasy character for the creation preview.
// Hierarchical pivots provide basic articulated joints; this is not a scanned/AI mesh.
const M = (color, metalness=0.12, roughness=0.58) => new THREE.MeshStandardMaterial({color, metalness, roughness})
const addMesh = (parent, geo, material, pos=[0,0,0], scale=[1,1,1], rot=[0,0,0]) => {
  const mesh = new THREE.Mesh(geo, material)
  mesh.position.set(...pos); mesh.scale.set(...scale); mesh.rotation.set(...rot)
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh
}
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 5, 10)

export function buildFantasyCharacter({ classId = 'swordsman' } = {}) {
  const root = new THREE.Group()
  const rig = { root, classId, capeTails: [] }
  const skin = M('#f6d9d9', 0, .82), hair = M('#d8c5ef', .18, .42), hairShade = M('#9c7ac5', .2, .48)
  const ivory = M('#f4edf9', .12, .48), lilac = M('#a889d1', .22, .45), purple = M('#38204f', .48, .36)
  const gold = M('#d9b46d', .72, .3), gem = new THREE.MeshStandardMaterial({color:'#c9a8ff',emissive:'#7545b5',emissiveIntensity:.7,metalness:.35,roughness:.22})
  const shoe = M('#342442', .55, .28)
  // pelvis and waist
  const pelvis = new THREE.Group(); pelvis.position.y=1.0; root.add(pelvis); rig.pelvis=pelvis
  addMesh(pelvis,new THREE.SphereGeometry(.19,20,16),purple,[0,0,0],[1,.58,.72])
  addMesh(pelvis,new THREE.TorusGeometry(.19,.025,8,32),gold,[0,.08,0],[1,1,.8],[Math.PI/2,0,0])
  // layered skirt panels
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const panel=addMesh(pelvis,new THREE.ConeGeometry(.22,.72,4,1,true),i%2?lilac:ivory,[Math.sin(a)*.18,-.34,Math.cos(a)*.13],[.9,1,.45],[0,a,0])
    panel.material.side=THREE.DoubleSide
  }
  // torso and chest armor
  const torso=new THREE.Group(); torso.position.y=.18; pelvis.add(torso); rig.spine=torso
  addMesh(torso,capsule(.145,.32),ivory,[0,.2,0],[1,1,.72])
  addMesh(torso,new THREE.SphereGeometry(.17,20,16),purple,[0,.24,-.015],[1.05,.9,.72])
  addMesh(torso,new THREE.TorusGeometry(.155,.018,8,24),gold,[0,.4,0],[1,1,.8],[Math.PI/2,0,0])
  addMesh(torso,new THREE.OctahedronGeometry(.055),gem,[0,.12,.13],[.8,1,.45])
  // shoulders, arms, elbows and hands
  for(const s of [-1,1]){
    const shoulder=new THREE.Group(); shoulder.position.set(s*.22,.36,0); torso.add(shoulder); rig[s<0?'shoulderL':'shoulderR']=shoulder
    addMesh(shoulder,new THREE.SphereGeometry(.085,14,12),gold)
    addMesh(shoulder,capsule(.052,.22),ivory,[0,-.14,0],[1,1,.9],[0,0,s*.12])
    const elbow=new THREE.Group(); elbow.position.y=-.29; shoulder.add(elbow); rig[s<0?'elbowL':'elbowR']=elbow
    addMesh(elbow,capsule(.043,.2),skin,[0,-.12,.005])
    const wrist=new THREE.Group(); wrist.position.y=-.25; elbow.add(wrist); rig[s<0?'wristL':'wristR']=wrist
    addMesh(wrist,new THREE.SphereGeometry(.045,12,10),skin)
    addMesh(wrist,capsule(.04,.07),gold,[0,-.04,0])
    // Palm and five tapered fingers, grouped under the wrist for hand posing.
    const palm = new THREE.Group(); palm.position.set(0,-.075,.018); wrist.add(palm); rig[s<0?'handL':'handR']=palm
    addMesh(palm,new THREE.BoxGeometry(.075,.09,.035),skin,[0,-.035,.012],[1,1,1])
    for(let finger=0;finger<4;finger++){
      const fx=(finger-1.5)*.019
      addMesh(palm,new THREE.CapsuleGeometry(.009,.045,3,6),skin,[fx,-.105,.014],[1,1,1],[0,0,(finger-1.5)*-.045])
    }
    addMesh(palm,new THREE.CapsuleGeometry(.01,.035,3,6),skin,[s*.052,-.045,.018],[1,1,1],[0,0,-s*.65])
    // flowing sleeve
    addMesh(shoulder,new THREE.ConeGeometry(.11,.48,8,1,true),lilac,[s*.015,-.31,-.015],[1,1,.7],[0,0,s*.08]).material.side=THREE.DoubleSide
  }
  // Class-specific starter weapon, attached to the right hand so it follows the rig.
  const weapon = new THREE.Group()
  weapon.name = 'starter-weapon'
  const weaponMetal = M('#dce4ff', .86, .2)
  const weaponDark = M('#39284f', .55, .3)
  if (classId === 'mage') {
    addMesh(weapon, new THREE.CylinderGeometry(.018,.025,.82,10), weaponDark, [0,.34,0])
    addMesh(weapon, new THREE.TorusGeometry(.09,.012,8,24), gold, [0,.76,0])
    addMesh(weapon, new THREE.OctahedronGeometry(.105), gem, [0,.88,0], [1,1.25,1])
    addMesh(weapon, new THREE.SphereGeometry(.035,12,10), M('#ffffff',.1,.12), [0,.91,.075])
  } else if (classId === 'archer') {
    const bow = addMesh(weapon, new THREE.TorusGeometry(.28,.018,8,24,Math.PI*1.05), gold, [0,.3,0], [1,1.35,1], [0,0,-Math.PI*.52])
    bow.rotation.z = -Math.PI*.52
    addMesh(weapon, new THREE.CylinderGeometry(.003,.003,.74,5), ivory, [0,.3,.012])
    addMesh(weapon, new THREE.CylinderGeometry(.012,.012,.13,8), weaponDark, [0,.3,.018])
  } else {
    addMesh(weapon, new THREE.BoxGeometry(.055,.72,.025), weaponMetal, [0,.48,0], [1,.9,1], [0,0,-.08])
    addMesh(weapon, new THREE.ConeGeometry(.045,.2,4), weaponMetal, [0,.94,0], [1,1,1], [0,0,Math.PI])
    addMesh(weapon, new THREE.CylinderGeometry(.025,.025,.19,8), gold, [0,.08,0])
    addMesh(weapon, new THREE.BoxGeometry(.2,.035,.045), gold, [0,.15,0])
    addMesh(weapon, new THREE.SphereGeometry(.045,12,10), gem, [0,.05,0])
  }
  const weaponHand = rig.handR
  if (weaponHand) {
    weapon.position.set(.015,-.16,.015)
    weapon.rotation.z = classId === 'archer' ? -.12 : -.18
    weaponHand.add(weapon)
  }
  rig.weapon = weapon

  // neck and head joint
  const neck=new THREE.Group(); neck.position.y=.48; torso.add(neck); rig.neck=neck
  addMesh(neck,new THREE.CylinderGeometry(.045,.052,.1,12),skin)
  const head=new THREE.Group(); head.position.y=.16; neck.add(head); rig.head=head
  addMesh(head,new THREE.SphereGeometry(.145,24,20),skin,[0,.08,0],[.88,1.08,.85])
  // eyes, nose, lips facing +Z
  for(const s of [-1,1]){
    addMesh(head,new THREE.SphereGeometry(.022,12,10),M('#8063a8',0,.24),[s*.052,.085,.119],[1,1.25,.45])
    addMesh(head,new THREE.SphereGeometry(.009,8,8),M('#ffffff',0,.15),[s*.057,.094,.126],[1,1,.4])
    addMesh(head,new THREE.SphereGeometry(.018,10,8),hair,[s*.15,.17,0],[.7,1.4,.7],[0,0,s*.35])
  }
  addMesh(head,new THREE.SphereGeometry(.014,10,8),M('#b96f91',0,.4),[0,.015,.124],[1,.5,.35])
  // Delicate nose, brows, ears and a subtle curved smile.
  addMesh(head,new THREE.SphereGeometry(.012,10,8),skin,[0,.045,.133],[.7,1.1,.65])
  for(const s of [-1,1]){
    addMesh(head,new THREE.CapsuleGeometry(.006,.035,3,6),hairShade,[s*.052,.132,.117],[1,1,1],[0,0,s*.12])
    addMesh(head,new THREE.SphereGeometry(.026,12,10),skin,[s*.137,.055,.005],[.42,.72,.42])
    addMesh(head,new THREE.TorusGeometry(.021,.003,5,16,Math.PI),M('#a85f82',0,.6),[s*.0,.0,.135],[1,.45,1],[0,0,Math.PI])
  }
  // crown and fringe
  addMesh(head,new THREE.SphereGeometry(.15,20,14,0,Math.PI*2,0,Math.PI*.55),hair,[0,.18,-.005])
  for(let i=0;i<5;i++) addMesh(head,new THREE.ConeGeometry(.035,.15,7),hair,[((i-2)*.045),.17,.105],[1,1,.45],[.15,(i-2)*.12,.1])
  // long layered hair down the back
  const hairBack=new THREE.Group(); hairBack.position.set(0,.16,-.07); head.add(hairBack); rig.hair=hairBack
  addMesh(hairBack,new THREE.CapsuleGeometry(.105,.62,6,12),hair,[0,-.38,-.04],[1.15,1.15,.72],[.12,0,0])
  for(let s=-2;s<=2;s++) addMesh(hairBack,new THREE.CapsuleGeometry(.035,.65,5,8),s%2?hairShade:hair,[s*.055,-.4,-.055],[1,1,.72],[.08,s*.07,s*.025])
  // floral hair ornaments
  for(const s of [-1,1]){
    const flower=new THREE.Group(); flower.position.set(s*.15,.2,.015); head.add(flower)
    for(let j=0;j<5;j++) addMesh(flower,new THREE.SphereGeometry(.026,10,8),gem,[Math.cos(j*Math.PI*2/5)*.045,Math.sin(j*Math.PI*2/5)*.045,0],[1,.72,.45])
    addMesh(flower,new THREE.SphereGeometry(.018,10,8),gold)
  }
  // articulated legs with knee and ankle pivots, thigh-high decorative straps
  for(const s of [-1,1]){
    const hip=new THREE.Group(); hip.position.set(s*.105,-.02,0); pelvis.add(hip); rig[s<0?'hipL':'hipR']=hip
    addMesh(hip,capsule(.065,.28),skin,[0,-.19,0])
    addMesh(hip,new THREE.TorusGeometry(.068,.012,6,20),gold,[0,-.08,.005],[1,1,.8],[Math.PI/2,0,0])
    const knee=new THREE.Group(); knee.position.y=-.38; hip.add(knee); rig[s<0?'kneeL':'kneeR']=knee
    addMesh(knee,capsule(.05,.29),skin,[0,-.17,0])
    const ankle=new THREE.Group(); ankle.position.y=-.36; knee.add(ankle); rig[s<0?'ankleL':'ankleR']=ankle
    addMesh(ankle,new THREE.SphereGeometry(.045,12,10),skin)
    addMesh(ankle,new THREE.ConeGeometry(.065,.2,10),shoe,[0,-.08,.035],[.8,1.2,1.4],[Math.PI,0,0])
    addMesh(ankle,new THREE.SphereGeometry(.055,12,10),shoe,[0,-.17,.075],[.8,.42,1.45])
    addMesh(ankle,new THREE.CylinderGeometry(.012,.018,.22,8),gold,[0,-.08,-.01])
  }
  // long split translucent-looking cloak tails
  for(const s of [-1,1]){
    const cape=addMesh(root,new THREE.ConeGeometry(.3,1.65,5,1,true),lilac,[s*.22,.85,-.19],[.75,1,.24],[.08,0,s*.08])
    rig.capeTails.push(cape)
    cape.material.side=THREE.DoubleSide; cape.material.transparent=true; cape.material.opacity=.82
    addMesh(cape,new THREE.TorusGeometry(.28,.012,6,16),gold,[0,-.78,0],[1,.15,.8])
  }
  // Additional layered front panels and waist ornaments for the reference silhouette.
  for (let i = -1; i <= 1; i++) {
    const panel = addMesh(pelvis, new THREE.ConeGeometry(.115, .82, 5, 1, true), i === 0 ? ivory : lilac,
      [i * .105, -.37, .145], [.72, 1, .28], [i * -.08, 0, i * .06])
    panel.material.side = THREE.DoubleSide
    panel.material.transparent = true
    panel.material.opacity = .96
  }
  for (let s of [-1, 1]) {
    // Long side locks frame the face; small gold chains decorate the bodice.
    addMesh(head, new THREE.CapsuleGeometry(.025, .38, 5, 8), hair, [s * .125, -.12, .055], [1, 1.15, 1], [0, 0, s * -.12])
    addMesh(torso, new THREE.TorusGeometry(.105, .009, 6, 24, Math.PI), gold, [s * .095, .08, .105], [1, 1, 1], [0, 0, s * Math.PI / 2])
  }
  // Collar jewel and forehead ornament.
  addMesh(head, new THREE.OctahedronGeometry(.026), gem, [0, .205, .13], [1, 1.25, .5])
  root.scale.setScalar(1.08)
  root.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true}})
  return {group:root, parts:rig, palette:{hair:'#d8c5ef',cloth:'#f4edf9',trim:'#d9b46d'}}
}


// Procedural preview animation states. All motions run on the articulated THREE.Group pivots.
export function animateFantasyCharacter(parts, time, mode = 'idle') {
  const moving = mode === 'walk' || mode === 'run'
  const speed = mode === 'run' ? 11 : 6
  const phase = time * speed
  const swing = moving ? Math.sin(phase) : 0
  const attack = mode === 'attack'
  const jump = mode === 'jump'

  if (parts.root) {
    const jumpLift = jump ? Math.abs(Math.sin(time * 3.2)) * .42 : 0
    const stepBounce = moving ? Math.abs(Math.sin(phase * 2)) * (mode === 'run' ? .055 : .025) : 0
    const idleBreath = mode === 'idle' ? Math.sin(time * 2.1) * .012 : 0
    parts.root.position.y = jumpLift + stepBounce + idleBreath
  }
  if (parts.head) {
    parts.head.rotation.z = attack ? -.12 : Math.sin(time * 1.1) * .025
    parts.head.rotation.x = attack ? -.08 : Math.sin(time * .8) * .018
  }
  if (parts.spine) {
    parts.spine.rotation.z = attack ? -.22 : (moving ? swing * .035 : Math.sin(time * 1.5) * .012)
    parts.spine.rotation.x = attack ? -.16 : (jump ? -.08 : moving ? -.025 : Math.sin(time * 2.1) * .008)
  }

  if (parts.shoulderL) {
    parts.shoulderL.rotation.x = attack ? (parts.classId === 'archer' ? -.72 : -1.05) : moving ? swing * .48 : jump ? -.72 : Math.sin(time * 1.4) * .025
    parts.shoulderL.rotation.z = attack ? -.22 : 0
  }
  if (parts.shoulderR) {
    parts.shoulderR.rotation.x = attack ? (parts.classId === 'mage' ? -.95 : parts.classId === 'archer' ? -.25 : .72) : moving ? -swing * .48 : jump ? -.72 : -Math.sin(time * 1.4) * .025
    parts.shoulderR.rotation.z = attack ? .35 : 0
  }
  if (parts.elbowL) parts.elbowL.rotation.x = attack ? (parts.classId === 'archer' ? -.15 : -.45) : moving ? -.22 : jump ? -.42 : -.04
  if (parts.elbowR) parts.elbowR.rotation.x = attack ? (parts.classId === 'archer' ? -1.25 : parts.classId === 'mage' ? -.72 : -1.15) : moving ? -.22 : jump ? -.42 : -.04
  if (parts.handL) parts.handL.rotation.z = attack ? -.35 : moving ? Math.sin(phase) * .08 : Math.sin(time * 1.7) * .025
  if (parts.handR) parts.handR.rotation.z = attack ? .2 : moving ? -Math.sin(phase) * .08 : -Math.sin(time * 1.7) * .025
  if (parts.weapon) {
    // Each class has a readable signature action while sharing the same preview rig.
    if (attack && parts.classId === 'mage') {
      parts.weapon.rotation.x = -.72 + Math.sin(time * 14) * .12
      parts.weapon.rotation.z = -.18 + Math.sin(time * 8) * .08
    } else if (attack && parts.classId === 'archer') {
      parts.weapon.rotation.x = -.18 + Math.sin(time * 20) * .04
      parts.weapon.rotation.z = -.62
    } else {
      parts.weapon.rotation.x = attack ? -1.25 + Math.sin(time * 18) * .08 : moving ? Math.sin(phase) * .08 : 0
      parts.weapon.rotation.z = attack ? -.35 : 0
    }
    if (parts.classId === 'mage') {
      parts.weapon.traverse(node => {
        if (node.isMesh && node.material && node.material.emissive) {
          node.material.emissiveIntensity = attack ? .9 + Math.sin(time * 16) * .45 : .7
        }
      })
    }
  }
  if (parts.capeTails) {
    parts.capeTails.forEach((tail, index) => {
      const side = index === 0 ? -1 : 1
      const breeze = Math.sin(time * (moving ? 5.5 : 2.4) + side) 
      tail.rotation.z = side * .08 + breeze * (moving ? .16 : .055)
      tail.rotation.x = .08 + Math.cos(time * 2.2 + side) * (moving ? .12 : .045)
    })
  }

  if (parts.hipL) parts.hipL.rotation.x = moving ? swing * .52 : jump ? -.25 : attack ? -.12 : Math.sin(time * 1.4) * .012
  if (parts.hipR) parts.hipR.rotation.x = moving ? -swing * .52 : jump ? -.25 : attack ? .18 : -Math.sin(time * 1.4) * .012
  if (parts.kneeL) parts.kneeL.rotation.x = moving ? Math.max(0, -swing) * (mode === 'run' ? .9 : .58) : jump ? .35 : 0
  if (parts.kneeR) parts.kneeR.rotation.x = moving ? Math.max(0, swing) * (mode === 'run' ? .9 : .58) : jump ? .35 : 0
  if (parts.ankleL) parts.ankleL.rotation.x = jump ? -.18 : moving ? Math.max(0, swing) * .18 : 0
  if (parts.ankleR) parts.ankleR.rotation.x = jump ? -.18 : moving ? Math.max(0, -swing) * .18 : 0

  if (parts.hair) {
    parts.hair.rotation.z = Math.sin(time * (moving ? 4.2 : 2.1)) * (moving ? .055 : .018)
    parts.hair.rotation.x = Math.sin(time * (moving ? 3.4 : 1.7)) * (moving ? .075 : .025)
  }
}
