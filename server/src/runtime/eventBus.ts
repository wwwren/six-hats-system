type EventHandler<T> = (event: T) => void;

export interface AgentEventBus<T> {
  publish(event: T): void;
  subscribe(handler: EventHandler<T>): () => void;
}

export function createEventBus<T>(): AgentEventBus<T> {
  const handlers = new Set<EventHandler<T>>();

  return {
    publish(event) {
      handlers.forEach((handler) => handler(event));
    },
    subscribe(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    }
  };
}
