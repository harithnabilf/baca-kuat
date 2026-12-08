// Pages serves the built app (../dist); every /api/* request goes to the baca-kuat Worker through a service binding.
interface Env { API: { fetch: (req: Request) => Promise<Response> } }
export const onRequest = ({ request, env }: { request: Request; env: Env }) => env.API.fetch(request);
