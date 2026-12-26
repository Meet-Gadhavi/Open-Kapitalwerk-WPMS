import {
  Award01Icon,
  BankIcon,
  Book02Icon,
  Briefcase01Icon,
  Car01Icon,
  Coins01Icon,
  CreditCardIcon,
  FlashIcon,
  GiftIcon,
  HealthIcon,
  Home04Icon,
  Invoice01Icon,
  LaptopIcon,
  MoneyBag02Icon,
  PiggyBankIcon,
  ShoppingBag01Icon,
  Wallet02Icon,
  Wifi01Icon,
} from '@hugeicons/core-free-icons';

export interface AccountIconOption {
  id: string;
  label: string;
  icon: typeof BankIcon;
}

export const ACCOUNT_ICON_OPTIONS: AccountIconOption[] = [
  { id: 'bank', label: 'Bank / Salary', icon: BankIcon },
  { id: 'coins', label: 'Pocket Money', icon: Coins01Icon },
  { id: 'money-bag', label: 'Income / Profit', icon: MoneyBag02Icon },
  { id: 'piggy-bank', label: 'Savings', icon: PiggyBankIcon },
  { id: 'wallet', label: 'Wallet', icon: Wallet02Icon },
  { id: 'briefcase', label: 'Business', icon: Briefcase01Icon },
  { id: 'laptop', label: 'Freelance', icon: LaptopIcon },
  { id: 'gift', label: 'Bonus / Gift', icon: GiftIcon },
  { id: 'award', label: 'Dividend / Award', icon: Award01Icon },
  { id: 'home', label: 'House Expense', icon: Home04Icon },
  { id: 'credit-card', label: 'Loan / EMI', icon: CreditCardIcon },
  { id: 'invoice', label: 'Bill / Tax', icon: Invoice01Icon },
  { id: 'car', label: 'Vehicle', icon: Car01Icon },
  { id: 'shopping-bag', label: 'Shopping', icon: ShoppingBag01Icon },
  { id: 'wifi', label: 'Internet', icon: Wifi01Icon },
  { id: 'flash', label: 'Electricity', icon: FlashIcon },
  { id: 'health', label: 'Medical', icon: HealthIcon },
  { id: 'book', label: 'Education', icon: Book02Icon },
];

export function getAccountIcon(iconId?: string): typeof BankIcon {
  return (
    ACCOUNT_ICON_OPTIONS.find((opt) => opt.id === iconId)?.icon ?? Wallet02Icon
  );
}
