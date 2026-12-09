import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const abort = vi.fn();
  const controller = { abort };

  return {
    abort,
    streamChat: vi.fn(() => controller),
  };
});

vi.mock("react", () => ({
  useCallback: (callback: unknown) => callback,
  useEffect: (effect: () => void) => effect(),
  useRef: <T,>(current: T) => ({ current }),
  useState: <T,>(initial: T) => [initial, vi.fn()],
}));

vi.mock("@/lib/api", () => ({
  api: {
    streamChat: mocks.streamChat,
  },
}));

import { useChat } from "../useChat";

describe("useChat cancellation", () => {
  beforeEach(() => {
    mocks.abort.mockClear();
    mocks.streamChat.mockClear();
  });

  it("aborts the controller returned for the actual chat request", () => {
    const chat = useChat();

    chat.send("What is the liability cap?", ["b6a7b4e0-654a-4c19-9c84-7edb95d9416f"]);
    chat.stop();

    expect(mocks.streamChat).toHaveBeenCalledOnce();
    expect(mocks.abort).toHaveBeenCalledOnce();
  });
});
