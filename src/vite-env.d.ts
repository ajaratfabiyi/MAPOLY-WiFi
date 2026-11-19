/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_PAYSTACK_PUBLIC_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '@paystack/inline-js' {
  export interface PaystackTransactionCallbacks {
    onSuccess?: (transaction: {
      id?: number | string;
      reference: string;
      message?: string;
    }) => void;
    onCancel?: () => void;
    onLoad?: (response: {
      id?: number | string;
      accessCode?: string;
    }) => void;
    onError?: (error: { message?: string }) => void;
  }

  export interface PaystackNewTransactionOptions extends PaystackTransactionCallbacks {
    key: string;
    email: string;
    amount: number;
    currency?: string;
    reference?: string;
    metadata?: Record<string, unknown>;
  }

  export default class PaystackPop {
    newTransaction(options: PaystackNewTransactionOptions): unknown;
    resumeTransaction(accessCode: string, callbacks?: PaystackTransactionCallbacks): unknown;
    cancelTransaction(transaction: unknown): void;
  }
}
