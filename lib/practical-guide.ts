import type {TicketLike,Analysis} from '@/lib/intelligence'

export type PracticalGuide={title:string;steps:string[];interpretation:string[];handoff:string;matched:boolean}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
/** Only offers non-destructive, authorized diagnostic suggestions. Never claims tests were run. */
export function practicalGuide(t:TicketLike,a:Analysis):PracticalGuide{
 const s=norm([t.title,t.description,t.category,t.equipment,t.impact,t.notes,...(t.comments??[]).map(c=>c.body)].filter(Boolean).join(' '))
 const has=(r:RegExp)=>r.test(s)
 if(has(/(lentidao|lento|quedas?|intermitent|instabil|sem acesso|desconect)/)&&has(/(rede|conex|servidor|internet|vpn|wi.?fi|sistema)/)){
  return {title:'Verificar onde a conexão está falhando',matched:true,steps:[
   'Pergunte a 2 pessoas afetadas: qual sistema falha, desde quando e se acontece no cabo, Wi-Fi ou VPN. Anote o horário.',
   'Em um computador afetado, abra o Prompt de Comando e execute ipconfig /all. Anote o gateway e o DNS; não publique os endereços em locais externos.',
   'Teste ping -n 20 IP_DO_GATEWAY usando o endereço encontrado. Depois teste ping -n 20 IP_DO_SERVIDOR com o endereço autorizado do servidor afetado. Alguns servidores bloqueiam ping: falta de resposta isolada não confirma falha.',
   'Repita o teste em outro computador ou setor autorizado. Se houver monitoramento disponível, confira alertas no mesmo horário.',
   'Registre quais testes falharam, em quais computadores e horários; encaminhe à equipe de redes ou infraestrutura se o problema atingir vários usuários.'
  ],interpretation:[
   'Falha até o gateway em apenas um computador: comece pelo cabo, Wi-Fi e configuração desse computador.',
   'Vários computadores com falha até o gateway: peça verificação do switch, Wi-Fi ou rede local.',
   'Gateway responde, mas o sistema continua lento: confira DNS, aplicação, rota e servidor com a equipe responsável.'
  ],handoff:'Setores afetados, horários, sistemas, resultados dos testes e se o problema ocorre em mais de um computador.'}
 }
 if(has(/(senha|login|autentic|bloquead|acesso negado|permissao)/)){
  return {title:'Descobrir por que o acesso não funciona',matched:true,steps:[
   'Confirme qual sistema apresenta o erro e copie a mensagem exata, sem pedir a senha do usuário.',
   'Verifique se o problema ocorre apenas com essa pessoa ou também com outros usuários autorizados.',
   'Confirme a conta utilizada, se o usuário está ativo e se possui a permissão esperada, conforme seu nível de acesso.',
   'Se houver bloqueio ou falta de permissão, siga o fluxo de aprovação e desbloqueio da empresa. Não conceda acesso por conta própria.',
   'Teste novamente com o usuário e registre o resultado.'
  ],interpretation:['Apenas uma conta afetada: investigar conta, bloqueio e permissões.','Várias contas afetadas: verificar indisponibilidade do serviço de autenticação.'],handoff:'Sistema, erro exato, horário, quantidade de usuários afetados e verificações já feitas.'}
 }
 if(has(/(impressora|impressao|fila de impressao|nao imprime)/)){
  return {title:'Verificar a impressão sem alterar configurações às cegas',matched:true,steps:[
   'Confirme qual impressora está envolvida, a mensagem de erro e se outras pessoas conseguem imprimir.',
   'Confira papel, atolamento, estado do equipamento e conexão de rede.',
   'Verifique se há trabalhos parados na fila e se a impressora correta está selecionada.',
   'Faça uma impressão de teste autorizada. Não apague filas compartilhadas sem avaliar o impacto.',
   'Registre o resultado e encaminhe para manutenção se houver falha física.'
  ],interpretation:['Só um computador falha: verificar driver, fila e configuração local.','Todos falham: verificar equipamento, rede e serviço de impressão.'],handoff:'Modelo, local, mensagem, testes realizados e quantidade de usuários afetados.'}
 }
 if(a.needDate&&a.etaDate&&a.etaDate>a.needDate){
  return {title:'Evitar que a necessidade fique sem atendimento',matched:true,steps:[
   'Confirme com o solicitante a data em que o recurso realmente precisa estar disponível.',
   'Confirme com o fornecedor ou responsável se a previsão de entrega ainda está válida.',
   'Se a previsão for posterior à necessidade, consulte a disponibilidade de alternativa temporária autorizada.',
   'Informe ao solicitante a situação e combine o próximo retorno.',
   'Registre no chamado a previsão confirmada, a alternativa e quem ficou responsável.'
  ],interpretation:['A entrega ocorrerá depois da necessidade: sinalize o risco e busque alternativa autorizada.','A previsão foi antecipada: atualize o registro e reavalie o alerta.'],handoff:'Data de necessidade, previsão confirmada, impacto e alternativa possível.'}
 }
 return {title:'Primeiros passos para investigar este chamado',matched:false,steps:[
  'Entre em contato com o solicitante e confirme o que exatamente não funciona, desde quando e qual mensagem aparece.',
  'Pergunte se o problema acontece com outras pessoas ou apenas em um computador.',
  'Tente reproduzir o problema de forma segura e autorizada. Anote o horário e o resultado.',
  'Verifique se houve alguma mudança recente no equipamento, sistema ou acesso.',
  'Registre os resultados no chamado e, se necessário, encaminhe à equipe responsável com essas informações.'
 ],interpretation:['Apenas uma pessoa afetada: comece pelas configurações e pelo equipamento local.','Várias pessoas afetadas: verifique se existe uma falha compartilhada.'],handoff:'Sintoma exato, alcance, horário, erro apresentado e testes já realizados.'}
}
