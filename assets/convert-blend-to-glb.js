const fs = require('fs');
const path = require('path');

const blendPath = path.join(__dirname, 'models', 'laserGun.blend');
const glbPath = path.join(__dirname, 'models', 'laserGun.glb');

const buf = fs.readFileSync(blendPath);
if (buf.toString('ascii', 0, 7) !== 'BLENDER') {
  throw new Error('Not an uncompressed BLENDER file');
}
const ptrSize = buf[7] === 0x2d ? 8 : 4; // '-' = 64-bit, '_' = 32-bit
const hdrSize = 4 + 4 + ptrSize + 4 + 4;

// 1. Parse all file blocks
const blocks = [];
const blockByPtr = new Map();
let off = 12;
let dnaBlock = null;

while (off + hdrSize <= buf.length) {
  const code = buf.toString('ascii', off, off + 4).replace(/\0/g, '');
  const size = buf.readUInt32LE(off + 4);
  const oldPtr = ptrSize === 8 ? buf.readBigUInt64LE(off + 8) : BigInt(buf.readUInt32LE(off + 8));
  const sdnaIndex = buf.readUInt32LE(off + 8 + ptrSize);
  const count = buf.readUInt32LE(off + 12 + ptrSize);
  const dataStart = off + hdrSize;
  const dataEnd = dataStart + size;
  if (code === 'ENDB') break;
  const blk = { code, size, oldPtr, sdnaIndex, count, dataStart, dataEnd };
  blocks.push(blk);
  if (oldPtr !== 0n) blockByPtr.set(oldPtr, blk);
  if (code === 'DNA1') dnaBlock = blk;
  off = dataEnd;
}

if (!dnaBlock) throw new Error('DNA1 block not found');

// 2. Parse SDNA
function align4(p) { return (p + 3) & ~3; }
let p = dnaBlock.dataStart;
if (buf.toString('ascii', p, p + 4) !== 'SDNA') throw new Error('Invalid SDNA');
p += 4;

function readStringArray(tag) {
  if (buf.toString('ascii', p, p + 4) !== tag) throw new Error('Expected ' + tag);
  p += 4;
  const n = buf.readInt32LE(p); p += 4;
  const arr = [];
  for (let i = 0; i < n; i++) {
    let end = p;
    while (buf[end] !== 0) end++;
    arr.push(buf.toString('ascii', p, end));
    p = end + 1;
  }
  p = align4(p);
  return arr;
}

const names = readStringArray('NAME');
const types = readStringArray('TYPE');
if (buf.toString('ascii', p, p + 4) !== 'TLEN') throw new Error('Expected TLEN');
p += 4;
const tlen = [];
for (let i = 0; i < types.length; i++) {
  tlen.push(buf.readUInt16LE(p)); p += 2;
}
p = align4(p);

if (buf.toString('ascii', p, p + 4) !== 'STRC') throw new Error('Expected STRC');
p += 4;
const numStructs = buf.readInt32LE(p); p += 4;

function fieldArrayLen(name) {
  let mult = 1;
  const re = /\[(\d+)\]/g;
  let m;
  while ((m = re.exec(name)) !== null) mult *= parseInt(m[1], 10);
  return mult;
}
function cleanFieldName(name) {
  return name.replace(/^\*+/, '').replace(/^\(\*+/, '').replace(/\).*$/, '').replace(/\[.*$/, '');
}

const structByName = new Map();
for (let i = 0; i < numStructs; i++) {
  const typeIdx = buf.readUInt16LE(p); p += 2;
  const numFields = buf.readUInt16LE(p); p += 2;
  const sName = types[typeIdx];
  const fields = new Map();
  let fOff = 0;
  for (let f = 0; f < numFields; f++) {
    const fTypeIdx = buf.readUInt16LE(p); p += 2;
    const fNameIdx = buf.readUInt16LE(p); p += 2;
    const rawName = names[fNameIdx];
    const fType = types[fTypeIdx];
    const isPtr = rawName.startsWith('*') || rawName.startsWith('(*');
    const elemSize = isPtr ? ptrSize : tlen[fTypeIdx];
    const fSize = elemSize * fieldArrayLen(rawName);
    const clean = cleanFieldName(rawName);
    fields.set(clean, { offset: fOff, size: fSize, type: fType, rawName, isPtr });
    fOff += fSize;
  }
  structByName.set(sName, { name: sName, size: tlen[typeIdx], fields });
}

const stID = structByName.get('ID');
const stObject = structByName.get('Object');
const stMesh = structByName.get('Mesh');
const stMVert = structByName.get('MVert');
const stMPoly = structByName.get('MPoly');
const stMLoop = structByName.get('MLoop');
const stMLoopUV = structByName.get('MLoopUV');
const stCustomData = structByName.get('CustomData');
const stCustomDataLayer = structByName.get('CustomDataLayer');
const stMaterial = structByName.get('Material');
const stNodeTree = structByName.get('bNodeTree');
const stNode = structByName.get('bNode');
const stNodeSocket = structByName.get('bNodeSocket');

function readPtr(base, field) {
  if (!field) return 0n;
  return ptrSize === 8 ? buf.readBigUInt64LE(base + field.offset) : BigInt(buf.readUInt32LE(base + field.offset));
}
function readPtrAt(absOff) {
  return ptrSize === 8 ? buf.readBigUInt64LE(absOff) : BigInt(buf.readUInt32LE(absOff));
}
function readCStr(base, offset, maxLen = 64) {
  let end = base + offset;
  while (end < base + offset + maxLen && buf[end] !== 0) end++;
  return buf.toString('ascii', base + offset, end);
}

// 3. Parse Blender Materials and their shader node trees
const matDefByPtr = new Map();
const gltfMaterials = [];
const matIndexByKey = new Map();

function extractMaterialInfo(maBlk) {
  const maName = readCStr(maBlk.dataStart, stID.fields.get('name').offset).replace(/^MA/, '');
  let baseColor = [0.75, 0.75, 0.75];
  let emissiveColor = null;
  let hasTexImage = false;
  let isEmission = false;
  let isGlass = false;

  const ntBlk = blockByPtr.get(readPtr(maBlk.dataStart, stMaterial.fields.get('nodetree')));
  if (ntBlk && stNodeTree && stNode && stNodeSocket) {
    let ndPtr = readPtrAt(ntBlk.dataStart + stNodeTree.fields.get('nodes').offset);
    while (ndPtr !== 0n) {
      const nb = blockByPtr.get(ndPtr);
      if (!nb) break;
      const idname = readCStr(nb.dataStart, stNode.fields.get('idname').offset);
      if (idname === 'ShaderNodeTexImage') hasTexImage = true;
      if (idname === 'ShaderNodeBsdfGlass') isGlass = true;
      if (idname === 'ShaderNodeEmission') isEmission = true;

      if (idname === 'ShaderNodeBsdfPrincipled' || idname === 'ShaderNodeEmission' || idname === 'ShaderNodeBsdfDiffuse') {
        let sp = readPtrAt(nb.dataStart + stNode.fields.get('inputs').offset);
        while (sp !== 0n) {
          const sb = blockByPtr.get(sp);
          if (!sb) break;
          const sname = readCStr(sb.dataStart, stNodeSocket.fields.get('name').offset);
          const dvb = blockByPtr.get(readPtr(sb.dataStart, stNodeSocket.fields.get('default_value')));
          if (dvb && dvb.size >= 16) {
            const r = buf.readFloatLE(dvb.dataStart);
            const g = buf.readFloatLE(dvb.dataStart + 4);
            const b = buf.readFloatLE(dvb.dataStart + 8);
            if (idname === 'ShaderNodeEmission' && sname === 'Color') {
              emissiveColor = [r, g, b];
            } else if ((sname === 'Base Color' || sname === 'Color') && idname !== 'ShaderNodeEmission') {
              baseColor = [r, g, b];
            }
          }
          sp = readPtrAt(sb.dataStart);
        }
      }
      ndPtr = readPtrAt(nb.dataStart);
    }
  }

  // Classify into rich PBR glTF materials preserving original Blender look
  let def;
  if (isEmission && emissiveColor) {
    def = {
      name: maName,
      pbrMetallicRoughness: {
        baseColorFactor: [
          Math.min(1, emissiveColor[0] * 0.6 + 0.08),
          Math.min(1, emissiveColor[1] * 0.6 + 0.16),
          Math.min(1, emissiveColor[2] * 0.8 + 0.2),
          1
        ],
        metallicFactor: isGlass ? 0.15 : 0.1,
        roughnessFactor: isGlass ? 0.12 : 0.22
      },
      emissiveFactor: [
        Math.min(1, Math.max(0, emissiveColor[0])),
        Math.min(1, Math.max(0, emissiveColor[1])),
        Math.min(1, Math.max(0, emissiveColor[2]))
      ],
      extras: { isLaserEmissive: true, useMetalTextures: false }
    };
  } else if (hasTexImage) {
    // Brushed steel/titanium mechanical parts that use metalTexture + metalRoughness + metalMetalic
    def = {
      name: maName,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0.92,
        roughnessFactor: 0.32
      },
      extras: { isLaserEmissive: false, useMetalTextures: true }
    };
  } else {
    const lum = baseColor[0] * 0.2126 + baseColor[1] * 0.7152 + baseColor[2] * 0.0722;
    if (lum < 0.03) {
      // Matte dark gunmetal / black polymer grip & fittings
      def = {
        name: maName,
        pbrMetallicRoughness: {
          baseColorFactor: [0.045, 0.05, 0.058, 1],
          metallicFactor: 0.45,
          roughnessFactor: 0.42
        },
        extras: { isLaserEmissive: false, useMetalTextures: false, useRoughnessOnly: true }
      };
    } else {
      // Colored anodized body (e.g. crimson red chassis)
      def = {
        name: maName,
        pbrMetallicRoughness: {
          baseColorFactor: [
            Math.min(1, baseColor[0] * 1.25),
            Math.min(1, baseColor[1] * 1.15),
            Math.min(1, baseColor[2] * 1.15),
            1
          ],
          metallicFactor: 0.58,
          roughnessFactor: 0.34
        },
        extras: { isLaserEmissive: false, useMetalTextures: false, useRoughnessOnly: true }
      };
    }
  }
  return def;
}

for (const blk of blocks) {
  if (blk.code !== 'MA') continue;
  const maName = readCStr(blk.dataStart, stID.fields.get('name').offset);
  if (maName.includes('FR16-458SOC')) continue;
  matDefByPtr.set(blk.oldPtr, extractMaterialInfo(blk));
}

function getOrCreateMatIndex(matPtr) {
  const key = matPtr ? matPtr.toString() : 'default';
  if (matIndexByKey.has(key)) return matIndexByKey.get(key);
  const def = (matPtr && matDefByPtr.get(matPtr)) || {
    name: 'DefaultGunMetal',
    pbrMetallicRoughness: { baseColorFactor: [0.75, 0.77, 0.8, 1], metallicFactor: 0.85, roughnessFactor: 0.35 },
    extras: { isLaserEmissive: false, useMetalTextures: true }
  };
  const idx = gltfMaterials.length;
  gltfMaterials.push(def);
  matIndexByKey.set(key, idx);
  return idx;
}

// 4. Collect gun mesh objects (EXCLUDING reference image backdrop planes!)
const buckets = new Map(); // matIdx -> { positions: [], normals: [], uvs: [] }
function getBucket(matIdx) {
  let b = buckets.get(matIdx);
  if (!b) {
    b = { positions: [], normals: [], uvs: [] };
    buckets.set(matIdx, b);
  }
  return b;
}

let meshCount = 0;
let skippedCount = 0;
let triCount = 0;
let hasAnyUV = false;

const mvCoOff = stMVert.fields.get('co').offset;
const mpStartOff = stMPoly.fields.get('loopstart').offset;
const mpTotOff = stMPoly.fields.get('totloop').offset;
const mpMatOff = stMPoly.fields.get('mat_nr').offset;
const mpFlagOff = stMPoly.fields.get('flag').offset;
const mlVertOff = stMLoop.fields.get('v').offset;
const uvFieldOff = stMLoopUV ? stMLoopUV.fields.get('uv').offset : 0;

for (const blk of blocks) {
  if (blk.code !== 'OB') continue;
  const base = blk.dataStart;
  const obType = buf.readInt16LE(base + stObject.fields.get('type').offset);
  if (obType !== 1) continue; // 1 = OB_MESH

  const obName = readCStr(base, stID.fields.get('name').offset);
  if (obName.includes('FR16-458SOC') || /plane|backdrop|ref|image|background/i.test(obName)) {
    console.log(`Skipping reference object: ${obName}`);
    skippedCount++;
    continue;
  }

  const dataPtr = readPtr(base, stObject.fields.get('data'));
  const meBlk = blockByPtr.get(dataPtr);
  if (!meBlk || meBlk.code !== 'ME') continue;

  const obmatOff = base + stObject.fields.get('obmat').offset;
  const m = new Float32Array(16);
  for (let i = 0; i < 16; i++) m[i] = buf.readFloatLE(obmatOff + i * 4);

  const meBase = meBlk.dataStart;
  const totvert = buf.readInt32LE(meBase + stMesh.fields.get('totvert').offset);
  const totpoly = buf.readInt32LE(meBase + stMesh.fields.get('totpoly').offset);
  const totloop = buf.readInt32LE(meBase + stMesh.fields.get('totloop').offset);
  if (totvert <= 0 || totpoly <= 0 || totloop <= 0) continue;

  const mvertBlk = blockByPtr.get(readPtr(meBase, stMesh.fields.get('mvert')));
  const mpolyBlk = blockByPtr.get(readPtr(meBase, stMesh.fields.get('mpoly')));
  const mloopBlk = blockByPtr.get(readPtr(meBase, stMesh.fields.get('mloop')));
  if (!mvertBlk || !mpolyBlk || !mloopBlk) continue;

  // Read mesh material slot pointers
  const totcol = buf.readInt16LE(meBase + stMesh.fields.get('totcol').offset);
  const matArrBlk = blockByPtr.get(readPtr(meBase, stMesh.fields.get('mat')));
  const meshMatPtrs = [];
  if (matArrBlk && totcol > 0) {
    for (let i = 0; i < totcol; i++) {
      meshMatPtrs.push(readPtrAt(matArrBlk.dataStart + i * ptrSize));
    }
  }

  // Locate MLoopUV
  let uvBlk = blockByPtr.get(readPtr(meBase, stMesh.fields.get('mloopuv')));
  if (!uvBlk && stCustomData && stCustomDataLayer && stMesh.fields.has('ldata')) {
    const ldataBase = meBase + stMesh.fields.get('ldata').offset;
    const totlayer = buf.readInt32LE(ldataBase + stCustomData.fields.get('totlayer').offset);
    const layersBlk = blockByPtr.get(readPtr(ldataBase, stCustomData.fields.get('layers')));
    if (layersBlk && totlayer > 0) {
      for (let li = 0; li < totlayer; li++) {
        const lBase = layersBlk.dataStart + li * stCustomDataLayer.size;
        const lType = buf.readInt32LE(lBase + stCustomDataLayer.fields.get('type').offset);
        if (lType === 16) { // CD_MLOOPUV
          uvBlk = blockByPtr.get(readPtr(lBase, stCustomDataLayer.fields.get('data')));
          if (uvBlk) break;
        }
      }
    }
  }

  // Pre-transform vertices: Blender obmat (col-major) -> Blender Z-up -> glTF Y-up (X, Z, -Y)
  const vPos = new Float32Array(totvert * 3);
  let obMinX = Infinity, obMinY = Infinity, obMinZ = Infinity;
  let obMaxX = -Infinity, obMaxY = -Infinity, obMaxZ = -Infinity;
  for (let vi = 0; vi < totvert; vi++) {
    const vb = mvertBlk.dataStart + vi * stMVert.size + mvCoOff;
    const bx = buf.readFloatLE(vb);
    const by = buf.readFloatLE(vb + 4);
    const bz = buf.readFloatLE(vb + 8);
    const wx = m[0] * bx + m[4] * by + m[8] * bz + m[12];
    const wy = m[1] * bx + m[5] * by + m[9] * bz + m[13];
    const wz = m[2] * bx + m[6] * by + m[10] * bz + m[14];
    const gx = wx, gy = wz, gz = -wy;
    vPos[vi * 3] = gx;
    vPos[vi * 3 + 1] = gy;
    vPos[vi * 3 + 2] = gz;
    if (gx < obMinX) obMinX = gx; if (gx > obMaxX) obMaxX = gx;
    if (gy < obMinY) obMinY = gy; if (gy > obMaxY) obMaxY = gy;
    if (gz < obMinZ) obMinZ = gz; if (gz > obMaxZ) obMaxZ = gz;
  }

  // Extra safety: skip flat single-quad reference cards
  if (totpoly <= 2 && Math.min(obMaxX - obMinX, obMaxY - obMinY, obMaxZ - obMinZ) < 0.02) {
    console.log(`Skipping flat card: ${obName}`);
    skippedCount++;
    continue;
  }

  // Compute Newell polygon normals (accurate even for concave n-gons!) & smooth vertex normals
  const smoothNorm = new Float32Array(totvert * 3);
  const polyNormals = new Float32Array(totpoly * 3);
  for (let pi = 0; pi < totpoly; pi++) {
    const pb = mpolyBlk.dataStart + pi * stMPoly.size;
    const loopStart = buf.readInt32LE(pb + mpStartOff);
    const loopCount = buf.readInt32LE(pb + mpTotOff);
    const flag = buf.readUInt8(pb + mpFlagOff);
    if (loopCount < 3) continue;
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < loopCount; k++) {
      const va = buf.readInt32LE(mloopBlk.dataStart + (loopStart + k) * stMLoop.size + mlVertOff);
      const vb = buf.readInt32LE(mloopBlk.dataStart + (loopStart + ((k + 1) % loopCount)) * stMLoop.size + mlVertOff);
      const ax = vPos[va * 3], ay = vPos[va * 3 + 1], az = vPos[va * 3 + 2];
      const bx = vPos[vb * 3], by = vPos[vb * 3 + 1], bz = vPos[vb * 3 + 2];
      nx += (ay - by) * (az + bz);
      ny += (az - bz) * (ax + bx);
      nz += (ax - bx) * (ay + by);
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    polyNormals[pi * 3] = nx;
    polyNormals[pi * 3 + 1] = ny;
    polyNormals[pi * 3 + 2] = nz;
    if (flag & 1) {
      for (let k = 0; k < loopCount; k++) {
        const vi = buf.readInt32LE(mloopBlk.dataStart + (loopStart + k) * stMLoop.size + mlVertOff);
        smoothNorm[vi * 3] += nx;
        smoothNorm[vi * 3 + 1] += ny;
        smoothNorm[vi * 3 + 2] += nz;
      }
    }
  }
  for (let vi = 0; vi < totvert; vi++) {
    const nx = smoothNorm[vi * 3], ny = smoothNorm[vi * 3 + 1], nz = smoothNorm[vi * 3 + 2];
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      smoothNorm[vi * 3] = nx / len;
      smoothNorm[vi * 3 + 1] = ny / len;
      smoothNorm[vi * 3 + 2] = nz / len;
    }
  }

  // 2D Ear-Clipping triangulator for concave Blender n-gons (prevents overlapping Z-fighting triangles!)
  function triangulatePolygon(loopStart, loopCount, fnx, fny, fnz) {
    if (loopCount === 3) return [[loopStart, loopStart + 1, loopStart + 2]];

    const pts = [];
    for (let k = 0; k < loopCount; k++) {
      const vi = buf.readInt32LE(mloopBlk.dataStart + (loopStart + k) * stMLoop.size + mlVertOff);
      pts.push([vPos[vi * 3], vPos[vi * 3 + 1], vPos[vi * 3 + 2], loopStart + k]);
    }

    const ax = Math.abs(fnx), ay = Math.abs(fny), az = Math.abs(fnz);
    let uIdx = 0, vIdx = 1;
    if (ax >= ay && ax >= az) { uIdx = 1; vIdx = 2; }
    else if (ay >= ax && ay >= az) { uIdx = 2; vIdx = 0; }

    const poly = pts.map(p => ({ x: p[uIdx], y: p[vIdx], loop: p[3] }));
    let area2 = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      area2 += a.x * b.y - b.x * a.y;
    }
    const orient = area2 >= 0 ? 1 : -1;

    const cross2 = (a, b, c) => ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) * orient;
    const ptInTri = (p, a, b, c) =>
      cross2(a, b, p) >= -1e-7 && cross2(b, c, p) >= -1e-7 && cross2(c, a, p) >= -1e-7;

    const tris = [];
    const idxList = poly.map((_, i) => i);
    let guard = idxList.length * idxList.length + 10;

    while (idxList.length > 3 && guard-- > 0) {
      let clipped = false;
      const m = idxList.length;
      for (let i = 0; i < m; i++) {
        const prev = idxList[(i + m - 1) % m];
        const curr = idxList[i];
        const next = idxList[(i + 1) % m];
        const a = poly[prev], b = poly[curr], c = poly[next];
        if (cross2(a, b, c) <= 1e-8) continue;

        let hasInside = false;
        for (let j = 0; j < m; j++) {
          const test = idxList[j];
          if (test === prev || test === curr || test === next) continue;
          if (ptInTri(poly[test], a, b, c)) { hasInside = true; break; }
        }
        if (!hasInside) {
          tris.push([a.loop, b.loop, c.loop]);
          idxList.splice(i, 1);
          clipped = true;
          break;
        }
      }
      if (!clipped) break;
    }

    if (idxList.length === 3) {
      tris.push([poly[idxList[0]].loop, poly[idxList[1]].loop, poly[idxList[2]].loop]);
    } else if (idxList.length > 3) {
      for (let k = 1; k < idxList.length - 1; k++) {
        tris.push([poly[idxList[0]].loop, poly[idxList[k]].loop, poly[idxList[k + 1]].loop]);
      }
    }
    return tris;
  }

  for (let pi = 0; pi < totpoly; pi++) {
    const pb = mpolyBlk.dataStart + pi * stMPoly.size;
    const loopStart = buf.readInt32LE(pb + mpStartOff);
    const loopCount = buf.readInt32LE(pb + mpTotOff);
    const matNr = buf.readInt16LE(pb + mpMatOff);
    const isSmooth = (buf.readUInt8(pb + mpFlagOff) & 1) !== 0;
    if (loopCount < 3) continue;

    const matPtr = meshMatPtrs[matNr] || meshMatPtrs[0] || 0n;
    const matIdx = getOrCreateMatIndex(matPtr);
    const bucket = getBucket(matIdx);
    const fnx = polyNormals[pi * 3], fny = polyNormals[pi * 3 + 1], fnz = polyNormals[pi * 3 + 2];

    const pushLoopVert = loopIdx => {
      const vi = buf.readInt32LE(mloopBlk.dataStart + loopIdx * stMLoop.size + mlVertOff);
      bucket.positions.push(vPos[vi * 3], vPos[vi * 3 + 1], vPos[vi * 3 + 2]);
      if (isSmooth) {
        const snx = smoothNorm[vi * 3], sny = smoothNorm[vi * 3 + 1], snz = smoothNorm[vi * 3 + 2];
        if (snx * snx + sny * sny + snz * snz > 0.01) {
          bucket.normals.push(snx, sny, snz);
        } else {
          bucket.normals.push(fnx, fny, fnz);
        }
      } else {
        bucket.normals.push(fnx, fny, fnz);
      }
      if (uvBlk && stMLoopUV) {
        hasAnyUV = true;
        const ub = uvBlk.dataStart + loopIdx * stMLoopUV.size + uvFieldOff;
        const u = buf.readFloatLE(ub);
        const v = buf.readFloatLE(ub + 4);
        bucket.uvs.push(u, 1.0 - v);
      } else {
        bucket.uvs.push(0, 0);
      }
    };

    const tris = triangulatePolygon(loopStart, loopCount, fnx, fny, fnz);
    for (let ti = 0; ti < tris.length; ti++) {
      pushLoopVert(tris[ti][0]);
      pushLoopVert(tris[ti][1]);
      pushLoopVert(tris[ti][2]);
      triCount++;
    }
  }
  meshCount++;
}

if (triCount === 0) throw new Error('No mesh triangles found in laserGun.blend');

// 5. Pack each material bucket into its own glTF primitive
const binChunks = [];
let binOffset = 0;
const bufferViews = [];
const accessors = [];
const primitives = [];

let gMinX = Infinity, gMinY = Infinity, gMinZ = Infinity;
let gMaxX = -Infinity, gMaxY = -Infinity, gMaxZ = -Infinity;
let totalVerts = 0;

for (const [matIdx, bucket] of buckets.entries()) {
  const vertCount = bucket.positions.length / 3;
  if (vertCount === 0) continue;
  totalVerts += vertCount;

  const posArr = new Float32Array(bucket.positions);
  const normArr = new Float32Array(bucket.normals);
  const uvArr = new Float32Array(bucket.uvs);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < posArr.length; i += 3) {
    const x = posArr[i], y = posArr[i + 1], z = posArr[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  if (minX < gMinX) gMinX = minX; if (maxX > gMaxX) gMaxX = maxX;
  if (minY < gMinY) gMinY = minY; if (maxY > gMaxY) gMaxY = maxY;
  if (minZ < gMinZ) gMinZ = minZ; if (maxZ > gMaxZ) gMaxZ = maxZ;

  const posBuf = Buffer.from(posArr.buffer);
  const normBuf = Buffer.from(normArr.buffer);
  const uvBuf = Buffer.from(uvArr.buffer);

  const posBv = bufferViews.length;
  bufferViews.push({ buffer: 0, byteOffset: binOffset, byteLength: posBuf.length, target: 34962 });
  binChunks.push(posBuf); binOffset += posBuf.length;

  const posAcc = accessors.length;
  accessors.push({
    bufferView: posBv,
    componentType: 5126,
    count: vertCount,
    type: 'VEC3',
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ]
  });

  const normBv = bufferViews.length;
  bufferViews.push({ buffer: 0, byteOffset: binOffset, byteLength: normBuf.length, target: 34962 });
  binChunks.push(normBuf); binOffset += normBuf.length;

  const normAcc = accessors.length;
  accessors.push({ bufferView: normBv, componentType: 5126, count: vertCount, type: 'VEC3' });

  const attrs = { POSITION: posAcc, NORMAL: normAcc };

  if (hasAnyUV) {
    const uvBv = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: binOffset, byteLength: uvBuf.length, target: 34962 });
    binChunks.push(uvBuf); binOffset += uvBuf.length;

    const uvAcc = accessors.length;
    accessors.push({ bufferView: uvBv, componentType: 5126, count: vertCount, type: 'VEC2' });
    attrs.TEXCOORD_0 = uvAcc;
  }

  primitives.push({ attributes: attrs, material: matIdx });
  console.log(`Primitive mat[${matIdx}] (${gltfMaterials[matIdx].name}): tris=${vertCount / 3}, extras=${JSON.stringify(gltfMaterials[matIdx].extras)}`);
}

const binRaw = Buffer.concat(binChunks);
const binPadLen = (4 - (binRaw.length % 4)) % 4;
const binChunk = binPadLen ? Buffer.concat([binRaw, Buffer.alloc(binPadLen)]) : binRaw;

const gltfJson = {
  asset: { version: '2.0', generator: 'SunlitGreenhouse Blend2GLB v2' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: 'LaserGun', mesh: 0 }],
  materials: gltfMaterials,
  meshes: [{ name: 'LaserGunMesh', primitives }],
  buffers: [{ byteLength: binRaw.length }],
  bufferViews,
  accessors
};

let jsonBuf = Buffer.from(JSON.stringify(gltfJson), 'utf8');
const jsonPadLen = (4 - (jsonBuf.length % 4)) % 4;
if (jsonPadLen) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPadLen, 0x20)]);

const totalLen = 12 + 8 + jsonBuf.length + 8 + binChunk.length;
const out = Buffer.alloc(totalLen);
let w = 0;
out.writeUInt32LE(0x46546c67, w); w += 4; // 'glTF'
out.writeUInt32LE(2, w); w += 4;          // version 2
out.writeUInt32LE(totalLen, w); w += 4;
out.writeUInt32LE(jsonBuf.length, w); w += 4;
out.writeUInt32LE(0x4e4f534a, w); w += 4; // 'JSON'
jsonBuf.copy(out, w); w += jsonBuf.length;
out.writeUInt32LE(binChunk.length, w); w += 4;
out.writeUInt32LE(0x004e4942, w); w += 4; // 'BIN\0'
binChunk.copy(out, w);

fs.writeFileSync(glbPath, out);
console.log(`SUCCESS: Exported ${glbPath}`);
console.log(`Meshes=${meshCount} (skipped=${skippedCount}), Primitives=${primitives.length}, Triangles=${triCount}, Vertices=${totalVerts}, HasUV=${hasAnyUV}`);
console.log(`BBox X=[${gMinX.toFixed(3)}, ${gMaxX.toFixed(3)}] Y=[${gMinY.toFixed(3)}, ${gMaxY.toFixed(3)}] Z=[${gMinZ.toFixed(3)}, ${gMaxZ.toFixed(3)}]`);
