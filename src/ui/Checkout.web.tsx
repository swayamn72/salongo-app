import {createElement, useEffect} from 'react';
import {page, read, type CheckoutProps} from './Checkout.shared';

// Only for the local browser build used in tests.
export function Checkout(props: CheckoutProps) {
  const {onOutcome} = props;
  useEffect(() => {
    const hear = (e: MessageEvent) => {const outcome = read(e.data); if (outcome) onOutcome(outcome);};
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [onOutcome]);
  return createElement('iframe', {srcDoc: page(props), title: 'Payment', style: {flex: 1, border: 0, width: '100%', height: '100%'}});
}
