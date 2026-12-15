# PITBULL PRIME — atualização integrada

## Implementado nesta atualização
- Painel administrativo com navegação ampliada e visual refinado/responsivo.
- Indicadores administrativos: usuários, visualizações registradas, favoritos, atividade recente, atendimentos abertos e plataformas.
- Ranking de plataformas por visualizações registradas nos últimos 7 dias e favoritos.
- Gerenciamento de novidades (criar, editar, publicar e excluir) no painel.
- Exibição pública das novidades publicadas na seção “Novidades”.
- Auditoria de ações administrativas: suporte, notícias, bloqueio de usuários, manutenção e notificações.
- Área do cliente com contadores de favoritos/atividades e histórico recente.
- Registro de visualização de plataforma para usuários autenticados.
- Animações leves de entrada, hover e cartões; ajustes para telas menores.

## Supabase
As tabelas `site_news` e `platform_views` foram criadas no projeto Supabase conectado. A Edge Function `pitbull-admin` foi atualizada para a versão 12. Não é necessário executar novamente a migration deste pacote.

O arquivo `docs/migration-news-analytics.sql` é apenas uma cópia de referência da migration já aplicada.

## Instalação local
Na pasta do projeto:
1. `npm install`
2. `npm run build`
3. `npm run dev`

Mantenha seu `.env` local, com as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Não compartilhe esse arquivo.

## Observações de métricas
A métrica de visualizações começa a contar após esta atualização e registra acessos de usuários autenticados que clicarem em “Acessar plataforma”. Não é retroativa. O ranking dos últimos 7 dias só terá dados a partir da ativação desta versão.
