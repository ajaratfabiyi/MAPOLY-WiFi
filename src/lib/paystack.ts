import PaystackPop from '@paystack/inline-js';

export function getPaystackPublicKey(): string {
  return ((import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined) || '').trim();
}

export function isPaystackTestKey(key = getPaystackPublicKey()): boolean {
  return key.startsWith('pk_test_');
}

export function hasPaystackPublicKey(): boolean {
  const key = getPaystackPublicKey();
  return key.startsWith('pk_test_') || key.startsWith('pk_live_');
}

export interface InlineCheckoutOptions {
  accessCode?: string;
  reference: string;
  email: string;
  amountNaira: number;
  metadata?: Record<string, unknown>;
  onSuccess: (reference: string) => void;
  onCancel?: () => void;
  onError?: (message: string) => void;
}

/**
 * Opens Paystack Inline Checkout popup without redirecting away from the captive portal.
 * Prefers server-initialized `accessCode` via `resumeTransaction`, and falls back to
 * `newTransaction` with `VITE_PAYSTACK_PUBLIC_KEY` if no `accessCode` was supplied.
 */
export function openPaystackInlineCheckout(opts: InlineCheckoutOptions): boolean {
  const publicKey = getPaystackPublicKey();
  const popup = new PaystackPop();

  const callbacks = {
    onSuccess: (transaction: { reference?: string }) => {
      opts.onSuccess(transaction?.reference || opts.reference);
    },
    onCancel: () => {
      opts.onCancel?.();
    },
    onError: (err: { message?: string }) => {
      opts.onError?.(err?.message || 'Unable to load Paystack checkout popup.');
    },
  };

  if (opts.accessCode) {
    popup.resumeTransaction(opts.accessCode, callbacks);
    return true;
  }

  if (publicKey) {
    popup.newTransaction({
      key: publicKey,
      email: opts.email,
      amount: Math.round(opts.amountNaira * 100),
      currency: 'NGN',
      reference: opts.reference,
      metadata: opts.metadata,
      ...callbacks,
    });
    return true;
  }

  return false;
}
