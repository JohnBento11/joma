# JOMA — Your Personal & Corporate Workspace

Next.js + Supabase + Vercel. Este repositório já vem com o primeiro commit (Fase 1).

## 1. GitHub (faça primeiro)
1. Em github.com/new crie um repositório **privado** chamado `joma`, vazio (sem README).
2. Nesta pasta, rode:
```
git remote add origin https://github.com/SEU-USUARIO/joma.git
git push -u origin main
```
3. Aba **Actions** do repositório: o CI roda `npm run build` a cada push. Se ficar vermelho, me mande o erro.

## 2. Supabase (banco na nuvem, grátis)
1. supabase.com → New project. SQL Editor → cole `supabase/schema.sql` → Run.
2. Settings → API: copie a URL e a anon key.
3. Local: copie `.env.example` para `.env.local` e preencha.

## 3. Rodar
`npm install && npm run dev` → http://localhost:3000 → Criar conta (João, depois Mateus).
Depois das duas contas: Supabase → Authentication → Providers → Email → desligue "Allow new users to sign up".

## 4. Vercel (publicar)
vercel.com → Add New Project → escolha o repositório `joma` → adicione as 2 variáveis do `.env.example` → Deploy.
A cada `git push`, o site atualiza sozinho.

## Rotina a cada fase nova
`git add . && git commit -m "fase X" && git push`

## Instalar no celular (PWA, sem loja de apps)
- iPhone: abra o link do site no Safari → Compartilhar → Adicionar à Tela de Início.
- Android: Chrome → menu ⋮ → Instalar app.
- Notebook: Chrome/Edge → ícone de instalar na barra de endereço.

## Enterprise readiness
Veja [roteiro de piloto e implantação](docs/enterprise-readiness.md). A migração supabase/enterprise.sql exige administrador autorizado e homologação. A demo fictícia está em /demo.
