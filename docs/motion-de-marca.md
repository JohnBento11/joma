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
| 1. Chegada | Abrir a página inicial | Primeiro quadro em Full HD/HD, texto e marca legíveis | CTA ou rolagem |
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
  Full HD 1920×1080 no desktop, HD 1280×720 para telas pequenas, economia
  de dados ou três buscas de quadro consecutivas acima de 150 ms. A fonte
  1280×720 a 24 fps foi interpolada por movimento para 30 fps, com Lanczos
  e nitidez moderada no Full HD. Ambas as versões usam H.264, 300 quadros,
  keyframes a cada 4 quadros (0,133 s), sem B-frames e faststart. O seek
  é alinhado ao quadro de 30 fps. O arquivo UHD fica preservado, mas não
  é baixado pela abertura.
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
- [x] Full HD e HD a 30 fps; a interpolação e ampliação não equivalem a uma captura nativa de resolução/quadros superiores.
- [x] Cards de chamados ocupam a largura da fila, inclusive com container queries.
- [ ] Confirmar legibilidade e fluidez no dispositivo final do operador
  e nas contas autenticadas (não avaliadas sem credenciais).
