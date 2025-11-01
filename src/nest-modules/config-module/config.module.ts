import { Module } from '@nestjs/common';
import {
  ConfigModuleOptions,
  ConfigModule as NestConfigModule,
} from '@nestjs/config';
import Joi from 'joi';
import { join } from 'path';

//@ts-expect-error - the type is correct
const joiJson = Joi.extend((joi) => {
  return {
    type: 'object',
    base: joi.object(),
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    coerce(value, _schema) {
      if (value[0] !== '{' && !/^\s*\{/.test(value)) {
        return;
      }

      try {
        return { value: JSON.parse(value) };
      } catch (err) {
        console.error(err);
      }
    },
  };
});

// ============================================================================
// DATABASE SCHEMA - With explicit type conversion
// ============================================================================
type DB_SCHEMA_TYPE = {
  DATABASE_URL: string;
  DB_VENDOR: 'mysql' | 'sqlite';
  DB_HOST: string;
  DB_PORT: number;
  DB_USERNAME: string;
  DB_PASSWORD: string;
  DB_DATABASE: string;
  DB_LOGGING: boolean;
  DB_AUTO_LOAD_MODELS: boolean;
};

export const CONFIG_DB_SCHEMA: Joi.StrictSchemaMap<DB_SCHEMA_TYPE> = {
  // ✅ CORRETO - DATABASE_URL é obrigatória
  DATABASE_URL: Joi.string()
    .required()
    .messages({
      'any.required': 'DATABASE_URL is required and must be configured in .env',
      'string.empty': 'DATABASE_URL cannot be empty',
    }),
  DB_VENDOR: Joi.string().required().valid('mysql', 'sqlite'),
  DB_HOST: Joi.string().required(),
  DB_DATABASE: Joi.string().when('DB_VENDOR', {
    is: 'mysql',
    then: Joi.required(),
  }),
  DB_USERNAME: Joi.string().when('DB_VENDOR', {
    is: 'mysql',
    then: Joi.required(),
  }),
  DB_PASSWORD: Joi.string().when('DB_VENDOR', {
    is: 'mysql',
    then: Joi.required(),
  }),
  DB_PORT: Joi.number().integer().when('DB_VENDOR', {
    is: 'mysql',
    then: Joi.required(),
  }),
  DB_LOGGING: Joi.boolean().required(),
  DB_AUTO_LOAD_MODELS: Joi.boolean().required(),
};

// ============================================================================
// EMAIL SCHEMA - With explicit type conversion
// ============================================================================
type CONFIG_EMAIL_SCHEMA_TYPE = {
  ENABLE_EMAIL_NOTIFICATIONS: boolean;
  EMAIL_HOST: string;
  EMAIL_PORT: number;
  EMAIL_SECURE: boolean;
  USER_EMAIL: string;
  EMAIL_PASSWORD: string;
  MAIL_FROM_NAME: string;
  EMAIL_RETRY_ATTEMPTS: number;
  EMAIL_RETRY_DELAY_MS: number;
  EMAIL_REJECT_UNAUTHORIZED: boolean;
};

export const CONFIG_EMAIL_SCHEMA: Joi.StrictSchemaMap<CONFIG_EMAIL_SCHEMA_TYPE> =
  {
    ENABLE_EMAIL_NOTIFICATIONS: Joi.boolean()
      .default(false)
      .custom((value) => {
        // ✅ CORRETO - Conversão explícita de boolean
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true';
        }
        return Boolean(value);
      }),
    EMAIL_HOST: Joi.string().when('ENABLE_EMAIL_NOTIFICATIONS', {
      is: true,
      then: Joi.string().required(),
      otherwise: Joi.string().allow('').default(''),
    }),
    EMAIL_PORT: Joi.number()
      .integer()
      .when('ENABLE_EMAIL_NOTIFICATIONS', {
        is: true,
        then: Joi.number().required(),
        otherwise: Joi.number().default(587),
      })
      .custom((value) => {
        // ✅ CORRETO - Conversão explícita de number
        const converted = Number(value);
        if (isNaN(converted)) {
          throw new Error('EMAIL_PORT must be a valid number');
        }
        return converted;
      }),
    EMAIL_SECURE: Joi.boolean()
      .default(false)
      .custom((value) => {
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true';
        }
        return Boolean(value);
      }),
    USER_EMAIL: Joi.string().email().when('ENABLE_EMAIL_NOTIFICATIONS', {
      is: true,
      then: Joi.string().email().required(),
      otherwise: Joi.string().email().allow('').default(''),
    }),
    EMAIL_PASSWORD: Joi.string().when('ENABLE_EMAIL_NOTIFICATIONS', {
      is: true,
      then: Joi.string().required(),
      otherwise: Joi.string().allow('').default(''),
    }),
    MAIL_FROM_NAME: Joi.string().default('Pingos'),
    EMAIL_RETRY_ATTEMPTS: Joi.number()
      .integer()
      .min(0)
      .default(2)
      .custom((value) => {
        const converted = Number(value);
        if (isNaN(converted)) {
          throw new Error('EMAIL_RETRY_ATTEMPTS must be a valid number');
        }
        return converted;
      }),
    EMAIL_RETRY_DELAY_MS: Joi.number()
      .integer()
      .min(0)
      .default(1500)
      .custom((value) => {
        const converted = Number(value);
        if (isNaN(converted)) {
          throw new Error('EMAIL_RETRY_DELAY_MS must be a valid number');
        }
        return converted;
      }),
    EMAIL_REJECT_UNAUTHORIZED: Joi.boolean()
      .default(true)
      .custom((value) => {
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true';
        }
        return Boolean(value);
      }),
  };

// ============================================================================
// JWT SCHEMA - Complete with explicit type conversion
// ============================================================================
type CONFIG_JWT_COMPLETE_SCHEMA_TYPE = {
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES_IN: string;
  JWT_PUBLIC_KEY?: string;
  JWT_PRIVATE_KEY?: string;
};

export const CONFIG_JWT_COMPLETE_SCHEMA: Joi.StrictSchemaMap<CONFIG_JWT_COMPLETE_SCHEMA_TYPE> =
  {
    // ✅ CORRETO - JWT_SECRET obrigatório
    JWT_SECRET: Joi.string()
      .required()
      .min(32)
      .messages({
        'any.required':
          'JWT_SECRET is required and must be configured in .env',
        'string.empty': 'JWT_SECRET cannot be empty',
        'string.min':
          'JWT_SECRET must be at least 32 characters for security',
      }),
    JWT_EXPIRES_IN: Joi.string().required().default('15m'),
    // ✅ CORRETO - JWT_REFRESH_SECRET obrigatório
    JWT_REFRESH_SECRET: Joi.string()
      .required()
      .min(32)
      .messages({
        'any.required':
          'JWT_REFRESH_SECRET is required and must be configured in .env',
        'string.empty': 'JWT_REFRESH_SECRET cannot be empty',
        'string.min':
          'JWT_REFRESH_SECRET must be at least 32 characters for security',
      }),
    JWT_REFRESH_EXPIRES_IN: Joi.string().required().default('7d'),
    JWT_PUBLIC_KEY: Joi.string().allow('').optional(),
    JWT_PRIVATE_KEY: Joi.string().allow('').optional(),
  };

// ============================================================================
// APPLICATION SCHEMA - With explicit type conversion
// ============================================================================
type CONFIG_APP_SCHEMA_TYPE = {
  PORT: number;
  NODE_ENV: 'development' | 'production' | 'test';
  APP_URL: string;
  FRONTEND_URL: string;
};

export const CONFIG_APP_SCHEMA: Joi.StrictSchemaMap<CONFIG_APP_SCHEMA_TYPE> = {
  // ✅ CORRETO - Conversão explícita de PORT
  PORT: Joi.number()
    .integer()
    .required()
    .default(3000)
    .custom((value) => {
      const converted = Number(value);
      if (isNaN(converted)) {
        throw new Error('PORT must be a valid number');
      }
      return converted;
    })
    .messages({
      'any.required': 'PORT is required and must be configured in .env',
    }),
  NODE_ENV: Joi.string()
    .required()
    .valid('development', 'production', 'test')
    .default('development')
    .messages({
      'any.required': 'NODE_ENV is required and must be configured in .env',
      'any.only':
        'NODE_ENV must be one of: development, production, test',
    }),
  APP_URL: Joi.string()
    .uri()
    .required()
    .messages({
      'any.required': 'APP_URL is required and must be configured in .env',
      'string.uri': 'APP_URL must be a valid URI',
    }),
  FRONTEND_URL: Joi.string()
    .uri()
    .required()
    .messages({
      'any.required':
        'FRONTEND_URL is required and must be configured in .env',
      'string.uri': 'FRONTEND_URL must be a valid URI',
    }),
};

// ============================================================================
// LOGGING SCHEMA - With explicit type conversion
// ============================================================================
type CONFIG_LOGGING_SCHEMA_TYPE = {
  LOG_LEVEL: 'error' | 'warn' | 'info' | 'debug';
  LOG_FORMAT: 'json' | 'simple';
};

export const CONFIG_LOGGING_SCHEMA: Joi.StrictSchemaMap<CONFIG_LOGGING_SCHEMA_TYPE> =
  {
    LOG_LEVEL: Joi.string()
      .required()
      .valid('error', 'warn', 'info', 'debug')
      .default('info')
      .messages({
        'any.required': 'LOG_LEVEL is required and must be configured in .env',
        'any.only': 'LOG_LEVEL must be one of: error, warn, info, debug',
      }),
    LOG_FORMAT: Joi.string()
      .required()
      .valid('json', 'simple')
      .default('json')
      .messages({
        'any.required': 'LOG_FORMAT is required and must be configured in .env',
        'any.only': 'LOG_FORMAT must be one of: json, simple',
      }),
  };

// ============================================================================
// SWAGGER SCHEMA - With explicit type conversion
// ============================================================================
type CONFIG_SWAGGER_SCHEMA_TYPE = {
  SWAGGER_ENABLED: boolean;
  SWAGGER_PATH: string;
};

export const CONFIG_SWAGGER_SCHEMA: Joi.StrictSchemaMap<CONFIG_SWAGGER_SCHEMA_TYPE> =
  {
    // ✅ CORRETO - Conversão explícita de boolean
    SWAGGER_ENABLED: Joi.boolean()
      .required()
      .default(true)
      .custom((value) => {
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true';
        }
        return Boolean(value);
      })
      .messages({
        'any.required':
          'SWAGGER_ENABLED is required and must be configured in .env',
      }),
    SWAGGER_PATH: Joi.string().required().default('api/docs'),
  };

export type CONFIG_SCHEMA_TYPE = DB_SCHEMA_TYPE &
  CONFIG_GOOGLE_SCHEMA_TYPE &
  CONFIG_RABBITMQ_SCHEMA_TYPE &
  CONFIG_JWT_SCHEMA_TYPE &
  CONFIG_JWT_COMPLETE_SCHEMA_TYPE &
  CONFIG_EMAIL_SCHEMA_TYPE &
  CONFIG_APP_SCHEMA_TYPE &
  CONFIG_LOGGING_SCHEMA_TYPE &
  CONFIG_SWAGGER_SCHEMA_TYPE;

type CONFIG_GOOGLE_SCHEMA_TYPE = {
  GOOGLE_CLOUD_CREDENTIALS: object;
  GOOGLE_CLOUD_STORAGE_BUCKET_NAME: string;
};

export const CONFIG_GOOGLE_SCHEMA: Joi.StrictSchemaMap<CONFIG_GOOGLE_SCHEMA_TYPE> =
  {
    GOOGLE_CLOUD_CREDENTIALS: joiJson.object().required(),
    GOOGLE_CLOUD_STORAGE_BUCKET_NAME: Joi.string().required(),
  };

type CONFIG_RABBITMQ_SCHEMA_TYPE = {
  RABBITMQ_URI: string;
  RABBITMQ_REGISTER_HANDLERS: boolean;
};

export const CONFIG_RABBITMQ_SCHEMA: Joi.StrictSchemaMap<CONFIG_RABBITMQ_SCHEMA_TYPE> =
  {
    RABBITMQ_URI: Joi.string().required(),
    RABBITMQ_REGISTER_HANDLERS: Joi.boolean().required(),
  };

type CONFIG_JWT_SCHEMA_TYPE = {
  JWT_PUBLIC_KEY: string;
  JWT_PRIVATE_KEY: string;
};

export const CONFIG_JWT_SCHEMA: Joi.StrictSchemaMap<CONFIG_JWT_SCHEMA_TYPE> = {
  JWT_PUBLIC_KEY: Joi.string().allow('').optional(),
  JWT_PRIVATE_KEY: Joi.string().allow('').optional(),
};
@Module({})
export class ConfigModule extends NestConfigModule {
  static forRoot(options: ConfigModuleOptions = {}) {
    const { envFilePath, ...otherOptions } = options;

    return super.forRoot({
      isGlobal: true,
      envFilePath: [
        ...(Array.isArray(envFilePath) ? envFilePath! : [envFilePath!]),
        join(process.cwd(), 'envs', `.env.${process.env.NODE_ENV!}`),
        join(process.cwd(), 'envs', `.env`),
      ],
      validationSchema: Joi.object({
        ...CONFIG_DB_SCHEMA,
        ...CONFIG_GOOGLE_SCHEMA,
        ...CONFIG_RABBITMQ_SCHEMA,
        ...CONFIG_JWT_SCHEMA,
        ...CONFIG_JWT_COMPLETE_SCHEMA,
        ...CONFIG_EMAIL_SCHEMA,
        ...CONFIG_APP_SCHEMA,
        ...CONFIG_LOGGING_SCHEMA,
        ...CONFIG_SWAGGER_SCHEMA,
      }),
      // Abort early = false para mostrar TODOS os erros de validação de uma vez
      validationOptions: {
        abortEarly: false,
        allowUnknown: true,
      },
      ...otherOptions,
    });
  }
}
