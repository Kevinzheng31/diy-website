DO $$
DECLARE
  fk_name TEXT;
BEGIN
  SELECT tc.constraint_name
  INTO fk_name
  FROM information_schema.table_constraints AS tc
  JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
   AND ccu.table_schema = tc.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'order_items'
    AND kcu.column_name = 'product_id'
    AND ccu.table_name = 'products';

  IF fk_name IS NOT NULL THEN
    EXECUTE format(
      'ALTER TABLE order_items DROP CONSTRAINT %I',
      fk_name
    );
  END IF;
END;
$$;
