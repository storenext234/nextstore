# NEXT STORE 🎄
**A magia do Natal começa aqui!**

Loja virtual de artigos natalinos. Repositório: https://github.com/storenext234/nextstore

## Recursos no repositório
- Vitrine responsiva com catálogo inicial de 16 produtos, filtros, busca e sacola.
- Frete fixo de R$ 15 no cálculo da sacola.
- GitHub Actions para publicação no GitHub Pages.
- Esquema inicial de banco de dados e políticas RLS em `supabase/schema.sql`.
- Função de servidor para iniciar pagamento PIX e webhook para atualizar status após confirmação do provedor.

## Publicação do site
1. Abra **Settings → Pages** no GitHub.
2. Em **Build and deployment**, selecione **GitHub Actions**.
3. Abra **Actions** e acompanhe **Publish NEXT STORE on GitHub Pages**.
4. Após o workflow terminar com sucesso, o endereço aparece em **Settings → Pages**.

## Configuração obrigatória antes de aceitar pedidos reais
1. Crie um projeto Supabase separado para NEXT STORE, com o responsável adulto.
2. Execute `supabase/schema.sql` no SQL Editor.
3. Configure os secrets indicados em `supabase/README.md`.
4. Implante as Edge Functions com Supabase CLI.
5. Crie a conta do responsável no Auth e promova o perfil a administrador conforme as instruções.
6. Configure o webhook do Mercado Pago e teste com credenciais de teste.

## Segurança e situação do checkout
- Tokens privados nunca devem estar no HTML, JavaScript do navegador ou no GitHub.
- `SUPABASE_SERVICE_ROLE_KEY`, `MERCADOPAGO_ACCESS_TOKEN` e `MERCADOPAGO_WEBHOOK_SECRET` são segredos de servidor.
- A chave pública do Supabase não substitui RLS.
- O backend deve validar preço e estoque usando dados do banco.
- O checkout ainda não está ativo no site publicado: faltam conectar o projeto Supabase, implementar o fluxo de criação do pedido no frontend e testar a integração PIX.
- Conta de recebimento e contratação de serviços de pagamento devem ser feitas pelo responsável adulto, conforme regras do provedor.

## Estoque
O catálogo começa com estoque zero no banco para evitar vendas sem disponibilidade confirmada. Atualize quantidades somente depois de conferir o estoque físico.
