/**
 * useAsyncAction Hook
 * 
 * Reusable hook for handling async actions with loading state.
 * Prevents double-clicks and provides consistent loading behavior.
 */

"use client";

import { useState, useCallback, useRef } from "react";

/**
 * useAsyncAction Hook
 * @param {Function} asyncFn - Async function to execute
 * @param {Object} options - Options
 * @param {Function} [options.onSuccess] - Success callback
 * @param {Function} [options.onError] - Error callback
 * @param {boolean} [options.preventDoubleClick=true] - Prevent double clicks
 * @returns {Object} { execute, isLoading, error }
 */
export function useAsyncAction(asyncFn, options = {}) {
  const { onSuccess, onError, preventDoubleClick = true } = options;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const executingRef = useRef(false);

  const execute = useCallback(
    async (...args) => {
      if (preventDoubleClick && (isLoading || executingRef.current)) {
        return;
      }

      setIsLoading(true);
      setError(null);
      executingRef.current = true;

      try {
        const result = await asyncFn(...args);
        if (onSuccess) {
          onSuccess(result);
        }
        return result;
      } catch (err) {
        setError(err);
        if (onError) {
          onError(err);
        } else {
          // Re-throw if no error handler
          throw err;
        }
      } finally {
        setIsLoading(false);
        executingRef.current = false;
      }
    },
    [asyncFn, onSuccess, onError, preventDoubleClick, isLoading]
  );

  return { execute, isLoading, error };
}
