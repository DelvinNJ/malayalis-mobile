import { API_BASE_URL, apiClient, REVERB_CONFIG } from '../api/client';
import { OrderStatus, RealtimeConfig } from '../types/models';

export interface OrderStatusBroadcastEvent {
  order: {
    id: number;
    order_number: string;
    store_id: number;
    status: OrderStatus;
    delivery_status?: string | null;
    delivery_type: 'delivery' | 'pickup';
    updated_at?: string;
  };
}

interface SubscribeOptions {
  userId: number;
  realtimeConfig?: RealtimeConfig | null;
  onOrderStatusUpdated: (payload: OrderStatusBroadcastEvent) => void;
  onConnectionChange?: (connected: boolean) => void;
}

/**
 * Lightweight Pusher/Laravel Reverb WebSocket subscriber using RN's native WebSocket
 * and Sanctum-authenticated POST /api/broadcasting/auth.
 */
export function subscribeToUserOrders({
  userId,
  realtimeConfig,
  onOrderStatusUpdated,
  onConnectionChange,
}: SubscribeOptions): () => void {
  const appKey = realtimeConfig?.key;
  if (!appKey) {
    onConnectionChange?.(false);
    return () => {};
  }

  const host =
    realtimeConfig?.host &&
    realtimeConfig.host !== 'localhost' &&
    realtimeConfig.host !== '127.0.0.1'
      ? realtimeConfig.host
      : REVERB_CONFIG.host;
  const port = realtimeConfig?.port || REVERB_CONFIG.port;
  const wsScheme =
    (realtimeConfig?.scheme || REVERB_CONFIG.scheme) === 'https' ? 'wss' : 'ws';
  const isDefaultPort =
    (wsScheme === 'wss' && port === 443) || (wsScheme === 'ws' && port === 80);
  const hostWithPort = isDefaultPort ? host : `${host}:${port}`;
  const channelName = `private-user.${userId}`;
  const wsUrl = `${wsScheme}://${hostWithPort}/app/${encodeURIComponent(
    appKey
  )}?protocol=7&client=js&version=8.4.0&flash=false`;

  const broadcastingAuthUrl = API_BASE_URL.replace(/\/v1\/?$/, '/broadcasting/auth');
  const originMatch = API_BASE_URL.match(/^(https?:\/\/[^/]+)/i);
  const originHeader = originMatch
    ? originMatch[1]
    : `${wsScheme === 'wss' ? 'https' : 'http'}://${host}`;

  let ws: WebSocket | null = null;
  let closedManually = false;

  try {
    // React Native's native WebSocket supports passing custom headers (3rd arg)
    // so Laravel Reverb's strict `allowed_origins` check succeeds on mobile.
    ws = new (WebSocket as unknown as new (
      url: string,
      protocols?: string | string[] | null,
      options?: { headers?: Record<string, string> }
    ) => WebSocket)(wsUrl, null, {
      headers: {
        Origin: originHeader,
      },
    });
  } catch {
    onConnectionChange?.(false);
    return () => {};
  }

  ws.onmessage = async (event) => {
    try {
      const msg = JSON.parse(String(event.data));
      const eventName: string = msg.event ?? '';

      if (eventName === 'pusher:ping') {
        ws?.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
        return;
      }

      if (eventName === 'pusher:connection_established') {
        const parsedData =
          typeof msg.data === 'string' ? JSON.parse(msg.data) : msg.data;
        const socketId: string | undefined = parsedData?.socket_id;
        if (!socketId || closedManually) return;

        try {
          const authRes = await apiClient.post<{ auth: string }>(
            broadcastingAuthUrl,
            {
              socket_id: socketId,
              channel_name: channelName,
            }
          );

          if (!closedManually && authRes.data?.auth) {
            ws?.send(
              JSON.stringify({
                event: 'pusher:subscribe',
                data: {
                  channel: channelName,
                  auth: authRes.data.auth,
                },
              })
            );
          }
        } catch {
          onConnectionChange?.(false);
        }
        return;
      }

      if (eventName === 'pusher_internal:subscription_succeeded') {
        onConnectionChange?.(true);
        return;
      }

      if (
        eventName === 'order.status.updated' ||
        eventName === '.order.status.updated'
      ) {
        const payload: OrderStatusBroadcastEvent =
          typeof msg.data === 'string' ? JSON.parse(msg.data) : msg.data;
        if (payload?.order?.id) {
          onOrderStatusUpdated(payload);
        }
      }
    } catch {
      // Ignore malformed frames
    }
  };

  ws.onerror = () => {
    onConnectionChange?.(false);
  };

  ws.onclose = () => {
    onConnectionChange?.(false);
  };

  return () => {
    closedManually = true;
    try {
      ws?.close();
    } catch {
      // Ignore close error
    }
  };
}
