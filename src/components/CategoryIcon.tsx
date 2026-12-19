import {
  Utensils,
  TrainFront,
  BedDouble,
  Ticket,
  ShoppingBag,
  MoreHorizontal,
} from 'lucide-react';
import { ExpenseCategory } from '../types';

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: ExpenseCategory;
  className?: string;
}) {
  switch (category) {
    case 'food':
      return <Utensils className={className} />;
    case 'transport':
      return <TrainFront className={className} />;
    case 'lodging':
      return <BedDouble className={className} />;
    case 'ticket':
      return <Ticket className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    default:
      return <MoreHorizontal className={className} />;
  }
}
