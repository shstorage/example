/************************************************************
 *  THREE.js PIPE NETWORK  — FULL JS CODE
 *  - No OrbitControls (custom orbit/pan/zoom)
 *  - Pipe-to-Pipe seamless connections
 *  - Node caps (no gaps)
 *  - Auto pipe network generator (rack + rungs + drop legs)
 ************************************************************/

// ---------------------- CONFIG ----------------------
const COLORS = {
  green: 0x16a34a,
  yellow: 0xeab308,
  red: 0xdc2626,
  bg: 0xf3f4f6,
};

const PIPE_DIAM = 0.6;     // 파이프 직경
const NODE_CAP  = 0.28;    // 이음부 캡 크기
const EPS       = 0.001;   // 틈 방지 보정

function colorByThreshold(t, th) {
  if (t < th) return COLORS.green;
  if (t < th + 30) return COLORS.yellow;
  return COLORS.red;
}

// ---------------------- DOM ----------------------
const mount = document.getElementById("threeMount");
const thresholdInput = document.getElementById("threshold");
const thresholdValue = document.getElementById("thresholdValue");
const hoverInfo = document.getElementById("hoverInfo");

// ---------------------- THREE BASIC ----------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.bg);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);

// 카메라 파라미터 (커스텀 ORBIT CONTROL)
let radius = 35;
let theta  = Math.PI / 6;   // 위 아래
let phi    = Math.PI / 6;   // 좌 우
const target = new THREE.Vector3(0, 0, 0);

function updateCamera() {
  const x = target.x + radius * Math.cos(theta) * Math.cos(phi);
  const y = target.y + radius * Math.sin(theta);
  const z = target.z + radius * Math.cos(theta) * Math.sin(phi);

  camera.position.set(x, y, z);
  camera.lookAt(target);
}
updateCamera();

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
mount.appendChild(renderer.domElement);

// LIGHTS
scene.add(new THREE.AmbientLight(0xffffff, 0.85));
const dl = new THREE.DirectionalLight(0xffffff, 0.85);
dl.position.set(12, 18, 10);
scene.add(dl);

// GRID
const grid = new THREE.GridHelper(120, 120, 0xcbd5e1, 0xe5e7eb);
grid.position.y = -2;
scene.add(grid);

// ---------------------- PIPE GROUP ----------------------
const pipeGroup = new THREE.Group();
scene.add(pipeGroup);

let threshold = Number(thresholdInput.value);
let segments = [];
let nodeSet = new Set();

function nodeKey(p) {
  return `${p[0]}_${p[1]}_${p[2]}`;
}

function addNodeCap(p) {
  const key = nodeKey(p);
  if (nodeSet.has(key)) return;
  nodeSet.add(key);

  const geom = new THREE.SphereGeometry(NODE_CAP, 20, 18);
  const mat  = new THREE.MeshStandardMaterial({
    color: 0x9aa3b2,
    metalness: 0.15,
    roughness: 0.7
  });
  const s = new THREE.Mesh(geom, mat);
  s.position.set(p[0], p[1], p[2]);
  pipeGroup.add(s);
}

function addPipeBetween(a, b, thinning, id) {
  const pa = new THREE.Vector3(...a);
  const pb = new THREE.Vector3(...b);

  const dir = new THREE.Vector3().subVectors(pb, pa);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(pa, pb).multiplyScalar(0.5);
  const dirN = dir.clone().normalize();

  // 실린더 생성(Y축 기준 → 방향 벡터로 회전)
  const geo = new THREE.CylinderGeometry(PIPE_DIAM/2, PIPE_DIAM/2, len + EPS, 32);
  const mat = new THREE.MeshStandardMaterial({
    color: colorByThreshold(thinning, threshold),
    metalness: 0.2,
    roughness: 0.65
  });
  const mesh = new THREE.Mesh(geo, mat);

  mesh.position.copy(mid);

  const yAxis = new THREE.Vector3(0, 1, 0);
  mesh.quaternion.setFromUnitVectors(yAxis, dirN);

  mesh.userData = {
    id,
    a, b,
    thinning,
    length: len.toFixed(2)
  };

  pipeGroup.add(mesh);
  segments.push(mesh);

  addNodeCap(a);
  addNodeCap(b);
}

// ---------------------- PIPE NETWORK GENERATOR ----------------------

function genNetwork() {
  const segs = [];

  // 1) 메인 헤더 (지상)
  segs.push({ id:"H1", a:[-28, 0, 0], b:[ 28, 0, 0], thinning:15 });

  // 2) 리저 (헤더 → 파이프랙)
  const riserX = -6;
  segs.push({ id:"R1-V", a:[riserX, 0, 0], b:[riserX, 6, 0], thinning:18 });

  // 3) 파이프랙 — 평행 2열
  const rack = {
    y: 6,
    x0: -10,
    x1: 22,
    zBack: -6,
    zFront: -2,
    pitch: 4,
    thinMain: 30,
    thinRung: 34
  };

  // 리저 → 랙 연결
  segs.push({ id:"R1-H", a:[riserX, 6, 0], b:[riserX, 6, rack.zBack], thinning:18 });

  // 평행 2열 메인라인
  segs.push({ id:"ML-BACK",  a:[rack.x0, rack.y, rack.zBack],  b:[rack.x1, rack.y, rack.zBack],  thinning:rack.thinMain });
  segs.push({ id:"ML-FRONT", a:[rack.x0, rack.y, rack.zFront], b:[rack.x1, rack.y, rack.zFront], thinning:rack.thinMain });

  // 지그재그 횡라인 (앞↔뒤)
  for (let x = rack.x0; x <= rack.x1; x += rack.pitch) {
    const step = Math.round((x - rack.x0) / rack.pitch);
    const fromZ = (step % 2 === 0) ? rack.zBack : rack.zFront;
    const toZ   = (fromZ === rack.zBack) ? rack.zFront : rack.zBack;

    segs.push({
      id:`RUNG-${x}`,
      a:[x, rack.y, fromZ],
      b:[x, rack.y, toZ],
      thinning: rack.thinRung
    });
  }

  // 4) 드롭 레그 → 장비/헤더로 귀환
  const drops = [
    { x: 4,  z: -4, goto:[ 10, 0, 0] },
    { x: 12, z: -4, goto:[ 18, 0, 3] }
  ];
  drops.forEach((d,i)=>{
    segs.push({ id:`D${i}-V`, a:[d.x, rack.y, d.z], b:[d.x, 0, d.z], thinning:24 });
    segs.push({ id:`D${i}-H`, a:[d.x, 0, d.z],      b:d.goto,        thinning:24 });
  });

  // 5) 하부 바이패스 (옵션)
  segs.push({ id:"BP-V", a:[6, 0, 0], b:[6, -4, 0], thinning:20 });
  segs.push({ id:"BP-H", a:[6,-4, 0], b:[14,-4, 6], thinning:45 });

  return segs;
}

const LAYOUT = genNetwork();

// ---------------------- BUILD PIPES ----------------------

function buildLayout() {
  // 기존 삭제
  segments.forEach(s => {
    s.geometry.dispose();
    s.material.dispose();
  });
  pipeGroup.clear();
  segments = [];
  nodeSet.clear();

  LAYOUT.forEach(seg =>
    addPipeBetween(seg.a, seg.b, seg.thinning, seg.id)
  );
}

buildLayout();

// ---------------------- CUSTOM ORBIT / PAN / ZOOM ----------------------
let isDrag = false;
let lastX = 0, lastY = 0;
let mode = "orbit";

function clamp(v,min,max){ return Math.max(min, Math.min(max,v)); }

function onMouseDown(e){
  isDrag = true;
  lastX = e.clientX;
  lastY = e.clientY;

  mode = (e.button === 2 || e.shiftKey) ? "pan" : "orbit";
}

function onMouseMove(e){
  if(!isDrag) return;

  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;

  if(mode === "orbit"){
    phi   -= dx * 0.004;
    theta += dy * 0.004;
    theta = clamp(theta, -Math.PI/2 + 0.1, Math.PI/2 - 0.1);
  } else {
    const panSpeed = radius * 0.0015;

    const forward = new THREE.Vector3().subVectors(target, camera.position).normalize();
    const right   = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const up      = new THREE.Vector3().crossVectors(right, forward).normalize();

    target.addScaledVector(right, -dx * panSpeed);
    target.addScaledVector(up,     dy * panSpeed);
  }
  updateCamera();
}

function onMouseUp(){ isDrag = false; }
function onContextMenu(e){ e.preventDefault(); }
function onWheel(e){
  radius *= (1 + Math.sign(e.deltaY) * 0.07);
  radius = clamp(radius, 5, 200);
  updateCamera();
}

renderer.domElement.addEventListener("mousedown", onMouseDown);
renderer.domElement.addEventListener("mousemove", onMouseMove);
window.addEventListener   ("mouseup",   onMouseUp);
renderer.domElement.addEventListener("contextmenu", onContextMenu);
renderer.domElement.addEventListener("wheel", onWheel, { passive:true });

// ---------------------- HOVER ----------------------
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();

renderer.domElement.addEventListener("mousemove", e=>{
  const r = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width ) * 2 - 1;
  mouse.y = -((e.clientY - r.top ) / r.height) * 2 + 1;
});

function setHover(info){
  const box = hoverInfo.querySelector(".info-body");

  if(!info){
    box.textContent = "배관 위에 마우스를 올리세요";
    box.classList.add("empty");
    return;
  }

  box.classList.remove("empty");
  box.innerHTML = `
    <div>📦 ID: <b>${info.id}</b></div>
    <div>⚙️ 감육율: <b>${info.thinning}%</b></div>
    <div>📏 길이: ${info.length}</div>
    <div>↔️ a: [${info.a.join(", ")}]</div>
    <div>↔️ b: [${info.b.join(", ")}]</div>
  `;
}

// ---------------------- RESIZE ----------------------
function resize(){
  const rect = mount.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
requestAnimationFrame(resize);

// ---------------------- THRESHOLD UPDATE ----------------------
thresholdInput.addEventListener("input", e=>{
  threshold = Number(e.target.value);
  thresholdValue.textContent = threshold;

  segments.forEach(mesh => {
    mesh.material.color.setHex(colorByThreshold(mesh.userData.thinning, threshold));
  });
});

// ---------------------- LOOP ----------------------
function animate(){
  requestAnimationFrame(animate);

  // hover detect
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(segments);
  setHover(hit.length ? hit[0].object.userData : null);

  renderer.render(scene, camera);
}
animate();