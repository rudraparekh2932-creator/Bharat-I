import { Car, Crosshair, Heart, Landmark, Shield, Siren, X } from 'lucide-react';
import { CityId, HudSnapshot } from '../types/game';

const SHOP_HEADERS_BY_CITY: Record<
  CityId,
  { gun: string; car: string; paan: string; bank: string }
> = {
  mumbai: {
    gun: 'Sharma Gun House',
    car: 'Bombay Motors Showroom',
    paan: 'Banarasi Paan Bhandar',
    bank: 'Reserve Bank of Bombay',
  },
  ahmedabad: {
    gun: 'Patel Arms House',
    car: 'Sabarmati Motors',
    paan: 'Amdavadi Paan Darbar',
    bank: 'Sabarmati State Bank',
  },
  kochi: {
    gun: 'Fort Arms Cochin',
    car: 'Malabar Motors Kochi',
    paan: 'Kochi Betel & Paan',
    bank: 'Travancore Cochin Bank',
  },
  delhi: {
    gun: 'Capital Gun House',
    car: 'Delhi Motors CP',
    paan: 'Chandni Paan Bhandar',
    bank: 'Reserve Bank of India',
  },
  chennai: {
    gun: 'Marina Arms & Defence',
    car: 'Madras Motors Anna Salai',
    paan: 'Mylapore Betel & Paan',
    bank: 'Madras Presidency Bank',
  },
  thiruvananthapuram: {
    gun: 'Travancore Arms House',
    car: 'Kowdiar Motors Kerala',
    paan: 'Chalai Paan Bhandar',
    bank: 'State Bank of Travancore',
  },
};

interface ShopModalProps {
  hud: HudSnapshot;
  onBuyGunItem: (itemId: 'ammo_pistol' | 'ammo_ak47' | 'ammo_rpg' | 'armor' | 'full_pack') => void;
  onBuyCarItem: (itemId: 'auto' | 'bullet' | 'taxi' | 'suv' | 'repair') => void;
  onBuyPaanItem: (itemId: 'meetha' | 'banarasi' | 'combo') => void;
  onBankAction: (
    action:
      | 'deposit_1k'
      | 'deposit_5k'
      | 'deposit_all'
      | 'withdraw_1k'
      | 'withdraw_5k'
      | 'withdraw_all'
      | 'loan_5k'
      | 'repay_loan'
      | 'rob_vault',
  ) => void;
  onClose: () => void;
}

export function ShopModal({
  hud,
  onBuyGunItem,
  onBuyCarItem,
  onBuyPaanItem,
  onBankAction,
  onClose,
}: ShopModalProps) {
  const shop = hud.activeShop;
  if (!shop) return null;

  const isGun = shop === 'gun';
  const isCar = shop === 'car';
  const isPaan = shop === 'paan';
  const isBank = shop === 'bank';
  const shopNames = SHOP_HEADERS_BY_CITY[hud.cityId] ?? SHOP_HEADERS_BY_CITY.mumbai;

  const headerBorder = isGun
    ? 'border-amber-500/40'
    : isCar
      ? 'border-sky-400/40'
      : isBank
        ? 'border-yellow-400/45'
        : 'border-emerald-400/40';

  const badgeColor = isGun
    ? 'text-amber-400'
    : isCar
      ? 'text-sky-400'
      : isBank
        ? 'text-yellow-300'
        : 'text-emerald-400';

  const fullHealth = hud.health >= hud.maxHealth;
  const fullArmor = hud.armor >= hud.maxArmor;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-2.5 sm:p-4"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
      }}
      onClick={onClose}
    >
      <div
        className={`max-h-[90dvh] w-full max-w-lg overflow-y-auto touch-pan-y rounded border ${headerBorder} bg-[#101318] p-3.5 sm:p-5 text-[#f2eee4] shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Shop Header */}
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-white/15 bg-[#181c23]">
              {isGun && <Crosshair className="h-5 w-5 text-amber-400" />}
              {isCar && <Car className="h-5 w-5 text-sky-400" />}
              {isPaan && <Heart className="h-5 w-5 text-emerald-400" />}
              {isBank && <Landmark className="h-5 w-5 text-yellow-300" />}
            </div>
            <div className="min-w-0">
              <div className={`truncate text-[10px] font-bold tracking-widest uppercase ${badgeColor}`}>
                {isGun && 'Weapons & Ammunition'}
                {isCar && 'Showroom & Garage'}
                {isPaan && 'Street Healing Kiosk · Alive Only'}
                {isBank && 'Vault Savings · Loans · Heist'}
              </div>
              <h2 className="truncate text-base sm:text-lg font-black tracking-wide uppercase">
                {isGun && shopNames.gun}
                {isCar && shopNames.car}
                {isPaan && shopNames.paan}
                {isBank && shopNames.bank}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shop"
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border border-white/15 bg-[#191d24] px-3 py-2 text-xs font-bold text-[#c7c2b6] hover:bg-[#232933] cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">CLOSE [E]</span>
            <span className="sm:hidden">CLOSE</span>
          </button>
        </div>

        {/* Player Wallet & Status Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-white/10 bg-[#161a21] px-3 py-2 text-xs">
          <div className="flex items-center gap-3 font-bold tabular-nums">
            <span className="text-[#84c47c]">CASH ₹{hud.money.toLocaleString('en-IN')}</span>
            <span className="text-white/25">·</span>
            <span className="text-yellow-300">BANK ₹{hud.bankBalance.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center gap-4 tabular-nums font-semibold text-[#d9d4c7]">
            <span className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-emerald-400" />
              HP {hud.health}/{hud.maxHealth}
            </span>
            <span className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-sky-400" />
              ARMOR {hud.armor}/{hud.maxArmor}
            </span>
          </div>
        </div>

        {/* Shop Menu Items */}
        <div className="mt-4 flex flex-col gap-2">
          {isGun && (
            <>
              <ShopRow
                title="Desi 9mm Pistol Ammo (+36 Rounds)"
                sub={`Current Reserve: ${hud.inventory.pistol.reserve}`}
                price={250}
                money={hud.money}
                onBuy={() => onBuyGunItem('ammo_pistol')}
              />
              <ShopRow
                title="AK-47 Rifle Ammo (+60 Rounds)"
                sub={`Current Reserve: ${hud.inventory.ak47.reserve}`}
                price={500}
                money={hud.money}
                onBuy={() => onBuyGunItem('ammo_ak47')}
              />
              <ShopRow
                title="RPG-7 Rockets (+3 Warheads)"
                sub={`Current Reserve: ${hud.inventory.rpg.reserve}`}
                price={900}
                money={hud.money}
                onBuy={() => onBuyGunItem('ammo_rpg')}
              />
              <ShopRow
                title={`Kevlar Bulletproof Vest (Full ${hud.maxArmor} Armor)`}
                sub={fullArmor ? 'Armor already full' : 'Absorbs 65% of incoming gunfire'}
                price={650}
                money={hud.money}
                disabled={fullArmor}
                onBuy={() => onBuyGunItem('armor')}
              />
              <ShopRow
                title="Full Armory Restock + Kevlar Vest"
                sub="+36 9mm · +90 AK-47 · +4 RPG · Full Armor"
                price={1400}
                money={hud.money}
                onBuy={() => onBuyGunItem('full_pack')}
              />
            </>
          )}

          {isCar && (
            <>
              <ShopRow
                title="Bajaj Auto-Rickshaw (Kaali-Peeli)"
                sub="Agile 3-wheeler delivered to plaza bay"
                price={1200}
                money={hud.money}
                onBuy={() => onBuyCarItem('auto')}
              />
              <ShopRow
                title="Royal Bullet 350 Cruiser"
                sub="Fast two-wheeler built for tight alley escapes"
                price={1800}
                money={hud.money}
                onBuy={() => onBuyCarItem('bullet')}
              />
              <ShopRow
                title="Kaali-Peeli Premier Padmini Taxi"
                sub="Classic Mumbai cab with balanced drift handling"
                price={2200}
                money={hud.money}
                onBuy={() => onBuyCarItem('taxi')}
              />
              <ShopRow
                title="Desi Scorpio 4x4 SUV"
                sub="Heavy ramming power & high armor durability"
                price={3500}
                money={hud.money}
                onBuy={() => onBuyCarItem('suv')}
              />
              <ShopRow
                title="Repair Nearby Vehicle (100% HP)"
                sub="Fixes the closest damaged vehicle within 25m"
                price={400}
                money={hud.money}
                onBuy={() => onBuyCarItem('repair')}
              />
            </>
          )}

          {isPaan && (
            <>
              <div className="rounded border border-emerald-500/25 bg-emerald-950/35 px-3 py-2 text-[11px] font-medium text-emerald-200">
                Heals your HP while alive. Paan cannot revive you after being Wasted — hospital respawn still applies.
              </div>
              <ShopRow
                title="Meetha Paan (+35 HP)"
                sub="Sweet gulkand & cardamom quick heal"
                price={150}
                money={hud.money}
                disabled={fullHealth}
                disabledLabel="FULL HP"
                onBuy={() => onBuyPaanItem('meetha')}
              />
              <ShopRow
                title="Special Banarasi Sada Paan (+70 HP)"
                sub="Strong betel leaf tonic for heavy gunfights"
                price={300}
                money={hud.money}
                disabled={fullHealth}
                disabledLabel="FULL HP"
                onBuy={() => onBuyPaanItem('banarasi')}
              />
              <ShopRow
                title="Maharaja Silver-Leaf Paan (Full 100 HP)"
                sub="Restores player health completely to 100%"
                price={450}
                money={hud.money}
                disabled={fullHealth}
                disabledLabel="FULL HP"
                onBuy={() => onBuyPaanItem('combo')}
              />
            </>
          )}

          {isBank && (
            <>
              <div className="rounded border border-yellow-500/25 bg-yellow-950/25 px-3 py-2 text-[11px] font-medium text-yellow-100/90 space-y-1">
                <div>
                  Bank deposits stay 100% safe when Wasted and earn +2% interest every 45 seconds.
                  {hud.bankLoan > 0 && ` Active loan balance: ₹${hud.bankLoan.toLocaleString('en-IN')}.`}
                </div>
                <div className="text-[10px] text-yellow-200/75">
                  Fast Cash: Story Missions (₹4,500–₹50,000) · Rob Vault below (₹12,000–₹22,000) · Takedowns &amp; Drops · Cheat PAISA50 (+₹50,000).
                </div>
              </div>

              {/* Deposit Controls */}
              <div className="rounded border border-white/10 bg-[#171b22] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#f2eee4]">
                  <span>Deposit Cash to Vault Account</span>
                  <span className="text-[#84c47c] tabular-nums">
                    Pocket: ₹{hud.money.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <BankBtn
                    label="₹1,000"
                    disabled={hud.money < 1000}
                    onClick={() => onBankAction('deposit_1k')}
                  />
                  <BankBtn
                    label="₹5,000"
                    disabled={hud.money < 5000}
                    onClick={() => onBankAction('deposit_5k')}
                  />
                  <BankBtn
                    label="Deposit All"
                    disabled={hud.money <= 0}
                    onClick={() => onBankAction('deposit_all')}
                  />
                </div>
              </div>

              {/* Withdraw Controls */}
              <div className="rounded border border-white/10 bg-[#171b22] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#f2eee4]">
                  <span>Withdraw Cash to Pocket</span>
                  <span className="text-yellow-300 tabular-nums">
                    Saved: ₹{hud.bankBalance.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <BankBtn
                    label="₹1,000"
                    disabled={hud.bankBalance < 1000}
                    onClick={() => onBankAction('withdraw_1k')}
                  />
                  <BankBtn
                    label="₹5,000"
                    disabled={hud.bankBalance < 5000}
                    onClick={() => onBankAction('withdraw_5k')}
                  />
                  <BankBtn
                    label="Withdraw All"
                    disabled={hud.bankBalance <= 0}
                    onClick={() => onBankAction('withdraw_all')}
                  />
                </div>
              </div>

              {/* Credit Line / Loan */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded border border-white/10 bg-[#171b22] px-3.5 py-2.5">
                <div>
                  <div className="text-sm font-bold text-[#f2eee4]">
                    {hud.bankLoan > 0 ? 'Repay Credit Loan' : 'Emergency Street Loan (+₹5,000)'}
                  </div>
                  <div className="text-[11px] text-[#9aa3af]">
                    {hud.bankLoan > 0
                      ? `Repay ₹${hud.bankLoan.toLocaleString('en-IN')} from pocket or vault savings`
                      : 'Instant ₹5,000 cash advance (1 loan at a time)'}
                  </div>
                </div>
                {hud.bankLoan > 0 ? (
                  <button
                    type="button"
                    disabled={hud.money + hud.bankBalance < hud.bankLoan}
                    onClick={() => onBankAction('repay_loan')}
                    className={`min-h-[44px] w-full sm:w-auto sm:min-w-[116px] shrink-0 rounded px-3 py-2 text-xs font-extrabold tracking-wider uppercase border tabular-nums ${
                      hud.money + hud.bankBalance < hud.bankLoan
                        ? 'border-white/10 bg-[#1e222a] text-[#6b7280] cursor-not-allowed'
                        : 'border-emerald-400/50 bg-emerald-400 text-[#0c1410] hover:bg-emerald-300 cursor-pointer'
                    }`}
                  >
                    Repay ₹{hud.bankLoan.toLocaleString('en-IN')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onBankAction('loan_5k')}
                    className="min-h-[44px] w-full sm:w-auto sm:min-w-[116px] shrink-0 rounded px-3 py-2 text-xs font-extrabold tracking-wider uppercase border border-sky-400/50 bg-sky-400 text-[#0c131a] hover:bg-sky-300 cursor-pointer tabular-nums"
                  >
                    Borrow ₹5,000
                  </button>
                )}
              </div>

              {/* High-Stakes Armored Vault Heist */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded border border-red-500/40 bg-red-950/35 px-3.5 py-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-black text-red-200">
                    <Siren className="h-4 w-4 text-red-400" />
                    <span>Rob Armored Bank Vault</span>
                  </div>
                  <div className="text-[11px] text-red-200/75">
                    {hud.bankHeistCooldownSec > 0
                      ? `Vault lockdown active — ready in ${hud.bankHeistCooldownSec}s`
                      : 'Loot ₹12,000–₹22,000 cash · Triggers 4-Star Police Response'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={hud.bankHeistCooldownSec > 0}
                  onClick={() => onBankAction('rob_vault')}
                  className={`min-h-[44px] w-full sm:w-auto sm:min-w-[116px] shrink-0 rounded px-3 py-2 text-xs font-black tracking-wider uppercase border tabular-nums ${
                    hud.bankHeistCooldownSec > 0
                      ? 'border-white/10 bg-[#1e222a] text-[#6b7280] cursor-not-allowed'
                      : 'border-red-400/70 bg-red-600 text-white hover:bg-red-500 cursor-pointer'
                  }`}
                >
                  {hud.bankHeistCooldownSec > 0 ? `${hud.bankHeistCooldownSec}s` : 'Crack Vault'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function BankBtn({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[44px] rounded px-2 py-2 text-[11px] sm:text-xs font-extrabold tracking-wider uppercase border tabular-nums ${
        disabled
          ? 'border-white/10 bg-[#1e222a] text-[#6b7280] cursor-not-allowed'
          : 'border-yellow-400/50 bg-[#e6b347] text-[#101215] hover:bg-[#f0c25d] cursor-pointer'
      }`}
    >
      {label}
    </button>
  );
}

interface ShopRowProps {
  title: string;
  sub: string;
  price: number;
  money: number;
  disabled?: boolean;
  disabledLabel?: string;
  onBuy: () => void;
}

function ShopRow({
  title,
  sub,
  price,
  money,
  disabled,
  disabledLabel,
  onBuy,
}: ShopRowProps) {
  const canAfford = money >= price;
  const blocked = Boolean(disabled) || !canAfford;

  return (
    <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center min-[380px]:justify-between gap-2.5 sm:gap-3 rounded border border-white/10 bg-[#171b22] px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="text-sm font-bold text-[#f2eee4]">{title}</div>
        <div className="text-[11px] text-[#9aa3af]">{sub}</div>
      </div>
      <button
        type="button"
        disabled={blocked}
        onClick={onBuy}
        className={`min-h-[44px] w-full min-[380px]:w-auto min-[380px]:min-w-[96px] shrink-0 rounded px-3 py-2 text-xs font-extrabold tracking-wider uppercase border tabular-nums ${
          blocked
            ? 'border-white/10 bg-[#1e222a] text-[#6b7280] cursor-not-allowed'
            : 'border-amber-400/50 bg-[#e6b347] text-[#101215] hover:bg-[#f0c25d] cursor-pointer'
        }`}
      >
        {disabled ? (disabledLabel ?? 'FULL') : `₹${price.toLocaleString('en-IN')}`}
      </button>
    </div>
  );
}
