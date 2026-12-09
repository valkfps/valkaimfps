/**
 * Cloudflare Pages Function só para a raiz "/".
 *
 * Quando o site é aberto pelo subdomínio setup.valkaim.app, a raiz mostra a página de periféricos
 * (public/setup/) em vez do ValkAim. No domínio principal não muda nada: segue para o app.
 * A página também abre direto em valkaim.app/setup/, sem link em lugar nenhum do ValkAim.
 */

interface Contexto {
  request: Request;
  env: { ASSETS: { fetch(req: Request | string): Promise<Response> } };
  next(): Promise<Response>;
}

export const onRequest = async ({ request, env, next }: Contexto): Promise<Response> => {
  const host = new URL(request.url).hostname;
  if (!host.startsWith("setup.")) return next();

  const pagina = await env.ASSETS.fetch(new URL("/setup/", request.url).toString());
  const resp = new Response(pagina.body, pagina);
  resp.headers.set("X-Robots-Tag", "noindex, nofollow");
  return resp;
};
