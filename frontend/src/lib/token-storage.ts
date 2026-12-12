/** The only place that knows where the JWT is kept. */
const TOKEN_KEY = "token";

type Listener = () => void;
const expiryListeners = new Set<Listener>();

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
  /** Discards a token the backend rejected and tells subscribers. */
  expire: (): void => {
    tokenStorage.clear();
    expiryListeners.forEach((listener) => listener());
  },
  /** Returns a function that removes the subscription. */
  onExpire: (listener: Listener): (() => void) => {
    expiryListeners.add(listener);
    return () => {
      expiryListeners.delete(listener);
    };
  },
};
