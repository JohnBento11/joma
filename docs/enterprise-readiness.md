# JOMA — Enterprise readiness / proposta de piloto

## Roteiro de apresentação (5 minutos)
1. Abra a página inicial e a demonstração fictícia em /demo. Explique o problema: prazo formal pode não representar o compromisso real.
2. Mostre o chamado de admissão: necessidade dia 16, chegada prevista dia 25. O motor interpreta texto e datas, sinaliza conflito e recomenda ação preventiva; a decisão permanece humana.
3. Mostre um cenário de acesso e um de transmissão, com as justificativas do mesmo motor. Não afirmar uso de modelos generativos: o motor usa regras, contexto textual e correlações.
4. Explique visão de gestão, auditoria e medições do piloto. Caso a migração ainda não esteja ativa, apresente apenas a demo e o escopo proposto.
5. Solicite autorização para um piloto de 2–4 semanas em ambiente aprovado, sem substituir a ferramenta oficial.

## Implantação controlada (administrador autorizado)
- Revisar o código, manter o repositório privado conforme política da organização e não incluir dados reais, tokens ou credenciais.
- Em Supabase, desabilitar novos cadastros públicos na configuração de Auth; revisar membros existentes (o código antigo concedia associação automática). Não retirar acessos sem confirmação do responsável.
- Fazer backup e testar restauração em ambiente de homologação. Aplicar supabase/enterprise.sql após fase5.sql; a migração é transacional e preserva os membros existentes. Conceder associação via administrador, nunca pelo usuário final.
- Testar duas contas em workspaces diferentes, membro e gestor: acesso direto a gestão, auditoria e piloto; consultas via API devem respeitar RLS; tentativa de gravar em auditoria deve falhar; criar/alterar/excluir ticket fictício, e verificar eventos. Verificar cadastros sem convite e acesso após logout. Não testar com dados reais.
- Confirmar requisitos de retenção dos eventos, acesso de administradores de banco, backups, resposta a incidentes, classificação de dados e autorização dos responsáveis. Não armazenar dados de pacientes, senhas, informações clínicas ou identificadores desnecessários. Eventos não são imutáveis para o DBA; não equivalem a conformidade certificada.
- Implantar primeiro em staging. Conferir Vercel build, variáveis de ambiente, desktop e celular, teclado, zoom 200%, estados sem dados, filtro de risco, abertura de cards. Medir quadros apresentados e latência no dispositivo real; o vídeo foi codificado a 30 fps, sem garantia de 30 fps de interação.
- Validar os critérios do SLA com o gestor: o relatório atual usa data registrada, horas corridas e estado atual de tickets. Exportação Excel em XLSX (.xlsx); PDF via diálogo de impressão. Não há promessa de SLA contratual.

## Protocolo de piloto
Registrar tarefas comparáveis com e sem JOMA, sem nomes ou conteúdo do chamado. Registrar somente minutos e flags confirmadas pelo responsável. Contar riscos confirmados e atrasos efetivamente prevenidos; reportar amostra e saldo, inclusive negativo. Não usar contagem para ranking de colaboradores nem inferir causalidade. Avaliar falsos positivos/negativos em amostra fictícia revisada.

## Escopo e limites
- Central de inteligência: diagnósticos calculados a partir dos chamados atuais; não é histórico de todas as inferências.
- Gestão: acesso gestor/admin, métricas calculadas sobre workspace selecionado (primeira associação ordenada). A aplicação original ainda conserva algumas telas com consulta a todos os workspaces permitidos por RLS.
- Auditoria: criação, edição e exclusão de chamados, tarefas corporativas, comentários, checklist e medições, desde ativação. Metadados operacionais antes/depois; texto livre deliberadamente não retido. Exclusões em cascata podem aparecer somente no evento do registro pai. Não registra leituras, logins ou mudanças em todas as tabelas.
- Medições: registro manual validado pelo responsável; nenhum ganho fictício é apresentado como verdade.
- Segurança: migração e configuração Auth são obrigatórias antes de uso corporativo. Não certifica segurança, LGPD ou produção. Não houve acesso ao projeto real para executar SQL, verificar backups ou testar identidades.
