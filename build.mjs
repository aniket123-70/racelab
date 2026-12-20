import { build } from 'esbuild'
import { cp, mkdir, copyFile, writeFile } from 'node:fs/promises'
await mkdir('dist', {recursive:true})
await cp('bin/published/wwwroot/_framework', 'dist/_framework', {recursive:true})
for(const file of ['index.html', 'style.css', 'inter.woff2', 'inter-license.txt', 'mark.svg'])
  await copyFile(file, 'dist/'+file)
await writeFile('dist/.nojekyll','')
await build({entryPoints:['Lab.tsx'],bundle:true,format:'esm',minify:true,
  target:'es2022',outfile:'dist/lab.js',legalComments:'eof'})
