import AsyncStorage from '@react-native-async-storage/async-storage';
import { createGuardedJsonStore } from './guardedJson.ts';

/** Shared guarded access to on-device JSON records (focus history, session log). */
export const localJson = createGuardedJsonStore(AsyncStorage);
