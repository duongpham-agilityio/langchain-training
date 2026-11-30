import { useEffect, useState } from 'react';
import {
  PROCESSING_MESSAGES,
  PROCESSING_MESSAGE_INTERVAL_MS,
} from '@/constants/processing-messages.ts';

// A random index that differs from `previous` so the text always visibly
// changes (a repeat would look like the indicator froze).
const pickNextIndex = (previous: number | null): number => {
  let next = Math.floor(Math.random() * PROCESSING_MESSAGES.length);
  while (next === previous && PROCESSING_MESSAGES.length > 1) {
    next = Math.floor(Math.random() * PROCESSING_MESSAGES.length);
  }
  return next;
};

// Replaces CopilotKit's default pulsing-circle cursor (`messageView.cursor`) so
// the user sees a changing status text while the agent server is working. It
// mounts per run, so each run starts on a different random message.
const ProcessingIndicator = () => {
  const [index, setIndex] = useState(() => pickNextIndex(null));

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((current) => pickNextIndex(current));
    }, PROCESSING_MESSAGE_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="text-on-surface-variant text-body-md flex items-center px-1"
    >
      <span>{PROCESSING_MESSAGES[index]}</span>
      <span aria-hidden="true" className="processing-dots" />
    </div>
  );
};

export default ProcessingIndicator;
