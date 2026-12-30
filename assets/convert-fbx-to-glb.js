const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = __dirname;
const fbxPath = path.join(root, 'models', 'Tree.fbx');
const glbPath = path.join(root, 'models', 'oakTree.glb');
const bundlePath = path.join(root, 'models', 'oakTree.bundle.js');
const texDir = path.join(root, 'textures');

const buf = fs.readFileSync(fbxPath);
const ver = buf.readUInt32LE(23);
const is64 = ver >= 7500;
let off = 27;

function decodeArray(type, arrLen, enc, compLen, dataStart) {
  let raw = buf.subarray(dataStart, dataStart + compLen);
  if (enc === 1) raw = zlib.inflateSync(raw);
  if (type === 'd') {
    const out = new Float64Array(arrLen);
    for (let i = 0; i < arrLen; i++) out[i] = raw.readDoubleLE(i * 8);
    return out;
  }
  if (type === 'f') {
    const out = new Float32Array(arrLen);
    for (let i = 0; i < arrLen; i++) out[i] = raw.readFloatLE(i * 4);
    return out;
  }
  if (type === 'i') {
    const out = new Int32Array(arrLen);
    for (let i = 0; i < arrLen; i++) out[i] = raw.readInt32LE(i * 4);
    return out;
  }
  if (type === 'l') {
    const out = new BigInt64Array(arrLen);
    for (let i = 0; i < arrLen; i++) out[i] = raw.readBigInt64LE(i * 8);
    return out;
  }
  return raw;
}

function readNode() {
  const endOff = is64 ? Number(buf.readBigUInt64LE(off)) : buf.readUInt32LE(off); off += is64 ? 8 : 4;
  const numProps = is64 ? Number(buf.readBigUInt64LE(off)) : buf.readUInt32LE(off); off += is64 ? 8 : 4;
  const propListLen = is64 ? Number(buf.readBigUInt64LE(off)) : buf.readUInt32LE(off); off += is64 ? 8 : 4;
  const nameLen = buf[off++];
  const name = buf.toString('utf8', off, off + nameLen); off += nameLen;
  if (endOff === 0) return null;
  const propsStart = off;
  const props = [];
  for (let i = 0; i < numProps; i++) {
    const t = String.fromCharCode(buf[off++]);
    if (t === 'Y') { props.push(buf.readInt16LE(off)); off += 2; }
    else if (t === 'C') { props.push(buf[off++]); }
    else if (t === 'I') { props.push(buf.readInt32LE(off)); off += 4; }
    else if (t === 'F') { props.push(buf.readFloatLE(off)); off += 4; }
    else if (t === 'D') { props.push(buf.readDoubleLE(off)); off += 8; }
    else if (t === 'L') { props.push(buf.readBigInt64LE(off)); off += 8; }
    else if (t === 'S' || t === 'R') {
      const len = buf.readUInt32LE(off); off += 4;
      props.push(t === 'S' ? buf.toString('utf8', off, off + len) : buf.subarray(off, off + len));
      off += len;
    } else if ('fdilbc'.includes(t)) {
      const arrLen = buf.readUInt32LE(off); off += 4;
      const enc = buf.readUInt32LE(off); off += 4;
      const compLen = buf.readUInt32LE(off); off += 4;
      props.push({ type: t, arrLen, enc, compLen, dataStart: off });
      off += compLen;
    } else {
      throw new Error('Unknown FBX prop type: ' + t);
    }
  }
  off = propsStart + propListLen;
  const children = [];
  const nullSize = is64 ? 25 : 13;
  while (off < endOff - nullSize) {
    const c = readNode();
    if (!c) break;
    children.push(c);
  }
  off = endOff;
  return { name, props, children };
}

const rootNodes = [];
while (off < buf.length - (is64 ? 25 : 13)) {
  const n = readNode();
  if (!n) break;
  rootNodes.push(n);
}

const objectsNode = rootNodes.find(n => n.name === 'Objects');
const connNode = rootNodes.find(n => n.name === 'Connections');

const byId = new Map();
for (const c of objectsNode.children) {
  if (c.props.length > 0) byId.set(String(c.props[0]), c);
}

// Parse connections (childId -> parentIds, parentId -> childIds)
const parentsOf = new Map();
const childrenOf = new Map();
if (connNode) {
  for (const c of connNode.children) {
    if (c.name !== 'C') continue;
    const childId = String(c.props[1]);
    const parentId = String(c.props[2]);
    if (!parentsOf.has(childId)) parentsOf.set(childId, []);
    parentsOf.get(childId).push(parentId);
    if (!childrenOf.has(parentId)) childrenOf.set(parentId, []);
    childrenOf.get(parentId).push(childId);
  }
}

// Extract embedded Video textures & save to assets/textures/
const extractedTextures = {};
for (const c of objectsNode.children) {
  if (c.name !== 'Video') continue;
  const rawName = String(c.props[1] || '').split('\x00')[0];
  const contentNode = c.children.find(ch => ch.name === 'Content');
  if (!contentNode || !Buffer.isBuffer(contentNode.props[0])) continue;
  const imgBuf = contentNode.props[0];
  const isPng = imgBuf[0] === 0x89 && imgBuf[1] === 0x50;
  const isJpg = imgBuf[0] === 0xff && imgBuf[1] === 0xd8;
  const ext = isPng ? 'png' : (isJpg ? 'jpg' : 'bin');
  const mime = isPng ? 'image/png' : (isJpg ? 'image/jpeg' : 'application/octet-stream');
  const safeName = rawName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = 'oak_' + safeName + '.' + ext;
  fs.writeFileSync(path.join(texDir, fileName), imgBuf);
  extractedTextures[rawName] = {
    fileName,
    mime,
    dataUrl: `data:${mime};base64,${imgBuf.toString('base64')}`,
    bytes: imgBuf.length
  };
  console.log('EXTRACTED_TEX:', rawName, '->', fileName, imgBuf.length, 'bytes');
}

// Helper: read Model Lcl Translation / Rotation / Scaling
function getModelTransform(modelNode) {
  let t = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1];
  const p70 = modelNode.children.find(ch => ch.name === 'Properties70');
  if (p70) {
    for (const p of p70.children) {
      if (p.name !== 'P') continue;
      const pname = p.props[0];
      if (pname === 'Lcl Translation') t = [Number(p.props[4]), Number(p.props[5]), Number(p.props[6])];
      if (pname === 'Lcl Rotation') r = [Number(p.props[4]), Number(p.props[5]), Number(p.props[6])];
      if (pname === 'Lcl Scaling') s = [Number(p.props[4]), Number(p.props[5]), Number(p.props[6])];
    }
  }
  return { t, r, s };
}

function makeMatrix(t, rDeg, s) {
  const rad = Math.PI / 180;
  const rx = rDeg[0] * rad, ry = rDeg[1] * rad, rz = rDeg[2] * rad;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  // FBX default XYZ Euler: R = Rz * Ry * Rx
  const m00 = cy * cz * s[0];
  const m01 = (cz * sx * sy - cx * sz) * s[1];
  const m02 = (cx * cz * sy + sx * sz) * s[2];
  const m10 = cy * sz * s[0];
  const m11 = (cx * cz + sx * sy * sz) * s[1];
  const m12 = (cx * sy * sz - cz * sx) * s[2];
  const m20 = -sy * s[0];
  const m21 = cy * sx * s[1];
  const m22 = cx * cy * s[2];
  return [m00, m01, m02, t[0], m10, m11, m12, t[1], m20, m21, m22, t[2]];
}

function applyMatPos(m, x, y, z) {
  return [
    m[0] * x + m[1] * y + m[2] * z + m[3],
    m[4] * x + m[5] * y + m[6] * z + m[7],
    m[8] * x + m[9] * y + m[10] * z + m[11]
  ];
}

function applyMatNorm(m, x, y, z) {
  const nx = m[0] * x + m[1] * y + m[2] * z;
  const ny = m[4] * x + m[5] * y + m[6] * z;
  const nz = m[8] * x + m[9] * y + m[10] * z;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

// Build GLB primitives from each Geometry connected to a Model
const gltfMaterials = [];
const gltfMeshes = [];
const gltfNodes = [];
const gltfAccessors = [];
const gltfBufferViews = [];
const binChunks = [];
let binOffset = 0;

function appendBin(typedArray, target) {
  const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
  const pad = (4 - (raw.length % 4)) % 4;
  const bvIdx = gltfBufferViews.length;
  gltfBufferViews.push({
    buffer: 0,
    byteOffset: binOffset,
    byteLength: raw.length,
    ...(target ? { target } : {})
  });
  binChunks.push(raw);
  if (pad) binChunks.push(Buffer.alloc(pad));
  binOffset += raw.length + pad;
  return bvIdx;
}

const models = objectsNode.children.filter(c => c.name === 'Model');
for (const model of models) {
  const modelId = String(model.props[0]);
  const modelName = String(model.props[1] || '').split('\x00')[0];
  const kids = childrenOf.get(modelId) || [];
  const geoNode = kids.map(id => byId.get(id)).find(n => n && n.name === 'Geometry');
  if (!geoNode) continue;

  const { t, r, s } = getModelTransform(model);
  const mat = makeMatrix(t, r, s);
  console.log('MODEL:', modelName, 'T:', t, 'R:', r, 'S:', s);

  const vertsProp = geoNode.children.find(ch => ch.name === 'Vertices').props[0];
  const idxProp = geoNode.children.find(ch => ch.name === 'PolygonVertexIndex').props[0];
  const verts = decodeArray(vertsProp.type, vertsProp.arrLen, vertsProp.enc, vertsProp.compLen, vertsProp.dataStart);
  const polyIdx = decodeArray(idxProp.type, idxProp.arrLen, idxProp.enc, idxProp.compLen, idxProp.dataStart);

  // UVs
  const uvLayer = geoNode.children.find(ch => ch.name === 'LayerElementUV');
  let uvData = null, uvIndex = null, uvMapType = '', uvRefType = '';
  if (uvLayer) {
    const uvn = uvLayer.children.find(ch => ch.name === 'UV');
    const uvin = uvLayer.children.find(ch => ch.name === 'UVIndex');
    const mt = uvLayer.children.find(ch => ch.name === 'MappingInformationType');
    const rt = uvLayer.children.find(ch => ch.name === 'ReferenceInformationType');
    if (uvn) uvData = decodeArray(uvn.props[0].type, uvn.props[0].arrLen, uvn.props[0].enc, uvn.props[0].compLen, uvn.props[0].dataStart);
    if (uvin) uvIndex = decodeArray(uvin.props[0].type, uvin.props[0].arrLen, uvin.props[0].enc, uvin.props[0].compLen, uvin.props[0].dataStart);
    if (mt) uvMapType = mt.props[0];
    if (rt) uvRefType = rt.props[0];
  }

  // Normals
  const normLayer = geoNode.children.find(ch => ch.name === 'LayerElementNormal');
  let normData = null, normIndex = null, normMapType = '', normRefType = '';
  if (normLayer) {
    const nn = normLayer.children.find(ch => ch.name === 'Normals');
    const nin = normLayer.children.find(ch => ch.name === 'NormalsIndex');
    const mt = normLayer.children.find(ch => ch.name === 'MappingInformationType');
    const rt = normLayer.children.find(ch => ch.name === 'ReferenceInformationType');
    if (nn) normData = decodeArray(nn.props[0].type, nn.props[0].arrLen, nn.props[0].enc, nn.props[0].compLen, nn.props[0].dataStart);
    if (nin) normIndex = decodeArray(nin.props[0].type, nin.props[0].arrLen, nin.props[0].enc, nin.props[0].compLen, nin.props[0].dataStart);
    if (mt) normMapType = mt.props[0];
    if (rt) normRefType = rt.props[0];
  }

  // Triangulate polygons
  const outPos = [];
  const outNorm = [];
  const outUv = [];
  let poly = [];
  for (let i = 0; i < polyIdx.length; i++) {
    const rawIdx = polyIdx[i];
    const isEnd = rawIdx < 0;
    const vIdx = isEnd ? (~rawIdx) : rawIdx;
    poly.push({ vIdx, polyVertIdx: i });
    if (isEnd) {
      for (let k = 1; k < poly.length - 1; k++) {
        const tri = [poly[0], poly[k], poly[k + 1]];
        const p3 = tri.map(tv => applyMatPos(mat, verts[tv.vIdx * 3], verts[tv.vIdx * 3 + 1], verts[tv.vIdx * 3 + 2]));
        // Fallback face normal
        const e1 = [p3[1][0] - p3[0][0], p3[1][1] - p3[0][1], p3[1][2] - p3[0][2]];
        const e2 = [p3[2][0] - p3[0][0], p3[2][1] - p3[0][1], p3[2][2] - p3[0][2]];
        let fn = [
          e1[1] * e2[2] - e1[2] * e2[1],
          e1[2] * e2[0] - e1[0] * e2[2],
          e1[0] * e2[1] - e1[1] * e2[0]
        ];
        const fl = Math.hypot(fn[0], fn[1], fn[2]) || 1;
        fn = [fn[0] / fl, fn[1] / fl, fn[2] / fl];

        for (let c = 0; c < 3; c++) {
          const tv = tri[c];
          outPos.push(p3[c][0], p3[c][1], p3[c][2]);
          if (normData) {
            let ni = normMapType === 'ByVertice' ? tv.vIdx : tv.polyVertIdx;
            if (normRefType === 'IndexToDirect' && normIndex) ni = normIndex[ni];
            const n = applyMatNorm(mat, normData[ni * 3], normData[ni * 3 + 1], normData[ni * 3 + 2]);
            outNorm.push(n[0], n[1], n[2]);
          } else {
            outNorm.push(fn[0], fn[1], fn[2]);
          }
          if (uvData) {
            let ui = uvMapType === 'ByVertice' ? tv.vIdx : tv.polyVertIdx;
            if (uvRefType === 'IndexToDirect' && uvIndex) ui = uvIndex[ui];
            // Flip V for glTF convention
            outUv.push(uvData[ui * 2], 1.0 - uvData[ui * 2 + 1]);
          } else {
            outUv.push(0, 0);
          }
        }
      }
      poly = [];
    }
  }

  const posArr = new Float32Array(outPos);
  const normArr = new Float32Array(outNorm);
  const uvArr = new Float32Array(outUv);
  const vCount = posArr.length / 3;

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < posArr.length; i += 3) {
    if (posArr[i] < minX) minX = posArr[i];
    if (posArr[i + 1] < minY) minY = posArr[i + 1];
    if (posArr[i + 2] < minZ) minZ = posArr[i + 2];
    if (posArr[i] > maxX) maxX = posArr[i];
    if (posArr[i + 1] > maxY) maxY = posArr[i + 1];
    if (posArr[i + 2] > maxZ) maxZ = posArr[i + 2];
  }

  const posBv = appendBin(posArr, 34962);
  const normBv = appendBin(normArr, 34962);
  const uvBv = appendBin(uvArr, 34962);

  const posAcc = gltfAccessors.length;
  gltfAccessors.push({ bufferView: posBv, componentType: 5126, count: vCount, type: 'VEC3', min: [minX, minY, minZ], max: [maxX, maxY, maxZ] });
  const normAcc = gltfAccessors.length;
  gltfAccessors.push({ bufferView: normBv, componentType: 5126, count: vCount, type: 'VEC3' });
  const uvAcc = gltfAccessors.length;
  gltfAccessors.push({ bufferView: uvBv, componentType: 5126, count: vCount, type: 'VEC2' });

  const isLeaf = /leaf/i.test(modelName);
  const matIdx = gltfMaterials.length;
  gltfMaterials.push({
    name: modelName,
    doubleSided: isLeaf,
    pbrMetallicRoughness: {
      baseColorFactor: isLeaf ? [0.85, 0.95, 0.82, 1] : [0.78, 0.68, 0.58, 1],
      metallicFactor: 0.0,
      roughnessFactor: isLeaf ? 0.88 : 0.95
    }
  });

  const meshIdx = gltfMeshes.length;
  gltfMeshes.push({
    name: modelName,
    primitives: [{
      attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc },
      material: matIdx
    }]
  });
  gltfNodes.push({ name: modelName, mesh: meshIdx });
  console.log('MESH_OK:', modelName, 'tris=', vCount / 3, 'boundsY=', minY.toFixed(2), '..', maxY.toFixed(2));
}

const gltf = {
  asset: { version: '2.0', generator: 'FPS-Greenhouse-FBX2GLB' },
  scene: 0,
  scenes: [{ nodes: gltfNodes.map((_, i) => i) }],
  nodes: gltfNodes,
  meshes: gltfMeshes,
  materials: gltfMaterials,
  accessors: gltfAccessors,
  bufferViews: gltfBufferViews,
  buffers: [{ byteLength: binOffset }]
};

const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
const jsonBuf = Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]);
const binBuf = Buffer.concat(binChunks);

const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(totalLen, 8);

const jHdr = Buffer.alloc(8);
jHdr.writeUInt32LE(jsonBuf.length, 0);
jHdr.writeUInt32LE(0x4e4f534a, 4);

const bHdr = Buffer.alloc(8);
bHdr.writeUInt32LE(binBuf.length, 0);
bHdr.writeUInt32LE(0x004e4942, 4);

const glbBuf = Buffer.concat([header, jHdr, jsonBuf, bHdr, binBuf]);
fs.writeFileSync(glbPath, glbBuf);
console.log('GLB_OK:', glbPath, 'bytes=' + glbBuf.length);

// Build file://-safe JS bundle (matching laserGun.bundle.js pattern)
const texMap = {};
for (const [k, v] of Object.entries(extractedTextures)) {
  texMap[k] = v.dataUrl;
}
const bundle = {
  glbBase64: glbBuf.toString('base64'),
  textures: texMap
};
fs.writeFileSync(bundlePath, 'window.__OAK_TREE_BUNDLE__ = ' + JSON.stringify(bundle) + ';\n', 'utf8');
console.log('BUNDLE_OK:', bundlePath, 'bytes=' + fs.statSync(bundlePath).size);
