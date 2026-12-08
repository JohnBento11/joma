# Inteligência JOMA — radar operacional

A análise roda no servidor do próprio JOMA; não envia conteúdo de chamados a
serviços de IA, não requer chaves, API paga ou alterações de banco. Usa linguagem
natural em português, contexto de frases, datas absolutas e relativas e regras
operacionais explicáveis. Não é um modelo generativo: pode não compreender
texto ambíguo, múltiplas entregas ou informação incompleta. O solicitante e o
responsável devem validar os achados e confirmar ações.

- Necessidade: campo opcional já existente ou data inferida de comentários e texto.
- Previsão: atualização mais recente que mencione uma previsão, salvo cancelamento.
- Prazo operacional: a menor data entre necessidade e prazo cadastrado.
- Antecedência: sete dias corridos, contados entre abertura e necessidade. A regra
  não é SLA e não impede criar chamados ou atender exceções.
- Classificação: requer ação, acompanhar, prazo não confirmado ou sem risco
  identificado. A análise não modifica prioridades, prazos ou status do ticket.
- Painel: cinco principais alertas ativos e links para a lista filtrada.
- Chamados: resumo, ações sugeridas, filtros e ordenação por risco e data operacional.
- Prazos: grupos pela data operacional em vez de apenas SLA.
- Atualização automática ao carregar as telas, e após alterações/comentários.
  Não é um monitor em segundo plano nem integração com MedicSys.

## Testes

`npm run test:intelligence` — exemplos sintéticos, sem dados corporativos reais.
`npm run build` — validação da aplicação Next.js (com ambiente Supabase configurado).

## Referências de design engineering e motion

Referências de [Emil Kowalski / skills](https://github.com/emilkowalski/skills),
revisão f2a50de0df80919bea4a498af1c7d2b38bce5ebf:

- [emil-design-eng](https://github.com/emilkowalski/skills/blob/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills/emil-design-eng/SKILL.md): hierarquia,
  feedback imediato no clique, transições de estado e consistência visual.
- [animate](https://github.com/emilkowalski/skills/blob/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills/animate/SKILL.md): movimento com propósito,
  duração curta, curvas ease-out, resposta a preferências de movimento reduzido.
- [animation-performance](https://github.com/emilkowalski/skills/blob/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills/animation-performance/SKILL.md): priorizar
  transform e opacity; não usar transition: all; evitar animações globais de navegação.

Aplicações: radar com superfícies claras e paleta institucional preservada,
contraste de alertas, indicadores com feedback de pressão, chevron com rotação
curta, abertura de detalhes sutil e sem animação repetitiva na navegação ou
central de comandos. A interface de trabalho não precisa de animação decorativa
contínua. Testes de fluidez em dispositivos reais ainda são recomendados.

## Evolução do fluxo de chamados

- A menor necessidade encontrada entre descrição, comentários e campo opcional
  prevalece (salvo reagendamento explicitamente identificado); cortes e horários
  são evidenciados. A política de sete dias vale para entrega física, não para
  acessos, redes, sistemas ou certificados.
- A classificação é heurística e requer confirmação quando o texto é ambíguo.
  Não solicita compras por padrão e não envia dados a um provedor de IA.
- O formulário calcula uma prévia local e bloqueia imediatamente o envio; cada
  tentativa utiliza um UUID como chave primária já existente em tickets. A
  restrição de unicidade impede duplicação da mesma tentativa concorrente.
  Uma resposta incerta pode ser reconsultada com o mesmo UUID. A verificação
  adicional compara títulos, descrições, solicitante e departamento de até
  150 chamados abertos na última hora no mesmo workspace. É um aviso, não uma
  proibição de solicitações distintas; tentativas independentes simultâneas
  podem passar pela verificação heurística.
- O quadro organiza os chamados por risco, com 24 cards por página. Os dados
  de análise são consultados primeiro; checklist e histórico são carregados
  quando o card é expandido. A conclusão e reabertura usam o status existente
  e a data de resolução, mantendo histórico.
- O atalho Alt+N abre o formulário e Alt+F foca a busca; a paleta de comandos
  direciona a criação ao fluxo protegido.
- Motion: abertura/saída de conteúdo em 180ms, rotação de chevrons, feedback
  de pressão e hover somente em dispositivos com ponteiro preciso; as
  preferências de movimento reduzido são respeitadas. Sem dependência nova.
- Não requer migração SQL. Testar com uma conta de homologação o fluxo de
  criação, repetição de tentativa, conclusão/reabertura e RLS.

## Abertura cinematográfica (rota pública /)

Vídeo original fornecido pelo proprietário do JOMA. Versão web de 10 segundos
em H.264, 1280 × 720 (resolução nativa), 24 fps, CRF 15, sem áudio, com quadros-chave a cada 6 frames e
metadados no início do arquivo para facilitar seeks. A rolagem nativa controla
o timestamp do vídeo (inclusive no retorno); eventos são coalescidos em
requestAnimationFrame e o seek seguinte só acontece quando o anterior termina.
O vídeo não toca automaticamente.

A composição usa três capítulos em sobreposição com opacity/transform, progresso
por segmento, vídeo sem zoom digital adicional, revelações e uma seção editorial de
recursos. Referência: [choreograph](https://github.com/emilkowalski/skills/blob/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills/choreograph/SKILL.md),
além das referências de motion anteriores. A apresentação é separada do
dashboard, não intercepta a roda, mantém o CTA de acesso visível, oferece
um link de pular apresentação, e utiliza poster estático para movimento
reduzido e falha de mídia.

A rota pública / não exibe dados corporativos. As páginas de trabalho continuam
protegidas; quem visita /corp sem sessão vê a apresentação e pode acessar /login.
A autenticação continua encaminhando usuários logados para /corp.

## Triagem operacional e relações na fila

A triagem acrescenta análise de sintomas ativos (bloqueio de trabalho, lote
parcial, integração, concorrência, lentidão e dependência) antes da cobrança
de prazo. O motor combina cláusulas, natureza do serviço, alcance, tentativas
e atualizações em ordem cronológica. Uma recuperação explícita posterior
não mantém o incidente histórico ativo. As sugestões são específicas do
tipo de problema e não executam alterações automaticamente.

A fila inteira é analisada antes de filtros e paginação, no dashboard,
Chamados e Prazos. O índice de candidatos restringe comparações ao workspace
autorizado e a recursos ou departamentos compartilhados; exige proximidade
temporal (até três dias), sintomas compatíveis e evidência adicional para
separar coincidência de impacto compartilhado e possível duplicidade entre
usuários. Usa a data do relato de incidente mais recente quando disponível.
Exibe até três relações com links para investigação, sem unir chamados ou
confirmar causa raiz. A prévia de criação não consulta a fila.

O resumo mostra classificação, cenário, correlação, alerta e próxima ação.
Mantém o mecanismo de datas e a política de sete dias para entrega física.
Continua sendo um motor determinístico de regras contextuais, com cobertura
limitada a padrões de linguagem previstos e sem um LLM generativo. Não envia
descrições, comentários ou dados corporativos a APIs de IA externas; a
consulta continua sob RLS. Nenhuma migração de banco é necessária.

## Diagnóstico contextual e central de acompanhamento

O resumo considera a natureza técnica, impacto e dependências explícitos,
sinais no relato, estado do atendimento, responsável, sinalizações e
movimentação recente. A análise não corta a descrição antes de procurar
sintomas; somente o trecho exibido é resumido. Uma espera posterior por
retorno não apaga um bloqueio anterior sem confirmação de normalização.
Solicitações comuns sem janela operacional não são classificadas como
"Prazo não confirmado" só por não terem uma data de necessidade. Os filtros
e totais do dashboard usam a mesma classificação.

Em **Atualizações**, no card de cada chamado, a equipe pode registrar
andamento, alterar status ativo e próxima ação, recarregar os dados e
consultar a linha do tempo de comentários e eventos. A análise é recalculada
na revalidação de Chamados, Prazos e Radar. O fluxo de conclusão/reabertura
continua separado. As atualizações persistem em ticket_comments; a mesma
tentativa reutiliza o UUID para impedir duplicação. A atualização de status
e próxima ação compara a versão updated_at para evitar sobrescrever uma
alteração concorrente. As ações confirmam o workspace e usam as políticas
existentes. A listagem consulta somente os oito eventos recentes por
chamado; a linha do tempo completa é carregada sob demanda. Sem migração SQL.

A interpretação permanece baseada em regras contextuais, e não em um modelo
generativo. Não há transferência de chamados para provedores de IA externos.
