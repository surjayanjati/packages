export interface QueueBinding {
    type: string;
    exchange: string;
    exchangeType: "topic" | "direct" | "fanout";
    queueName: string;
    routingKey: string;
    bindingKey: string;
}

export class QueueMap {
    private readonly bindings: QueueBinding[];

    constructor(extra: QueueBinding[] = []) {
        this.bindings = [
            {
                type: "chat",
                exchange: "flexmantra.events",
                exchangeType: "topic",
                queueName: "chat_queue",
                routingKey: "chat.created",
                bindingKey: "chat.#",
            },
            {
                type: "meal",
                exchange: "flexmantra.events",
                exchangeType: "topic",
                queueName: "meal_queue",
                routingKey: "meal.detect",
                bindingKey: "meal.#",
            },
            {
                type: "notification",
                exchange: "flexmantra.events",
                exchangeType: "topic",
                queueName: "notification_queue",
                routingKey: "notification.created",
                bindingKey: "notification.#",
            },
            ...extra,
        ];
    }

    getConfig(eventType: string): QueueBinding {
        const found = this.bindings.find((b) => b.type === eventType);
        if (!found) {
            throw new Error(`Unknown queue type: ${eventType}`);
        }
        return found;
    }

    getAll(): QueueBinding[] {
        return [...this.bindings];
    }
}
