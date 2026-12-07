import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const approach = (a, b, delta) => a + (b - a) * delta;
const accents = ['#7df5d9', '#ec9afa', '#ffd3a6'];

function bitmap(width, height) {
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return {source, texture, ctx: source.getContext('2d')};
}

function rounded(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function blend(ctx, x0, y0, x1, y1, stops) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([stop, color]) => gradient.addColorStop(stop, color));
  return gradient;
}

function backdrop(ctx, width, height, time) {
  ctx.fillStyle = blend(ctx, 0, 0, width, height, [
    [0, '#1e163b'], [.51, '#4b388c'], [1, '#517de2'],
  ]);
  ctx.fillRect(0, 0, width, height);
  const x = width * (.63 + .04 * Math.sin(time * .62));
  const y = height * .32;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, width * .50);
  glow.addColorStop(0, '#ffe2b7');
  glow.addColorStop(.24, '#e99ac1');
  glow.addColorStop(1, '#cf79d000');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.scale(width / 240, height / 420);
  for (let band = 0; band < 5; band++) {
    const base = 237 + band * 35;
    const wave = Math.sin(time * .66 + band * .85) * 15;
    ctx.fillStyle = ['#beaaf0', '#8e80e8', '#6667ce', '#505bac', '#222b70'][band];
    ctx.beginPath();
    ctx.moveTo(-2, base + 14 + wave);
    ctx.bezierCurveTo(51, base - 52, 111, base + 55, 246, base - 30 + wave);
    ctx.lineTo(246, 422);
    ctx.lineTo(-2, 422);
    ctx.fill();
  }
  ctx.restore();
}

function label(ctx, content, x, y, size, color = '#f6f0ff') {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(content, x, y);
}

function drawPhone(bitmap, time, variant) {
  const {ctx, source} = bitmap;
  const {width: w, height: h} = source;
  if (variant === 0) {
    backdrop(ctx, w, h, time);
    ctx.fillStyle = blend(ctx, 0, 0, 0, h, [[0, '#17142a8c'], [.35, '#18123900'], [1, '#07062554']]);
    ctx.fillRect(0, 0, w, h);
    label(ctx, '9:41', 18, 19, 12);
    label(ctx, 'Horizons', 19, 59, 23);
    rounded(ctx, 17, h - 44, w - 34, 4, 2, '#ddd1f644');
    rounded(ctx, 17, h - 44, (w - 34) * (.4 + .25 * Math.sin(time * .63)), 4, 2, '#fae5ff');
  } else {
    ctx.fillStyle = '#211835';
    ctx.fillRect(0, 0, w, h);
    label(ctx, '9:41', 18, 19, 12);
    label(ctx, variant === 1 ? 'Notes' : 'On this phone', 18, 61, 22);
    const rows = variant === 1 ? ['Studio notes', 'Palette reference'] : ['Photos', 'Contacts', 'Files', 'Calendar'];
    rows.forEach((value, i) => {
      const y = 90 + i * 58;
      rounded(ctx, 15, y, w - 30, 47, 8, '#39294f');
      rounded(ctx, 23, y + 11, 23, 24, 6, accents[i % 3]);
      label(ctx, value, 55, y + 24, 14);
    });
  }
  rounded(ctx, w * .35, h - 13, w * .30, 3, 2, '#eee9fd');
}

function drawDesktop(bitmap, phone, time, variant, displayOff) {
  const {ctx, source} = bitmap;
  const {width: w, height: h} = source;
  ctx.fillStyle = blend(ctx, 0, 0, w, h, [[0, '#31234c'], [.53, '#1a1b37'], [1, '#482970']]);
  ctx.fillRect(0, 0, w, h);
  rounded(ctx, 20, 17, w - 40, h - 35, 18, '#1d192c');
  rounded(ctx, 20, 17, w - 40, 37, 12, '#363044');
  rounded(ctx, 32, 27, 16, 16, 5, '#ab94ff');
  label(ctx, 'Castereo', 56, 35, 17);
  for (let i = 0; i < 3; i++) rounded(ctx, w - 41 - i * 19, 33, 6, 6, 3, '#b8a4d5');
  if (variant === 0) {
    label(ctx, 'Android screen', 50, 103, 26);
    rounded(ctx, 51, 133, 86, 27, 9, '#26413b');
    rounded(ctx, 61, 143, 7, 7, 4, accents[0]);
    label(ctx, 'LIVE', 75, 147, 11, '#b4f7df');
    for (let i = 0; i < 17; i++) {
      const h = 2 + 23 * Math.abs(Math.sin(i * 1.89 + time * 3.9));
      rounded(ctx, 51 + i * 7.7, 208 - h * .5, 3.5, h, 2, i % 4 === 1 ? '#e5a0f4' : '#9a86ff');
    }
    label(ctx, displayOff ? 'Phone display off' : 'USB or local Wi-Fi', 51, 259, 14, '#d7c9f1');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(302, 65, 124, 267, 9);
    ctx.clip();
    ctx.drawImage(phone.source, 302, 65, 124, 267);
    ctx.restore();
  } else {
    label(ctx, variant === 1 ? 'Clipboard' : 'Backup', 48, 101, 28);
    const entries = variant === 1 ? ['Studio notes', 'Palette reference'] : ['Photos and videos', 'Contacts', 'Files', 'Calendar'];
    entries.forEach((text, i) => {
      const y = 131 + i * 47;
      rounded(ctx, 48, y, w - 96, 38, 7, '#392d50');
      rounded(ctx, 58, y + 10, 18, 18, 5, accents[i % 3]);
      label(ctx, text, 88, y + 20, 14);
      if (variant === 2) label(ctx, '✓', w - 81, y + 20, 15, '#88f6d2');
    });
  }
}

function darkDisplay(bitmap) {
  const {ctx, source} = bitmap;
  const {width: w, height: h} = source;
  ctx.fillStyle = blend(ctx, 0, 0, w, h, [[0, '#191825'], [.45, '#090a11'], [1, '#110f21']]);
  ctx.fillRect(0, 0, w, h);
}

function body(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const alloy = (color, metalness = .73, roughness = .32) =>
  new THREE.MeshStandardMaterial({color, metalness, roughness});

const screen = texture => new THREE.MeshBasicMaterial({map: texture, toneMapped: false});
const box = (w, h, d, radius) => new RoundedBoxGeometry(w, h, d, 3, radius);

function panelGeometry(w, h, r) {
  const x = -w / 2, y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const geometry = new THREE.ShapeGeometry(shape, 9);
  const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + .5, position.getY(i) / h + .5);
  return geometry;
}

function handset(texture) {
  const device = new THREE.Group();
  const edge = alloy('#babbd2', .91, .21);
  const glass = alloy('#13131b', .35, .29);
  body(device, box(1.11, 2.30, .145, .065), edge);
  body(device, panelGeometry(1.09, 2.277, .12), glass, 0, 0, .076);
  body(device, panelGeometry(1.01, 2.18, .092), screen(texture), 0, 0, .079);
  body(device, new THREE.CircleGeometry(.015, 20), new THREE.MeshBasicMaterial({color: '#0b0b16'}), 0, 1.036, .081);
  body(device, box(.026, .29, .039, .01), edge, .558, .45, 0);
  body(device, box(.026, .16, .039, .01), edge, .558, .13, 0);
  const rear = alloy('#26263b', .66, .32);
  for (const y of [.86, .59, .32]) {
    const holder = body(device, new THREE.CylinderGeometry(.098, .098, .043, 21), edge, -.32, y, -.082);
    holder.rotation.x = Math.PI / 2;
    const lens = body(device, new THREE.CylinderGeometry(.079, .079, .046, 22), rear, -.32, y, -.103);
    lens.rotation.x = Math.PI / 2;
  }
  return device;
}

function keyboard(deck) {
  const keyMaterial = alloy('#141420', .20, .58);
  const keys = new THREE.InstancedMesh(box(.177, .042, .121, .012), keyMaterial, 65);
  const pose = new THREE.Object3D();
  for (let i = 0; i < keys.count; i++) {
    const row = Math.floor(i / 13), col = i % 13;
    pose.position.set(-1.30 + col * .217, .168, -.73 + row * .162);
    pose.updateMatrix();
    keys.setMatrixAt(i, pose.matrix);
  }
  deck.add(keys);
}

function laptop(texture) {
  const device = new THREE.Group();
  const metal = alloy('#777892', .83, .28);
  const dark = alloy('#14121e', .32, .35);
  body(device, box(3.43, .14, 2.13, .065), metal, 0, .073, .03);
  body(device, box(3.25, .026, 1.00, .012), dark, 0, .147, -.37);
  body(device, box(1.12, .019, .56, .009), alloy('#56596e', .72, .36), 0, .149, .63);
  keyboard(device);
  const lid = new THREE.Group();
  lid.position.set(0, .15, -.96);
  device.add(lid);
  body(lid, box(3.41, 2.13, .092, .045), metal, 0, 1.07);
  body(lid, panelGeometry(3.353, 2.073, .063), dark, 0, 1.068, .048);
  body(lid, panelGeometry(3.226, 1.943, .047), screen(texture), 0, 1.055, .052);
  lid.rotation.x = -.20;
  return {device, lid};
}

function signal(phone, lid, camera) {
  const radius = .011;
  const geometry = new THREE.CylinderGeometry(radius, radius, 1, 10);
  const position = geometry.getAttribute('position');
  const violet = new THREE.Color('#bda2ff'), mint = new THREE.Color('#8deedc');
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const color = violet.clone().lerp(mint, position.getY(i) + .5);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const beam = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true}));
  const point = color => new THREE.Mesh(new THREE.SphereGeometry(.027, 14, 8), new THREE.MeshBasicMaterial({color}));
  const first = point(violet), last = point(mint), group = new THREE.Group();
  group.add(beam, first, last);

  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const start = new THREE.Vector3(), end = new THREE.Vector3(), projected = new THREE.Vector3();
  function draw(progress, opacity) {
    group.visible = progress > .01;
    if (!group.visible) return;
    camera.updateMatrixWorld();
    phone.localToWorld(start.set(.455, .21, .132));
    const row = projected.copy(start).project(camera).y;
    let low = .60, high = 1.65;
    // Keep both anchors on their respective screens and the line level in the camera view.
    for (let i = 0; i < 9; i++) {
      const height = (low + high) / 2;
      lid.localToWorld(end.set(-1.49, height, .14));
      if (projected.copy(end).project(camera).y < row) low = height;
      else high = height;
    }
    direction.subVectors(end, start);
    const length = direction.length() * progress;
    beam.position.copy(start).addScaledVector(direction, progress * .5);
    beam.quaternion.setFromUnitVectors(up, direction.normalize());
    beam.scale.y = length;
    beam.material.opacity = opacity;
    first.position.copy(start);
    last.position.copy(start).addScaledVector(direction, length);
  }
  return {group, draw};
}

const clipboardFlight = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.91, 1.71, .98),
  new THREE.Vector3(-1.43, 2.40, 1.10),
  new THREE.Vector3(-.60, 2.73, .78),
  new THREE.Vector3(.26, 2.21, .53),
  new THREE.Vector3(1.48, 1.55, -.35),
]);

function floor(stage) {
  const mat = new THREE.MeshBasicMaterial({color: '#ad96fc', transparent: true, opacity: .15, side: THREE.DoubleSide});
  for (const [radius, rx, ry] of [[3.3,1,.61],[2.5,1,.58],[1.6,1,.55]]) {
    const ring = body(stage, new THREE.RingGeometry(radius, radius + .008, 116), mat, 0, -.046, -.12);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.set(rx, ry, 1);
  }
  const shade = bitmap(180, 180);
  const g = shade.ctx.createRadialGradient(90, 90, 0, 90, 90, 90);
  g.addColorStop(0, '#0b081095');
  g.addColorStop(.45, '#100b1b66');
  g.addColorStop(1, '#0b081000');
  shade.ctx.fillStyle = g;
  shade.ctx.fillRect(0, 0, 180, 180);
  for (const [x,w,h] of [[-1.6,1.55,1.18],[.65,4.35,3.54]]) {
    const mesh = body(stage, new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map: shade.texture, transparent: true, depthWrite: false}), x, -.039, .05);
    mesh.rotation.x = -Math.PI / 2;
  }
}

function tileTexture(index) {
  const card = bitmap(280, 160), {ctx} = card;
  ctx.fillStyle = blend(ctx, 0, 0, 280, 160, [[0, '#513a77'], [1, '#241a3d']]);
  ctx.fillRect(0, 0, 280, 160);
  rounded(ctx, 18, 19, 47, 47, 12, accents[index]);
  if (index === 0) {
    ctx.fillStyle = '#533986';
    ctx.fillRect(27, 38, 29, 15);
  } else {
    ctx.strokeStyle = '#392454';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(29, 36);
    ctx.lineTo(53, 36);
    ctx.moveTo(29, 47);
    ctx.lineTo(49, 47);
    ctx.stroke();
  }
  label(ctx, ['Files','Clipboard','Contacts'][index], 79, 45, 24);
  for (let i = 0; i < 3; i++) rounded(ctx, 26, 88 + 19*i, 150 + 18*i, 5, 2, '#c2aafc66');
  return card.texture;
}

function tile(index) {
  const card = new THREE.Group();
  body(card, box(1.34,.78,.073,.035), alloy('#684f94',.46,.38));
  body(card,panelGeometry(1.295,.733,.056),screen(tileTexture(index)),0,0,.038);
  return card;
}

export function createProductStage(view) {
  const renderer = new THREE.WebGLRenderer({
    canvas: view.querySelector('canvas'), antialias: true, alpha: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene(), root = new THREE.Group();
  scene.add(root);
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  scene.environmentIntensity = .82;
  room.dispose();
  pmrem.dispose();
  const light = (color,power,position) => {
    const l = new THREE.DirectionalLight(color,power);
    l.position.set(...position);
    scene.add(l);
  };
  light('#f8ebff',3.6,[-3,5,6]);
  light('#94baff',2.55,[5,4,-3]);
  light('#b28dff',1.8,[-4,3,-4]);
  scene.add(new THREE.HemisphereLight('#f0d7ff','#352744',1.12));

  const phoneBitmap = bitmap(240,520), laptopBitmap = bitmap(525,359);
  const phone = handset(phoneBitmap.texture), computer = laptop(laptopBitmap.texture);
  const camera = new THREE.PerspectiveCamera(36,1,.1,65);
  const connection = signal(phone, computer.lid, camera), cards = [0,1,2].map(tile);
  root.add(phone, computer.device, ...cards);
  scene.add(connection.group);
  floor(root);
  let lastImage=-1, prevChapter=-1, offBefore=false;
  let focus=0, smoothChapter=0, smoothMove=0;
  let w=0,h=0;
  const hero = view.dataset.stage === 'hero';
  const measure = () => {
    const width = Math.round(view.clientWidth), height = Math.round(view.clientHeight);
    if (!width || !height || (width===w && height===h)) return;
    w=width;h=height;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  };
  new ResizeObserver(measure).observe(view);
  measure();

  function render({time,chapter,indexProgress,scroll,pointer,displayOff}) {
    measure();
    if (!w || !h) return;
    focus=approach(focus,pointer.x,.095);
    smoothMove=approach(smoothMove,scroll,.09);
    smoothChapter=approach(smoothChapter,chapter,.12);
    const clipboard = Math.max(0,1-Math.abs(smoothChapter-1));
    const backup = clamp(smoothChapter-1);
    const entry=ease(time/.92);
    camera.position.set(
      focus*.76 + .41*smoothMove + .31*clipboard,
      2.75 + .38*clipboard + .30*backup + pointer.y*.17,
      6.43 + Math.max(0,1.59-camera.aspect)*1.98 + .38*backup
    );
    camera.lookAt(.02,1.24+.15*clipboard+.12*backup,.16);
    phone.position.set(-1.93-.54*(1-entry)-.17*clipboard,1.26+.047*Math.sin(time*1.50)+.13*clipboard,.48+.41*clipboard);
    phone.rotation.set(-.05-.10*clipboard,.35-.75*(1-entry)-.12*backup+.18*focus,-.109+.035*backup);
    phone.scale.setScalar(1-.12*backup+.05*clipboard);
    computer.device.position.set(.66+.26*(1-entry)+.12*backup,.045,.02-.17*clipboard);
    computer.device.rotation.y=-.13+.39*clipboard+.09*backup;
    computer.device.scale.setScalar(1+.02*backup);
    computer.lid.rotation.x=-.19-.11*clipboard-.09*backup;
    root.rotation.z=.022*(1-entry);

    const trail=hero?ease((time-.62)/1.32):ease(indexProgress*1.48+.18);
    connection.draw(trail,.82-.16*backup);

    const lift = ease(indexProgress*1.4);
    cards.forEach((card,i)=>{
      const show=i===1 ? (chapter===1?Math.max(.05,clipboard):0) : (chapter===2?backup:0);
      card.visible=show>.03;
      if (!card.visible) return;
      if (i===1){
        const carry=clipboardFlight.getPoint(.22+ease(indexProgress)*.66);
        card.position.set(carry.x,carry.y+.26,carry.z+.14);
        card.rotation.set(.03,-.20+.50*lift,-.21+.30*lift);
      }else{
        card.position.set(.68+(i===2?.49:-.53)*lift, 2.20+(i===2?.28:0)+.38*lift,1.14+.24*lift);
        card.rotation.set(.06,-.34+i*.19,-.17+i*.15);
      }
      card.scale.setScalar(show*(i===1?.85:.78)*(.76+.24*lift));
    });

    if (chapter!==prevChapter || displayOff!==offBefore || time-lastImage>.071){
      drawPhone(phoneBitmap,time,chapter);
      drawDesktop(laptopBitmap,phoneBitmap,time,chapter,displayOff);
      if(displayOff&&chapter===0)darkDisplay(phoneBitmap);
      phoneBitmap.texture.needsUpdate=true;
      laptopBitmap.texture.needsUpdate=true;
      lastImage=time;
      prevChapter=chapter;
      offBefore=displayOff;
    }
    renderer.render(scene,camera);
  }
  return {render};
}
