import {
  Briefcase01Icon,
  ChartLineData01Icon,
  Coins01Icon,
  Diamond01Icon,
  Globe02Icon,
  Layers01Icon,
  MoneyBag01Icon,
  PieChartIcon,
  Rocket01Icon,
  Shield01Icon,
  StarIcon,
  Target01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';

export interface PortfolioIconOption {
  id: string;
  label: string;
  icon: typeof Briefcase01Icon;
}

export const PORTFOLIO_ICONS: PortfolioIconOption[] = [
  { id: 'briefcase', label: 'Briefcase', icon: Briefcase01Icon },
  { id: 'wallet', label: 'Wallet', icon: Wallet01Icon },
  { id: 'chart', label: 'Chart', icon: ChartLineData01Icon },
  { id: 'coins', label: 'Coins', icon: Coins01Icon },
  { id: 'moneybag', label: 'Fund', icon: MoneyBag01Icon },
  { id: 'pie', label: 'Allocation', icon: PieChartIcon },
  { id: 'layers', label: 'Layers', icon: Layers01Icon },
  { id: 'target', label: 'Target', icon: Target01Icon },
  { id: 'rocket', label: 'Growth', icon: Rocket01Icon },
  { id: 'shield', label: 'Safe', icon: Shield01Icon },
  { id: 'globe', label: 'Global', icon: Globe02Icon },
  { id: 'diamond', label: 'Core', icon: Diamond01Icon },
  { id: 'star', label: 'Star', icon: StarIcon },
];

export function getPortfolioIcon(iconId?: string): typeof Briefcase01Icon {
  return PORTFOLIO_ICONS.find((item) => item.id === iconId)?.icon ?? Briefcase01Icon;
}
