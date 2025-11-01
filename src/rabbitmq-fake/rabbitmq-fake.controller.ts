import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Controller, Get, Optional } from '@nestjs/common';

@Controller('rabbitmq-fake')
export class RabbitmqFakeController {
  constructor(@Optional() private amqpConnection?: AmqpConnection) {}

  @Get()
  async publishMessage() {
    if (!this.amqpConnection) {
      return { message: 'RabbitMQ disabled' };
    }

    await this.amqpConnection.publish('amq.direct', 'fake-key', {
      message: 'Hello World',
    });
  }
}

//repl;
