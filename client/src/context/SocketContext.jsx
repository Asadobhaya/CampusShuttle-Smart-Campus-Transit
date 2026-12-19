import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getStoredAuthToken } from '../services/api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // connected | connecting | reconnecting | disconnected | offline
  const [lastEventAt, setLastEventAt] = useState(null);

  useEffect(() => {
    const handleOnline = () => {
      if (socketRef.current?.connected) {
        setConnectionStatus('connected');
      }
    };
    const handleOffline = () => setConnectionStatus('offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setConnectionStatus('disconnected');
      return undefined;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/';
    setConnectionStatus('connecting');

    const token = getStoredAuthToken();
    const client = io(socketUrl, {
      withCredentials: true,
      ...(token ? { auth: { token } } : {}),
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 10000,
    });

    socketRef.current = client;
    setSocket(client);

    client.on('connect', () => {
      setConnectionStatus('connected');
      setLastEventAt(new Date());
    });

    client.on('disconnect', () => {
      setConnectionStatus(navigator.onLine ? 'reconnecting' : 'offline');
    });

    client.on('connect_error', () => {
      setConnectionStatus(navigator.onLine ? 'reconnecting' : 'offline');
    });

    client.io.on('reconnect_attempt', () => {
      setConnectionStatus('reconnecting');
    });

    client.onAny(() => {
      setLastEventAt(new Date());
    });

    return () => {
      client.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnectionStatus('disconnected');
    };
  }, [isAuthenticated, user?._id]);

  const subscribeRoute = useCallback((routeId) => {
    if (socketRef.current && routeId) {
      socketRef.current.emit('route:subscribe', { routeId });
    }
  }, []);

  const unsubscribeRoute = useCallback((routeId) => {
    if (socketRef.current && routeId) {
      socketRef.current.emit('route:unsubscribe', { routeId });
    }
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connectionStatus,
        lastEventAt,
        subscribeRoute,
        unsubscribeRoute,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return ctx;
}
