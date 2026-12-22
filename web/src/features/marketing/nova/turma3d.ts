/* As câmeras de pelúcia do Revela em 3D. Adaptado do desfile do estilo-mongarde 2.7.0 (github.com/xCONEx/estilo-mongarde).
   Mudanças do Revela: corpo de câmera em duas cores, a lente como olho, o flash, e só o que a landing usa.

   MIT License. Copyright (c) 2026 Matheus Mongarde

   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"),
   to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
   and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
   IN THE SOFTWARE. */
import {
  BoxGeometry, type BufferGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, type MeshStandardMaterialParameters, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
  SphereGeometry, TorusGeometry, Vector3, WebGLRenderer,
} from "three";
import type { Mascote } from "./turma-dados";

const PASSO = 2.7, FOV = 26, PERNA = 0.26;
/** Meia largura, altura e profundidade do corpo, e o expoente que o deixa quadrado (2 seria uma esfera). */
const LX = 0.84, LY = 0.54, LZ = 0.4, QUINA = 5.5;
const ALTURA = PERNA + LY * 2 + 0.4;
const limita = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const segue = (de: number, para: number, vel: number, dt: number) => de + (para - de) * (1 - Math.exp(-vel * dt));

const PELO_V = `
  attribute float camada; uniform float uPelo, uTempo; varying vec3 vBase, vNormal2, vOlho; varying float vCamada;
  void main() {
    vBase = position; vCamada = camada;
    vec3 p = position + normal * camada * uPelo;
    float peso = camada * camada * uPelo;
    p.y -= peso * .45; p.x += peso * .3 * sin(uTempo * 1.6 + position.y * 5.);
    vec4 mundo = modelMatrix * vec4(p, 1.);
    vNormal2 = normalize(mat3(modelMatrix) * normal); vOlho = normalize(cameraPosition - mundo.xyz);
    gl_Position = projectionMatrix * viewMatrix * mundo;
  }`;
const PELO_F = `
  uniform vec3 uCor, uFaixa; uniform float uCorte, uFios, uRealce; varying vec3 vBase, vNormal2, vOlho; varying float vCamada;
  vec3 sorteio(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  void main() {
    vec3 g = vBase * uFios, s = sorteio(floor(g) + 91.);
    if (vCamada > 0.) {
      float fio = .58 * (1. - vCamada / (.45 + .55 * s.x));
      if (fio <= 0. || length(fract(g) - .5 - (s - .5) * .35) > fio) discard;
    }
    vec3 n = normalize(vNormal2);
    float luz = clamp(dot(n, normalize(vec3(-.4, .75, .7))) * .65 + .35, 0., 1.);
    float borda = pow(1. - clamp(dot(n, vOlho), 0., 1.), 2.4);
    vec3 cor = (vBase.y + (s.z - .5) * .03 < uCorte ? uFaixa : uCor) * (.2 + luz) * mix(.45, 1.08, pow(vCamada, .7)) * (.84 + .3 * s.y);
    cor += vec3(1.) * borda * max(0., dot(n, normalize(vec3(.6, .5, -.5))) * .6 + .5) * .4 * (.3 + vCamada);
    gl_FragColor = vec4(cor * (1. + uRealce * .18), 1.);
    #include <colorspace_fragment>
  }`;
const PISO_V = `varying vec3 vM; void main() { vec4 m = modelMatrix * vec4(position, 1.); vM = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`;
const PISO_F = `
  uniform vec3 uA, uB; varying vec3 vM;
  void main() {
    float s = sin(vM.x * 2.4), w = fwidth(s) * 1.2, faixa = smoothstep(-w, w, s);
    float foco = exp(-vM.x * vM.x / 30. - vM.z * vM.z / 10.);
    float some = smoothstep(-5., -1., vM.z) * smoothstep(3., 1.2, vM.z);
    gl_FragColor = vec4(mix(uA, uB, faixa) * (.15 + foco), some);
    #include <colorspace_fragment>
  }`;

type Descartavel = { dispose(): void };

function corpoGeo(): SphereGeometry {
  const g = new SphereGeometry(1, 48, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = (Math.abs(x) ** QUINA + Math.abs(y) ** QUINA + Math.abs(z) ** QUINA) ** (-1 / QUINA);
    p.setXYZ(i, x * r * LX, y * r * LY, z * r * LZ);
  }
  g.computeVertexNormals();
  // A emenda da esfera tem vértices repetidos: iguala as normais para o pelo não abrir.
  const nn = g.attributes.normal;
  for (let l = 0; l < 33; l++) {
    const a = l * 49, b = a + 48, v = new Vector3(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize();
    nn.setXYZ(a, v.x, v.y, v.z);
    nn.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** Monta os bonecos e guarda o que precisa ser devolvido à placa de vídeo no fim. */
function oficina(camadas: number) {
  // A camada de base vem primeiro, para o pelo não ficar vazado quando a qualidade baixa.
  const passos = new InstancedBufferAttribute(new Float32Array(camadas).map((_, i) => (i ? 1 - (i - 1) / (camadas - 1) : 0)), 1);
  const tempo = { value: 0 }, peludas = new Set<InstancedBufferGeometry>(), lixo = new Set<Descartavel>();
  const guarda = <X extends Descartavel>(x: X): X => { lixo.add(x); return x; };

  function peludo(geo: BufferGeometry, cor: string, pelo: number, fios: number, realce: { value: number }, faixa = cor, corte = -9) {
    const g = new InstancedBufferGeometry();
    g.index = geo.index;
    g.setAttribute("position", geo.attributes.position);
    g.setAttribute("normal", geo.attributes.normal);
    g.setAttribute("camada", passos);
    g.instanceCount = camadas;
    guarda(geo); guarda(g); peludas.add(g);
    const m = guarda(new ShaderMaterial({ vertexShader: PELO_V, fragmentShader: PELO_F, uniforms: { uCor: { value: new Color(cor) }, uFaixa: { value: new Color(faixa) }, uCorte: { value: corte }, uPelo: { value: pelo }, uFios: { value: fios }, uTempo: tempo, uRealce: realce } }));
    const malha = new Mesh(g, m);
    malha.frustumCulled = false;
    return malha;
  }
  const liso = (geo: BufferGeometry, cor: string, extra: MeshStandardMaterialParameters = {}) => new Mesh(guarda(geo), guarda(new MeshStandardMaterial({ color: cor, roughness: 0.35, ...extra })));
  const brilhante = (cor: string, forca: number) => ({ emissive: cor, emissiveIntensity: forca });
  const grupo = (pai: Group, x = 0, y = 0, z = 0) => { const g = new Group(); g.position.set(x, y, z); pai.add(g); return g; };
  const deFrente = (m: Mesh) => { m.rotation.x = Math.PI / 2; return m; };

  function boneco(item: Mascote) {
    const realce = { value: 0 }, raiz = new Group(), corpo = grupo(raiz, 0, PERNA + LY);
    corpo.add(peludo(corpoGeo(), item.cor, 0.09, 32, realce, item.faixa, -LY * 0.42));

    // A lente é o olho: aro preto, vidro escuro e a íris clara que pisca.
    const rosto = grupo(corpo, -0.12, 0.05, LZ + 0.05);
    rosto.add(deFrente(liso(new CylinderGeometry(0.34, 0.37, 0.2, 40), "#101216", { roughness: 0.4 })));
    const friso = liso(new TorusGeometry(0.335, 0.022, 10, 44), "#d9dde3", { roughness: 0.25 });
    friso.position.z = 0.1;
    rosto.add(friso);
    const olho = grupo(rosto, 0, 0, 0.105), aberto = grupo(olho), sorriso = grupo(olho);
    aberto.add(deFrente(liso(new CylinderGeometry(0.235, 0.235, 0.02, 40), "#ffffff", { roughness: 0.3, ...brilhante("#ffffff", 0.25) })));
    const pupila = deFrente(liso(new CylinderGeometry(0.15, 0.15, 0.03, 36), "#0b0c0f", { roughness: 0.12 }));
    pupila.position.z = 0.012;
    const reflexo = deFrente(liso(new CylinderGeometry(0.05, 0.05, 0.03, 20), "#ffffff", brilhante("#ffffff", 0.7)));
    reflexo.position.set(-0.06, 0.065, 0.02);
    aberto.add(pupila, reflexo);
    const riso = liso(new TorusGeometry(0.17, 0.04, 10, 26, Math.PI), "#ffffff", brilhante("#ffffff", 0.4));
    riso.position.y = -0.07;
    sorriso.add(riso);

    const pernas = [-1, 1].map((l) => {
      const g = grupo(raiz, l * LX * 0.45, PERNA + 0.1);
      const perna = peludo(new CapsuleGeometry(0.085, 0.14, 6, 14), item.faixa, 0.05, 46, realce);
      const pe = peludo(new SphereGeometry(1, 20, 14).scale(0.15, 0.1, 0.19), item.faixa, 0.04, 46, realce);
      perna.position.y = -0.1;
      pe.position.set(0, -0.24, 0.05);
      g.add(perna, pe);
      return g;
    });
    const bracos = [-1, 1].map((l) => {
      const g = grupo(corpo, l * LX * 0.98, 0.06), b = peludo(new CapsuleGeometry(0.085, 0.2, 6, 14), item.cor, 0.06, 42, realce);
      b.position.y = -0.17;
      g.add(b);
      return g;
    });

    const topo = grupo(corpo, 0, LY + 0.02), fosco = { roughness: 0.4 };
    const flash = liso(new BoxGeometry(0.44, 0.24, 0.3), "#101216", fosco), luz = liso(new BoxGeometry(0.34, 0.15, 0.03), "#ffffff", brilhante("#ffffff", 0.55));
    const gatilho = liso(new CylinderGeometry(0.12, 0.13, 0.1, 28), item.gatilho, fosco);
    flash.position.set(0.42, 0.12, 0);
    luz.position.set(0.42, 0.12, 0.155);
    gatilho.position.set(-0.42, 0.045, 0);
    topo.add(flash, luz, gatilho);
    return { item, raiz, corpo, rosto, aberto, sorriso, pernas, bracos, realce };
  }

  return {
    boneco, tempo,
    camadas: (n: number) => peludas.forEach((g) => { g.instanceCount = n; }),
    limpar: () => { lixo.forEach((x) => x.dispose()); lixo.clear(); peludas.clear(); },
  };
}

function manchaDeSombra(): CanvasTexture {
  const tela = document.createElement("canvas");
  tela.width = tela.height = 64;
  const cx = tela.getContext("2d")!, g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,.75)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  cx.fillStyle = g;
  cx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(tela);
}

export interface Desfile {
  /** Liga ou para o desenho: fora da tela e em aba oculta ele não gasta bateria. */
  ligar(sim: boolean): void;
  vizinho(passo: 1 | -1): void;
  festejar(id: string): void;
  destruir(): void;
}

/** Faz a turma desfilar no `canvas`. Os nomes entram em `rotulos` como botões. Quem chama decide se o aparelho aguenta: aqui não há versão parada. */
export function criarDesfile({ canvas, rotulos, itens, piso: [pisoA, pisoB], aoEscolher, aoDesistir }: {
  canvas: HTMLCanvasElement; rotulos: HTMLElement; itens: readonly Mascote[]; piso: readonly [string, string]; aoEscolher: (item: Mascote) => void; aoDesistir: () => void;
}): Desfile {
  const tela = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const maxCamadas = matchMedia("(max-width: 760px)").matches ? 12 : 18;
  const of = oficina(maxCamadas), cena = new Scene(), cam = new PerspectiveCamera(FOV, 1, 0.1, 60);
  const sol = new DirectionalLight("#fff1dc", 2.2);
  sol.position.set(-3, 6, 5);
  cena.add(new HemisphereLight("#dfe6ff", "#3a2a14", 1.4), sol);
  tela.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));

  const piso = new Mesh(new PlaneGeometry(40, 16), new ShaderMaterial({ vertexShader: PISO_V, fragmentShader: PISO_F, transparent: true, depthWrite: false, uniforms: { uA: { value: new Color(pisoA) }, uB: { value: new Color(pisoB) } } }));
  piso.rotation.x = -Math.PI / 2;
  piso.renderOrder = -2;
  cena.add(piso);
  const sombraGeo = new PlaneGeometry(1.9, 1.1), mancha = manchaDeSombra(), sombraMat = new MeshBasicMaterial({ map: mancha, transparent: true, depthWrite: false });

  // Com poucos itens, repete a turma para o laço não deixar buraco no palco.
  const n = itens.length, total = n * Math.max(1, Math.ceil(8 / n)), laco = total * PASSO;
  const turma = Array.from({ length: total }, (_, i) => {
    const item = itens[i % n], b = of.boneco(item), botao = document.createElement("button"), sombra = new Mesh(sombraGeo, sombraMat);
    sombra.rotation.x = -Math.PI / 2;
    sombra.renderOrder = -1;
    cena.add(b.raiz, sombra);
    botao.type = "button";
    botao.className = "nv-rotulo";
    botao.textContent = item.nome;
    if (i >= n) { botao.tabIndex = -1; botao.setAttribute("aria-hidden", "true"); }
    const eu = {
      ...b, i, sombra, botao, base: b.corpo.position.y, rostoY: b.rosto.position.y, x: 0, z: ((i * 37) % 7) / 10 - 0.35, zz: ((i * 37) % 7) / 10 - 0.35,
      giro: 0, fase: i * 1.9, anda: 0, olha: 0, sobe: 0, aceno: 9, pulo: 9, festa: 0, sobre: false, pisca: 1 + ((i * 0.77) % 3),
    };
    botao.addEventListener("click", () => escolher(i));
    botao.addEventListener("pointerenter", () => { eu.sobre = true; });
    botao.addEventListener("pointerleave", () => { eu.sobre = false; });
    botao.addEventListener("focus", () => { if (botao.matches(":focus-visible")) escolher(i); });
    rotulos.append(botao);
    return eu;
  });
  type Boneco = (typeof turma)[number];

  let rolo = 0, vel = 0, alvo: number | null = null, chegou = false, ligado = false, quadro = 0, antes = 0, larg = 0, alt = 0, fim = false;
  let arrasto: { id: number; x: number; t: number; soma: number; dx: number; v: number; moveu: boolean } | null = null;
  const rato = { x: 0, y: 0, perto: false }, ponto = new Vector3();
  const volta = (x: number) => ((((x + laco / 2) % laco) + laco) % laco) - laco / 2;
  const festeja = (b: Boneco) => { b.aceno = 0; b.pulo = 0; };

  function escolher(i: number) {
    const alvoNovo = ((i % total) + total) % total;
    if (alvo === alvoNovo) return festeja(turma[alvoNovo]);
    alvo = alvoNovo;
    chegou = false;
    aoEscolher(turma[alvoNovo].item);
  }
  const doMeio = () => turma.reduce((m, b) => (Math.abs(b.x) < Math.abs(m.x) ? b : m)).i;

  function medir() {
    const l = canvas.clientWidth, a = canvas.clientHeight;
    if (!l || !a || (l === larg && a === alt)) return;
    larg = l; alt = a;
    tela.setSize(l, a, false);
    cam.aspect = l / a;
    cam.position.set(0, 1.7, limita(9.6 / cam.aspect, 8, 10.4)); // palco alto e estreito (celular): recua para caber mais de uma mascote
    cam.lookAt(0, 0.95, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  /** Anda a fila: arrasto, ida até a escolhida ou passeio lento. */
  function andarFila(dt: number) {
    if (arrasto?.moveu) {
      rolo += arrasto.dx; arrasto.dx = 0;
      vel = segue(vel, arrasto.v, 10, dt);
      arrasto.v *= Math.exp(-9 * dt);
      return;
    }
    let quer = 0.45;
    if (alvo != null) {
      const falta = -volta(rolo + alvo * PASSO);
      quer = limita(falta * 2.8, -5.5, 5.5);
      if (Math.abs(falta) < 0.015 && Math.abs(vel) < 0.15) {
        if (!chegou) { chegou = true; festeja(turma[alvo]); }
        rolo += falta;
        vel = quer = 0;
      }
    }
    vel = segue(vel, quer, alvo == null ? 2.2 : 7, dt);
    rolo += vel * dt;
  }

  function moverBoneco(b: Boneco, dt: number, t: number, ritmo: number) {
    const eu = alvo === b.i;
    b.aceno += dt; b.pulo += dt; b.festa = Math.max(0, b.festa - dt);
    b.pisca -= dt;
    if (b.pisca < -0.13) b.pisca = 2 + Math.random() * 3;
    const pressa = limita((ritmo - 1.2) / 4, 0, 1), anda = (b.anda = segue(b.anda, limita(ritmo / 0.45, 0, 1), 9, dt));
    b.fase += Math.min(ritmo * 7, 22) * dt;
    b.zz = segue(b.zz, eu && chegou ? 0.55 : b.z, 5, dt);
    b.giro = segue(b.giro, ritmo > 0.14 ? Math.sign(vel) * (0.75 + pressa * 0.35) : eu ? 0 : limita(-b.x * 0.15, -0.6, 0.6), 6, dt);
    const s = Math.sin(b.fase), c = Math.cos(b.fase), resp = Math.sin(t * 2.1 + b.i * 1.3);
    const pulo = b.festa ? Math.abs(Math.sin(t * 7)) * 0.3 : b.pulo < 0.55 ? Math.sin((b.pulo / 0.55) * Math.PI) * 0.18 : 0;
    const mola = b.pulo < 1.2 ? Math.sin(b.pulo * 10) * 0.05 * (1.2 - b.pulo) : 0;
    b.raiz.position.set(b.x, pulo, b.zz);
    b.raiz.rotation.y = b.giro;
    b.corpo.position.y = b.base + Math.abs(c) * 0.04 * anda;
    b.corpo.rotation.set(0.05 * anda + pressa * 0.18, s * 0.07 * anda, c * 0.05 * anda + (1 - anda) * Math.sin(t * 1.1 + b.i) * 0.02);
    b.corpo.scale.set(1 - mola * 0.6 - resp * 0.006, 1 + mola + resp * 0.01, 1 - mola * 0.6);
    b.pernas.forEach((p, k) => { const l = k ? -1 : 1; p.rotation.x = -s * l * (0.6 + pressa * 0.4) * anda; p.position.y = PERNA + 0.1 + Math.max(0, c * l) * 0.07 * anda; });
    const oi = b.aceno < 2 ? Math.min(1, b.aceno * 5) * Math.min(1, (2 - b.aceno) * 4) : 0;
    b.bracos.forEach((p, k) => {
      const l = k ? 1 : -1, sobe = Math.max(k ? oi : 0, b.festa ? 1 : 0);
      p.rotation.x = s * l * 0.7 * anda * (1 - sobe);
      p.rotation.z = l * ((0.32 + pressa * 0.3 + resp * 0.03) * (1 - sobe) + sobe * (2.4 + Math.sin(t * 13) * 0.3));
    });
    b.olha = segue(b.olha, rato.perto ? limita((rato.x - b.x) * 0.5, -1, 1) : 0, 7, dt);
    b.sobe = segue(b.sobe, rato.perto ? limita((rato.y - 0.9) * 0.7, -1, 1) : 0, 7, dt);
    b.rosto.position.x = -0.12 + b.olha * 0.05;
    b.rosto.position.y = b.rostoY + b.sobe * 0.035;
    if (anda < 0.5) { b.corpo.rotation.y += b.olha * 0.2; b.corpo.rotation.x -= b.sobe * 0.07; }
    const feliz = oi > 0.1 || b.sobre || b.festa > 0;
    b.sorriso.visible = feliz;
    b.aberto.visible = !feliz;
    b.aberto.scale.y = b.pisca < 0 ? 0.1 : 1;
    b.realce.value = segue(b.realce.value, eu || b.sobre ? 1 : 0, 8, dt);
    b.sombra.position.set(b.x, 0.01, b.zz);
    b.sombra.scale.setScalar(1 - pulo);
    ponto.set(b.x, ALTURA + 0.12 + pulo, b.zz).project(cam);
    b.botao.style.transform = `translate3d(${((ponto.x * 0.5 + 0.5) * larg).toFixed(1)}px,${((-ponto.y * 0.5 + 0.5) * alt).toFixed(1)}px,0) translate(-50%,-100%)`;
  }

  function passo(dt: number, t: number) {
    of.tempo.value = t;
    andarFila(dt);
    const ritmo = Math.abs(vel), borda = cam.aspect * Math.tan((FOV * Math.PI) / 360) * cam.position.z + 1.2;
    for (const b of turma) {
      b.x = volta(rolo + b.i * PASSO);
      const ve = Math.abs(b.x) < borda;
      b.raiz.visible = b.sombra.visible = ve;
      b.botao.dataset.v = !ve ? "fora" : alvo === b.i ? "escolhida" : "na-fila";
      if (ve) moverBoneco(b, dt, t, ritmo);
    }
    tela.render(cena, cam);
  }

  // Se o aparelho não acompanha, baixa a nitidez e a quantidade de pelo.
  const niveis = [[1.25, 0.85], [1, 0.8], [0.9, 0.75]];
  let soma = 0, conta = 0, nivel = 0, travados = 0;
  /** Seis quadros seguidos acima de 250 ms: o aparelho desenha sem placa de vídeo. Voltar às imagens devolve a página à pessoa. */
  const travou = (ms: number) => (travados = ms > 250 ? travados + 1 : 0) >= 6;
  function aliviar(ms: number) {
    if (ms > 250 || nivel >= niveis.length) return;
    soma += ms;
    if (++conta < 60) return;
    const media = soma / conta;
    soma = conta = 0;
    if (media < 22) return;
    const [px, pelo] = niveis[nivel++];
    tela.setPixelRatio(Math.min(devicePixelRatio || 1, px));
    of.camadas(Math.round(maxCamadas * pelo));
    larg = 0;
  }
  function girar(agora: number) {
    if (!ligado) return;
    quadro = requestAnimationFrame(girar);
    const ms = agora - antes;
    antes = agora;
    if (travou(ms)) return aoDesistir();
    aliviar(ms);
    medir();
    passo(Math.min(0.05, ms / 1000), agora / 1000);
  }
  function ligar(sim: boolean) {
    if (fim || sim === ligado) return;
    ligado = sim;
    cancelAnimationFrame(quadro);
    if (sim) { antes = performance.now(); quadro = requestAnimationFrame(girar); }
  }

  const noMundo = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(), a = 2 * Math.tan((FOV * Math.PI) / 360) * cam.position.z;
    return { x: ((e.clientX - r.left) / r.width - 0.5) * a * cam.aspect, y: 0.95 - ((e.clientY - r.top) / r.height - 0.5) * a, px: a / r.height };
  };
  const embaixo = (m: { x: number; y: number }) => turma.find((b) => b.raiz.visible && Math.abs(m.x - b.x) < 0.8 && m.y > -0.2 && m.y < ALTURA);
  const corta = new AbortController();
  const ouve = (tipo: "pointermove" | "pointerleave" | "pointerdown" | "pointerup" | "pointercancel", f: (e: PointerEvent) => void) => canvas.addEventListener(tipo, f, { signal: corta.signal });
  ouve("pointermove", (e) => {
    const m = noMundo(e);
    Object.assign(rato, { x: m.x, y: m.y, perto: e.pointerType === "mouse" });
    if (arrasto?.id === e.pointerId) {
      const d = (e.clientX - arrasto.x) * m.px, ms = Math.max(8, e.timeStamp - arrasto.t);
      arrasto.soma += d;
      if (!arrasto.moveu && Math.abs(arrasto.soma) > 0.14) { arrasto.moveu = true; canvas.setPointerCapture(e.pointerId); alvo = null; chegou = false; }
      arrasto.dx += d;
      arrasto.v = limita((d / ms) * 1000, -7, 7);
      arrasto.x = e.clientX;
      arrasto.t = e.timeStamp;
      return;
    }
    const b = embaixo(m);
    turma.forEach((x) => { x.sobre = x === b; });
    canvas.style.cursor = b ? "pointer" : "";
  });
  ouve("pointerleave", () => { rato.perto = false; turma.forEach((b) => { b.sobre = false; }); });
  ouve("pointerdown", (e) => { if (!e.button) arrasto = { id: e.pointerId, x: e.clientX, t: e.timeStamp, soma: 0, dx: 0, v: 0, moveu: false }; });
  const largar = (e: PointerEvent) => {
    if (arrasto?.id !== e.pointerId) return;
    const a = arrasto;
    arrasto = null;
    if (a.moveu) {
      rolo += a.dx;
      turma.forEach((b) => { b.x = volta(rolo + a.v * 0.25 + b.i * PASSO); });
      return escolher(doMeio());
    }
    if (e.type === "pointercancel") return;
    const b = embaixo(noMundo(e));
    if (b) escolher(b.i);
    else { alvo = null; chegou = false; }
  };
  ouve("pointerup", largar);
  ouve("pointercancel", largar);

  medir();
  passo(0, 1.2);

  return {
    ligar,
    vizinho: (d) => escolher((alvo ?? doMeio()) + d),
    festejar: (id) => turma.forEach((b) => { if (b.item.id === id) { b.festa = 2.4; festeja(b); } }),
    destruir() {
      ligar(false);
      fim = true;
      corta.abort();
      turma.forEach((b) => b.botao.remove());
      of.limpar();
      for (const x of [piso.geometry, piso.material, sombraGeo, mancha, sombraMat, tela]) x.dispose();
    },
  };
}
