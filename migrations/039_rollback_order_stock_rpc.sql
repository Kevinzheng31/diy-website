-- Migration: Create RPC function for rolling back stock when order is cancelled
-- Created: 2024
-- Description: Creates a PostgreSQL function that atomically rolls back stock for order items when order status changes from pending to cancelled

-- Drop function if exists (for re-run safety)
DROP FUNCTION IF EXISTS rollback_order_stock(p_order_id UUID);

-- Create function for rolling back stock
CREATE OR REPLACE FUNCTION rollback_order_stock(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_order_item RECORD;
  v_updated_count INTEGER := 0;
BEGIN
  -- Validate input
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INPUT',
      'message', '订单ID不能为空',
      'data', NULL
    );
  END IF;

  -- Check if order exists and is in pending status
  IF NOT EXISTS (
    SELECT 1 FROM orders WHERE id = p_order_id AND status = 'pending'
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ORDER_NOT_PENDING',
      'message', '订单不存在或不是 pending 状态，无法回滚库存',
      'data', NULL
    );
  END IF;

  -- Roll back stock for each order item
  FOR v_order_item IN 
    SELECT product_id, quantity
    FROM order_items
    WHERE order_id = p_order_id
  LOOP
    -- Update stock: products.stock += quantity
    UPDATE products
    SET stock = stock + v_order_item.quantity
    WHERE id = v_order_item.product_id;

    -- Check if update was successful
    IF FOUND THEN
      v_updated_count := v_updated_count + 1;
    ELSE
      -- Product not found, but continue with other items
      -- Log error but don't fail the entire operation
      RAISE WARNING 'Product not found: %', v_order_item.product_id;
    END IF;
  END LOOP;

  -- Return success response
  RETURN jsonb_build_object(
    'success', true,
    'message', format('成功回滚 %s 个商品的库存', v_updated_count),
    'data', jsonb_build_object(
      'order_id', p_order_id,
      'items_updated', v_updated_count
    )
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Any exception will be handled by the caller (transaction rollback)
    RETURN jsonb_build_object(
      'success', false,
      'code', 'STOCK_ROLLBACK_FAILED',
      'message', format('回滚库存失败: %s', SQLERRM),
      'data', NULL
    );
END;
$$;

-- Add comment for documentation
COMMENT ON FUNCTION rollback_order_stock IS 'Atomically rolls back stock for order items when order is cancelled. Only works for orders in pending status.';

