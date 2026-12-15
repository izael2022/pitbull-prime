# Correção do CRUD administrativo — 14/12/2026

## O que mudou
- Cadastro, edição, listagem e publicação de plataformas agora usam a Edge Function `pitbull-admin`.
- Cadastro, edição, listagem e publicação de banners agora usam a Edge Function `pitbull-admin`.
- As operações administrativas no banco não dependem mais de INSERT/UPDATE/SELECT direto do navegador para essas tabelas.
- Exclusões continuam usando as ações administrativas já implementadas.
- A Edge Function foi publicada como versão 16 no projeto Supabase.

## Segurança
- As ações ficam depois da validação de sessão e da verificação do e-mail administrativo `pitbull@premio.com`.
- Nenhuma permissão geral de escrita foi concedida a `anon` ou `authenticated`.
- Nenhuma tabela foi apagada e nenhum registro existente foi removido por esta atualização.

## Observação importante
O upload de arquivos de imagem ainda é feito pelo navegador usando Supabase Storage. Se o bucket negar upload/removal, será necessário ajustar as políticas específicas do bucket ou mover também o upload para uma operação assinada no servidor. Não conceda permissões públicas de escrita.

## Teste obrigatório
1. Instale dependências com `npm ci`.
2. Execute `npm run build`.
3. No painel, teste listar, cadastrar, editar, publicar/despublicar e excluir uma plataforma.
4. Repita os testes com banners, incluindo upload de imagem.
5. Confirme no site público que apenas itens publicados aparecem.
