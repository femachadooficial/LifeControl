export const metadata = { title: 'Entrar · Life Control' };

export default function Login({ searchParams }: { searchParams: { erro?: string } }) {
  const msg = searchParams.erro === 'senha' ? 'Senha incorreta.' : searchParams.erro === 'bloqueado' ? 'Muitas tentativas. Aguarde 15 minutos.' : '';
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0a0a0b', color: '#ededef', fontFamily: 'Geist, system-ui, sans-serif', padding: 16 }}>
      <form method="post" action="/api/login" style={{ width: '100%', maxWidth: 340, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ letterSpacing: '.14em', fontSize: 12, fontWeight: 600 }}>LIFE CONTROL</div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Entrar</h1>
        <label htmlFor="senha" style={{ fontSize: 12, color: '#7d7d86' }}>Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required autoFocus
          style={{ height: 40, borderRadius: 8, border: '1px solid #33333a', background: '#111113', color: '#ededef', padding: '0 12px', fontSize: 15 }} />
        {msg && <div style={{ color: '#f2555a', fontSize: 13 }}>{msg}</div>}
        <button type="submit" style={{ height: 40, borderRadius: 8, border: 0, background: '#f4f4f5', color: '#0a0a0b', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>Entrar</button>
      </form>
    </main>
  );
}
