export const CREDIT_WALLET_STORAGE_KEY = "pitch-credit-wallet:v1";
export const MIN_RECHARGE_USD = 10;
export const CREDITS_PER_USD = 50;
export const RECHARGE_TAX_RATE = 0.18;
export const CREATIVE_BRIEF_CREDIT_COST = 20;
export const LANDING_PAGE_CREDIT_COST = 100;

export type CreditLedgerEntry = {
  id: string;
  type: "recharge" | "usage" | "refund";
  description: string;
  creditsDelta: number;
  createdAt: string;
  amountUsd?: number;
  taxUsd?: number;
  totalChargeUsd?: number;
  bonusCredits?: number;
  actionKey?: string;
};

export type CreditWalletState = {
  availableCredits: number;
  ledger: CreditLedgerEntry[];
};

export function createEmptyCreditWallet(): CreditWalletState {
  return {
    availableCredits: 0,
    ledger: [],
  };
}

export function getRechargeBonusCredits(amountUsd: number) {
  if (amountUsd < 20) return 0;

  const bonusSteps = Math.floor((amountUsd - 20) / 10) + 1;
  return bonusSteps * 500;
}

export function getRechargeQuote(amountUsd: number) {
  const normalizedAmount = Number.isFinite(amountUsd)
    ? Math.max(MIN_RECHARGE_USD, Math.round(amountUsd))
    : MIN_RECHARGE_USD;
  const baseCredits = normalizedAmount * CREDITS_PER_USD;
  const bonusCredits = getRechargeBonusCredits(normalizedAmount);
  const taxUsd = Number((normalizedAmount * RECHARGE_TAX_RATE).toFixed(2));
  const totalChargeUsd = Number((normalizedAmount + taxUsd).toFixed(2));

  return {
    amountUsd: normalizedAmount,
    baseCredits,
    bonusCredits,
    totalCredits: baseCredits + bonusCredits,
    taxUsd,
    totalChargeUsd,
  };
}

export function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCredits(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}
