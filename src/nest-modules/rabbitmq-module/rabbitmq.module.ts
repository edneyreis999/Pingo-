import { AmqpConnection, RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { DynamicModule } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RabbitMQMessageBroker } from '../../core/shared/infra/message-broker/rabbitmq-message-broker';
import { InMemoryMessaging } from '../../core/shared/infra/message-broker/in-memory-message-broker';

if (!process.env.RABBITMQ_URI) {
  process.env.RABBITMQ_URI = 'disabled';
}
import { RabbitmqConsumeErrorFilter } from './rabbitmq-consume-error/rabbitmq-consume-error.filter';

// @Module({
//   imports: [
//     RabbitMQModule.forRootAsync(RabbitMQModule, {
//       useFactory: (configService: ConfigService) => ({
//         uri: configService.get('RABBITMQ_URI') as string,
//       }),
//       inject: [ConfigService],
//     }),
//   ],
//   providers: [
//     {
//       provide: 'IMessageBroker',
//       useFactory: (amqpConnection: AmqpConnection) => {
//         return new RabbitMQMessageBroker(amqpConnection);
//       },
//       inject: [AmqpConnection],
//     },
//   ],
//   exports: ['IMessageBroker'],
// })

type RabbitMQModuleOptions = {
  enableConsumers?: boolean;
};
export class RabbitmqModule {
  static forRoot(options: RabbitMQModuleOptions = {}): DynamicModule {
    if (process.env.RABBITMQ_URI === 'disabled') {
      return {
        module: RabbitmqModule,
        providers: [
          {
            provide: 'IMessageBroker',
            useClass: InMemoryMessaging,
          },
          RabbitmqConsumeErrorFilter,
        ],
        exports: ['IMessageBroker', RabbitmqConsumeErrorFilter],
      };
    }

    return {
      module: RabbitmqModule,
      imports: [
        RabbitMQModule.forRootAsync(RabbitMQModule, {
          useFactory: (configService: ConfigService) => ({
            uri: configService.get('RABBITMQ_URI') as string,
            registerHandlers:
              options.enableConsumers ||
              configService.get('RABBITMQ_REGISTER_HANDLERS'),
            exchanges: [
              {
                name: 'dlx.exchange',
                type: 'topic',
              },
              {
                name: 'direct.delayed',
                type: 'x-delayed-message',
                options: {
                  arguments: {
                    'x-delayed-type': 'direct',
                  },
                },
              },
            ],
            queues: [
              {
                name: 'dlx.queue',
                exchange: 'dlx.exchange',
                routingKey: '#', //aceito qualquer routing key
                createQueueIfNotExists: false,
              },
            ],
          }),
          inject: [ConfigService],
        }),
      ],
      providers: [RabbitmqConsumeErrorFilter],
      global: true,
      exports: [RabbitMQModule],
    };
  }

  static forFeature(): DynamicModule {
    if (process.env.RABBITMQ_URI === 'disabled') {
      return {
        module: RabbitmqModule,
        providers: [
          {
            provide: 'IMessageBroker',
            useClass: InMemoryMessaging,
          },
        ],
        exports: ['IMessageBroker'],
      };
    }

    return {
      module: RabbitmqModule,
      providers: [
        {
          provide: 'IMessageBroker',
          useFactory: (amqpConnection: AmqpConnection) => {
            return new RabbitMQMessageBroker(amqpConnection);
          },
          inject: [AmqpConnection],
        },
      ],
      exports: ['IMessageBroker'],
    };
  }
}
