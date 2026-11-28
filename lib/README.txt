Three.js r185 (npm three@0.185.1), licensed under MIT.
The bundled IIFE exposes the official WebGL build as window.THREE to local classic scripts.
Source distribution: https://registry.npmjs.org/three/-/three-0.185.1.tgz
Build from the package entry build/three.module.js using esbuild 0.27.3:
  esbuild build/three.module.js --bundle --format=iife --global-name=THREE --minify --legal-comments=inline --outfile=three.min.js

See THREE-LICENSE.txt. Game launch makes no request to npm or to a CDN.
