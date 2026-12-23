import {buildSync} from 'esbuild';
import {copyFileSync} from 'node:fs';
buildSync({entryPoints:['dist/browser/main.js'],bundle:true,format:'iife',minify:true,outfile:'../renderer.js'});
copyFileSync('dist/3rdpartylicenses.txt','../THIRD-PARTY-NOTICES.txt');
