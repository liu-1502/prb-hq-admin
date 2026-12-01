/**
 * Stand-in for the network. The original console resolves demo screens through
 * a helper like this one so the loading / error / empty states stay reachable;
 * set `MOCK_STATE` to exercise them.
 */
type MockState = "loading" | "error" | "empty" | null;

const MOCK_STATE: MockState = null;

export function resolve<T>(data: T, empty: T): Promise<T> {
  switch (MOCK_STATE as MockState) {
    case "loading":
      return new Promise<T>(() => {});
    case "error":
      return Promise.reject(new Error("mock error"));
    case "empty":
      return Promise.resolve(empty);
    default:
      return Promise.resolve(data);
  }
}
