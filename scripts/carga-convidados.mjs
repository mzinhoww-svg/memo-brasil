// ATENÇÃO: roda contra o Supabase de PRODUÇÃO. Use só com um evento criado para o teste (is_test=true) e apague tudo depois (ver docs/ops/TESTE-DE-CARGA.md).
// Teste de carga: N convidados simulados no fluxo real (anônimo -> join_event -> begin_photo -> upload + thumb -> finalize_photo -> álbum).
// uso: node guest-load.mjs <guests> <photosPerGuest> <rampSeconds> <code> <eventId>
const [N, P, RAMP, CODE, EID] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5], process.argv[6]];
const URL_ = process.env.SUPABASE_URL;            // ex.: https://<ref>.supabase.co
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY; // chave publicável (a mesma do app); nunca a service_role
if (!URL_ || !KEY) { console.error("Defina SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY"); process.exit(1); }
const H = { apikey: KEY, "content-type": "application/json" };
const stats = {}; const errors = {};
const rec = (k, ms, ok, err) => { (stats[k] ??= []).push({ ms, ok }); if (!ok) (errors[k + ": " + err] = (errors[k + ": " + err] ?? 0) + 1); };
async function call(k, url, init) {
  const t = performance.now();
  try {
    const r = await fetch(url, init); const txt = await r.text();
    const ms = performance.now() - t; rec(k, ms, r.ok, r.ok ? "" : `${r.status} ${txt.slice(0, 80)}`);
    return r.ok ? (txt ? JSON.parse(txt) : null) : null;
  } catch (e) { rec(k, performance.now() - t, false, String(e.message).slice(0, 60)); return null; }
}
function jpeg(kb) { // JPEG mínimo válido + enchimento
  const head = Buffer.from("ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffc400b5100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffda0008010100003f00fbfcffd9", "hex");
  return Buffer.concat([head.subarray(0, head.length - 2), Buffer.alloc(kb * 1024, 7), Buffer.from("ffd9", "hex")]);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = 0, joined = 0, photosOk = 0;
async function guest(i) {
  await sleep((i / N) * RAMP * 1000 + Math.random() * 500);
  const su = await call("1_signInAnonymously", `${URL_}/auth/v1/signup`, { method: "POST", headers: H, body: JSON.stringify({ data: {} }) });
  if (!su?.access_token) return;
  const A = { ...H, authorization: `Bearer ${su.access_token}` };
  const j = await call("2_join_event", `${URL_}/rest/v1/rpc/join_event`, { method: "POST", headers: A, body: JSON.stringify({ p_code: CODE, p_name: `Convidado ${i}` }) });
  if (!j || j.error) return; joined++;
  await call("3_event_preview", `${URL_}/rest/v1/rpc/event_preview`, { method: "POST", headers: A, body: JSON.stringify({ p_code: CODE }) });
  await call("3_event_counts", `${URL_}/rest/v1/rpc/event_counts`, { method: "POST", headers: A, body: JSON.stringify({ p_event: EID }) });
  for (let n = 0; n < P; n++) {
    await sleep(2000 + Math.random() * 6000); // pensa/enquadra entre fotos
    const id = crypto.randomUUID(); const path = `${EID}/${id}`;
    const b = await call("4_begin_photo", `${URL_}/rest/v1/rpc/begin_photo`, { method: "POST", headers: A, body: JSON.stringify({ p_id: id, p_event: EID, p_moment: "Agora", p_captured_at: new Date().toISOString() }) });
    if (!b) continue;
    const up = (suffix, kb, k) => call(k, `${URL_}/storage/v1/object/event-photos/${path}${suffix}`, { method: "POST", headers: { apikey: KEY, authorization: A.authorization, "content-type": "image/jpeg", "x-upsert": "false" }, body: jpeg(kb) });
    const [u1] = await Promise.all([up("", 230 + Math.floor(Math.random() * 80), "5_upload_foto"), up(".thumb", 20, "5_upload_thumb")]);
    if (!u1) continue;
    const f = await call("6_finalize_photo", `${URL_}/rest/v1/rpc/finalize_photo`, { method: "POST", headers: A, body: JSON.stringify({ p_id: id }) });
    if (f) photosOk++;
  }
  // álbum (membro): lista fotos e assina um lote
  const l = await call("7_album_lista", `${URL_}/rest/v1/photos?select=*&event_id=eq.${EID}&upload_status=eq.pronta&order=created_at.desc&limit=1000`, { headers: A });
  if (l?.length) await call("8_album_assina_lote", `${URL_}/storage/v1/object/sign/event-photos`, { method: "POST", headers: A, body: JSON.stringify({ expiresIn: 3600, paths: l.slice(0, 40).flatMap((p) => [`${p.storage_path}.thumb`, p.storage_path]) }) });
  done++;
}
const t0 = performance.now();
const tick = setInterval(() => console.log(`[${((performance.now() - t0) / 1000).toFixed(0)}s] entraram=${joined} fotos_ok=${photosOk} completos=${done}`), 15000);
await Promise.all(Array.from({ length: N }, (_, i) => guest(i)));
clearInterval(tick);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
console.log(`\n=== ${N} convidados x ${P} fotos, rampa ${RAMP}s, total ${((performance.now() - t0) / 1000).toFixed(0)}s ===`);
console.log("etapa".padEnd(24), "n".padStart(5), "falhas".padStart(7), "p50".padStart(7), "p95".padStart(7), "max".padStart(7));
for (const k of Object.keys(stats).sort()) { const a = stats[k].map((x) => x.ms).sort((x, y) => x - y); const fail = stats[k].filter((x) => !x.ok).length;
  console.log(k.padEnd(24), String(a.length).padStart(5), String(fail).padStart(7), q(a, .5).toFixed(0).padStart(7), q(a, .95).toFixed(0).padStart(7), a.at(-1).toFixed(0).padStart(7)); }
console.log("\nerros:", errors);
