import {
  ACESFilmicToneMapping, CanvasTexture, Color, DirectionalLight, Fog, GLTFLoader,
  HemisphereLight, MathUtils, MeshPhysicalMaterial, PerspectiveCamera, Raycaster,
  Scene, Spherical, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, PCFShadowMap,
  RepeatWrapping,
} from "./vendor.js";
import { componentes, hero, perfis, porId } from "./registro.js";
import { limitar, limitarOrbita, selecionarIntersecao, suavizar } from "./interacao.js";

const vetor = lista => new Vector3(...lista);
const tomPorEstado = { reposicao: 0x7fced8, atencao: 0xffc76b, falha: 0xff7662 };
const transparentes = new Set(["glass", "water", "window"]);

function textura(produzir, largura = 256, altura = 256) {
  const tela = document.createElement("canvas");
  tela.width = largura;
  tela.height = altura;
  produzir(tela.getContext("2d"), largura, altura);
  const recurso = new CanvasTexture(tela);
  recurso.colorSpace = SRGBColorSpace;
  recurso.wrapS = recurso.wrapT = RepeatWrapping;
  return recurso;
}

function materiaisLocais(cena, perfil) {
  const madeira = textura((ctx,w,h) => {
    ctx.fillStyle = "#dfc5a0";
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 110; ++i) {
      const y = i * h / 110;
      ctx.strokeStyle = i % 6 ? "rgba(66,36,17,.20)" : "rgba(78,45,21,.43)";
      ctx.beginPath();
      ctx.moveTo(0,y);
      ctx.bezierCurveTo(w*.21, y+Math.sin(i*1.32)*7, w*.72, y-3, w, y);
      ctx.stroke();
    }
  },512,128);
  const pedra = textura((ctx,w,h) => {
    ctx.fillStyle = "#b9b5a2";
    ctx.fillRect(0,0,w,h);
    let semente = 31631;
    const rng = () => ((semente = (semente * 48271) % 2147483647) / 2147483647);
    for (let i = 0; i < 2700; ++i) {
      ctx.fillStyle = i%2 ? "rgba(75,70,56,.11)" : "rgba(237,225,197,.28)";
      ctx.fillRect(rng()*w,rng()*h,1+rng()*4,1+rng()*4);
    }
  });
  const configurados = new Map();
  const agua = [];
  cena.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    const original = obj.material;
    obj.userData.transparente = transparentes.has(original.name);
    obj.castShadow = !obj.userData.transparente;
    obj.receiveShadow = !obj.userData.transparente;
    if (original.name.startsWith("leaf")) obj.material.roughness = .75;
    if (obj.userData.transparente && original.name !== "window") {
      if (!configurados.has(original)) {
        const tanque = original.name === "glass";
        const material = new MeshPhysicalMaterial({
          name: original.name,
          color: tanque ? 0xd6ece1 : 0x99c9b4,
          transparent: true, opacity: tanque ? .16 : .27, depthWrite: false,
          roughness: tanque ? .19 : .27, metalness: .07,
          clearcoat: perfil === "completo" ? .62 : .18,
          clearcoatRoughness: .27,
        });
        configurados.set(original, material);
        if (!tanque) agua.push(material);
      }
      obj.material = configurados.get(original);
      obj.renderOrder = original.name === "glass" ? 4 : 3;
    } else if (obj.geometry.attributes.uv) {
      if (original.name.startsWith("wood")) original.map = madeira;
      if (["floor","stone","stone2","riverbed"].includes(original.name)) original.map = pedra;
    }
  });
  return { agua, texturas: [madeira,pedra], descartados: [...configurados.keys()] };
}

async function decodificar() {
  const { glbCompactado } = await import("./modelo.js");
  const bytes = Uint8Array.from(atob(glbCompactado), caractere => caractere.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(buffer, "");
  return gltf.scene;
}

export async function criarCena({ canvas, perfil = "leve", aoSelecionar, aoProjetar, aoFalhar }) {
  const contexto = canvas.getContext("webgl2", {alpha:false, antialias:true, powerPreference:"high-performance"});
  if (!contexto) throw Error("WebGL 2 indisponível.");
  const renderer = new WebGLRenderer({ canvas, context:contexto, antialias:true, alpha:false });
  const cena = new Scene();
  const camera = new PerspectiveCamera(hero.fov, hero.formato, .075, 65);
  let modelo, recursos;
  try {
    modelo = await decodificar();
    recursos = materiaisLocais(modelo, perfil);
  } catch (erro) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw erro;
  }
  const ceu = new Color(0xa9b5aa);
  cena.background = ceu;
  cena.fog = new Fog(0xb7ba9b, 16, 33);
  cena.add(modelo);
  const hemisferio = new HemisphereLight(0xede6cb,0x526057,2.25);
  const sol = new DirectionalLight(0xffd5a1,2.55);
  sol.position.set(-4.7,8.4,2.7);
  sol.target.position.set(.55,1.3,-.1);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024,1024);
  Object.assign(sol.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:22});
  sol.shadow.normalBias = .025;
  sol.shadow.bias = -.00018;
  const vidro = new DirectionalLight(0xbacfeb,1.3);
  vidro.position.set(5.4,3.3,-5.8);
  cena.add(hemisferio,sol,sol.target,vidro);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = .99;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const grupos = new Map(componentes.map(item => [item.id, modelo.getObjectByName(item.grupo)]).filter(([,grupo]) => grupo));
  const malhas = [];
  const materiais = new Map();
  modelo.traverse(obj => {
    if (!obj.isMesh) return;
    let alvo = obj.parent;
    while (alvo && !grupos.has(alvo.name)) alvo = alvo.parent;
    obj.userData.componente = alvo?.name ?? null;
    malhas.push(obj);
    if (alvo && obj.material?.emissive && !obj.userData.transparente) {
      obj.material = obj.material.clone();
      const lista = materiais.get(alvo.name) ?? [];
      lista.push(obj.material);
      materiais.set(alvo.name,lista);
    }
  });

  const cast = new Raycaster();
  const ponto = new Vector2();
  const alvo = vetor(hero.alvo);
  camera.position.copy(vetor(hero.posicao));
  const orientacao = new Spherical();
  const ndc = new Vector3();
  const direção = new Vector3();
  const deslocamento = new Vector3();
  let quadro = 0, ultimoQuadro = 0, ultimaProjecao = 0;
  let selecionado = null, hover = null, poseHero = true, transicao = null, movimento = true;
  let largura = 1, altura = 1, ativo = true, fechado = false, arraste = null, dados;
  const tempos = [];
  let inicioMedida = 0;

  function luzes() {
    for (const [id,lista] of materiais) {
      const estado = dados?.destaque === id || (dados?.reposicao && id === "bomba");
      const cor = estado ? tomPorEstado[dados.tom] : id === selecionado ? 0x8ca785 : 0xcac28f;
      const intensidade = estado ? .26 : id === selecionado ? .16 : id === hover ? .065 : 0;
      for (const mat of lista) {
        mat.emissive.setHex(cor);
        mat.emissiveIntensity = intensidade;
      }
    }
    pedirQuadro();
  }

  function ajustarProjecao() {
    if (poseHero) {
      const fotoL = Math.max(largura, altura * hero.formato);
      const fotoA = fotoL / hero.formato;
      camera.setViewOffset(fotoL,fotoA,(fotoL - largura)/2 - .135*fotoL,(fotoA - altura)/2 - .03*fotoA,largura,altura);
    } else {
      const margem = largura >= 960 ? .22 : 0;
      camera.setViewOffset(largura,altura,-margem*largura,0,largura,altura);
    }
  }

  function redimensionar() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    altura = h;
    largura = w;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,perfis[perfil].dpr));
    renderer.setSize(w,h,false);
    ajustarProjecao();
    pedirQuadro();
  }

  function projetar(agora) {
    if (agora - ultimaProjecao < 95 && transicao) return;
    ultimaProjecao = agora;
    const posicoes = componentes.filter(item => grupos.has(item.id)).map(item => {
      ndc.copy(vetor(item.ancora)).project(camera);
      const visivel = Math.abs(ndc.x) < .95 && Math.abs(ndc.y) < .9 && ndc.z > -1 && ndc.z < 1;
      // Em tela, o grupo correspondente não oclui a própria chamada.
      let oculto = !visivel;
      if (visivel) {
        direção.copy(vetor(item.ancora)).sub(camera.position);
        cast.set(camera.position,direção.clone().normalize());
        cast.far = Math.max(.01,direção.length() - .14);
        oculto = cast.intersectObjects(malhas,false).some(({object}) =>
          !object.userData.transparente && object.userData.componente !== item.id);
        cast.far = Infinity;
      }
      return { id:item.id, x:(ndc.x/2+.5)*largura, y:(.5-ndc.y/2)*altura, oculto };
    });
    aoProjetar?.(posicoes);
  }

  function desenhar(agora) {
    quadro = 0;
    if (!ativo || document.hidden || fechado) return;
    if (ultimoQuadro && agora - ultimoQuadro < perfis[perfil].intervalo - .6) {
      pedirQuadro();
      return;
    }
    ultimoQuadro = agora;
    const inicio = performance.now();
    if (transicao) {
      const t = limitar((agora - transicao.inicio)/780,0,1);
      camera.position.lerpVectors(transicao.de,transicao.para,suavizar(t));
      alvo.lerpVectors(transicao.alvoDe,transicao.alvoPara,suavizar(t));
      if (t >= 1) transicao = null;
    }
    camera.lookAt(alvo);
    camera.updateMatrixWorld();
    if (movimento) {
      for (const agua of recursos.agua) agua.roughness = .23 + Math.sin(agora / 1800) * .025;
    }
    renderer.render(cena,camera);
    if (transicao || !ultimaProjecao) projetar(agora);
    else if (arraste || agora - ultimaProjecao > 220) projetar(agora);
    if (inicioMedida) tempos.push({ ms: performance.now() - inicio, chamadas: renderer.info.render.calls, em: agora - inicioMedida });
    if (transicao || movimento && perfil === "completo") pedirQuadro();
  }

  function pedirQuadro() {
    if (!quadro && ativo && !document.hidden && !fechado) quadro = requestAnimationFrame(desenhar);
  }

  function mover(posicao, destino, geral) {
    poseHero = geral;
    ajustarProjecao();
    ultimaProjecao = 0;
    if (!movimento) {
      transicao = null;
      camera.position.copy(posicao);
      alvo.copy(destino);
    } else {
      transicao = {inicio:performance.now(),de:camera.position.clone(),alvoDe:alvo.clone(),para:posicao,alvoPara:destino };
    }
    pedirQuadro();
  }

  function selecionar(id) {
    const item = grupos.has(id) ? porId.get(id) : null;
    selecionado = item?.id ?? null;
    hover = null;
    luzes();
    mover(vetor(item?.posicao ?? hero.posicao),vetor(item?.alvo ?? hero.alvo),!item);
    return selecionado;
  }

  function raycast(x,y) {
    const caixa = canvas.getBoundingClientRect();
    if (!caixa.width || !caixa.height || x < caixa.left || x > caixa.right || y < caixa.top || y > caixa.bottom) return null;
    ponto.set((x-caixa.left)/caixa.width*2-1, 1-(y-caixa.top)/caixa.height*2);
    camera.updateMatrixWorld();
    cast.setFromCamera(ponto,camera);
    return selecionarIntersecao(cast.intersectObjects(malhas,false).map(({object}) => ({
      id:object.userData.componente, transparente:object.userData.transparente,
    })));
  }

  function ajustar(deltaTheta,deltaPhi,fator = 1) {
    transicao = null;
    orientacao.setFromVector3(deslocamento.copy(camera.position).sub(alvo));
    const limites = limitarOrbita({
      theta:orientacao.theta + deltaTheta,phi:orientacao.phi + deltaPhi,radius:orientacao.radius*fator,
    },porId.get(selecionado)?.minimo ?? 5.2);
    orientacao.set(limites.radius,limites.phi,limites.theta);
    camera.position.copy(deslocamento.setFromSpherical(orientacao).add(alvo));
    ultimaProjecao = 0;
    pedirQuadro();
  }

  const eventos = new AbortController();
  const opcoes = { signal: eventos.signal };
  canvas.addEventListener("pointerdown",evento => {
    if (evento.button !== 0 || document.querySelector("dialog[open]")) return;
    arraste = { id:evento.pointerId, x:evento.clientX, y:evento.clientY, moveu:false };
    canvas.setPointerCapture(evento.pointerId);
  },opcoes);
  canvas.addEventListener("pointermove",evento => {
    if (!arraste) {
      const novo = raycast(evento.clientX,evento.clientY);
      if (novo !== hover) {
        hover = novo;
        canvas.dataset.aponta = String(Boolean(novo));
        luzes();
      }
      return;
    }
    const dx = evento.clientX-arraste.x, dy = evento.clientY-arraste.y;
    if (!arraste.moveu && Math.hypot(dx,dy) < 5) return;
    arraste.moveu = true;
    arraste.x = evento.clientX;
    arraste.y = evento.clientY;
    ajustar(-dx*.0032,-dy*.0027);
  },opcoes);
  canvas.addEventListener("pointerup",evento => {
    if (arraste?.id === evento.pointerId && !arraste.moveu) {
      const item = raycast(evento.clientX,evento.clientY);
      if (item) aoSelecionar?.(item);
    }
    arraste = null;
  },opcoes);
  for (const evento of ["pointercancel","lostpointercapture"]) canvas.addEventListener(evento,() => { arraste = null; },opcoes);
  canvas.addEventListener("pointerleave",() => { hover = null; luzes(); },opcoes);
  canvas.addEventListener("wheel",evento => {
    if (document.querySelector("dialog[open]")) return;
    evento.preventDefault();
    ajustar(0,0,Math.exp(limitar(evento.deltaY,-160,160)*.00135));
  },{...opcoes,passive:false});
  canvas.addEventListener("webglcontextlost",evento => {
    evento.preventDefault();
    aoFalhar?.("A cena perdeu o contexto WebGL. A visualização estática continua disponível.");
  },opcoes);
  document.addEventListener("visibilitychange",pedirQuadro,opcoes);
  const resize = new ResizeObserver(redimensionar);
  resize.observe(canvas);

  function ajustarPerfil(novo) {
    perfil = perfis[novo] ? novo : "leve";
    renderer.shadowMap.enabled = perfis[perfil].sombras;
    renderer.shadowMap.needsUpdate = perfis[perfil].sombras;
    redimensionar();
  }
  ajustarPerfil(perfil);
  camera.lookAt(alvo);
  camera.updateMatrixWorld();
  renderer.render(cena,camera);
  projetar(performance.now());
  return {
    ids: [...grupos.keys()],
    selecionar, raycast,
    perfil: ajustarPerfil,
    movimento(permitido) { movimento = permitido; if (!permitido && transicao) mover(transicao.para,transicao.alvoPara,poseHero); pedirQuadro(); },
    manter(ativa) { ativo = ativa; if (ativa) {redimensionar();pedirQuadro();} },
    estado(estado) { dados = estado; luzes(); },
    aproximar(fator) { ajustar(0,0,fator); },
    orbitar(x,y) { ajustar(x,y); },
    medir() { tempos.length = 0; inicioMedida = performance.now(); },
    medida() { const amostras = tempos.slice(); inicioMedida = 0; return amostras; },
    detalhes() { return { chamada:renderer.info.render.calls, triangulos:renderer.info.render.triangles, geometrias:renderer.info.memory.geometries, texturas:renderer.info.memory.textures }; },
    destruir() {
      fechado = true;
      eventos.abort();
      resize.disconnect();
      cancelAnimationFrame(quadro);
      for (const obj of malhas) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
      for (const recurso of [...recursos.texturas,...recursos.descartados]) recurso.dispose();
      sol.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
