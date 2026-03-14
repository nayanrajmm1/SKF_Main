declare module '@react-native-firebase/crashlytics/lib/modular' {
  export function getCrashlytics(): unknown;
  export function log(crashlytics: unknown, message: string): void;
  export function recordError(crashlytics: unknown, error: Error, jsErrorName?: string): void;
}
