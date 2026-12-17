-- NEXT STORE: escolha do meio de pagamento Ton para cada pedido.
alter table public.orders
  add column if not exists payment_method text
    check (payment_method is null or payment_method in ('pix','credit')),
  add column if not exists installments integer not null default 1
    check (installments between 1 and 12);

create or replace function public.record_order_payment_choice(
  p_order_id uuid,
  p_payment_method text,
  p_installments integer default 1
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Faça login para continuar.'; end if;
  if p_payment_method not in ('pix','credit') then raise exception 'Forma de pagamento inválida.'; end if;
  if p_installments is null or p_installments < 1 or p_installments > 12 then raise exception 'Parcelamento inválido.'; end if;
  if p_payment_method = 'pix' and p_installments <> 1 then raise exception 'Pix deve ser à vista.'; end if;
  update public.orders
     set payment_method = p_payment_method, installments = p_installments, updated_at = now()
   where id = p_order_id and user_id = auth.uid()
     and status = 'awaiting_payment' and payment_status = 'pending';
  if not found then raise exception 'Pedido não encontrado ou não está aguardando pagamento.'; end if;
end;
$$;
revoke all on function public.record_order_payment_choice(uuid,text,integer) from public;
grant execute on function public.record_order_payment_choice(uuid,text,integer) to authenticated;
