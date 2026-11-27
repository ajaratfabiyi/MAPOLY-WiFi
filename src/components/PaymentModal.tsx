import React, { useState, useEffect } from 'react';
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
  Coins,
  Sparkles,
} from 'lucide-react';
import { DataPlan, PaymentReceipt, UserSession } from '../types';
import {
  apiGetMe,
  apiInitializePayment,
  apiRedeemPoints,
  apiVerifyPayment,
  mapMeToSession,
} from '../lib/api';
import { getCapturedDeviceInfo } from '../utils/deviceInfo';
import { handOffPaidDeviceToRouter } from '../utils/routerHandoff';
import {
  getPaystackPublicKey,
  isPaystackTestKey,
  openPaystackInlineCheckout,
} from '../lib/paystack';

interface PaymentModalProps {
  plan: DataPlan | null;
  currentSession: UserSession;
  isOpen: boolean;
  initialMode?: 'cash' | 'points';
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
  initialMode = 'cash',
  onClose,
  onPaymentSuccess,
  targetDeviceId,
  targetDeviceBackendId,
  targetDeviceMac,
  targetDeviceName,
}) => {
  const [paymentMode, setPaymentMode] = useState<'cash' | 'points'>(initialMode);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isRedeemingPoints, setIsRedeemingPoints] = useState(false);
  const [paymentInit, setPaymentInit] = useState<{
    reference: string;
    authorizationUrl: string;
    accessCode: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const canBuyWithPoints =
        plan?.pointsCost !== null && plan?.pointsCost !== undefined;
      setPaymentMode(initialMode === 'points' && canBuyWithPoints ? 'points' : 'cash');
      setErrorMessage(null);
      setPaymentInit(null);
      setReceipt(null);
    }
  }, [isOpen, initialMode, plan?.id, plan?.pointsCost]);

  if (!isOpen || !plan) return null;

  const paystackPublicKey = getPaystackPublicKey();
  const isTestMode = isPaystackTestKey(paystackPublicKey);

  const userPoints = currentSession.points ?? 0;
  const pointsCost = plan.pointsCost ?? null;
  const canPayWithPoints = pointsCost !== null && pointsCost !== undefined;
  const hasEnoughPoints = canPayWithPoints && userPoints >= pointsCost;
  const pointsShortfall = canPayWithPoints ? Math.max(0, pointsCost - userPoints) : 0;

  const currentLoginDevice =
    currentSession.linkedDevices.find(
      (d) =>
        d.isCurrentDevice ||
        (Boolean(currentSession.macAddress) &&
          d.macAddress.toUpperCase() === currentSession.macAddress.toUpperCase())
    ) || null;

  const resolvedDeviceId: number | null =
    typeof targetDeviceBackendId === 'number'
      ? targetDeviceBackendId
      : targetDeviceId && /^\d+$/.test(targetDeviceId)
        ? Number(targetDeviceId)
        : currentLoginDevice?.backendId ?? null;

  const hasChosenDevice = resolvedDeviceId !== null;
  const activeBindingMac = hasChosenDevice
    ? targetDeviceMac || currentLoginDevice?.macAddress || ''
    : '';
  const activeBindingDeviceName = hasChosenDevice
    ? targetDeviceName || currentLoginDevice?.name || 'Current Device'
    : 'Account-wide plan';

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
        pointsAwarded: plan.pointsAward ?? 0,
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

      // Let the paid device onto the network now, without a second login.
      if (resolvedDeviceId !== null) {
        await handOffPaidDeviceToRouter(resolvedDeviceId, captured);
      }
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
        ...(resolvedDeviceId !== null ? { device_id: resolvedDeviceId } : {}),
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

  const handleRedeemWithPoints = async () => {
    if (!canPayWithPoints || !hasEnoughPoints) return;

    setErrorMessage(null);
    setIsRedeemingPoints(true);

    try {
      const redeemResult = await apiRedeemPoints(plan.id, resolvedDeviceId);
      const captured = getCapturedDeviceInfo();
      const me = await apiGetMe();
      const updatedSession = mapMeToSession(me, captured);
      if (typeof me.points !== 'number' && typeof redeemResult.points_balance === 'number') {
        updatedSession.points = redeemResult.points_balance;
      }

      const newReceipt: PaymentReceipt = {
        reference: redeemResult.reference,
        planTitle: plan.title,
        amount: 0,
        duration: plan.duration || plan.validity,
        validity: plan.validity,
        studentMatric: currentSession.matricNo || currentSession.email || 'USER',
        tokenPin: redeemResult.reference,
        paymentMethod: 'points',
        pointsSpent: pointsCost,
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

      // Hand off the paid device to the router right away if a device was chosen.
      if (resolvedDeviceId !== null) {
        await handOffPaidDeviceToRouter(resolvedDeviceId, captured);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not complete points redemption. Please try again.'
      );
    } finally {
      setIsRedeemingPoints(false);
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

  const showPointsHeader = paymentMode === 'points' && canPayWithPoints && !paymentInit;
  const deviceCount = plan.deviceCount ?? 1;
  const coversLabel = deviceCount === 1 ? 'Covers 1 device' : `Covers ${deviceCount} devices`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-950/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-brand-200 my-auto transition-all relative text-brand-950">
        {/* Modal Header */}
        <div
          className={`${
            showPointsHeader ? 'bg-[#3D1152] border-[#2C0B3C]' : 'bg-[#F4364A] border-brand-700'
          } text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between border-b`}
        >
          <div className="flex items-center gap-3">
            {showPointsHeader ? (
              <>
                <div className="flex items-center gap-1.5 font-sans">
                  <span className="w-6 h-6 rounded-md bg-[#F0A030] flex items-center justify-center font-extrabold text-[#222222] text-xs">
                    <Coins className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-extrabold tracking-tight text-white text-base">
                    Points Checkout
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#1B2A4A] text-white text-[10px] font-extrabold tracking-wider uppercase border border-[#F0A030]/50">
                  1 pt = ₦1
                </span>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 font-sans">
                  <span className="w-5 h-5 rounded-md bg-white flex items-center justify-center font-extrabold text-[#F4364A] text-xs">
                    P
                  </span>
                  <span className="font-extrabold tracking-tight text-white text-base">
                    paystack
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white text-[#F4364A] text-[10px] font-extrabold tracking-wider uppercase">
                  {isTestMode ? 'Test Checkout' : 'Checkout'}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-black/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 sm:p-8 space-y-6 text-brand-950">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-brand-100 text-[#3D1152] mx-auto flex items-center justify-center mb-3 border border-brand-300">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold font-display text-brand-950">
                {receipt.paymentMethod === 'points'
                  ? 'Plan Activated with Points'
                  : 'Payment Verified by Paystack'}
              </h3>
              <p className="text-xs text-brand-800 mt-1">
                {hasChosenDevice
                  ? 'Your selected device is now activated on the MAPOLY WiFi gateway.'
                  : 'Your MAPOLY WiFi plan is now active on your account.'}
              </p>
            </div>

            {receipt.paymentMethod !== 'points' && (
              <div className="p-3.5 bg-[#3D1152] text-white rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold shadow-xs">
                <Sparkles className="w-4 h-4 text-[#F0A030] shrink-0" />
                <span>
                  You earned {(receipt.pointsAwarded ?? 0).toLocaleString()} points
                </span>
              </div>
            )}

            <div className="bg-brand-50/50 border border-brand-200 rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-brand-200">
                <span className="text-brand-800 shrink-0">
                  {receipt.paymentMethod === 'points' ? 'Redemption Reference:' : 'Paystack Reference:'}
                </span>
                <span className="font-mono font-bold text-brand-950 break-all text-right">{receipt.reference}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-brand-200">
                <span className="text-brand-800 shrink-0">Subscribed Plan:</span>
                <span className="font-semibold text-brand-950 text-right">
                  {receipt.planTitle} ({receipt.duration} Unlimited)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-brand-200">
                <span className="text-brand-800 shrink-0">Account Email:</span>
                <span className="font-semibold text-brand-950 break-all text-right">{currentSession.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-brand-200">
                <span className="text-brand-800 shrink-0">Target Device:</span>
                <span className="font-semibold text-brand-950 text-right">
                  {hasChosenDevice ? activeBindingDeviceName : 'Account-wide plan'}
                </span>
              </div>
              {activeBindingMac && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-brand-200">
                  <span className="text-brand-800 shrink-0">Device Hardware MAC:</span>
                  <span className="font-mono font-bold text-brand-900 break-all text-right">{activeBindingMac}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-brand-800 shrink-0">
                  {receipt.paymentMethod === 'points' ? 'Points Redeemed:' : 'Amount Paid:'}
                </span>
                <span className="font-bold text-[#3D1152] text-sm">
                  {receipt.paymentMethod === 'points'
                    ? `${(receipt.pointsSpent ?? 0).toLocaleString()} points`
                    : `₦${receipt.amount.toLocaleString()}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-4 bg-white hover:bg-brand-50 text-brand-950 border border-brand-300 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#3D1152]" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="flex-1 py-2.5 px-4 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <span>Return to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : paymentInit ? (
          <div className="p-6 sm:p-8 space-y-5 text-brand-950">
            {errorMessage && (
              <div className="p-3 bg-white border-2 border-[#F4364A] rounded-xl flex items-start gap-2 text-brand-950 text-xs font-semibold shadow-xs">
                <AlertCircle className="w-4 h-4 text-[#F4364A] shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="p-4 bg-brand-50 border border-brand-300 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-brand-800 font-semibold">Plan:</span>
                <span className="font-bold text-brand-950">{plan.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brand-800 font-semibold">Amount:</span>
                <span className="font-extrabold text-[#F4364A] text-sm">
                  ₦{plan.priceNaira.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brand-800 font-semibold">Points on Verify:</span>
                <span className="font-bold text-[#3D1152]">
                  +{plan.pointsAward.toLocaleString()} points
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brand-800 font-semibold">Transaction Reference:</span>
                <span className="font-mono font-bold text-brand-950">{paymentInit.reference}</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => launchInlinePopup(paymentInit)}
                className="w-full py-3 px-4 bg-[#F4364A] hover:bg-brand-700 text-white font-bold text-sm rounded-xl shadow-md shadow-brand-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Open Paystack Checkout Popup</span>
              </button>

              <a
                href={paymentInit.authorizationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-brand-50 hover:bg-brand-100 text-brand-950 border border-brand-300 font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <span>Or Pay on Paystack Hosted Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                disabled={isVerifying}
                onClick={handleVerifyPayment}
                className="w-full py-3 px-4 bg-white hover:bg-brand-50 text-brand-950 border-2 border-[#F4364A] font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#F4364A] border-t-transparent"></div>
                    <span>Verifying Payment with Server...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 text-[#F4364A]" />
                    <span>I Have Paid — Verify Payment Status</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-brand-800 text-center">
              Complete your payment in the Paystack popup or hosted page. Your internet pass activates automatically once confirmed.
            </p>
          </div>
        ) : (
          <form onSubmit={handleInitializePayment} className="p-6 sm:p-8 space-y-5 text-brand-950">
            {errorMessage && (
              <div className="p-3 bg-white border-2 border-[#F4364A] rounded-xl flex items-start gap-2 text-brand-950 text-xs font-semibold shadow-xs">
                <AlertCircle className="w-4 h-4 text-[#F4364A] shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Payment Method Toggle when plan can be bought with points */}
            {canPayWithPoints && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setPaymentMode('cash');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentMode === 'cash'
                      ? 'bg-[#1B2A4A] text-white shadow-xs'
                      : 'text-[#222222] hover:bg-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Pay Cash (₦{plan.priceNaira.toLocaleString()})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setPaymentMode('points');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentMode === 'points'
                      ? 'bg-[#3D1152] text-white shadow-xs'
                      : 'text-[#222222] hover:bg-white'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Buy with {pointsCost.toLocaleString()} points</span>
                </button>
              </div>
            )}

            {/* Plan Preview Banner */}
            <div className="p-4 bg-brand-50/80 border border-brand-300 rounded-xl space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-brand-800 block">
                    MAPOLY Subscription
                  </span>
                  <h4 className="text-base font-bold text-brand-950">{plan.title}</h4>
                  <p className="text-xs text-brand-800/80 font-mono">
                    {plan.duration} · {coversLabel}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {paymentMode === 'points' && canPayWithPoints ? (
                    <span className="text-xl sm:text-2xl font-extrabold font-display text-[#3D1152]">
                      {pointsCost.toLocaleString()} pts
                    </span>
                  ) : (
                    <>
                      <span className="text-2xl font-extrabold font-display text-brand-950 block">
                        ₦{plan.priceNaira.toLocaleString()}
                      </span>
                      <span className="text-[11px] font-bold text-[#3D1152]">
                        Earn {plan.pointsAward.toLocaleString()} points
                      </span>
                    </>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-[#555555] pt-2 border-t border-brand-200/70">
                The plan starts when you buy it. Devices that connect before it ends share its time.
              </p>
            </div>

            {/* Bound Account & Device Details */}
            <div className="p-4 bg-brand-50/40 border border-brand-200 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-brand-800 shrink-0">Account Email:</span>
                <span className="font-semibold text-brand-950 break-all text-right">{currentSession.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-brand-800 shrink-0">Target Device:</span>
                <span className="font-semibold text-brand-950 text-right">{activeBindingDeviceName}</span>
              </div>
              {activeBindingMac && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-brand-800 shrink-0">Device Hardware MAC:</span>
                  <span className="font-mono font-bold text-brand-900 break-all text-right">
                    {activeBindingMac}
                  </span>
                </div>
              )}
              {canPayWithPoints && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-brand-200">
                  <span className="text-brand-800 shrink-0">Your Points Balance:</span>
                  <span className="font-bold text-[#3D1152] text-right">
                    {userPoints.toLocaleString()} points (₦{userPoints.toLocaleString()})
                  </span>
                </div>
              )}
            </div>

            {paymentMode === 'points' && canPayWithPoints ? (
              <>
                {!hasEnoughPoints && (
                  <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl flex items-start gap-2.5 text-xs text-[#222222] font-semibold">
                    <AlertCircle className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
                    <span>
                      You need {pointsShortfall.toLocaleString()} more points
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!hasEnoughPoints || isRedeemingPoints}
                  onClick={handleRedeemWithPoints}
                  className={`w-full py-3 px-4 font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 ${
                    hasEnoughPoints
                      ? 'bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white cursor-pointer active:scale-[0.98]'
                      : 'bg-[#E2E2E2] text-[#666666] cursor-not-allowed shadow-none'
                  } disabled:opacity-70`}
                >
                  {isRedeemingPoints ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
                      <span>Redeeming Points & Activating...</span>
                    </>
                  ) : (
                    <>
                      <Coins className="w-4 h-4" />
                      <span>Pay with {pointsCost.toLocaleString()} points</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <div className="p-3 bg-brand-50 border border-brand-200 rounded-xl flex items-start gap-2.5 text-xs text-brand-800">
                  <ShieldCheck className="w-4 h-4 text-[#F4364A] shrink-0 mt-0.5" />
                  <span>
                    Paystack handles card, bank transfer, and USSD channels securely. Your internet access activates automatically and earns {plan.pointsAward.toLocaleString()} points once confirmed.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isInitializing}
                  className="w-full py-3 px-4 bg-[#F4364A] hover:bg-brand-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-brand-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isInitializing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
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
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
};