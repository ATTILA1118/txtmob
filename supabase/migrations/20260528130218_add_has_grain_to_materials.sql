/*
  # Adauga has_grain pe tabela materials

  ## Descriere
  Adauga un camp boolean `has_grain` pe tabela `materials` pentru a indica
  daca un material are directie de fibra (lemn, marmura, etc.) sau nu (UNI).

  ## Modificari
  - `materials.has_grain` (boolean, default false)
    - false = material UNI (alb, gri, albastru etc.) — fara directie de fibra
    - true  = material cu fibra (stejar, nuc, marmura etc.) — directia conteaza

  ## Note
  - Valoarea implicita este false (UNI) pentru compatibilitate cu datele existente
  - Administratorul seteaza manual has_grain din panoul de materiale
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'materials' AND column_name = 'has_grain'
  ) THEN
    ALTER TABLE materials ADD COLUMN has_grain boolean NOT NULL DEFAULT false;
  END IF;
END $$;
