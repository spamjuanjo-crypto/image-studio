export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = "https://spamjuanjo-crypto.github.io";
    const cors = {
      "Access-Control-Allow-Origin": origin === allowed ? allowed : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Studio-Pin",
      "Vary": "Origin"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (origin !== allowed) return new Response("Origin not allowed", { status: 403, headers: cors });
    if (request.method !== "POST" || new URL(request.url).pathname !== "/edit") {
      return new Response("Not found", { status: 404, headers: cors });
    }
    if (!env.ACCESS_PIN || request.headers.get("X-Studio-Pin") !== env.ACCESS_PIN) {
      return new Response("PIN incorrecto", { status: 401, headers: cors });
    }
    try {
      const form = await request.formData();
      const file = form.get("image");
      const prompt = String(form.get("prompt") || "").trim();
      const strength = Math.min(1, Math.max(0.25, Number(form.get("strength") || 0.65)));
      if (!(file instanceof File) || !file.type.startsWith("image/")) {
        return new Response("Selecciona una imagen válida.", { status: 400, headers: cors });
      }
      if (file.size > 5 * 1024 * 1024) {
        return new Response("La imagen debe pesar 5 MB o menos.", { status: 413, headers: cors });
      }
      if (!prompt || prompt.length > 1200) {
        return new Response("Escribe una instrucción de hasta 1.200 caracteres.", { status: 400, headers: cors });
      }
      const bytes = [...new Uint8Array(await file.arrayBuffer())];
      const result = await env.AI.run("@cf/runwayml/stable-diffusion-v1-5-img2img", {
        prompt,
        image: bytes,
        strength,
        num_steps: 20
      });
      return new Response(result, {
        headers: { ...cors, "Content-Type": "image/png", "Cache-Control": "no-store" }
      });
    } catch (error) {
      return new Response("Error del motor IA: " + (error?.message || "desconocido"), {
        status: 500, headers: { ...cors, "Content-Type": "text/plain" }
      });
    }
  }
};
