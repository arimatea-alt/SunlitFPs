const fs = require('fs');
const path = require('path');

const root = __dirname;
const b64 = rel => fs.readFileSync(path.join(root, rel)).toString('base64');

const bundle = {
  glbBase64: b64('models/laserGun.glb'),
  albedoUrl: 'data:image/png;base64,' + b64('textures/metalTexture.png'),
  roughUrl: 'data:image/png;base64,' + b64('textures/metalRoughness.png'),
  metalUrl: 'data:image/png;base64,' + b64('textures/metalMetalic.png')
};

const outPath = path.join(root, 'models', 'laserGun.bundle.js');
fs.writeFileSync(outPath, 'window.__LASER_GUN_BUNDLE__ = ' + JSON.stringify(bundle) + ';\n', 'utf8');
console.log('BUNDLE_OK:', outPath, 'bytes=' + fs.statSync(outPath).size);
