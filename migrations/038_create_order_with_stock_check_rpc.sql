-- Migration: Create RPC function for atomic order creation with stock check and deduction
-- Created: 2024
-- Description: Creates a PostgreSQL function that atomically checks stock, creates order, order_items, and deducts inventory
-- This prevents overselling in concurrent scenarios by using FOR UPDATE locks

-- Drop function if exists (for re-run safety)
DROP FUNCTION IF EXISTS create_order_with_stock_check(
  p_user_id UUID,
  p_items JSONB,
  p_shipping_name TEXT,
  p_shipping_phone TEXT,
  p_shipping_address TEXT
);

-- Create function for atomic order creation with stock check
CREATE OR REPLACE FUNCTION create_order_with_stock_check(
  p_user_id UUID,
  p_items JSONB,
  p_shipping_name TEXT,
  p_shipping_phone TEXT,
  p_shipping_address TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_order_id UUID;
  v_total_amount NUMERIC(10, 2) := 0;
  v_item JSONB;
  v_product_id UUID;
  v_quantity INTEGER;
  v_price_each NUMERIC(10, 2);
  v_current_stock INTEGER;
  v_order_item_id UUID;
  v_rows_updated INTEGER;
BEGIN
  -- Validate inputs
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INPUT',
      'message', '用户ID不能为空',
      'data', NULL
    );
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INPUT',
      'message', '购物车为空，无法创建订单',
      'data', NULL
    );
  END IF;

  -- Step 1: First pass - validate all items and collect product IDs
  -- Step 2: Lock all products for update in order (prevents deadlocks)
  -- Step 3: Check stock availability for all products
  -- This ensures atomic operation and prevents concurrent overselling

  -- First pass: validate and prepare data (交易级校验，不依赖表查询)
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    -- 验证 product_id 格式（必须是有效的 UUID 字符串）
    IF v_item->>'product_id' IS NULL OR v_item->>'product_id' = '' THEN
      RETURN jsonb_build_object(
        'success', false,
        'code', 'INVALID_ITEM_DATA',
        'message', '商品数据格式错误: product_id 是必需的',
        'data', NULL
      );
    END IF;
    
    -- 尝试将 product_id 转换为 UUID（product 和 super_deal 都使用 UUID）
    BEGIN
      v_product_id := (v_item->>'product_id')::UUID;
    EXCEPTION
      WHEN OTHERS THEN
        -- 如果 UUID 转换失败，返回错误
        RETURN jsonb_build_object(
          'success', false,
          'code', 'INVALID_ITEM_DATA',
          'message', format('商品ID格式错误: %s', v_item->>'product_id'),
          'data', NULL
        );
    END;
    
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_price_each := (v_item->>'price_each')::NUMERIC;

    -- Validate item data (交易级校验：仅校验字段格式，不校验表存在性)
    IF v_quantity IS NULL OR v_quantity <= 0 THEN
      RETURN jsonb_build_object(
        'success', false,
        'code', 'INVALID_ITEM_DATA',
        'message', '商品数据格式错误: quantity 必须 > 0',
        'data', NULL
      );
    END IF;
    
    IF v_price_each IS NULL OR v_price_each <= 0 THEN
      RETURN jsonb_build_object(
        'success', false,
        'code', 'INVALID_ITEM_DATA',
        'message', '商品数据格式错误: price_each 必须 > 0',
        'data', NULL
      );
    END IF;

    -- Calculate total amount
    v_total_amount := v_total_amount + (v_price_each * v_quantity);
  END LOOP;

  -- Second pass: Lock all products (from both tables) in order (by ID) to prevent deadlocks
  -- Note: Only lock products that actually exist in the tables (using INNER JOIN)
  -- Products not in either table will be skipped (for builds, etc.)
  -- Lock products from products table (only if they exist)
  PERFORM p.id
  FROM products p
  INNER JOIN jsonb_array_elements(p_items) AS item 
    ON p.id = (item->>'product_id')::UUID
  ORDER BY p.id
  FOR UPDATE;
  
  -- Lock products from super_deal_products table (only if they exist)
  PERFORM sdp.id
  FROM super_deal_products sdp
  INNER JOIN jsonb_array_elements(p_items) AS item 
    ON sdp.id = (item->>'product_id')::UUID
  ORDER BY sdp.id
  FOR UPDATE;

  -- Third pass: Check stock availability for all products (完全支持 SKU 抽象)
  -- product 在 products 表，super_deal 在 super_deal_products 表
  -- 如果商品不在任一表中，跳过库存检查（可能是 build 或其他类型）
  -- 注意：product_id 已在第一步验证为有效 UUID
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;  -- 已在第一步验证，这里直接转换
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_price_each := (v_item->>'price_each')::NUMERIC;
    v_current_stock := NULL;

    -- Try to get stock from products table first (product SKU)
    SELECT stock INTO v_current_stock
    FROM products
    WHERE id = v_product_id;

    -- If not found in products, try super_deal_products table (super_deal SKU)
    IF v_current_stock IS NULL THEN
      SELECT stock INTO v_current_stock
      FROM super_deal_products
      WHERE id = v_product_id;
    END IF;

    -- Only check stock if product exists in either table
    -- If product doesn't exist in either table, skip stock check (may be other types like build)
    IF v_current_stock IS NOT NULL THEN
      -- Check stock availability
      IF v_current_stock < v_quantity THEN
        RETURN jsonb_build_object(
          'success', false,
          'code', 'OUT_OF_STOCK',
          'message', '商品库存不足',
          'data', jsonb_build_object(
            'product_id', v_item->>'product_id',
            'available_stock', v_current_stock,
            'requested_quantity', v_quantity
          )
        );
      END IF;
    END IF;
    -- If product not found in either table, continue (skip stock check for builds, etc.)
  END LOOP;

  -- Step 4: Create order record
  INSERT INTO orders (
    user_id,
    status,
    created_at,
    shipping_name,
    shipping_phone,
    shipping_address,
    total_amount
  ) VALUES (
    p_user_id,
    'pending',
    NOW(),
    p_shipping_name,
    p_shipping_phone,
    p_shipping_address,
    v_total_amount
  )
  RETURNING id INTO v_order_id;

  IF v_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ORDER_CREATION_FAILED',
      'message', '创建订单失败',
      'data', NULL
    );
  END IF;

  -- Step 5: Insert order items and deduct stock (完全支持 SKU 抽象)
  -- 注意：product_id 已在第一步验证为有效 UUID，这里直接使用
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;  -- 已在第一步验证，这里直接转换
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_price_each := (v_item->>'price_each')::NUMERIC;

    -- Insert order item (include display_snapshot if provided)
    INSERT INTO order_items (
      order_id,
      product_id,
      quantity,
      price_each,
      subtotal,
      display_snapshot
    ) VALUES (
      v_order_id,
      v_product_id,  -- 已确保是有效的 UUID
      v_quantity,
      v_price_each,
      v_price_each * v_quantity,
      CASE 
        WHEN v_item ? 'display_snapshot' THEN v_item->'display_snapshot'
        ELSE NULL
      END
    );

    -- Deduct stock from appropriate table (完全支持 SKU 抽象)
    -- Try products table first (product SKU)
    UPDATE products
    SET stock = stock - v_quantity
    WHERE id = v_product_id;
    
    GET DIAGNOSTICS v_rows_updated = ROW_COUNT;
    
    -- If no rows updated in products (ROW_COUNT = 0), try super_deal_products (super_deal SKU)
    IF v_rows_updated = 0 THEN
      UPDATE super_deal_products
      SET stock = stock - v_quantity
      WHERE id = v_product_id;
      
      -- If still no rows updated, it may be a build or other type (no stock to deduct)
      -- This is OK, continue without error (完全支持 SKU 抽象，不要求商品必须在表中)
    END IF;
  END LOOP;

  -- Step 6: Return success response
  RETURN jsonb_build_object(
    'success', true,
    'data', jsonb_build_object(
      'orderId', v_order_id,
      'status', 'pending'
    )
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Any exception will rollback the entire transaction
    -- Return error in JSONB format
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ORDER_CREATION_FAILED',
      'message', format('创建订单失败: %s', SQLERRM),
      'data', NULL
    );
END;
$$;

-- Add comment for documentation
COMMENT ON FUNCTION create_order_with_stock_check IS 'Atomically creates an order with stock check and deduction. Uses FOR UPDATE locks to prevent concurrent overselling. Returns JSONB with success/error information.';

