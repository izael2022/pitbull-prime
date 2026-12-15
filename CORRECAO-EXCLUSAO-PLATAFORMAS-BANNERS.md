# Correção da exclusão de plataformas e banners

- As ações de exclusão agora chamam a Edge Function `pitbull-admin`.
- A Edge Function valida a sessão e o e-mail administrativo antes de excluir.
- A exclusão do registro e a remoção da imagem são feitas no servidor com `service_role`; nenhuma permissão DELETE foi liberada ao navegador.
- As exclusões são registradas em `admin_audit_logs`.
- Não há migração, limpeza em massa ou alteração dos registros existentes.

A Edge Function `pitbull-admin` foi publicada como versão 15 no projeto Supabase. A interface deste ZIP precisa ser instalada para usar as novas ações.
