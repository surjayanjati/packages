import amqp, { Channel, ChannelModel } from "amqplib";

export class RabbitMQConfig {
    private connection: ChannelModel | null = null;
    private channel: Channel | null = null;

    constructor(private readonly rabbitmqUrl: string) {
        if (!rabbitmqUrl) {
            throw new Error("rabbitmqUrl is required");
        }
    }

    async connect(): Promise<Channel> {
        if (!this.channel) {
            this.connection = await amqp.connect(this.rabbitmqUrl);
            this.channel = await this.connection.createChannel();
        }
        return this.channel;
    }

    async setupExchangeAndQueue(
        exchange: string,
        queueName: string,
        bindingKey: string,
        exchangeType: string = "topic",
    ): Promise<void> {
        const ch = await this.connect();
        await ch.assertExchange(exchange, exchangeType, { durable: true });
        await ch.assertQueue(queueName, { durable: true });
        await ch.bindQueue(queueName, exchange, bindingKey);
    }

    async publish(
        exchange: string,
        routingKey: string,
        payload: Record<string, unknown>,
        exchangeType: string = "topic",
    ): Promise<void> {
        const ch = await this.connect();
        await ch.assertExchange(exchange, exchangeType, { durable: true });
        ch.publish(
            exchange,
            routingKey,
            Buffer.from(JSON.stringify(payload)),
            { persistent: true, contentType: "application/json" },
        );
    }

    async consume(
        queueName: string,
        handler: (payload: Record<string, unknown>) => Promise<void>,
        prefetch?: number,
    ): Promise<void> {
        const ch = await this.connect();
        if (prefetch && prefetch > 0) {
            await ch.prefetch(prefetch);
        }
        await ch.assertQueue(queueName, { durable: true });
        await ch.consume(queueName, async (msg) => {
            if (!msg) return;
            try {
                const data = JSON.parse(msg.content.toString("utf-8"));
                await handler(data);
                ch.ack(msg);
            } catch (err) {
                ch.nack(msg, false, false);
            }
        });
    }

    async close(): Promise<void> {
        if (this.channel) await this.channel.close();
        if (this.connection) await this.connection.close();
        this.channel = null;
        this.connection = null;
    }
}
