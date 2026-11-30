
const fs=require('node:fs');
const z=require('node:zlib');
const [entrada,saida]=process.argv.slice(2);
const bytes=fs.readFileSync(entrada);
const compactado=z.gzipSync(bytes,{level:9});
const linhas=compactado.toString('base64').match(/.{1,100}/g);
fs.writeFileSync(saida,'// Derivado do GLB local. Geração em renderizacao-santuario/compactar-modelo.cjs.\nexport const glbCompactado = [\n'+linhas.map(s=>'  '+JSON.stringify(s)).join(',\n')+'\n].join("");\n');
console.log({glb:bytes.length,gzip:compactado.length});
