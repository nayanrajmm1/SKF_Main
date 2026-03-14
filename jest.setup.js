/* eslint-env jest */

jest.mock('@react-native-async-storage/async-storage', () => {
  const storage = new Map();
  return {
    __esModule: true,
    default: {
      setItem: jest.fn(async (key, value) => {
        storage.set(key, value);
      }),
      getItem: jest.fn(async key => (storage.has(key) ? storage.get(key) : null)),
      removeItem: jest.fn(async key => {
        storage.delete(key);
      }),
      clear: jest.fn(async () => {
        storage.clear();
      }),
      getAllKeys: jest.fn(async () => Array.from(storage.keys())),
    },
  };
});

jest.mock('react-native-geolocation-service', () => ({
  getCurrentPosition: jest.fn(),
}));

jest.mock('@react-native-firebase/auth', () => {
  const user = {uid: 'test-admin-uid'};
  return {
    __esModule: true,
    default: () => ({
      currentUser: user,
    }),
    getAuth: () => ({}),
    onAuthStateChanged: (_auth, cb) => {
      cb(null);
      return () => {};
    },
    signInWithEmailAndPassword: async () => ({user}),
    signOut: async () => {},
  };
});

jest.mock('@react-native-firebase/auth/lib/modular', () => {
  const user = {uid: 'test-admin-uid'};
  return {
    __esModule: true,
    getAuth: () => ({}),
    onAuthStateChanged: (_auth, cb) => {
      cb(null);
      return () => {};
    },
    signInWithEmailAndPassword: async () => ({user}),
    signOut: async () => {},
  };
});

jest.mock('@react-native-firebase/firestore', () => {
  const chain = {
    doc: () => chain,
    set: async () => {},
    get: async () => ({exists: true, data: () => ({active: true, role: 'admin'})}),
    where: () => chain,
    orderBy: () => chain,
    collection: () => chain,
  };

  return {
    __esModule: true,
    default: () => chain,
  };
});

jest.mock('@react-native-firebase/firestore/lib/modular', () => {
  const chain = {
    doc: () => chain,
    collection: () => chain,
    where: () => chain,
    orderBy: () => chain,
    get: async () => ({exists: true, data: () => ({active: true, role: 'admin'})}),
    set: async () => {},
  };

  return {
    __esModule: true,
    getFirestore: () => chain,
    collection: () => chain,
    doc: () => chain,
    getDoc: async () => ({exists: true, data: () => ({active: true, role: 'admin'})}),
    setDoc: async () => {},
    query: (...args) => args[0],
    where: () => chain,
    orderBy: () => chain,
    getDocs: async () => ({docs: []}),
  };
});

jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  AuthorizationStatus: {
    AUTHORIZED: 1,
    PROVISIONAL: 2,
  },
  getMessaging: () => ({}),
  getToken: async () => 'test-token',
  onMessage: () => () => {},
  onTokenRefresh: () => () => {},
  requestPermission: async () => 1,
  setBackgroundMessageHandler: () => {},
}));

jest.mock('@react-native-firebase/crashlytics', () => ({
  __esModule: true,
  default: () => ({
    log: () => {},
    recordError: () => {},
  }),
}));

jest.mock('@react-native-firebase/crashlytics/lib/modular', () => ({
  __esModule: true,
  getCrashlytics: () => ({}),
  log: () => {},
  recordError: () => {},
}), {virtual: true});

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  AndroidImportance: {HIGH: 4},
  default: {
    createChannel: async () => {},
    displayNotification: async () => {},
  },
}));
