import { Platform } from 'react-native';

const LAN_IP = '192.168.88.243';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? `http://${LAN_IP}:4000` : `http://${LAN_IP}:4000`);
