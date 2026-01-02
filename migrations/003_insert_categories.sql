-- Migration: Insert 13 basic categories into categories table
-- Created: 2024
-- Description: Inserts 13 basic categories for product classification

-- Insert 13 basic categories
INSERT INTO categories (id, created_at, name) VALUES
  (gen_random_uuid(), now(), '主板'),
  (gen_random_uuid(), now(), 'CPU'),
  (gen_random_uuid(), now(), '显卡'),
  (gen_random_uuid(), now(), '内存条'),
  (gen_random_uuid(), now(), '储存'),
  (gen_random_uuid(), now(), '散热器'),
  (gen_random_uuid(), now(), '电源'),
  (gen_random_uuid(), now(), '机箱'),
  (gen_random_uuid(), now(), '机箱风扇'),
  (gen_random_uuid(), now(), '入门级整机配置'),
  (gen_random_uuid(), now(), '主流级整机配置'),
  (gen_random_uuid(), now(), '高端级整机配置'),
  (gen_random_uuid(), now(), '旗舰级整机配置');

