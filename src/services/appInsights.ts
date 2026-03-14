import {NativeModules} from 'react-native';
import {getCrashlytics, log, recordError} from '@react-native-firebase/crashlytics/lib/modular';

function hasCrashlyticsNativeModule() {
  return Boolean(NativeModules.RNFBCrashlyticsModule);
}

export function logAppEvent(message: string) {
  if (!hasCrashlyticsNativeModule()) return;
  try {
    log(getCrashlytics(), message);
  } catch {}
}

export function logAppError(error: unknown, context?: string) {
  if (!hasCrashlyticsNativeModule()) return;
  try {
    const err =
      error instanceof Error
        ? error
        : new Error(context ? `${context}: ${String(error)}` : String(error));
    const crashlytics = getCrashlytics();
    recordError(crashlytics, err);
    if (context) {
      log(crashlytics, context);
    }
  } catch {}
}
