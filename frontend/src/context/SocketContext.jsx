/**
 * Socket Context
 * Real-time Socket.io connection management
 */
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated, user } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [liveStats, setLiveStats] = useState(null);
  const [vehicleLocations, setVehicleLocations] = useState({});

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    // Connect to Socket.io
    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('Socket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('vehicle_location_update', (data) => {
      setVehicleLocations((prev) => ({
        ...prev,
        [data.vehicleId]: { ...data, timestamp: new Date() },
      }));
    });

    socket.on('live_stats', (stats) => {
      setLiveStats(stats);
    });

    socket.on('complaint_status_update', (data) => {
      toast.success(`Complaint ${data.ticketId}: ${data.status}`, { duration: 5000 });
    });

    socket.on('bin_overflow_alert', (data) => {
      if (user?.role === 'admin' || user?.role === 'driver') {
        toast.error(`⚠️ Bin Overflow Alert: ${data.location || 'Near you'}`, { duration: 8000 });
      }
    });

    socket.on('emergency_alert', (data) => {
      toast.error(`🚨 Emergency Alert: ${data.title || 'Emergency reported'}`, {
        duration: 10000,
        icon: '🚨',
      });
    });

    socket.on('route_started', (data) => {
      if (user?.role === 'admin') {
        toast.success(`Route started by driver`, { icon: '🚛' });
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]);

  const emitEvent = (event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    }
  };

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      isConnected,
      emitEvent,
      liveStats,
      vehicleLocations,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
