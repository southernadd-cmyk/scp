'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..'), out = path.resolve(process.argv[2] || '_site');
const roots = ['index.html', 'css', 'js', 'fonts', 'img', 'view3d', 'cover.svg', 'cover.webp', 'favicon.svg', 'hub.config.json', 'ATTRIBUTION.md', 'LICENSE'];
// Package precisely the public game, including all optional Unity assets and credit notices.
fs.mkdirSync(out, {recursive: true});
for (const file of roots) fs.cpSync(path.join(root, file), path.join(out, file), {recursive:true});
fs.copyFileSync(path.join(root, 'offline-worker.js'), path.join(out, 'offline-worker.js'));
execFileSync(process.execPath, [path.join(root, 'tools/generate-offline-manifest.cjs'), out, 'unremembered', ...roots], {stdio:'inherit'});
