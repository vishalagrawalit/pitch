"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  Chip,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@heroui/react";
import { Coins, ReceiptText, Sparkles, Wallet } from "lucide-react";
import { toast } from "sonner";

import { useAuthSession } from "@/components/auth-session-provider";
import { PitchButton } from "@/components/ui/button";
import {
  CREDIT_WALLET_STORAGE_KEY,
  type CreditLedgerEntry,
  type CreditWalletState,
  createEmptyCreditWallet,
  formatCredits,
  formatUsd,
  getRechargeQuote,
} from "@/lib/credits";

type PaywallIntent = {
  actionLabel?: string;
  requiredCredits?: number;
};

type CreditsContextValue = {
  availableCredits: number;
  ledger: CreditLedgerEntry[];
  openPaywall: (intent?: PaywallIntent) => void;
  canAfford: (requiredCredits: number) => boolean;
  spendCredits: (requiredCredits: number, description: string, actionKey: string) => string;
  refundCredits: (requiredCredits: number, description: string, actionKey: string) => string;
};

const CreditsContext = createContext<CreditsContextValue | null>(null);

const presetRechargeAmounts = [10, 20, 30, 50];
const TEST_CREDIT_EMAIL = "primalclang@gmail.com";
const TEST_CREDIT_AMOUNT = 10_000;
const TEST_CREDIT_ACTION_KEY = "test-credit-seed-primalclang";

function createLedgerEntry(entry: Omit<CreditLedgerEntry, "id" | "createdAt">): CreditLedgerEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
}

function readWalletState() {
  if (typeof window === "undefined") {
    return createEmptyCreditWallet();
  }

  const raw = window.localStorage.getItem(CREDIT_WALLET_STORAGE_KEY);
  if (!raw) {
    return createEmptyCreditWallet();
  }

  try {
    const parsed = JSON.parse(raw) as CreditWalletState;
    return {
      availableCredits: typeof parsed.availableCredits === "number" ? parsed.availableCredits : 0,
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
    };
  } catch {
    return createEmptyCreditWallet();
  }
}

function seedTestCreditsIfNeeded(wallet: CreditWalletState, email: string | null | undefined) {
  if (!email || email.toLowerCase() !== TEST_CREDIT_EMAIL) {
    return wallet;
  }

  const alreadySeeded = wallet.ledger.some(
    (entry) => entry.actionKey === TEST_CREDIT_ACTION_KEY,
  );

  if (alreadySeeded) {
    return wallet;
  }

  const seededEntry = createLedgerEntry({
    type: "recharge",
    description: "test credit grant",
    creditsDelta: TEST_CREDIT_AMOUNT,
    bonusCredits: 0,
    actionKey: TEST_CREDIT_ACTION_KEY,
  });

  return {
    availableCredits: wallet.availableCredits + TEST_CREDIT_AMOUNT,
    ledger: [seededEntry, ...wallet.ledger].slice(0, 24),
  };
}

export function CreditsProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuthSession();
  const [wallet, setWallet] = useState<CreditWalletState>(() => readWalletState());
  const [paywallIntent, setPaywallIntent] = useState<PaywallIntent | null>(null);
  const [customAmount, setCustomAmount] = useState("20");
  const [selectedAmount, setSelectedAmount] = useState(20);
  const effectiveWallet = useMemo(
    () => seedTestCreditsIfNeeded(wallet, auth.email),
    [auth.email, wallet],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(CREDIT_WALLET_STORAGE_KEY, JSON.stringify(effectiveWallet));
  }, [effectiveWallet]);

  const rechargeQuote = useMemo(() => getRechargeQuote(selectedAmount), [selectedAmount]);

  function openPaywall(intent?: PaywallIntent) {
    setPaywallIntent(intent ?? {});
  }

  function closePaywall() {
    setPaywallIntent(null);
  }

  function canAfford(requiredCredits: number) {
    return effectiveWallet.availableCredits >= requiredCredits;
  }

  function spendCredits(requiredCredits: number, description: string, actionKey: string) {
    const entry = createLedgerEntry({
      type: "usage",
      description,
      creditsDelta: -requiredCredits,
      actionKey,
    });

    setWallet((current) => {
      const seededCurrent = seedTestCreditsIfNeeded(current, auth.email);

      return {
        availableCredits: Math.max(seededCurrent.availableCredits - requiredCredits, 0),
        ledger: [entry, ...seededCurrent.ledger].slice(0, 24),
      };
    });

    return entry.id;
  }

  function refundCredits(requiredCredits: number, description: string, actionKey: string) {
    const entry = createLedgerEntry({
      type: "refund",
      description,
      creditsDelta: requiredCredits,
      actionKey,
    });

    setWallet((current) => {
      const seededCurrent = seedTestCreditsIfNeeded(current, auth.email);

      return {
        availableCredits: seededCurrent.availableCredits + requiredCredits,
        ledger: [entry, ...seededCurrent.ledger].slice(0, 24),
      };
    });

    return entry.id;
  }

  function applyRecharge(amountUsd: number) {
    const quote = getRechargeQuote(amountUsd);
    const entry = createLedgerEntry({
      type: "recharge",
      description: `recharged ${formatUsd(quote.amountUsd)} and unlocked ${formatCredits(quote.totalCredits)} credits`,
      creditsDelta: quote.totalCredits,
      amountUsd: quote.amountUsd,
      taxUsd: quote.taxUsd,
      totalChargeUsd: quote.totalChargeUsd,
      bonusCredits: quote.bonusCredits,
    });

    setWallet((current) => {
      const seededCurrent = seedTestCreditsIfNeeded(current, auth.email);

      return {
        availableCredits: seededCurrent.availableCredits + quote.totalCredits,
        ledger: [entry, ...seededCurrent.ledger].slice(0, 24),
      };
    });

    toast.success(`${formatCredits(quote.totalCredits)} credits added.`);
    closePaywall();
  }

  return (
    <CreditsContext.Provider
      value={{
        availableCredits: effectiveWallet.availableCredits,
        ledger: effectiveWallet.ledger,
        openPaywall,
        canAfford,
        spendCredits,
        refundCredits,
      }}
    >
      {children}
      <Modal isOpen={Boolean(paywallIntent)} onOpenChange={(open) => !open && closePaywall()} size="2xl">
        <ModalContent className="border border-white/70 bg-[rgba(255,255,255,0.96)] shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
          {(close) => (
            <>
              <ModalHeader className="flex flex-col gap-2 bg-white/80">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4DA6FF]/12 text-[#1D4ED8]">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-[#2B5F95]">credits</p>
                    <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[#0A0F1A]">
                      top up to keep building
                    </h2>
                  </div>
                </div>
              </ModalHeader>
              <ModalBody className="gap-5 pb-2 pt-3">
                <div className="rounded-[24px] border border-blue-100 bg-[linear-gradient(135deg,rgba(239,246,255,0.96),rgba(219,234,254,0.86))] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.22em] text-[#2B5F95]">available now</p>
                      <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#0A0F1A]">
                        {formatCredits(effectiveWallet.availableCredits)} credits
                      </p>
                    </div>
                    {paywallIntent?.requiredCredits ? (
                      <Chip color="primary" variant="flat">
                        need {formatCredits(paywallIntent.requiredCredits)} credits
                      </Chip>
                    ) : null}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[#0A0F1A]/66">
                    {paywallIntent?.actionLabel
                      ? `${paywallIntent.actionLabel} is locked until you add more credits.`
                      : "add credits now, then jump right back into generation."}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  {presetRechargeAmounts.map((amount) => {
                    const presetQuote = getRechargeQuote(amount);
                    const selected = selectedAmount === amount;

                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => {
                          setSelectedAmount(amount);
                          setCustomAmount(String(amount));
                        }}
                        className={`rounded-[22px] border p-4 text-left transition ${
                          selected
                            ? "border-[#4DA6FF]/40 bg-[#4DA6FF]/10 shadow-[0_18px_38px_rgba(77,166,255,0.14)]"
                            : "border-white/80 bg-white/78 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_rgba(148,163,184,0.12)]"
                        }`}
                      >
                        <p className="text-xs uppercase tracking-[0.22em] text-[#2B5F95]">{formatUsd(amount)}</p>
                        <p className="mt-3 text-lg font-semibold tracking-[-0.04em] text-[#0A0F1A]">
                          {formatCredits(presetQuote.totalCredits)} credits
                        </p>
                        <p className="mt-2 text-xs leading-5 text-[#0A0F1A]/60">
                          {presetQuote.bonusCredits > 0
                            ? `includes ${formatCredits(presetQuote.bonusCredits)} bonus credits`
                            : "no bonus on this top-up"}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-[24px] border border-white/70 bg-white/78 p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-xl">
                      <p className="text-xs uppercase tracking-[0.22em] text-[#2B5F95]">custom recharge</p>
                      <p className="mt-2 text-sm leading-6 text-[#0A0F1A]/64">
                        minimum recharge is {formatUsd(10)}. every full {formatUsd(10)} step starting at {formatUsd(20)} unlocks another 500 bonus credits.
                      </p>
                    </div>
                    <div className="w-full max-w-[220px]">
                      <Input
                        type="number"
                        min={10}
                        step={1}
                        value={customAmount}
                        onValueChange={(value) => {
                          setCustomAmount(value);
                          const nextAmount = Number.parseInt(value || "0", 10);
                          if (!Number.isNaN(nextAmount) && nextAmount >= 10) {
                            setSelectedAmount(nextAmount);
                          }
                        }}
                        label="amount in usd"
                        classNames={{
                          inputWrapper: "border border-slate-200 bg-white",
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[22px] border border-white/70 bg-white/82 p-4">
                    <div className="flex items-center gap-2 text-[#2B5F95]">
                      <Coins className="h-4 w-4" />
                      <p className="text-xs uppercase tracking-[0.2em]">credits added</p>
                    </div>
                    <p className="mt-3 text-xl font-semibold tracking-[-0.04em] text-[#0A0F1A]">
                      {formatCredits(rechargeQuote.totalCredits)}
                    </p>
                    <p className="mt-2 text-sm text-[#0A0F1A]/60">
                      base {formatCredits(rechargeQuote.baseCredits)} + bonus {formatCredits(rechargeQuote.bonusCredits)}
                    </p>
                  </div>
                  <div className="rounded-[22px] border border-white/70 bg-white/82 p-4">
                    <div className="flex items-center gap-2 text-[#2B5F95]">
                      <ReceiptText className="h-4 w-4" />
                      <p className="text-xs uppercase tracking-[0.2em]">tax</p>
                    </div>
                    <p className="mt-3 text-xl font-semibold tracking-[-0.04em] text-[#0A0F1A]">
                      {formatUsd(rechargeQuote.taxUsd)}
                    </p>
                    <p className="mt-2 text-sm text-[#0A0F1A]/60">18% added on every recharge</p>
                  </div>
                  <div className="rounded-[22px] border border-white/70 bg-white/82 p-4">
                    <div className="flex items-center gap-2 text-[#2B5F95]">
                      <Sparkles className="h-4 w-4" />
                      <p className="text-xs uppercase tracking-[0.2em]">total today</p>
                    </div>
                    <p className="mt-3 text-xl font-semibold tracking-[-0.04em] text-[#0A0F1A]">
                      {formatUsd(rechargeQuote.totalChargeUsd)}
                    </p>
                    <p className="mt-2 text-sm text-[#0A0F1A]/60">simulated checkout for now</p>
                  </div>
                </div>

                <div className="rounded-[24px] border border-amber-200 bg-amber-50/80 p-4 text-sm leading-6 text-amber-900">
                  creative brief generation costs 20 credits. landing page generation costs 100 credits.
                </div>
              </ModalBody>
              <ModalFooter className="bg-white/80">
                <PitchButton variant="light" onPress={close}>
                  not now
                </PitchButton>
                <PitchButton
                  onPress={() => applyRecharge(selectedAmount)}
                >
                  add {formatCredits(rechargeQuote.totalCredits)} credits
                </PitchButton>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </CreditsContext.Provider>
  );
}

export function useCredits() {
  const context = useContext(CreditsContext);

  if (!context) {
    throw new Error("useCredits must be used inside CreditsProvider.");
  }

  return context;
}
