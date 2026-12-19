export interface EventEnvelope<T = Record<string, unknown>> {
    eventType: string;
    timestamp: string;
    data: T;
}

export interface ChatCreatedPayload {
    conversationId: string;
    userId: string;
    userPrompt: string;
    aiAnswer: string;
    conversationName?: string;
    userTimestamp?: string;
    aiData?: unknown;
}

export interface MealDetectedPayload {
    mealId: string;
    userId: string;
    status: "succeeded" | "failed";
    ingredients?: unknown[];
    totalCalories?: number;
    totalProtein?: number;
    totalCarbs?: number;
    totalFat?: number;
}

export class QueuePayloadUtils {
    static build<T = Record<string, unknown>>(
        eventType: string,
        data: T,
    ): EventEnvelope<T> {
        return {
            eventType,
            timestamp: new Date().toISOString(),
            data,
        };
    }

    static extract<T = Record<string, unknown>>(
        raw: string | Buffer | Record<string, unknown>,
    ): EventEnvelope<T> {
        const parsed =
            typeof raw === "string"
                ? JSON.parse(raw)
                : Buffer.isBuffer(raw)
                  ? JSON.parse(raw.toString("utf-8"))
                  : raw;

        return {
            eventType: String(parsed.eventType || "unknown"),
            timestamp: String(parsed.timestamp || new Date().toISOString()),
            data: (parsed.data ?? parsed) as T,
        };
    }
}
