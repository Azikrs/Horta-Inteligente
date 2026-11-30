const glifos = {
  A:"3E0909093E", B:"3F2525251A", C:"1E21212112", D:"3F2121211E",
  E:"3F25252521", F:"3F05050501", G:"1E2129293A", H:"3F0404043F",
  I:"00213F2100", J:"102020201F", K:"3F040A1120", L:"3F20202020",
  M:"3F020C023F", N:"3F0204083F", O:"1E2121211E", P:"3F09090906",
  Q:"1E2131295E", R:"3F09091926", S:"2225252519", T:"01013F0101",
  U:"1F2020201F", V:"0F1020100F", W:"3F100C103F", X:"310A040A31",
  Y:"0106380601", Z:"3129252321",
  0:"1E2925231E", 1:"00223F2000", 2:"322921211E", 3:"122125251A",
  4:"0F0808083F", 5:"1725252519", 6:"1E25252518", 7:"0101390503",
  8:"1A2525251A", 9:"062929291E",
  ".":"0000303000", ":":"0000242400", "!":"00002F0000", "-":"0808080808",
};

export function escreverMatrizLCD(contexto, linhas) {
  contexto.clearRect(0, 0, 192, 44);
  contexto.fillStyle = "#10283e";
  for (const [linha, texto] of linhas.entries()) {
    for (const [coluna, letra] of [...texto.toUpperCase().slice(0,16)].entries()) {
      const pontos = glifos[letra];
      if (!pontos) continue;
      for (let x = 0; x < 5; x++) {
        const bits = parseInt(pontos.slice(x * 2, x * 2 + 2), 16) << 1;
        for (let y = 0; y < 8; y++) {
          if (bits & (1 << y)) contexto.fillRect(3 + coluna * 12 + x * 2, 4 + linha * 20 + y * 2, 1.75, 1.75);
        }
      }
    }
  }
}
