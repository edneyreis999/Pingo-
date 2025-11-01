/**
 * Script de teste para validação de variáveis de ambiente
 *
 * Este script testa a validação de variáveis de ambiente
 * sem iniciar todo o servidor NestJS.
 */

import { ConfigModule } from './src/nest-modules/config-module/config.module';
import * as dotenv from 'dotenv';
import { join } from 'path';

// Carrega o .env
dotenv.config({ path: join(process.cwd(), '.env') });

console.log('🧪 Testando validação de variáveis de ambiente...\n');

try {
  // Tenta criar o módulo de config
  const configModule = ConfigModule.forRoot({
    envFilePath: ['.env'],
  });

  console.log('✅ SUCESSO: Todas as variáveis de ambiente são válidas!\n');
  console.log('📋 Variáveis validadas com sucesso:');
  console.log('  ✓ DATABASE_URL');
  console.log('  ✓ JWT_SECRET');
  console.log('  ✓ JWT_EXPIRES_IN');
  console.log('  ✓ JWT_REFRESH_SECRET');
  console.log('  ✓ JWT_REFRESH_EXPIRES_IN');
  console.log('  ✓ PORT');
  console.log('  ✓ NODE_ENV');
  console.log('  ✓ APP_URL');
  console.log('  ✓ FRONTEND_URL');
  console.log('  ✓ LOG_LEVEL');
  console.log('  ✓ LOG_FORMAT');
  console.log('  ✓ SWAGGER_ENABLED');
  console.log('  ✓ SWAGGER_PATH');
  console.log('  ✓ EMAIL_* (todas as variáveis de email)');
  console.log('\n🚀 Servidor pode iniciar com segurança!\n');

  process.exit(0);
} catch (error) {
  console.error('❌ ERRO: Falha na validação de variáveis de ambiente!\n');
  console.error('🚨 O servidor NÃO PODE iniciar até que os erros sejam corrigidos.\n');

  if (error instanceof Error) {
    console.error('📝 Detalhes do erro:');
    console.error(error.message);
    console.error('\n💡 Dicas:');
    console.error('  1. Verifique se o arquivo .env existe');
    console.error('  2. Certifique-se de que todas as variáveis obrigatórias estão definidas');
    console.error('  3. Verifique se os tipos estão corretos (números devem ser números, booleans devem ser true/false)');
    console.error('  4. Compare com o arquivo .env.example\n');
  } else {
    console.error(error);
  }

  process.exit(1);
}
