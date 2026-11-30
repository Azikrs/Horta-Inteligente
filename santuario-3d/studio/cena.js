import {
  ACESFilmicToneMapping, CanvasTexture, Color, DataTexture, DirectionalLight,
  EquirectangularReflectionMapping, GLTFLoader, HDRLoader, Mesh, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Raycaster, RepeatWrapping, Scene, ShaderMaterial,
  Spherical, Vector2, Vector3, WebGLRenderer,
} from "../vendor.js";
import { limitarPose, pontos, tresQuartos } from "./modelo.js";

const importarModelo = () => import("./uno-asset.js");
const importarAmbiente = {
  leve: () => import("./small-asset.js"),
  completo: () => import("./wizja-asset.js"),
};
let placaDecodificada;
const hdrDecodificados = new Map();

async function bytes(importar) {
  const { default: dados } = await importar();
  const zip = typeof Uint8Array.fromBase64 === "function"
    ? Uint8Array.fromBase64(dados)
    : Uint8Array.from(atob(dados), entrada => entrada.charCodeAt(0));
  return new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

function carregarModelo(binario) {
  const loader = new GLTFLoader();
  // O GLB contém seus PNGs. Decodificá-los como imagens data: permite manter
  // a CSP original, sem liberar blob: para fetch nem buscar arquivos externos.
  loader.register(parser => ({
    name: "HORTA_imagens_internas",
    async loadTexture(indice) {
      const { textures, images } = parser.json;
      const fonte = images[textures[indice].source];
      if (!fonte?.mimeType?.startsWith("image/") || fonte.bufferView === undefined) {
        throw new Error("O atlas não está no GLB local.");
      }
      const dados = new Uint8Array(await parser.getDependency("bufferView",fonte.bufferView));
      const imagem = new Image();
      imagem.src = `data:${fonte.mimeType};base64,${dados.toBase64()}`;
      await imagem.decode();
      const textura = new CanvasTexture(imagem);
      textura.name = fonte.name;
      textura.wrapS = textura.wrapT = RepeatWrapping;
      textura.flipY = false;
      parser.associations.set(textura,{textures:indice});
      return textura;
    },
  }));
  return loader.parseAsync(binario,"");
}

function obterPlaca() {
  // Só a descrição e os pixels na CPU são reutilizados. Cada visita usa
  // um contexto independente e libera seus buffers ao voltar ao Santuário.
  placaDecodificada ??= bytes(importarModelo).then(carregarModelo).then(gltf => gltf.scene).catch(erro => {
    placaDecodificada=undefined;
    throw erro;
  });
  return placaDecodificada;
}

function obterHDR(perfil) {
  if (!hdrDecodificados.has(perfil)) {
    hdrDecodificados.set(perfil,bytes(importarAmbiente[perfil]).then(dados => new HDRLoader().parse(dados)).catch(erro => {
      hdrDecodificados.delete(perfil);
      throw erro;
    }));
  }
  return hdrDecodificados.get(perfil);
}

function gerarGrao() {
  let semente = 230569;
  const rng = () => (semente = (1664525*semente+1013904223) >>> 0) / 4294967296;
  const textura = document.createElement("canvas");
  textura.width = textura.height = 256;
  const ctx = textura.getContext("2d");
  ctx.fillStyle = "#767676";
  ctx.fillRect(0,0,256,256);
  for (const [grade, opacidade] of [[10,.58],[29,.35],[77,.20],[256,.12]]) {
    const tela = document.createElement("canvas");
    tela.width = tela.height = grade;
    const tinta = tela.getContext("2d");
    const dados = tinta.createImageData(grade,grade);
    for (let i = 0; i < dados.data.length; i += 4) {
      const v = 36 + rng()*185;
      dados.data.set([v,v,v,255],i);
    }
    tinta.putImageData(dados,0,0);
    ctx.globalAlpha = opacidade;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tela,0,0,256,256);
  }
  const mapa = new CanvasTexture(textura);
  mapa.wrapS = mapa.wrapT = RepeatWrapping;
  return mapa;
}

function piso(mapa) {
  const material = new ShaderMaterial({
    uniforms: { grao:{value:mapa} },
    vertexShader:`
      varying vec2 lugar;
      void main() {
        lugar = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D grao;
      varying vec2 lugar;
      float contato(vec2 p, vec2 metade, float raio) {
        vec2 d = abs(p)-metade;
        return length(max(d,0.))+min(max(d.x,d.y),0.)-raio;
      }
      void main() {
        vec2 p = lugar;
        vec2 q = p + vec2(22.,32.);
        float luz = exp(-dot(q*vec2(.008,.014),q*vec2(.008,.014)));
        float n = texture2D(grao,p/39.).r;
        float f = texture2D(grao,(p+vec2(8.,20.))/113.).r;
        float s = smoothstep(-3.,12.,contato(p-vec2(.5,0.),vec2(29.,21.),3.));
        float difusa = smoothstep(-2.,22.,contato(p-vec2(7.,9.),vec2(28.,20.),4.));
        float relevo = max(.35,.55+n*.54+f*.65);
        vec3 concreto = vec3(.019,.022,.023)*relevo;
        gl_FragColor = vec4(vec3(.0016,.0019,.0023) + concreto*luz*(.30+.64*s)*(.73+.27*difusa),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const plano = new Mesh(new PlaneGeometry(1800,1800),material);
  plano.rotation.x = -Math.PI/2;
  return plano;
}

function liberarModelo(modelo) {
  const superficies = new Set();
  const geometrias = new Set();
  const texturas = new Set();
  modelo?.traverse(no => {
    if (!no.isMesh) return;
    geometrias.add(no.geometry);
    for (const mat of [no.material].flat()) superficies.add(mat);
  });
  for (const mat of superficies) {
    for (const valor of Object.values(mat)) if (valor?.isTexture) texturas.add(valor);
    mat.dispose();
  }
  for (const textura of texturas) textura.dispose();
  for (const geometria of geometrias) geometria.dispose();
}

export async function criarEstudio({ canvas, sinal, aoPerder, aoSelecionar, aoProjetar, aoQuadro, somenteAcelerado = false, movimento = true }) {
  const gl = canvas.getContext("webgl2",{ alpha:false, antialias:true,
    failIfMajorPerformanceCaveat:somenteAcelerado, powerPreference:somenteAcelerado ? "low-power" : "high-performance" });
  if (!gl) throw new Error("WebGL 2 indisponível.");
  const infoGpu=gl.getExtension("WEBGL_debug_renderer_info");
  const nomeGpu=infoGpu && gl.getParameter(infoGpu.UNMASKED_RENDERER_WEBGL);
  const gpuSoftware=nomeGpu && /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(nomeGpu);
  if (somenteAcelerado && (!nomeGpu || gpuSoftware)) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    throw new Error("Aceleração gráfica não confirmada.");
  }
  const renderer = new WebGLRenderer({canvas,context:gl,antialias:true});
  const cena = new Scene();
  cena.background = new Color(0x050607);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const pmrem = new PMREMGenerator(renderer);
  const camera = new PerspectiveCamera(38,1,.5,2400);
  const texturaPiso = gerarGrao();
  const plano = piso(texturaPiso);
  cena.add(plano);
  const key = new DirectionalLight(0xffeee0,2.0);
  key.position.set(-76,110,40);
  const rim = new DirectionalLight(0xd3e9ff,1.09);
  rim.position.set(38,50,-64);
  cena.add(key,rim);

  const recursos = new AbortController();
  const listener = {signal:recursos.signal};
  const texturas = new Map();
  const formato = { leve:{dpr:gpuSoftware ? .75 : 1,ambiente:.55}, completo:{dpr:gpuSoftware ? .75 : 1.5,ambiente:.43} };
  let modelo, raf = 0, transicao, arraste, escala = 1, ultimoTempo = 0, proximoQuadro = 0, pedidoEm;
  let encerrado = false, limpo = false, largura = 1, altura = 1, lado = .12, perfil = "leve", qualidade = 0;
  let pose = {...tresQuartos}, alvo = new Vector3(0,4.0,0), selecionado;
  let estabilidade = 0, quedas = 0, medindo = false, amostras = [];
  const cast = new Raycaster();
  const cursor = new Vector2(), projecao = new Vector3(), esferica = new Spherical();
  const materiais = new Map(), clicaveis = [];
  const observer = new ResizeObserver(redimensionar);

  function destruir() {
    encerrado = true;
    cancelAnimationFrame(raf);
    recursos.abort();
    observer.disconnect();
    if (limpo) return;
    limpo = true;
    liberarModelo(modelo);
    cena.clear();
    cena.environment=null;
    modelo = null;
    pmrem.dispose();
    for (const mapa of texturas.values()) mapa.dispose();
    texturas.clear();
    clicaveis.length=0;
    materiais.clear();
    plano.geometry.dispose(); plano.material.dispose(); texturaPiso.dispose();
    renderer.dispose();
    if (!gl.isContextLost()) renderer.forceContextLoss();
  }

  async function ambiente(novo) {
    if (!texturas.has(novo)) {
      const hdr = await obterHDR(novo);
      if (encerrado) return null;
      const original = new DataTexture(hdr.data,hdr.width,hdr.height);
      original.type = hdr.type;
      original.mapping = EquirectangularReflectionMapping;
      original.needsUpdate = true;
      try { texturas.set(novo,pmrem.fromEquirectangular(original)); }
      finally { original.dispose(); }
    }
    return texturas.get(novo);
  }

  async function ajustarPerfil(novo) {
    const pedido = ++qualidade;
    const resultado = await ambiente(novo);
    if (!resultado || encerrado || pedido !== qualidade) return;
    for (const [id,mapa] of texturas) {
      if (id === novo) continue;
      mapa.dispose();
      texturas.delete(id);
    }
    perfil = novo;
    cena.environment = resultado.texture;
    cena.environmentRotation.y = novo === "leve" ? -.80 : .37;
    cena.environmentIntensity = formato[novo].ambiente;
    escala = formato[novo].dpr;
    redimensionar();
  }

  function enquadrar() {
    const editorial = largura>850 && lado>0;
    const deslocamento = editorial ? lado*largura : 0;
    camera.aspect = largura/altura;
    camera.setViewOffset(largura,altura,-deslocamento,editorial ? altura*.032 : 0,largura,altura);
  }

  function redimensionar() {
    const { clientWidth:w, clientHeight:h } = canvas;
    if (!w || !h || encerrado) return;
    largura=w; altura=h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,escala));
    renderer.setSize(w,h,false);
    enquadrar();
    pedirQuadro();
  }

  function pedirQuadro() {
    if (!raf && !encerrado && !document.hidden) {
      pedidoEm ??= performance.now();
      raf = requestAnimationFrame(desenhar);
    }
  }

  function desenhar(agora) {
    raf = 0;
    if (encerrado || document.hidden || !modelo) return;
    const intervalo = 1000/(perfil === "leve" ? 30 : 60);
    if (agora + .6 < proximoQuadro) { pedirQuadro(); return; }
    if (!proximoQuadro || agora-proximoQuadro > intervalo*2) proximoQuadro=agora;
    proximoQuadro+=intervalo;
    const demandaContinua = Boolean(transicao) || pedidoEm-ultimoTempo < intervalo*.9;
    pedidoEm=undefined;
    const inicio=performance.now();
    if (transicao) {
      const t=Math.min(1,(agora-transicao.inicio)/340);
      const p=t*t*(3-2*t);
      for (const chave of Object.keys(tresQuartos)) pose[chave]=transicao.de[chave]+(transicao.para[chave]-transicao.de[chave])*p;
      if (t===1) transicao=null;
    }
    const distancia = pose.distancia*(largura < 650 ? Math.max(1,1.6*altura/largura) : 1);
    camera.position.setFromSpherical(esferica.set(distancia,pose.phi,pose.theta)).add(alvo);
    camera.lookAt(alvo);
    camera.updateMatrixWorld();
    renderer.render(cena,camera);
    aoProjetar(pontos.map(ponto => {
      projecao.set(...ponto.pos).project(camera);
      return {id:ponto.id,x:(projecao.x*.5+.5)*largura,y:(.5-projecao.y*.5)*altura,
        visivel:Math.abs(projecao.x)<.88 && Math.abs(projecao.y)<.74};
    }));
    const cpu = performance.now()-inicio;
    const delta = agora-ultimoTempo;
    if (medindo) amostras.push({agora,cpu,dpr:renderer.getPixelRatio()});
    // O limite só reage se o frame já era necessário. Pausas entre eventos
    // do mouse não são quadros perdidos e não justificam baixar a resolução.
    if (ultimoTempo && demandaContinua) {
      quedas = delta>intervalo*1.45 ? quedas+(delta>140 ? 3 : 1) : Math.max(0,quedas-1);
      estabilidade = delta<=intervalo*1.2 ? estabilidade+1 : 0;
      const anterior = escala;
      if (quedas>13 && escala>.75) { escala=Math.max(.75,escala-.125); quedas=estabilidade=0; }
      if (estabilidade>180 && escala<formato[perfil].dpr) { escala=Math.min(formato[perfil].dpr,escala+.125); estabilidade=0; }
      if (anterior!==escala) redimensionar();
    }
    ultimoTempo=agora;
    aoQuadro?.(agora,demandaContinua);
    if (transicao) pedirQuadro();
  }

  function mudar(dx,dy,multiplicador=1) {
    transicao=null;
    pose=limitarPose({theta:pose.theta+dx,phi:pose.phi+dy,distancia:pose.distancia*multiplicador});
    pedirQuadro();
  }

  function ir(nova) {
    const para=limitarPose(nova);
    transicao=null;
    if (movimento) {
      const volta=Math.round((pose.theta-para.theta)/(2*Math.PI));
      para.theta+=volta*2*Math.PI;
      transicao={inicio:performance.now(),de:{...pose},para};
    } else pose=para;
    pedirQuadro();
  }

  function destacar(id) {
    selecionado=id;
    for (const [parte,lista] of materiais) {
      for (const mat of lista) {
        mat.emissive.setHex(0x679c9a);
        mat.emissiveIntensity=parte===id ? .16 : 0;
      }
    }
    pedirQuadro();
  }
  function pegar(x,y) {
    const r=canvas.getBoundingClientRect();
    cursor.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);
    cast.setFromCamera(cursor,camera);
    const colisao=cast.intersectObjects(clicaveis,false)[0];
    return colisao?.object.userData.parte ?? null;
  }

  canvas.addEventListener("pointerdown",e => {
    if (e.button!==0 || document.querySelector("dialog[open]")) return;
    arraste={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0};
    canvas.setPointerCapture(e.pointerId);
    canvas.dataset.arraste="true";
  },listener);
  canvas.addEventListener("pointermove",e => {
    if (arraste?.id!==e.pointerId) return;
    const dx=e.clientX-arraste.x,dy=e.clientY-arraste.y;
    arraste.dist+=Math.hypot(dx,dy);
    arraste.x=e.clientX; arraste.y=e.clientY;
    if(arraste.dist>4) mudar(-dx*.008,-dy*.007);
  },listener);
  function soltar() { arraste=null; delete canvas.dataset.arraste; }
  canvas.addEventListener("pointerup", e => {
    if (arraste?.id===e.pointerId && arraste.dist<=4) {
      const id=pegar(e.clientX,e.clientY);
      aoSelecionar(id===selecionado ? null : id);
    }
    soltar();
  },listener);
  canvas.addEventListener("pointercancel",soltar,listener);
  canvas.addEventListener("lostpointercapture",soltar,listener);
  canvas.addEventListener("wheel",e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    mudar(0,0,Math.exp(Math.max(-110,Math.min(110,e.deltaY))*.00185));
  },{...listener,passive:false});
  canvas.addEventListener("webglcontextlost",e => {
    e.preventDefault();
    aoPerder("A inspeção perdeu o contexto WebGL.");
    destruir();
  },listener);
  sinal.addEventListener("abort",destruir,{once:true,signal:recursos.signal});
  document.addEventListener("visibilitychange",pedirQuadro,listener);
  observer.observe(canvas);

  try {
    const original=await obterPlaca();
    if (encerrado) return null;
    modelo=original.clone(true);
    const anisotropia=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    modelo.traverse(obj => {
      if (!obj.isMesh) return;
      const parte=obj.parent.name;
      obj.userData.parte=parte;
      obj.geometry.computeBoundingBox();
      clicaveis.push(obj);
      obj.material=obj.material.clone();
      if (obj.material.map) obj.material.map.anisotropy=anisotropia;
      const lista=materiais.get(parte)??new Set();
      lista.add(obj.material);
      materiais.set(parte,lista);
    });
    cena.add(modelo);
    await ajustarPerfil("leve");
    if (encerrado) return null;
    redimensionar();
    cancelAnimationFrame(raf);
    desenhar(performance.now());
  } catch (erro) { destruir(); throw erro; }

  return {
    mover:mudar, resetar:() => ir(tresQuartos), ir, pegar, destacar, destruir, perfil:ajustarPerfil,
    movimento(permitir) {
      movimento=permitir;
      if (!permitir && transicao) ir(transicao.para);
    },
    enquadrar(hud) { lado=hud ? .12 : 0; enquadrar(); pedirQuadro(); },
    marcadorVisivel(ponto) {
      const direcao=new Vector3(...ponto.pos).sub(camera.position);
      const limite=direcao.length()-1.7;
      cast.set(camera.position,direcao.normalize());
      cast.far=limite;
      const naFrente=cast.intersectObjects(clicaveis,false)[0];
      cast.far=Infinity;
      return !naFrente || naFrente.object.userData.parte===ponto.id;
    },
    medir() { medindo=true; amostras=[]; },
    amostras() { medindo=false; return amostras.slice(); },
    detalhes:() => ({...renderer.info.render,...renderer.info.memory,dpr:renderer.getPixelRatio(),perfil,pose:{...pose},gpu:nomeGpu}),
  };
}
