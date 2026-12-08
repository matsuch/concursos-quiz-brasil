-- =============================================================================
-- MIGRAÇÃO — tabela feedback
-- =============================================================================
-- Caixa de sugestões do site: qualquer visitante, com ou sem conta, manda uma
-- mensagem curta pelo botão "Dar feedback". Antes disso o único canal era abrir
-- issue no GitHub, que quem chega de fora (Reddit, Google) não usa.
--
-- Só escrita pela Data API: nem `anonymous` nem `authenticated` leem a tabela.
-- As mensagens são lidas pelo dono do banco (console do Neon ou SQL direto).
-- A tabela não guarda user_id: o contato é opcional e digitado pela pessoa.
--
-- Aplicada em produção em 2026-12-08. Depois de aplicar, atualize o cache de
-- schema da Data API (console: Data API > Refresh schema cache, ou
-- `neon data-api refresh-schema`); só o NOTIFY pgrst não bastou.
--
-- Idempotente: pode rodar de novo sem erro.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mensagem TEXT NOT NULL CHECK (char_length(btrim(mensagem)) BETWEEN 3 AND 2000),
  contato TEXT CHECK (contato IS NULL OR char_length(contato) <= 200),
  pagina TEXT CHECK (pagina IS NULL OR char_length(pagina) <= 300),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Qualquer visitante envia feedback" ON public.feedback;
CREATE POLICY "Qualquer visitante envia feedback"
  ON public.feedback FOR INSERT WITH CHECK (true);

-- O privilégio padrão do banco dá arwd ao `authenticated` em toda tabela nova;
-- aqui fica só o INSERT, e só nas colunas que o formulário preenche.
DO $$
DECLARE r TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['anonymous', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON public.feedback FROM %I', r);
      EXECUTE format('GRANT INSERT (mensagem, contato, pagina) ON public.feedback TO %I', r);
    END IF;
  END LOOP;
END;
$$;
