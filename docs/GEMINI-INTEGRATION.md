# Gemini no JOMA — configuração e limites

1. Obtenha uma chave da Gemini API no Google AI Studio, respeitando as políticas de uso e autorização da organização.
2. Configure `GEMINI_API_KEY` como variável de ambiente **somente no servidor** (Vercel Project Settings → Environment Variables); nunca use `NEXT_PUBLIC_` nem envie a chave ao chat.
3. Teste o fluxo em ambiente de prévia: acesse `/corp/inteligencia`, abra um chamado e confirme o envio manualmente.
4. Antes de usar chamados reais, confirme autorização da empresa e a adequação das políticas de tratamento e retenção de dados do provedor. Não envie credenciais, dados de saúde ou informações pessoais desnecessárias.
5. O Medicsys não participa desta integração. A consulta usa exclusivamente os chamados cadastrados no Supabase do JOMA.

## Limitações de segurança e produção

- O endpoint verifica sessão, workspace e ID do chamado, e não devolve a chave da API.
- A resposta é uma sugestão, não um diagnóstico comprovado. Nenhum teste ou alteração é executado automaticamente.
- A integração ainda exige revisão de segurança, controle de custos e rate limiting persistente antes de disponibilização ampla.
- Não publique em produção sem testes de compilação, integração e revisão de acesso aos dados.
