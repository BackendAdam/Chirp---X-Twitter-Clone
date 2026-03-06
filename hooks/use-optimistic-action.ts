"use client";

import { useState, useCallback, useRef } from "react";

interface UseOptimisticActionOptions<TState, TResult> {
  initialState: TState;
  action: () => Promise<{ error?: string; data?: TResult }>;
  optimisticUpdate: (prev: TState) => TState;
  onSuccess?: (result: TResult, state: TState) => TState;
  onError?: (error: string) => void;
}

interface UseOptimisticActionReturn<TState> {
  state: TState;
  execute: () => void;
  isPending: boolean;
  setState: (s: TState) => void;
}

export function useOptimisticAction<TState, TResult>({
  initialState,
  action,
  optimisticUpdate,
  onSuccess,
  onError,
}: UseOptimisticActionOptions<TState, TResult>): UseOptimisticActionReturn<TState> {
  const [state, setState] = useState<TState>(initialState);
  const [isPending, setIsPending] = useState(false);
  const stateBeforeOptimistic = useRef<TState>(initialState);

  const execute = useCallback(() => {
    // Save state before update for rollback
    stateBeforeOptimistic.current = state;
    const optimistic = optimisticUpdate(state);
    setState(optimistic);
    setIsPending(true);

    action()
      .then((result) => {
        if (result.error) {
          // Rollback
          setState(stateBeforeOptimistic.current);
          onError?.(result.error);
        } else if (result.data && onSuccess) {
          setState(onSuccess(result.data, optimistic));
        }
      })
      .catch(() => {
        // Rollback on network error
        setState(stateBeforeOptimistic.current);
        onError?.("Something went wrong. Please try again.");
      })
      .finally(() => {
        setIsPending(false);
      });
  }, [state, action, optimisticUpdate, onSuccess, onError]);

  return { state, execute, isPending, setState };
}
