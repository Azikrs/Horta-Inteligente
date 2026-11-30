"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { gzipSync } = require("node:zlib");

const [destino, modelo, pequeno, wizja] = process.argv.slice(2);
for (const [nome, entrada] of [["uno", modelo], ["small", pequeno], ["wizja", wizja]]) {
  const bytes = fs.readFileSync(entrada);
  const gzip = gzipSync(bytes, { level: 9 });
  const linhas = gzip.toString("base64").match(/.{1,2048}/g);
  fs.writeFileSync(path.join(destino, nome + "-asset.js"),
    "// Arquivo gerado pelo empacotar.cjs. Procedência em inspection/ASSETS.md.\n" +
    "export default [\n" + linhas.map(linha => "  " + JSON.stringify(linha)).join(",\n") + "\n].join(\"\");\n");
  console.log(nome, bytes.length, gzip.length);
}
