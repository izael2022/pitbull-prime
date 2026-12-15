# PITBULL PRIME — correções de segurança

## Aplicado no Supabase
- Edge Function `pitbull-admin` publicada na versão 14.
- Corrigida a validação de telefone no servidor (`/\\D/g` para `/\D/g`).
- Adicionado rate limit por usuário para atualização de perfil (5/min), envio de mensagens do suporte (6/min) e registro de visualizações (30/min).
- Criada tabela `api_rate_limits`, com RLS ativado e acesso apenas de `service_role`.
- Revogadas permissões de escrita direta de `anon` e `authenticated` nas tabelas operacionais. Leitura pública ficou limitada a plataformas, banners, status do site e notificações, sempre sujeita às políticas RLS.
- Criados índices para chaves estrangeiras que estavam sem índice.
- Unificadas as políticas de leitura de banners para remover a duplicidade permissiva.

## Aplicado no frontend
- O mini-chat agora interrompe a consulta periódica quando é fechado.
- A atualização do chat respeita a visibilidade da aba e usa intervalo de 10 segundos enquanto aberto.

## Verificação posterior
- Edge Function versão 14 está ACTIVE.
- A expressão regular corrigida foi confirmada na versão publicada.
- Os três limites de frequência estão presentes na função publicada.
- Concessões diretas para `anon`/`authenticated` verificadas: apenas SELECT nas tabelas públicas necessárias.
- O verificador Supabase ainda aponta proteção contra senhas vazadas desativada e avisos informativos de RLS sem políticas. As tabelas sem políticas não concedem acesso direto a `anon` ou `authenticated` e são operadas pela função com `service_role`.

## Pendências antes da publicação
- Ativar “Leaked password protection” em Supabase Dashboard → Authentication → Settings → Password Security.
- Executar `npm ci` com acesso ao registry npm e depois `npm run build`. A instalação nesta sessão expirou e deixou `node_modules` incompleto; por isso o build não pôde ser aprovado aqui.
- Fazer teste funcional autenticado de login, perfil, suporte, favoritos, notificações e painel administrativo em navegador.
