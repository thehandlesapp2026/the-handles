import React, { useCallback, useEffect, useState } from 'react';
import SuccessMoment from './SuccessMoment';

let listener = null;
let pending = null;

/** Shows the full-screen animated tick from anywhere (purchases, verification). */
export const showSuccessMoment = ({ title = 'Success', message = '', onDone } = {}) => {
  const next = { title, message, onDone };
  if (listener) listener(next);
  else pending = next;
};

const SuccessHost = () => {
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    listener = setCurrent;
    if (pending) {
      setCurrent(pending);
      pending = null;
    }
    return () => {
      listener = null;
    };
  }, []);

  const done = useCallback(() => {
    const finished = current;
    setCurrent(null);
    finished?.onDone?.();
  }, [current]);

  return (
    <SuccessMoment
      visible={Boolean(current)}
      title={current?.title}
      message={current?.message}
      onDone={done}
    />
  );
};

export default SuccessHost;
