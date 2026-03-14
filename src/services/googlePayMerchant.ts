import {NativeModules, Platform} from 'react-native';

type GooglePayMerchantDetails = {
  amount: string;
  transactionReferenceId: string;
  payeeVpa: string;
  payeeName: string;
  mcc: string;
  merchantId?: string;
};

type GooglePayMerchantModuleShape = {
  isReadyToPay: (details: Omit<GooglePayMerchantDetails, 'amount' | 'transactionReferenceId'>) => Promise<boolean>;
  startPayment: (details: GooglePayMerchantDetails) => Promise<{
    paymentDataJson?: string;
    transactionReferenceId?: string;
  }>;
};

const nativeModule = NativeModules.GooglePayMerchant as GooglePayMerchantModuleShape | undefined;

export async function isGooglePayMerchantReady(
  details: Omit<GooglePayMerchantDetails, 'amount' | 'transactionReferenceId'>,
): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeModule?.isReadyToPay) {
    return false;
  }

  try {
    return await nativeModule.isReadyToPay(details);
  } catch {
    return false;
  }
}

export async function startGooglePayMerchantPayment(details: GooglePayMerchantDetails) {
  if (Platform.OS !== 'android' || !nativeModule?.startPayment) {
    throw new Error('google_pay_merchant_not_available');
  }

  return nativeModule.startPayment(details);
}
