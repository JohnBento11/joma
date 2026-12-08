# JOMA Desktop (Windows)

O aplicativo desktop é uma camada Electron separada que abre a versão web atual do JOMA em uma janela própria. A aplicação Next.js, o deploy da Vercel e a versão de navegador permanecem independentes e inalterados.

## Requisitos

- Windows 10 ou 11 (64 bits)
- Node.js LTS e npm

## Executar em desenvolvimento

```bash
npm install
npm run desktop:dev
```

## Gerar o instalador

```bash
npm install
npm run desktop:dist
```

O instalador NSIS será gerado na pasta `release/`.

## Configuração opcional

Para apontar o aplicativo a outro endereço de teste:

PowerShell:
```powershell
$env:JOMA_DESKTOP_URL="https://joma-seven.vercel.app"
npm run desktop:dev
```

Por padrão, o aplicativo usa https://joma-seven.vercel.app.

## Observações

- Login, dados do Supabase e recursos online precisam de conexão com a internet.
- O aplicativo não substitui nem altera o site.
- O Electron usa `contextIsolation`, `sandbox` e `nodeIntegration: false`.
- Links externos são abertos no navegador padrão do sistema.
