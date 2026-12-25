// Copia para o bucket público `blog` as imagens dos artigos hospedadas no Sorank e troca os endereços, para o blog não
// depender da conta de lá. Não recebe nada do pedido: só lê blog_artigos e só baixa deste servidor. Repetir não muda nada.
import { createClient } from "npm:@supabase/supabase-js@2";
import postgres from "npm:postgres@3";

const ORIGEM = /https:\/\/vjkhwddoclptfmqwvfsf\.supabase\.co\/storage\/v1\/object\/public\/article-images\/([A-Za-z0-9._\/-]+)/g;
const TIPOS = ["image/webp", "image/png", "image/jpeg", "image/avif"];
const MAXIMO = 10 * 1024 * 1024;
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
  try {
    const bucket = await admin.storage.createBucket("blog", { public: true, fileSizeLimit: MAXIMO, allowedMimeTypes: TIPOS });
    if (bucket.error && !/exist/i.test(bucket.error.message)) return json({ error: "bucket" }, 500);

    const artigos = await sql`select content_html, featured_image_url from public.blog_artigos`;
    const achadas = new Map<string, string>(); // endereço antigo -> caminho
    for (const a of artigos) for (const m of `${a.content_html} ${a.featured_image_url ?? ""}`.matchAll(ORIGEM)) achadas.set(m[0], m[1]);

    const falhas: string[] = [];
    let trocadas = 0;
    for (const [antiga, caminho] of achadas) {
      const r = await fetch(antiga, { redirect: "error", signal: AbortSignal.timeout(20_000) }).catch(() => null);
      const tipo = r?.headers.get("content-type")?.split(";")[0] ?? "";
      const bytes = r?.ok && TIPOS.includes(tipo) ? await r.arrayBuffer() : null;
      if (!bytes || bytes.byteLength > MAXIMO) { falhas.push(caminho); continue; }
      const envio = await admin.storage.from("blog").upload(caminho, bytes, { contentType: tipo, upsert: true, cacheControl: "31536000" });
      if (envio.error) { falhas.push(caminho); continue; }
      const nova = admin.storage.from("blog").getPublicUrl(caminho).data.publicUrl;
      // updated_at não muda: o conteúdo do artigo é o mesmo
      await sql`update public.blog_artigos set content_html = replace(content_html, ${antiga}, ${nova}),
        featured_image_url = replace(featured_image_url, ${antiga}, ${nova}), versao = versao + 1
        where position(${antiga} in content_html) > 0 or featured_image_url = ${antiga}`;
      trocadas += 1;
    }
    return json({ encontradas: achadas.size, trocadas, falhas }, falhas.length ? 502 : 200);
  } finally { await sql.end(); }
});
