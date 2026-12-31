import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS_TOKEN_KEY = 'nudge.accessToken';
const REFRESH_TOKEN_KEY = 'nudge.refreshToken';

// expo-secure-store has no web implementation — fall back to AsyncStorage there
// (web builds are for preview/dev only; the shipped app is Android).
const store = Platform.OS === 'web'
  ? { getItem: AsyncStorage.getItem, setItem: AsyncStorage.setItem, deleteItem: AsyncStorage.removeItem }
  : { getItem: SecureStore.getItemAsync, setItem: SecureStore.setItemAsync, deleteItem: SecureStore.deleteItemAsync };

export const tokenStorage = {
  async getAccessToken() {
    return store.getItem(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken() {
    return store.getItem(REFRESH_TOKEN_KEY);
  },
  async setTokens(accessToken: string, refreshToken: string) {
    await Promise.all([store.setItem(ACCESS_TOKEN_KEY, accessToken), store.setItem(REFRESH_TOKEN_KEY, refreshToken)]);
  },
  async clear() {
    await Promise.all([store.deleteItem(ACCESS_TOKEN_KEY), store.deleteItem(REFRESH_TOKEN_KEY)]);
  },
};
