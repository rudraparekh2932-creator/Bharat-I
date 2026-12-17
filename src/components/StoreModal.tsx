import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Coins,
  CreditCard,
  Crown,
  ExternalLink,
  Loader2,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import {
  HudSnapshot,
  STORE_PACKS,
  StoreCategory,
  StorePack,
  StorePackId,
  StoreReceipt,
} from '../types/game';

interface StoreModalProps {
  hud: HudSnapshot;
  externalReceipt?: StoreReceipt | null;
  externalNotice?: string | null;
  onClearExternalAlerts?: () => void;
  onPurchase: (packId: StorePackId, method: 'sandbox_iap' | 'bharat_coins') => StoreReceipt | null;
  onClose: () => void;
}

type StoreTab = StoreCategory | 'receipts';

interface GatewayStatus {
  loaded: boolean;
  cardGatewayConfigured: boolean;
  provider: string;
}

const STORE_TABS: { id: StoreTab; label: string }[] = [
  { id: 'all', label: 'All Items' },
  { id: 'passes', label: 'VIP & Passes' },
  { id: 'currency', label: 'Cash & Coins' },
  { id: 'drops', label: 'Air-Drops' },
  { id: 'receipts', label: 'Receipts' },
];

export function StoreModal({
  hud,
  externalReceipt,
  externalNotice,
  onClearExternalAlerts,
  onPurchase,
  onClose,
}: StoreModalProps) {
  const [activeTab, setActiveTab] = useState<StoreTab>('all');
  const [checkoutPack, setCheckoutPack] = useState<StorePack | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<StoreReceipt | null>(null);
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatus>({
    loaded: false,
    cardGatewayConfigured: false,
    provider: 'Stripe Card Checkout',
  });
  const [creatingCheckout, setCreatingCheckout] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);

  useEffect(() => {
    if (!hud.storeOpen) return;
    let cancelled = false;

    fetch('/api/payments/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cardGatewayConfigured?: boolean; provider?: string } | null) => {
        if (cancelled || !data) return;
        setGatewayStatus({
          loaded: true,
          cardGatewayConfigured: Boolean(data.cardGatewayConfigured),
          provider: data.provider || 'Stripe Card Checkout',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setGatewayStatus((prev) => ({ ...prev, loaded: true, cardGatewayConfigured: false }));
      });

    return () => {
      cancelled = true;
    };
  }, [hud.storeOpen]);

  if (!hud.storeOpen) return null;

  const displayedReceipt = confirmedReceipt ?? externalReceipt ?? null;

  const filteredPacks =
    activeTab === 'all'
      ? STORE_PACKS
      : activeTab === 'receipts'
        ? []
        : STORE_PACKS.filter((p) => p.category === activeTab);

  const openCheckoutSheet = (pack: StorePack) => {
    setConfirmedReceipt(null);
    onClearExternalAlerts?.();
    setCheckoutUrl(null);
    setCardError(null);
    setCheckoutPack(pack);
  };

  const handleConfirmSandboxBuy = () => {
    if (!checkoutPack) return;
    const receipt = onPurchase(checkoutPack.id, 'sandbox_iap');
    setCheckoutPack(null);
    setCheckoutUrl(null);
    setCardError(null);
    if (receipt) {
      setConfirmedReceipt(receipt);
    }
  };

  const handleCreateStripeSession = async () => {
    if (!checkoutPack || creatingCheckout) return;
    setCreatingCheckout(true);
    setCardError(null);
    setCheckoutUrl(null);

    try {
      const response = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId: checkoutPack.id }),
      });

      const payload = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.checkoutUrl) {
        setCardError(payload.error || 'Unable to start card checkout session.');
      } else {
        setCheckoutUrl(payload.checkoutUrl);
      }
    } catch {
      setCardError('Network error reaching payment server.');
    } finally {
      setCreatingCheckout(false);
    }
  };

  const handleCoinRedeem = (pack: StorePack) => {
    onClearExternalAlerts?.();
    const receipt = onPurchase(pack.id, 'bharat_coins');
    if (receipt) {
      setConfirmedReceipt(receipt);
    }
  };

  const getPackIcon = (pack: StorePack) => {
    if (pack.id === 'vip_gold_pass') return <Crown className="h-4 w-4 text-[#e6b347]" />;
    if (pack.category === 'passes') return <Sparkles className="h-4 w-4 text-[#e6b347]" />;
    if (pack.category === 'currency') return <Wallet className="h-4 w-4 text-[#84c47c]" />;
    if (pack.vehicleDrop) return <Truck className="h-4 w-4 text-sky-400" />;
    return <Package className="h-4 w-4 text-[#f59e0b]" />;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#080a0d]/85 p-2.5 sm:p-5"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
      }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded border border-[#e6b347]/35 bg-[#101318] text-[#f4f0e6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Store Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#14181f] px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded border border-[#e6b347]/40 bg-[#1b2029]">
              <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5 text-[#e6b347]" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[10px] font-bold tracking-[0.2em] text-[#e6b347] uppercase">
                Bharat I · 6-City Storefront
              </div>
              <h2 className="truncate text-base sm:text-xl font-black tracking-wide uppercase">
                Bharat Marketplace
              </h2>
            </div>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-2.5 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 rounded border border-white/10 bg-[#0e1116] px-2.5 sm:px-3 py-1.5 text-xs">
              <div>
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Street Cash
                </div>
                <div className="tabular-nums font-black text-[#84c47c]">
                  ₹{hud.money.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div>
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Bharat Coins
                </div>
                <div className="flex items-center gap-1 tabular-nums font-black text-[#f4c554]">
                  <Coins className="h-3.5 w-3.5 text-[#e6b347]" />
                  {hud.bharatCoins.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="hidden sm:block h-6 w-px bg-white/10" />
              <div className="hidden sm:block">
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Status
                </div>
                <div
                  className={`font-black uppercase ${
                    hud.vipUnlocked ? 'text-[#e6b347]' : 'text-[#c8c1b4]'
                  }`}
                >
                  {hud.vipUnlocked ? 'Gold VIP' : 'Standard'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Store"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-white/15 bg-[#1b2028] px-3 py-2 text-xs font-bold tracking-wider text-[#d8d1c5] uppercase hover:bg-[#262d38] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* Category Filter Navigation + Payment Trust Notice */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 border-b border-white/10 bg-[#12161c] px-3.5 py-2 sm:px-6 sm:py-2.5">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
            {STORE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCheckoutPack(null);
                    setCheckoutUrl(null);
                    setCardError(null);
                  }}
                  className={`min-h-[44px] shrink-0 rounded border px-3 py-2 text-xs font-bold tracking-wider uppercase transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#e6b347] bg-[#e6b347] text-[#111317]'
                      : 'border-white/12 bg-[#181d25] text-[#c8c1b4] hover:border-white/30 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'receipts' && hud.storeReceipts.length > 0
                    ? ` (${hud.storeReceipts.length})`
                    : ''}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9ea6b2]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#84c47c]" />
            <span className="truncate sm:whitespace-normal">
              {gatewayStatus.cardGatewayConfigured
                ? 'Stripe Hosted Card Checkout Active · Visa / Mastercard / RuPay'
                : 'Credit/Debit Card Gateway Ready (Server STRIPE_SECRET_KEY Required) + Sandbox'}
            </span>
          </div>
        </div>

        {/* Scrollable Store Body */}
        <div className="flex-1 overflow-y-auto touch-pan-y p-3.5 sm:p-6 space-y-4 sm:space-y-5">
          {/* Active Order Confirmation Receipt Banner */}
          {displayedReceipt && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#84c47c]/45 bg-[#132216] px-4 py-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#84c47c]" />
                <div>
                  <div className="font-black tracking-wide text-[#b9f3b3] uppercase">
                    Order #{displayedReceipt.orderId} Confirmed — {displayedReceipt.title}
                  </div>
                  <div className="mt-0.5 text-[#d7e8d6]">
                    {displayedReceipt.summary} · Paid: {displayedReceipt.paidLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedReceipt(null);
                  onClearExternalAlerts?.();
                }}
                className="min-h-[44px] w-full sm:w-auto rounded border border-white/15 bg-[#1a2c1e] px-3 py-2 text-xs font-bold uppercase text-[#d7e8d6] hover:bg-[#233b29] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* External / Store Notice */}
          {(externalNotice || (hud.storeNotice && !displayedReceipt)) && (
            <div className="rounded border border-[#e6b347]/40 bg-[#231d12] px-4 py-2.5 text-xs font-semibold text-[#f5d57a]">
              {externalNotice || hud.storeNotice}
            </div>
          )}

          {/* Checkout Sheet: Real Card (Stripe) OR Sandbox Test Mode */}
          {checkoutPack && (
            <div className="rounded border border-[#e6b347]/60 bg-[#171b23] p-4 sm:p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <div className="text-[10px] font-bold tracking-[0.2em] text-[#e6b347] uppercase">
                    Checkout · {checkoutPack.title}
                  </div>
                  <h3 className="mt-0.5 text-base sm:text-lg font-black text-[#f4f0e6]">
                    {checkoutPack.title}
                  </h3>
                  <p className="text-xs text-[#9ea6b2]">{checkoutPack.subtitle}</p>
                </div>
                <div className="text-right">
                  <div className="tabular-nums text-xl font-black text-[#e6b347]">
                    ₹{checkoutPack.priceInr}
                  </div>
                  <div className="tabular-nums text-[11px] font-semibold text-[#9ea6b2]">
                    {checkoutPack.priceUsdLabel} · Server-Verified INR
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded border border-white/10 bg-[#101318] p-3 space-y-1.5">
                  <div className="text-[10px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                    Instant Entitlements
                  </div>
                  {checkoutPack.highlights.map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-[#ece6d9]">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#84c47c]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded border border-white/10 bg-[#101318] p-3 flex flex-col justify-between gap-2">
                  <div className="text-[10px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                    Payment Security
                  </div>
                  <p className="text-[#c8c1b4] leading-relaxed">
                    Real card numbers and 3DS verification are handled strictly on Stripe’s PCI-DSS hosted checkout page—never stored in your browser.
                  </p>
                  <div className="text-[11px] font-semibold text-[#84c47c]">
                    Delivered immediately to your active session upon return
                  </div>
                </div>
              </div>

              {cardError && (
                <div className="flex items-start gap-2 rounded border border-red-500/45 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{cardError}</span>
                </div>
              )}

              {checkoutUrl && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#84c47c]/50 bg-[#142317] px-4 py-3 text-xs">
                  <span className="font-semibold text-[#d7e8d6]">
                    Secure Stripe Checkout session ready for ₹{checkoutPack.priceInr}.
                  </span>
                  <a
                    href={checkoutUrl}
                    target="_top"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded bg-[#84c47c] px-4 py-2 text-xs font-black tracking-wider text-[#0f1710] uppercase hover:bg-[#9ed896]"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Continue to Card Checkout</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutPack(null);
                    setCheckoutUrl(null);
                    setCardError(null);
                  }}
                  className="min-h-[44px] w-full sm:w-auto rounded border border-white/15 bg-[#1e232c] px-4 py-2 text-xs font-bold tracking-wider text-[#d6cfc1] uppercase hover:bg-[#272e3a] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleConfirmSandboxBuy}
                  className="min-h-[44px] w-full sm:w-auto rounded border border-white/20 bg-[#1c212b] px-4 py-2 text-xs font-bold tracking-wider text-[#e9e3d5] uppercase hover:bg-[#272e3b] cursor-pointer whitespace-nowrap"
                >
                  Sandbox Test Unlock
                </button>

                <button
                  type="button"
                  disabled={creatingCheckout}
                  onClick={handleCreateStripeSession}
                  className="flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded bg-[#e6b347] px-5 py-2 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {creatingCheckout ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Preparing Card Checkout...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Pay ₹{checkoutPack.priceInr} with Card</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Receipts View */}
          {activeTab === 'receipts' ? (
            <div className="space-y-3">
              {hud.storeReceipts.length === 0 ? (
                <div className="rounded border border-white/10 bg-[#14181f] p-8 text-center space-y-2">
                  <Receipt className="mx-auto h-7 w-7 text-[#9ea6b2]" />
                  <div className="text-sm font-bold text-[#e9e3d5]">No Store Orders Yet</div>
                  <p className="text-xs text-[#9ea6b2]">
                    Purchased cash bundles, VIP passes, and air-drop receipts will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hud.storeReceipts.map((r) => (
                    <div
                      key={r.orderId}
                      className="rounded border border-white/12 bg-[#14181f] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase">
                        <span className="tabular-nums text-[#e6b347]">Order #{r.orderId}</span>
                        <span className="tabular-nums text-[#9ea6b2]">{r.timestamp}</span>
                      </div>
                      <div className="text-sm font-bold text-[#f4f0e6]">{r.title}</div>
                      <div className="text-xs text-[#84c47c]">{r.summary}</div>
                      <div className="pt-1 text-[11px] text-[#9ea6b2] tabular-nums">
                        Method: {r.paidLabel}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Uniform Store Catalog Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPacks.map((pack) => {
                const isOwned = Boolean(pack.oneTime && hud.ownedStorePacks.includes(pack.id));
                const canAffordCoins =
                  typeof pack.coinCost === 'number' && hud.bharatCoins >= pack.coinCost;

                return (
                  <div
                    key={pack.id}
                    className={`flex flex-col rounded border p-4 transition-transform duration-150 hover:-translate-y-0.5 ${
                      pack.featured
                        ? 'border-[#e6b347]/55 bg-[#171b22]'
                        : 'border-white/12 bg-[#14181f]'
                    }`}
                  >
                    {/* Card Eyebrow & Icon */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[10px] font-bold tracking-[0.18em] text-[#9ea6b2] uppercase">
                        {pack.category === 'passes'
                          ? 'Pass'
                          : pack.category === 'currency'
                            ? 'Currency'
                            : 'Air-Drop'}
                        {pack.tag ? ` · ${pack.tag}` : ''}
                      </div>
                      <div className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#101318]">
                        {getPackIcon(pack)}
                      </div>
                    </div>

                    {/* Title & Subtitle */}
                    <div className="mt-2.5">
                      <h3 className="text-base font-bold leading-snug text-[#f4f0e6]">
                        {pack.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#9ea6b2]">{pack.subtitle}</p>
                    </div>

                    {/* Entitlement Highlights */}
                    <ul className="mt-3.5 space-y-1.5 text-xs text-[#d6cfc1]">
                      {pack.highlights.map((line) => (
                        <li key={line} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e6b347]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Contiguous Bottom Purchase Footer */}
                    <div className="mt-auto pt-4">
                      <div className="flex items-end justify-between gap-2 border-t border-white/10 pt-3">
                        <div>
                          <div className="tabular-nums text-base font-black text-[#f4f0e6]">
                            ₹{pack.priceInr}
                          </div>
                          <div className="tabular-nums text-[10px] font-semibold text-[#9ea6b2]">
                            {pack.priceUsdLabel} · Card / Sandbox
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {typeof pack.coinCost === 'number' && !isOwned && (
                            <button
                              type="button"
                              disabled={!canAffordCoins}
                              onClick={() => handleCoinRedeem(pack)}
                              className={`min-h-[44px] flex items-center gap-1 rounded border px-3 py-2 text-xs font-bold uppercase whitespace-nowrap ${
                                canAffordCoins
                                  ? 'border-[#e6b347]/50 bg-[#241f14] text-[#f4c554] hover:bg-[#312918] cursor-pointer'
                                  : 'border-white/10 bg-[#181b21] text-[#6d7582] cursor-not-allowed'
                              }`}
                              title="Redeem with Bharat Coins"
                            >
                              <Coins className="h-3.5 w-3.5" />
                              <span className="tabular-nums">{pack.coinCost}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isOwned}
                            onClick={() => openCheckoutSheet(pack)}
                            className={`min-h-[44px] rounded px-3.5 py-2 text-xs font-black tracking-wider uppercase whitespace-nowrap ${
                              isOwned
                                ? 'border border-[#84c47c]/40 bg-[#152518] text-[#9de394] cursor-default'
                                : 'bg-[#e6b347] text-[#111317] hover:bg-[#f2c65e] cursor-pointer'
                            }`}
                          >
                            {isOwned ? 'Owned' : 'Buy Pack'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Store Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#14181f] px-3.5 py-2.5 sm:px-6 sm:py-3 text-xs text-[#9ea6b2]">
          <div>
            {hud.phase === 'title'
              ? 'Purchases apply immediately when you enter the city.'
              : hud.phase === 'paused'
                ? 'Resume game to see delivered vehicles and buffs.'
                : 'Delivered cash, gear, and vehicles spawn right around you.'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full sm:w-auto rounded border border-white/15 bg-[#1b2028] px-4 py-2 text-xs font-bold tracking-wider text-[#f4f0e6] uppercase hover:bg-[#252c37] cursor-pointer"
          >
            {hud.phase === 'playing' ? 'Back to Streets' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
