import React, { useState } from 'react';
import {
  X,
  CreditCard,
  Building2,
  PhoneCall,
  Ticket,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Printer,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Lock,
  Smartphone,
  Info,
} from 'lucide-react';
import { DataPlan, PaymentReceipt, UserSession } from '../types';

interface PaymentModalProps {
  plan: DataPlan | null;
  currentSession: UserSession;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: (receipt: PaymentReceipt, updatedSession: UserSession) => void;
  targetDeviceId?: string;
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
  targetDeviceMac,
  targetDeviceName,
}) => {
  if (!isOpen || !plan) return null;

  const activeBindingMac = targetDeviceMac || currentSession.macAddress || 'A4:C3:F0:88:91:2E';
  const activeBindingDeviceName = targetDeviceName || currentSession.deviceName || 'Primary Student Device';

  // Paystack channels: 'card' | 'transfer' | 'ussd' | 'voucher'
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'transfer' | 'ussd' | 'voucher'>('card');
  const [matricNo, setMatricNo] = useState(currentSession.isLoggedIn ? currentSession.matricNo : '');
  const [email, setEmail] = useState(currentSession.email || 'student@mapoly.edu.ng');
  const [phone, setPhone] = useState(
    currentSession.isLoggedIn && currentSession.phone ? currentSession.phone : '08123456789'
  );

  // Paystack Test Card State (Official Paystack test card)
  const [cardNumber, setCardNumber] = useState('4084 0840 0840 0840');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('408');

  // USSD Bank Selection
  const [ussdBank, setUssdBank] = useState<'gtb' | 'zenith' | 'access' | 'uba'>('gtb');

  // Voucher state
  const [voucherCode, setVoucherCode] = useState('');

  // Processing, 3D-Secure Test Step & Receipt State
  const [isProcessing, setIsProcessing] = useState(false);
  const [show3DSecureModal, setShow3DSecureModal] = useState(false);
  const [testOtp, setTestOtp] = useState('123456');
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Paystack Dedicated Virtual Account details
  const paystackVirtualAccount = {
    bankName: 'Titan Paystack / Wema Bank',
    accountNumber: '9920148192',
    accountName: 'MAPOLY ICT / Paystack Gateway',
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(paystackVirtualAccount.accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  const handleCopyToken = (tok: string) => {
    navigator.clipboard.writeText(tok);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  // Pre-fill Paystack Test Card
  const handleUsePaystackSuccessTestCard = () => {
    setCardNumber('4084 0840 0840 0840');
    setCardExpiry('08/28');
    setCardCvv('408');
    setErrorMessage(null);
  };

  // Finalize payment resolution
  const completePaymentFlow = () => {
    setIsProcessing(false);
    setShow3DSecureModal(false);

    const generatedToken = `MP-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const paystackRef = `pstk_test_${Date.now().toString().slice(-8)}`;

    const newReceipt: PaymentReceipt = {
      reference: paystackRef,
      planTitle: plan.title,
      amount: plan.priceNaira,
      duration: plan.duration || plan.validity,
      validity: plan.validity,
      studentMatric: (matricNo || currentSession.matricNo || 'STUDENT').toUpperCase().trim(),
      tokenPin: generatedToken,
      paymentMethod: paymentMethod,
      date: new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setReceipt(newReceipt);

    // Calculate days left and formatted expiry from plan
    const planDays =
      plan.category === 'monthly'
        ? 30
        : plan.category === 'bi-weekly'
        ? 14
        : plan.category === 'weekly'
        ? 7
        : 2;

    const futureDate = new Date(Date.now() + planDays * 24 * 60 * 60 * 1000);
    const expiryFormatted =
      futureDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }) + ', 23:59 WAT';

    // Check if target device already exists in linkedDevices
    let updatedLinkedDevices = [...(currentSession.linkedDevices || [])];
    const existingIndex = updatedLinkedDevices.findIndex(
      (d) =>
        (targetDeviceId && d.id === targetDeviceId) ||
        (targetDeviceMac && d.macAddress.toUpperCase() === targetDeviceMac.toUpperCase()) ||
        d.macAddress.toUpperCase() === activeBindingMac.toUpperCase()
    );

    if (existingIndex >= 0) {
      updatedLinkedDevices[existingIndex] = {
        ...updatedLinkedDevices[existingIndex],
        boundPlan: plan.title,
        boundDuration: plan.duration || plan.validity,
        daysLeft: planDays,
        expiryDateFormatted: expiryFormatted,
        autoRenew: true,
        status: 'active',
        boundAt: 'Today',
      };
    } else {
      updatedLinkedDevices.push({
        id: `dev_${Date.now()}`,
        name: activeBindingDeviceName,
        macAddress: activeBindingMac,
        ipAddress: '10.42.18.110',
        isCurrentDevice: activeBindingMac === currentSession.macAddress,
        boundPlan: plan.title,
        boundDuration: plan.duration || plan.validity,
        daysLeft: planDays,
        expiryDateFormatted: expiryFormatted,
        autoRenew: true,
        boundAt: 'Today',
        status: 'active',
      });
    }

    const isCurrentDeviceTargeted =
      !targetDeviceMac || targetDeviceMac === currentSession.macAddress;

    // Create updated student session bound directly to MAC address
    const updatedSession: UserSession = {
      isLoggedIn: true,
      userType: currentSession.userType || 'student',
      matricNo: (matricNo || currentSession.matricNo || 'STUDENT').toUpperCase().trim(),
      fullName: currentSession.fullName || 'MAPOLY Student',
      email: email.trim(),
      department: currentSession.department || 'Computer Science',
      level: currentSession.level || 'ND II',
      phone: phone.trim(),
      planName: isCurrentDeviceTargeted ? plan.title : currentSession.planName,
      durationLabel: isCurrentDeviceTargeted ? (plan.duration || plan.validity) : currentSession.durationLabel,
      isUnlimitedData: true,
      dataRemainingGB: 0,
      dataTotalGB: 0,
      connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      expiresAt: isCurrentDeviceTargeted ? plan.validity : currentSession.expiresAt,
      daysLeft: isCurrentDeviceTargeted ? planDays : currentSession.daysLeft,
      hoursLeft: 0,
      expiryDateFormatted: isCurrentDeviceTargeted ? expiryFormatted : currentSession.expiryDateFormatted,
      autoRenew: isCurrentDeviceTargeted ? true : currentSession.autoRenew,
      deviceName: currentSession.deviceName || 'Primary Student Device',
      ipAddress: currentSession.ipAddress || '10.42.18.105',
      macAddress: currentSession.macAddress || 'A4:C3:F0:88:91:2E',
      macDetectionSource: currentSession.macDetectionSource,
      activeDevices: updatedLinkedDevices.length,
      maxDevices: plan.category === 'monthly' ? 3 : 2,
      linkedDevices: updatedLinkedDevices,
    };

    onPaymentSuccess(newReceipt, updatedSession);
  };

  // Submit payment form
  const handleProcessPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!matricNo.trim() && !currentSession.matricNo) {
      setErrorMessage('Please enter your student Matriculation Number.');
      return;
    }

    if (paymentMethod === 'card') {
      // Open Paystack 3D-Secure Test Authorization Modal
      setIsProcessing(true);
      setTimeout(() => {
        setIsProcessing(false);
        setShow3DSecureModal(true);
      }, 700);
      return;
    }

    // For Transfer, USSD, or Voucher
    setIsProcessing(true);
    setTimeout(() => {
      completePaymentFlow();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-emerald-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-emerald-200 my-auto transition-all relative text-emerald-950">
        {/* Paystack Header */}
        <div className="bg-emerald-950 text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between border-b border-emerald-900">
          <div className="flex items-center gap-3">
            {/* Paystack Logo & Demo mode badge */}
            <div className="flex items-center gap-1.5 font-sans">
              <span className="w-5 h-5 rounded-md bg-white flex items-center justify-center font-extrabold text-emerald-950 text-xs">
                P
              </span>
              <span className="font-extrabold tracking-tight text-white text-base">paystack</span>
            </div>

            <span className="px-2 py-0.5 rounded-full bg-white text-emerald-950 text-[10px] font-extrabold tracking-wider uppercase">
              Demo Mode
            </span>
          </div>

          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-emerald-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Demo Mode Notice Ribbon */}
        <div className="bg-emerald-50 px-6 py-2 border-b border-emerald-200 flex items-center justify-between text-xs text-emerald-950 font-medium">
          <span className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Paystack Test Environment · No real funds charged</span>
          </span>
          <span className="text-[10px] font-mono text-emerald-800 hidden sm:inline">
            pk_test_mapoly_wifi
          </span>
        </div>

        {/* 3D-SECURE / OTP SIMULATION MODAL (Paystack Signature Flow) */}
        {show3DSecureModal && (
          <div className="absolute inset-0 z-50 bg-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-emerald-200 mb-6">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-emerald-800 text-white flex items-center justify-center font-bold text-xs">
                    P
                  </span>
                  <span className="font-bold text-emerald-950 text-sm">Paystack 3D Secure</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-950 border border-emerald-300 text-[10px] font-bold uppercase">
                    Test OTP
                  </span>
                </div>
                <button
                  onClick={() => setShow3DSecureModal(false)}
                  className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                  <span className="text-xs text-emerald-800 block mb-1">Authorizing Payment of</span>
                  <span className="text-2xl font-extrabold font-display text-emerald-950">
                    ₦{plan.priceNaira.toLocaleString()}
                  </span>
                  <span className="text-xs text-emerald-800 block mt-1">
                    To Moshood Abiola Polytechnic WiFi
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-emerald-950">
                    Enter Sample One-Time Password (OTP)
                  </label>
                  <input
                    type="text"
                    value={testOtp}
                    onChange={(e) => setTestOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-center text-lg font-mono tracking-widest text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <p className="text-[11px] text-emerald-800 text-center">
                    In Paystack Demo Mode, any 6-digit number or the default test code works.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-6">
              <button
                type="button"
                onClick={completePaymentFlow}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Authorize Test Payment (Success)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShow3DSecureModal(false);
                  setErrorMessage('Test card payment cancelled by user in Paystack 3DS.');
                }}
                className="w-full py-2.5 text-xs text-emerald-800 hover:text-emerald-950 font-semibold cursor-pointer"
              >
                Cancel Transaction
              </button>
            </div>
          </div>
        )}

        {receipt ? (
          /* ========================================================================= */
          /* SUCCESS / OFFICIAL PAYSTACK VERIFIED RECEIPT VIEW */
          /* ========================================================================= */
          <div className="p-6 sm:p-8 space-y-6 text-emerald-950">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center mb-3 border border-emerald-300">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold font-display text-emerald-950">
                Payment Verified by Paystack
              </h3>
              <p className="text-xs text-emerald-800 mt-1">
                Your device MAC address is now activated on the MAPOLY WiFi core gateway.
              </p>
            </div>

            {/* Paystack Receipt Summary Card */}
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-emerald-800">Paystack Reference:</span>
                <span className="font-mono font-bold text-emerald-950">{receipt.reference}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-emerald-800">Subscribed Plan:</span>
                <span className="font-semibold text-emerald-950">{receipt.planTitle} ({receipt.duration} Unlimited)</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-emerald-800">Student Matric No:</span>
                <span className="font-mono font-bold text-emerald-950">{receipt.studentMatric}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-emerald-800">Bound Device:</span>
                <span className="font-semibold text-emerald-950">{activeBindingDeviceName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-emerald-800">Bound Hardware MAC:</span>
                <span className="font-mono font-bold text-emerald-900">{activeBindingMac}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                <span className="text-emerald-800">Amount Paid:</span>
                <span className="font-bold text-emerald-700 text-sm">₦{receipt.amount.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-emerald-800">Payment Channel:</span>
                <span className="capitalize font-medium text-emerald-950">
                  Paystack {receipt.paymentMethod}
                </span>
              </div>
            </div>

            {/* Wi-Fi Token PIN */}
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 block mb-1">
                Your Unique Wi-Fi Access Token
              </span>
              <div className="flex items-center justify-center gap-2">
                <span className="font-mono font-extrabold text-xl text-emerald-950 tracking-wider">
                  {receipt.tokenPin}
                </span>
                <button
                  onClick={() => handleCopyToken(receipt.tokenPin)}
                  className="p-1.5 hover:bg-emerald-200 rounded text-emerald-900 transition-colors cursor-pointer"
                  title="Copy Token"
                >
                  {copiedToken ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-emerald-800 mt-1">
                Token is bound directly to your physical device MAC address.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-4 bg-white hover:bg-emerald-50 text-emerald-950 border border-emerald-300 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-emerald-700" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <span>Return to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* PAYSTACK PAYMENT FORM VIEW */
          /* ========================================================================= */
          <form onSubmit={handleProcessPayment} className="p-6 sm:p-8 space-y-5 text-emerald-950">
            {errorMessage && (
              <div className="p-3 bg-white border-2 border-emerald-600 rounded-xl flex items-center gap-2 text-emerald-950 text-xs font-semibold shadow-xs">
                <AlertCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Plan Preview Banner */}
            <div className="p-4 bg-emerald-50/80 border border-emerald-300 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-800 block">
                  MAPOLY Subscription
                </span>
                <h4 className="text-base font-bold text-emerald-950">{plan.title}</h4>
                <p className="text-xs text-emerald-800/80 font-mono">
                  {plan.duration} · Unlimited High-Speed Campus Access
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-extrabold font-display text-emerald-950">
                  ₦{plan.priceNaira.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Bound Hardware MAC Notice */}
            <div className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="text-emerald-800 block">Subscription Bound to Device:</span>
                <span className="font-semibold text-emerald-950">{activeBindingDeviceName}</span>
              </div>
              <span className="font-mono font-bold text-emerald-900">
                {activeBindingMac}
              </span>
            </div>

            {/* Student Info Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1">
                  Matric No / ID
                </label>
                <input
                  type="text"
                  required
                  value={matricNo}
                  onChange={(e) => setMatricNo(e.target.value)}
                  placeholder="e.g. 2024/ND/CMP/0142"
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-mono uppercase text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1">
                  Student Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@mapoly.edu.ng"
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Paystack Channel Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                  Paystack Payment Channel
                </label>
                <span className="text-[10px] text-emerald-700">Select preferred method</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'border-emerald-600 bg-emerald-100/70 text-emerald-950 ring-2 ring-emerald-500 font-bold'
                      : 'border-emerald-200 bg-white text-emerald-800 hover:border-emerald-300'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                  <span className="text-xs block">Pay with Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('transfer')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    paymentMethod === 'transfer'
                      ? 'border-emerald-600 bg-emerald-100/70 text-emerald-950 ring-2 ring-emerald-500 font-bold'
                      : 'border-emerald-200 bg-white text-emerald-800 hover:border-emerald-300'
                  }`}
                >
                  <Building2 className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                  <span className="text-xs block">Pay with Transfer</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('ussd')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    paymentMethod === 'ussd'
                      ? 'border-emerald-600 bg-emerald-100/70 text-emerald-950 ring-2 ring-emerald-500 font-bold'
                      : 'border-emerald-200 bg-white text-emerald-800 hover:border-emerald-300'
                  }`}
                >
                  <PhoneCall className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                  <span className="text-xs block">Pay with USSD</span>
                </button>
              </div>
            </div>

            {/* CHANNEL 1: PAYSTACK TEST CARD */}
            {paymentMethod === 'card' && (
              <div className="space-y-3 bg-emerald-50/40 p-4 rounded-xl border border-emerald-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-950">Paystack Demo Card</span>
                  <button
                    type="button"
                    onClick={handleUsePaystackSuccessTestCard}
                    className="text-[11px] text-emerald-700 hover:text-emerald-900 hover:underline font-bold cursor-pointer"
                  >
                    Reset Test Card
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-emerald-800 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-mono text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="4084 0840 0840 0840"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-emerald-800 mb-1">Expiry Date</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-mono text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="MM/YY"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-emerald-800 mb-1">CVV</label>
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-mono text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="408"
                    />
                  </div>
                </div>

                <p className="text-[10px] text-emerald-800">
                  Using Paystack official demo card. Clicking pay will simulate Paystack 3DS authorization.
                </p>
              </div>
            )}

            {/* CHANNEL 2: PAYSTACK VIRTUAL BANK TRANSFER */}
            {paymentMethod === 'transfer' && (
              <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-emerald-800">
                  <span>Bank:</span>
                  <span className="font-bold text-emerald-950">{paystackVirtualAccount.bankName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-800">Dedicated Account No:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold text-sm text-emerald-900">
                      {paystackVirtualAccount.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="p-1 hover:bg-emerald-200 rounded text-emerald-800 cursor-pointer"
                    >
                      {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-emerald-800">
                  <span>Beneficiary:</span>
                  <span className="font-semibold text-emerald-950 truncate">
                    {paystackVirtualAccount.accountName}
                  </span>
                </div>
                <div className="p-2.5 bg-emerald-100/70 border border-emerald-300 rounded-lg text-[11px] text-emerald-950">
                  In Demo Mode: Click the button below to simulate instantaneous bank transfer confirmation from Paystack.
                </div>
              </div>
            )}

            {/* CHANNEL 3: PAYSTACK USSD */}
            {paymentMethod === 'ussd' && (
              <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-200 space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] text-emerald-800 mb-1">Choose Bank</label>
                  <select
                    value={ussdBank}
                    onChange={(e) => setUssdBank(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="gtb">Guaranty Trust Bank (*737*...#)</option>
                    <option value="zenith">Zenith Bank (*966*...#)</option>
                    <option value="access">Access Bank (*901*...#)</option>
                    <option value="uba">United Bank for Africa (*919*...#)</option>
                  </select>
                </div>

                <div className="p-3 bg-white border border-emerald-200 rounded-lg text-center">
                  <span className="text-[11px] text-emerald-800 block mb-1">Paystack USSD Code</span>
                  <span className="font-mono font-bold text-sm text-emerald-900">
                    {ussdBank === 'gtb' && `*737*33*4*${plan.priceNaira}#`}
                    {ussdBank === 'zenith' && `*966*00*55*${plan.priceNaira}#`}
                    {ussdBank === 'access' && `*901*000*22*${plan.priceNaira}#`}
                    {ussdBank === 'uba' && `*919*00*41*${plan.priceNaira}#`}
                  </span>
                </div>
              </div>
            )}

            {/* Paystack Action Button */}
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span>Connecting to Paystack Gateway...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    Pay ₦{plan.priceNaira.toLocaleString()} with Paystack (Demo)
                  </span>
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
