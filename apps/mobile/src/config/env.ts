import { Platform } from 'react-native';
import Constants from 'expo-constants';

const resolveBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // Automatyczne wykrycie IP komputera hostującego Metro (Expo Go na fizycznym telefonie)
  const hostUri = Constants.expoConfig?.hostUri;
  if (__DEV__ && hostUri) {
    const hostIp = hostUri.split(':')[0];
    if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
      return `http://${hostIp}:8000`;
    }
  }

  // Emulator systemu Android
  if (__DEV__ && Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }

  return 'http://127.0.0.1:8000';
};

export const ENV = {
  getApiBaseUrl: resolveBaseUrl,
  API_BASE_URL: resolveBaseUrl(),
  IS_DEV: __DEV__,
} as const;
