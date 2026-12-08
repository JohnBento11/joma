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
