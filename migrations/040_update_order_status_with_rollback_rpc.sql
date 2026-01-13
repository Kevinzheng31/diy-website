-- Migration: Create RPC function for updating order status with stock rollback in a single transaction
-- Created: 2024
-- Description: Creates a PostgreSQL function that atomically updates order status and rolls back stock if needed (pending → cancelled)

-- Drop function if exists (for re-run safety)
DROP FUNCTION IF EXISTS update_order_status_with_rollback(
  p_order_id UUID,
  p_next_status TEXT
);

-- Create function for updating order status with stock rollback
CREATE OR REPLACE FUNCTION update_order_status_with_rollback(
  p_order_id UUID,
  p_next_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_current_status TEXT;
  v_order_item RECORD;
  v_updated_count INTEGER := 0;
BEGIN
  -- Validate inputs
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INPUT',
      'message', '订单ID不能为空',
      'data', NULL
    );
  END IF;

  IF p_next_status IS NULL OR p_next_status NOT IN ('pending', 'paid', 'cancelled') THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_STATUS',
      'message', format('无效的订单状态: %s', p_next_status),
      'data', NULL
    );
  END IF;

  -- Get current order status and lock the row (FOR UPDATE ensures serializable isolation)
  -- This prevents concurrent status updates from interfering with each other
  SELECT status INTO v_current_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;  -- Exclusive lock: only one transaction can hold this lock at a time

  -- Check if order exists
  IF v_current_status IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ORDER_NOT_FOUND',
      'message', '订单不存在',
      'data', NULL
    );
  END IF;

  -- Check if status change is needed (idempotency check)
  IF v_current_status = p_next_status THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'NO_STATUS_CHANGE',
      'message', '状态未发生变化',
      'data', NULL
    );
  END IF;

  -- Validate status transition rules (using locked value to prevent race conditions)
  -- pending → paid ✅
  -- pending → cancelled ✅
  -- paid → cancelled ❌
  -- cancelled → 任意 ❌
  IF v_current_status = 'paid' AND p_next_status = 'cancelled' THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_STATUS_TRANSITION',
      'message', '订单状态不允许从 paid 变为 cancelled',
      'data', NULL
    );
  END IF;

  IF v_current_status = 'cancelled' THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_STATUS_TRANSITION',
      'message', '订单状态不允许从 cancelled 变更为其他状态',
      'data', NULL
    );
  END IF;

  IF v_current_status NOT IN ('pending', 'paid') THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_STATUS_TRANSITION',
      'message', format('订单状态不允许从 %s 变为 %s', v_current_status, p_next_status),
      'data', NULL
    );
  END IF;

  -- If transitioning from pending to cancelled, roll back stock
  -- All stock rollback operations must happen before status update to ensure atomicity
  IF v_current_status = 'pending' AND p_next_status = 'cancelled' THEN
    -- First, lock all products that need stock rollback (FOR UPDATE prevents concurrent rollbacks)
    -- Lock products in order by ID to prevent deadlocks
    PERFORM p.id
    FROM products p
    INNER JOIN order_items oi ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
    ORDER BY p.id
    FOR UPDATE;

    -- Now roll back stock for each order item (products are already locked above)
    FOR v_order_item IN 
      SELECT product_id, quantity
      FROM order_items
      WHERE order_id = p_order_id
      ORDER BY product_id
    LOOP
      -- Update stock: products.stock += quantity
      -- Products are already locked, so this is safe from concurrent rollbacks
      UPDATE products
      SET stock = stock + v_order_item.quantity
      WHERE id = v_order_item.product_id;

      -- Check if update was successful
      IF FOUND THEN
        v_updated_count := v_updated_count + 1;
      ELSE
        -- Product not found: this should not happen if order_items are valid
        -- But we continue to handle other items
        RAISE WARNING 'Product not found during stock rollback: %', v_order_item.product_id;
      END IF;
    END LOOP;
  END IF;

  -- Update order status (only if all validations and rollbacks succeeded)
  -- Use WHERE clause to ensure we're updating the row we locked (double-check)
  UPDATE orders
  SET status = p_next_status
  WHERE id = p_order_id
    AND status = v_current_status;  -- Ensure status hasn't changed since we locked it

  -- Verify the update was successful
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'UPDATE_FAILED',
      'message', '更新订单状态失败',
      'data', NULL
    );
  END IF;

  -- Return success response
  RETURN jsonb_build_object(
    'success', true,
    'data', jsonb_build_object(
      'orderId', p_order_id,
      'status', p_next_status
    )
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Any exception will rollback the entire transaction
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ORDER_UPDATE_FAILED',
      'message', format('更新订单状态失败: %s', SQLERRM),
      'data', NULL
    );
END;
$$;

-- Add comment for documentation
COMMENT ON FUNCTION update_order_status_with_rollback IS 'Atomically updates order status and rolls back stock if needed (pending → cancelled). All operations in a single transaction.';

