-- =====================================================================================
-- 0011 — O seed (papel service_role) precisa usar o schema interno `app` ao chamar carregar_demo().
-- Correção da 0009, que só concedia uso do schema a anon e authenticated.
-- =====================================================================================
grant usage on schema app to service_role;
grant execute on all functions in schema app to service_role;
grant select, insert, update, delete on app.demo_dataset to service_role;
