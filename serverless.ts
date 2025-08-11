import type { AWS } from '@serverless/typescript';

const serverlessConfiguration: AWS = {
  service: 'serverless-demo',
  frameworkVersion: '3',
  plugins: ['serverless-offline', 'serverless-dotenv-plugin'],
  useDotenv: true,
  package: {
    individually: true,
    excludeDevDependencies: true,
  },
  custom: {
    'serverless-offline': {
      lambdaPort: 3002
    },
  },
  provider: {
    name: 'aws',
    runtime: 'nodejs18.x',
    region: '${env:AWS_REGION, "us-east-1"}' as any,
    timeout: 30,
    environment: {
      NODE_ENV: '${env:NODE_ENV, "development"}',
      OPENAI_API_KEY: '${env:OPENAI_API_KEY}',
      FI_API_KEY: '${env:FI_API_KEY}',
      FI_SECRET_KEY: '${env:FI_SECRET_KEY}',
    },
  },
  functions: {
    aiProcessor: {
      handler: 'dist/src/handler.handler',
      memorySize: 512,
      events: [
        {
          http: {
            method: 'post',
            path: '/process',
            cors: true,
          }
        }
      ]
    },
  },
};

module.exports = serverlessConfiguration;