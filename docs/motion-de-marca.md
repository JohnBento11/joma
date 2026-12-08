# JOMA — Motion de marca

## Briefing e proposta
Abertura cinematográfica dirigida pela rolagem, com filme fornecido pelo
proprietário do projeto. O ambiente corporativo recebe uma linguagem visual
mais leve, com fundo claro, azul-petróleo e verde-água. Priorizar a leitura
e a ação: uma hierarquia por linha, diagnóstico essencial à vista, análise
e histórico sob demanda. Não introduzir marca/logotipo de terceiros.

## Storyboard de seis estados
| Estado | Entrada/ação | Movimento | Saída/continuidade |
|---|---|---|---|
| 1. Chegada | Abrir a página inicial | Primeiro quadro em UHD/HD, texto e marca legíveis | CTA ou rolagem |
| 2. Descoberta | Descer de 0% a 32% | O filme avança proporcionalmente, primeiro título sai para cima | Transição reversível |
| 3. Inteligência | 32% a 68% | Segundo título chega com opacidade e deslocamento; indicador progride | Terceira cena |
| 4. Clareza | 68% a 100% | Terceiro título entra, vídeo completa a viagem | Seção editorial e CTA |
| 5. Operação | Entrar na fila corporativa | Seções reveladas em 320 ms, escala de prioridade estável | Linha compacta; risco por cor e texto |
| 6. Ação direta | Abrir detalhes ou atualizações | Painel entra 320 ms e sai 200 ms; pressão 140 ms | Volta à linha, sem perder o contexto |

## Implementação editável
- `lib/brand-motion.ts`: easing (.23,1,.32,1), tempos de entrada/saída,
  pressão, token de stagger e parâmetros de transformação. Sem dependência nova.
- `app/globals.css`: tokens CSS, contraste de alertas, linha responsiva com
  container query e estados de risco; navegação de métricas em uma única faixa.
- `components/opening.tsx`: movimento vinculado ao scroll (sem autoplay),
  UHD 3840×2160 no desktop, versão HD para telas pequenas, economia de dados
  ou falha de UHD. A fonte original é 1280×720; o upscale Lanczos com
  sharpen moderado não adiciona detalhes reais. H.264, 24 fps, keyframes
  a cada 0,5 segundo no UHD e 0,25 no HD, metadados faststart.
- `components/ticket-card.tsx`, `ticket-intelligence.tsx` e
  `new-ticket-form.tsx`: abertura em etapas; versão resumida sem caixas
  internas repetidas; todos os fatores ficam disponíveis em Detalhes.
- `prefers-reduced-motion`: poster estático, sem seek/autoplay, etapas
  operacionais sem entrada/saída animada. CTA e conteúdo permanecem disponíveis.

O stagger fica reservado para revelações editoriais (110/80 ms entre
cartões existentes); não é aplicado em todas as linhas de uma fila grande,
para não atrasar o trabalho. Transform e opacity são as propriedades-base.
O arquivo de skill do projeto está em `.agents/skills/motion-de-marca/SKILL.md`.

## Checklist e limitações
- [x] Identidade clara e consistente, sem copiar logotipos.
- [x] Diagnóstico, próxima ação e correlações acessíveis; detalhes sob demanda.
- [x] Movimentação reversível e alternativa sem animação.
- [x] Arquivos e parâmetros originais editáveis.
- [x] Vídeo fornecido pelo proprietário; sem novos materiais de terceiros.
- [x] Versão 4K ampliada a partir do original; não é captura nativa 4K.
- [ ] Confirmar legibilidade e fluidez no dispositivo final do operador
  e nas contas autenticadas (não avaliadas sem credenciais).
