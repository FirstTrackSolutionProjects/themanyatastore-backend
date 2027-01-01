export type UserRole = 'customer' | 'partner' | 'super_admin';
export type PartnerApprovalStatus = 'pending' | 'approved' | 'suspended';
export type OrderStatus = 'placed' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';
export type TicketCategory = 'product' | 'payout' | 'order' | 'technical' | 'other';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  profileImageUrl?: string | null;
  referralCode?: string | null;
  rewardPoints?: number;
  partnerProfile?: {
    id: number;
    businessName: string;
    approvalStatus: PartnerApprovalStatus;
  } | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
