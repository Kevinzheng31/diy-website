-- Migration: 修复首页轮播数据
-- Created: 2024-01-01
-- Description: 如果 banners 表中没有任何启用的轮播，插入一条测试轮播数据

-- ==================================================
-- 修复首页轮播显示问题
-- ==================================================
-- 
-- 问题：首页轮播不显示，原因是数据库中没有任何启用的轮播（is_active = true）
-- 解决方案：如果表中没有启用的轮播，则插入一条测试轮播数据
--
-- 执行前检查：
-- 1. 检查是否有启用的轮播
-- 2. 如果没有，插入测试数据
-- 3. 如果有但被禁用，可以选择启用其中一条
-- ==================================================

-- 步骤1：检查当前启用的轮播数量
DO $$
DECLARE
  active_count INTEGER;
BEGIN
  -- 统计启用的轮播数量
  SELECT COUNT(*) INTO active_count
  FROM banners
  WHERE is_active = true
    AND (start_time IS NULL OR start_time <= NOW())
    AND (end_time IS NULL OR end_time >= NOW());

  -- 如果没有启用的轮播，插入测试数据
  IF active_count = 0 THEN
    -- 插入测试轮播数据
    INSERT INTO banners (
      title,
      subtitle,
      image_url,
      link_url,
      order_index,
      is_active,
      start_time,
      end_time
    ) VALUES (
      '测试首页轮播',
      '这是一个测试轮播，用于验证首页轮播功能是否正常',
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=1200&h=600&fit=crop',
      '/products',
      1,
      true,
      NULL,  -- 不设置开始时间，立即生效
      NULL   -- 不设置结束时间，永久有效
    )
    ON CONFLICT DO NOTHING;  -- 如果已存在相同数据，不插入

    RAISE NOTICE '已插入测试轮播数据';
  ELSE
    RAISE NOTICE '已存在 % 个启用的轮播，无需插入测试数据', active_count;
  END IF;
END $$;

-- 步骤2：验证修复结果
-- 查询所有启用的轮播（用于验证）
SELECT 
  id,
  title,
  is_active,
  start_time,
  end_time,
  order_index,
  CASE 
    WHEN is_active = false THEN '已禁用'
    WHEN start_time IS NOT NULL AND start_time > NOW() THEN '未开始'
    WHEN end_time IS NOT NULL AND end_time < NOW() THEN '已过期'
    ELSE '正常显示'
  END AS status
FROM banners
ORDER BY order_index ASC;

-- ==================================================
-- 手动修复选项（如果自动修复不满足需求）
-- ==================================================
--
-- 选项1：启用现有的被禁用的轮播
-- UPDATE banners 
-- SET is_active = true 
-- WHERE id = '轮播ID' AND is_active = false;
--
-- 选项2：更新轮播的时间范围（如果时间已过期）
-- UPDATE banners 
-- SET start_time = NULL, end_time = NULL 
-- WHERE id = '轮播ID';
--
-- 选项3：删除测试数据（如果不再需要）
-- DELETE FROM banners WHERE title = '测试首页轮播';
--
-- ==================================================

