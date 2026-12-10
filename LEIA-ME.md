# Life Control · app Next.js

O mesmo Life Control (todas as telas, funções e visual) rodando no seu próprio servidor, com:
- **Login** com senha, sessão assinada em cookie HttpOnly (30 dias) e bloqueio após 5 tentativas erradas.
- **PostgreSQL** para os dados (ambientes de demonstração e real continuam separados). As tabelas são criadas sozinhas no primeiro acesso.
- **Open Finance pela Pluggy** em Contas bancárias: conectar instituição, sincronizar, reautorizar e desconectar. Importa 12 meses de movimentações sem duplicar, classifica, detecta transferências entre suas contas e sugere a conciliação com os alunos.
- **Registro de auditoria** no banco (sincronizações, desconexões, exclusões) e backup completo em `/api/backup`.

As credenciais (Pluggy, banco, senha) ficam só no servidor, em variáveis de ambiente.

## Colocar no ar (Vercel + Neon, ambos têm plano gratuito)
1. Suba esta pasta para o repositório do GitHub.
2. **Banco:** crie um projeto em neon.tech (ou use Vercel › Storage › Postgres) e copie a connection string.
3. **Vercel:** em vercel.com, "Add New › Project", importe o repositório.
4. Em **Settings › Environment Variables**, cadastre (veja `.env.example`):
   - `CLIENT_ID` e `CLIENT_SECRET` da Pluggy
   - `DATABASE_URL` do banco
   - `APP_PASSWORD_HASH`: o hash da sua senha, gerado com `npm run hash-senha` (a senha nunca fica salva em texto). Marque a variável como **Sensitive**.
   - `SESSION_SECRET`: um texto aleatório de 32+ caracteres (`openssl rand -hex 32`)
   - `N8N_API_KEY`: outro texto aleatório de 32+ caracteres, só se for usar as automações do n8n
5. Faça o deploy e abra o endereço. Entre com a sua senha.
6. **Pluggy:** no painel da Pluggy, cadastre o webhook `https://SEU-ENDERECO/api/webhook`.

## Automações (n8n)
A rota `/api/n8n/alunos` e `/api/n8n/mensalidades?dias=3` entregam ao n8n a lista de alunos (com WhatsApp normalizado) e as mensalidades em aberto. Elas não usam o login do navegador: exigem o cabeçalho `x-api-key` com o valor de `N8N_API_KEY` (cadastre na Vercel). Os fluxos prontos e o passo a passo estão na pasta `automacoes-n8n/` do projeto.

## Trazer seus dados do Life Control atual
1. No Life Control atual (Artifact), vá em Configurações › Dados e segurança › **Exportar backup**, estando em "Dados reais".
2. No novo app, vá para "Dados reais" (botão "Usar com meus dados") e use **Restaurar backup** com o arquivo baixado.

## Rodar no computador
```
npm install
cp .env.example .env.local   # e preencha
npm run dev                  # http://localhost:3000
```

## Estrutura
- `app/page.tsx` carrega a interface (`public/legacy/*.js`, mesmos módulos da versão Artifact) e liga o Pluggy Connect.
- `app/api/docs` guarda os dados no PostgreSQL. `app/api/items/[itemId]` lê contas e movimentações da Pluggy. `app/api/connect-token` cria o token do widget.
- `middleware.ts` exige login em tudo, exceto `/login` e `/api/webhook`.

## Observações
- No cartão de crédito, a Pluggy informa compras como valores positivos; o servidor inverte o sinal para virarem despesas. Confira na primeira sincronização.
- Google Agenda, WhatsApp Business e e-mail automáticos ainda dependem de credenciais próprias (próximas etapas).
