/**
 * Specs 校验器
 * 根据 product_types.specs_schema 验证商品的 specs 字段
 */

// Specs Schema 类型定义
export interface SpecsSchemaProperty {
  type: 'string' | 'number' | 'boolean';
  enum?: (string | number)[];
  enumLabels?: Record<string, string>;
  min?: number;
  max?: number;
  label?: string;
  optional?: boolean;
}

export interface SpecsSchema {
  required?: string[];
  properties?: Record<string, SpecsSchemaProperty>;
}

// 校验结果
export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

// 有效的 domain 值
export const VALID_DOMAINS = ['parts', 'builds', 'peripherals'] as const;
export type ProductDomain = typeof VALID_DOMAINS[number];

// 有效的 status 值
export const VALID_STATUSES = ['draft', 'active', 'archived'] as const;
export type ProductStatus = typeof VALID_STATUSES[number];

/**
 * 验证 specs 是否符合 schema
 * @param specs 商品的 specs 对象
 * @param schema specs_schema 定义
 * @returns 校验结果
 */
export function validateSpecs(
  specs: Record<string, unknown> | null | undefined,
  schema: SpecsSchema
): ValidationResult {
  const errors: Record<string, string> = {};
  const specsObj = specs || {};

  // 检查 required 字段
  if (schema.required && Array.isArray(schema.required)) {
    for (const field of schema.required) {
      if (specsObj[field] === undefined || specsObj[field] === null || specsObj[field] === '') {
        const label = schema.properties?.[field]?.label || field;
        errors[`specs.${field}`] = `${label} 是必填项`;
      }
    }
  }

  // 检查每个字段的类型和约束
  if (schema.properties) {
    for (const [field, value] of Object.entries(specsObj)) {
      const propSchema = schema.properties[field];
      
      // 不允许未声明的字段（严格模式）
      if (!propSchema) {
        errors[`specs.${field}`] = `未知字段 "${field}" 不在 schema 中`;
        continue;
      }

      // 类型检查
      if (value !== undefined && value !== null) {
        const valueType = typeof value;
        
        switch (propSchema.type) {
          case 'string':
            if (valueType !== 'string') {
              errors[`specs.${field}`] = `${propSchema.label || field} 必须是字符串`;
            } else if (propSchema.enum && !propSchema.enum.includes(value as string)) {
              const validValues = propSchema.enumLabels 
                ? Object.values(propSchema.enumLabels).join('/')
                : propSchema.enum.join('/');
              errors[`specs.${field}`] = `${propSchema.label || field} 必须是以下值之一: ${validValues}`;
            }
            break;
            
          case 'number':
            const numValue = typeof value === 'string' ? parseFloat(value) : value;
            if (typeof numValue !== 'number' || isNaN(numValue)) {
              errors[`specs.${field}`] = `${propSchema.label || field} 必须是数字`;
            } else {
              // enum 检查（数字也可以有 enum）
              if (propSchema.enum && !propSchema.enum.includes(numValue)) {
                errors[`specs.${field}`] = `${propSchema.label || field} 必须是以下值之一: ${propSchema.enum.join('/')}`;
              }
              // 范围检查
              if (propSchema.min !== undefined && numValue < propSchema.min) {
                errors[`specs.${field}`] = `${propSchema.label || field} 不能小于 ${propSchema.min}`;
              }
              if (propSchema.max !== undefined && numValue > propSchema.max) {
                errors[`specs.${field}`] = `${propSchema.label || field} 不能大于 ${propSchema.max}`;
              }
            }
            break;
            
          case 'boolean':
            if (valueType !== 'boolean') {
              errors[`specs.${field}`] = `${propSchema.label || field} 必须是布尔值`;
            }
            break;
        }
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 验证 domain 是否有效
 */
export function isValidDomain(domain: string): domain is ProductDomain {
  return VALID_DOMAINS.includes(domain as ProductDomain);
}

/**
 * 验证 status 是否有效
 */
export function isValidStatus(status: string): status is ProductStatus {
  return VALID_STATUSES.includes(status as ProductStatus);
}

/**
 * 统一的 API 响应格式
 */
export interface ApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

/**
 * 创建成功响应
 */
export function successResponse<T>(data: T): ApiResponse<T> {
  return { ok: true, data };
}

/**
 * 创建错误响应
 */
export function errorResponse(
  code: string,
  message: string,
  fields?: Record<string, string>
): ApiResponse {
  return {
    ok: false,
    error: { code, message, fields }
  };
}
