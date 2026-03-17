import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const getTypeOrmConfig = (): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  ssl:
    process.env.DB_SSL !== 'false'
      ? { rejectUnauthorized: false }
      : false,
  synchronize: process.env.NODE_ENV !== 'production',
  autoLoadEntities: true,
  logging: true,
});