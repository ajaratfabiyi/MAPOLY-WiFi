import React, { useState } from 'react';
import {
  X,
  CreditCard,
  CheckCircle2,
  ShieldCheck,
  Printer,
  ArrowRight,
  AlertCircle,
  Lock,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { DataPlan, PaymentReceipt, UserSession } from '../types';
import {
  apiGetMe,
  apiInitializePayment,
  apiVerifyPayment,
  mapMeToSession,
} from '../lib/api';
import { getCapturedDeviceInfo } from '../utils/deviceInfo';
import {
  getPaystackPublicKey,
  isPaystackTestKey,
  openPaystackInlineCheckout,
} from '../lib/paystack';

interface PaymentModalProps {
  plan: DataPlan | null;
  currentSession: UserSession;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: (receipt: PaymentReceipt, updatedSession: UserSession) => void;
  targetDeviceId?: string;
  targetDeviceBackendId?: number;
  targetDeviceMac?: string;
  targetDeviceName?: string;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  plan,
  currentSession,
  isOpen,
  onClose,
  onPaymentSuccess,
  targetDeviceId,
  targetDeviceBackendId,
  targetDeviceMac,
  targetDeviceName,
}) => {
  const [isInitializing, setIsInitializing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [paymentInit, setPaymentInit] = useState<{
    reference: string;
    authorizationUrl: string;
    accessCode: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !plan) return null;

  const paystackPublicKey = getPaystackPublicKey();
  const isTestMode = isPaystackTestKey(paystackPublicKey);

  const activeBindingMac = targetDeviceMac || currentSession.macAddress || '';
  const activeBindingDeviceName =
    targetDeviceName || currentSession.deviceName || 'Primary Device';

  const resolvedDeviceId: number | null =
    typeof targetDeviceBackendId === 'number'
      ? targetDeviceBackendId
      : targetDeviceId && /^\d+$/.test(targetDeviceId)
        ? Number(targetDeviceId)
        : currentSession.linkedDevices.find(
            (d) =>
              d.macAddress.toUpperCase() === activeBindingMac.toUpperCase() ||
              d.isCurrentDevice
          )?.backendId ?? null;

  const verifyReference = async (reference: string) => {
    setErrorMessage(null);
    setIsVerifying(true);

    try {
      const result = await apiVerifyPayment(reference);
      const normalizedStatus = (result.status || '').toLowerCase();
      if (normalizedStatus !== 'success' && normalizedStatus !== 'paid') {
        setErrorMessage(
          `Payment status is currently "${result.status}". Complete checkout in Paystack, then click Verify Payment again.`
        );
        return;
      }

      const captured = getCapturedDeviceInfo();
      const me = await apiGetMe();
      const updatedSession = mapMeToSession(me, captured);

      const newReceipt: PaymentReceipt = {
        reference,
        planTitle: plan.title,
        amount: plan.priceNaira,
        duration: plan.duration || plan.validity,
        validity: plan.validity,
        studentMatric: currentSession.matricNo || currentSession.email || 'USER',
        tokenPin: reference,
        paymentMethod: 'card',
        date: new Date().toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setReceipt(newReceipt);
      onPaymentSuccess(newReceipt, updatedSession);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not verify payment status yet. Please wait a moment and try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const launchInlinePopup = (initData: {
    reference: string;
    authorizationUrl: string;
    accessCode: string;
  }) => {
    setErrorMessage(null);
    try {
      const opened = openPaystackInlineCheckout({
        accessCode: initData.accessCode,
        reference: initData.reference,
        email: currentSession.email || '',
        amountNaira: plan.priceNaira,
        onSuccess: (confirmedRef) => {
          verifyReference(confirmedRef || initData.reference);
        },
        onCancel: () => {
          setErrorMessage(
            'Paystack checkout popup was closed. You can reopen it below or verify if payment already completed.'
          );
        },
        onError: (msg) => {
          setErrorMessage(msg);
        },
      });
      if (!opened && initData.authorizationUrl) {
        window.location.href = initData.authorizationUrl;
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not open Paystack inline popup. Use the hosted checkout link below.'
      );
    }
  };

  const handleInitializePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsInitializing(true);

    try {
      const init = await apiInitializePayment({
        plan_id: plan.id,
        device_id: resolvedDeviceId,
      });

      const initData = {
        reference: init.reference,
        authorizationUrl: init.authorization_url,
        accessCode: init.access_code,
      };
      setPaymentInit(initData);
      launchInlinePopup(initData);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not initialize Paystack payment. Please try again.'
      );
    } finally {
      setIsInitializing(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!paymentInit) return;
    await verifyReference(paymentInit.reference);
  };

  const resetAndClose = () => {
    setPaymentInit(null);
    setReceipt(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#1B2A4A]/65 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-[#D4D4D4] my-auto transition-all relative text-[#222222]">
        {/* Paystack Header */}
        <div className="bg-[#3D1152] text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between border-b border-[#2C0B3C]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-sans">
              <span className="w-5 h-5 rounded-md bg-white flex items-center justify-center font-extrabold text-[#3D1152] text-xs">
                P
              </span>
              <span className="font-extrabold tracking-tight text-white text-base">
                paystack
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#F0A030] text-[#222222] text-[10px] font-extrabold tracking-wider uppercase">
              {isTestMode ? 'Test Checkout' : 'Checkout'}
            </span>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-[#1B2A4A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 sm:p-8 space-y-6 text-[#222222]">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#F2F2F2] text-[#3D1152] mx-auto flex items-center justify-center mb-3 border-2 border-[#F0A030]">
                <CheckCircle2 className="w-8 h-8 text-[#3D1152]" />
              </div>
              <h3 className="text-xl font-bold font-display text-[#1B2A4A]">
                Payment Verified by Paystack
              </h3>
              <p className="text-xs text-[#555555] mt-1">
                Your device MAC address is now activated on the MAPOLY WiFi gateway.
              </p>
            </div>

            <div className="bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#D4D4D4]">
                <span className="text-[#555555] font-medium">Paystack Reference:</span>
                <span className="font-mono font-bold text-[#222222]">{receipt.reference}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[#D4D4D4]">
                <span className="text-[#555555] font-medium">Subscribed Plan:</span>
                <span className="font-semibold text-[#222222]">
                  {receipt.planTitle} ({receipt.duration} Unlimited)
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[#D4D4D4]">
                <span className="text-[#555555] font-medium">Account Email:</span>
                <span className="font-semibold text-[#222222]">{currentSession.email}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[#D4D4D4]">
                <span className="text-[#555555] font-medium">Bound Device:</span>
                <span className="font-semibold text-[#222222]">{activeBindingDeviceName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[#D4D4D4]">
                <span className="text-[#555555] font-medium">Bound Hardware MAC:</span>
                <span className="font-mono font-bold text-[#1B2A4A]">{activeBindingMac}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-medium">Amount Paid:</span>
                <span className="font-bold text-[#1B2A4A] text-sm">
                  ₦{receipt.amount.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-4 bg-[#1B2A4A] hover:bg-[#3D1152] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#F0A030]" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="flex-1 py-2.5 px-4 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <span>Return to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : paymentInit ? (
          <div className="p-6 sm:p-8 space-y-5 text-[#222222]">
            {errorMessage && (
              <div className="p-3 bg-[#F2F2F2] border-2 border-[#3D1152] rounded-xl flex items-start gap-2 text-[#222222] text-xs font-semibold shadow-xs">
                <AlertCircle className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-4 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-semibold">Plan:</span>
                <span className="font-bold text-[#1B2A4A]">{plan.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-semibold">Amount:</span>
                <span className="font-extrabold text-[#1B2A4A] text-sm">
                  ₦{plan.priceNaira.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-semibold">Transaction Reference:</span>
                <span className="font-mono font-bold text-[#222222]">{paymentInit.reference}</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => launchInlinePopup(paymentInit)}
                className="w-full py-3 px-4 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Open Paystack Checkout Popup</span>
              </button>

              <a
                href={paymentInit.authorizationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-[#F2F2F2] hover:bg-white text-[#1B2A4A] border border-[#CCCCCC] font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <span>Or Pay on Paystack Hosted Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                disabled={isVerifying}
                onClick={handleVerifyPayment}
                className="w-full py-3 px-4 bg-[#1B2A4A] hover:bg-[#3D1152] text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#F0A030] border-t-transparent"></div>
                    <span>Verifying Payment with Server...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 text-[#F0A030]" />
                    <span>I Have Paid — Verify Payment Status</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-[#555555] text-center">
              Complete your payment in the Paystack popup or hosted page. Your internet pass activates automatically once confirmed.
            </p>
          </div>
        ) : (
          <form onSubmit={handleInitializePayment} className="p-6 sm:p-8 space-y-5 text-[#222222]">
            {errorMessage && (
              <div className="p-3 bg-[#F2F2F2] border-2 border-[#3D1152] rounded-xl flex items-start gap-2 text-[#222222] text-xs font-semibold shadow-xs">
                <AlertCircle className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Plan Preview Banner */}
            <div className="p-4 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-[#3D1152] block">
                  MAPOLY Subscription
                </span>
                <h4 className="text-base font-bold text-[#1B2A4A]">{plan.title}</h4>
                <p className="text-xs text-[#555555] font-mono">
                  {plan.duration} · Unlimited High-Speed Campus Access
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-extrabold font-display text-[#1B2A4A]">
                  ₦{plan.priceNaira.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Bound Account & Device Details */}
            <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-medium">Account Email:</span>
                <span className="font-semibold text-[#222222]">{currentSession.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-medium">Target Device:</span>
                <span className="font-semibold text-[#222222]">{activeBindingDeviceName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#555555] font-medium">Device Hardware MAC:</span>
                <span className="font-mono font-bold text-[#1B2A4A]">
                  {activeBindingMac || 'Account Default'}
                </span>
              </div>
            </div>

            <div className="p-3 bg-[#F2F2F2] border border-[#F0A030] rounded-xl flex items-start gap-2.5 text-xs text-[#222222]">
              <ShieldCheck className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
              <span>
                Paystack handles card, bank transfer, and USSD channels securely. Your internet access activates automatically once Paystack confirms payment.
              </span>
            </div>

            <button
              type="submit"
              disabled={isInitializing}
              className="w-full py-3 px-4 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.98] text-[#222222] hover:text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isInitializing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
                  <span>Initializing Paystack Checkout...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Proceed to Pay ₦{plan.priceNaira.toLocaleString()} with Paystack</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
