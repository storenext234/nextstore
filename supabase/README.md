# Supabase — NEXT STORE

Use um projeto Supabase exclusivo para NEXT STORE. Não reutilize o projeto da Barbearia de Andrade.

## Banco de dados
Execute `schema.sql` no SQL Editor. O estoque começa em zero; atualize apenas depois de confirmar as quantidades disponíveis.

## Secrets das Edge Functions
Configure em **Supabase → Edge Functions → Secrets**:
- `SUPABASE_URL` e `SUPABASE_ANON_KEY` — valores do projeto.
- `SUPABASE_SERVICE_ROLE_KEY` — segredo de servidor, nunca publique.
- `MERCADOPAGO_ACCESS_TOKEN` — token privado da conta do responsável.
- `MERCADOPAGO_WEBHOOK_SECRET` — segredo de assinatura do webhook configurado no provedor.
- `SITE_URL` — URL pública do site.

## Implantação
Com Supabase CLI instalado e autenticado:
```sh
supabase functions deploy create-pix-payment
supabase functions deploy mp-webhook --no-verify-jwt
```
O webhook não exige JWT porque o Mercado Pago não envia a sessão do cliente; ele valida a assinatura HMAC e consulta o pagamento diretamente na API do provedor antes de atualizar o pedido.

## Administrador
Crie primeiro a conta do responsável em **Authentication → Users**. Copie o UUID e execute no SQL Editor:
```sql
update public.profiles set role = 'admin' where id = 'UUID_DA_CONTA';
```
Não dê papel de administrador a contas de clientes. O painel administrativo da interface e o fluxo completo de pedidos ainda precisam ser conectados ao backend.

## Importante
As funções PIX são uma base de servidor, ainda não validadas com credenciais reais nem ligadas ao formulário de checkout da loja. Não anuncie a loja como pronta para receber pagamento até concluir testes de ponta a ponta, inclusive assinatura do webhook, valores, expiração e atualização do status.
