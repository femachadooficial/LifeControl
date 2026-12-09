// Cria um Connect Token no servidor para o navegador abrir o Pluggy Connect.
// CLIENT_ID e CLIENT_SECRET ficam só no servidor (process.env), nunca no navegador.
import { PluggyClient } from 'pluggy-sdk';

export async function POST(req: Request) {
  const pluggy = new PluggyClient({
    clientId: process.env.CLIENT_ID!,
    clientSecret: process.env.CLIENT_SECRET!,
  });

  const { clientUserId, itemId } = await req.json().catch(() => ({}));

  // itemId (opcional) gera um token para atualizar uma conexão já existente
  const connectToken = await pluggy.createConnectToken(itemId, {
    clientUserId, // Opcional: identifica o usuário do Life Control
  });

  return Response.json({ accessToken: connectToken.accessToken });
}
