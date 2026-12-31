export type Discount = {id: string; percentage: number; discountType: string; applicableServiceIds: string[]};
export type Service = {id: string; name: string; price: number; duration?: string; description?: string; gender?: string; category?: string};
export type Combo = {id: string; name: string; price?: number; comboPrice?: number; originalTotal?: number; description?: string; totalDuration?: string; totalDurationMinutes?: number; genderTags?: string[]; services?: Service[]};
export type Review = {id: string; userName: string; rating: number; comment?: string; verified?: boolean; createdAt?: unknown; partnerReply?: string | null};
export type Chair = {chairNumber: number | string; barberName: string; experience?: string; gender?: 'M' | 'F' | null};
export type Salon = {
  id: string; name: string; shopName: string; slug: string; about?: string; address?: string; area?: string; city?: string; pincode?: string;
  latitude?: number | null; longitude?: number | null; distanceKm?: number; images?: string[]; imageTags?: string[]; heroImageIndex?: number;
  amenities?: {name: string}[]; minPrice?: number; serviceCategories?: string[]; averageRating?: number; reviewCount?: number; weeklyOff?: string[]; chairs?: Chair[];
  workingHours?: {from: string; to: string}; activeDiscount?: Discount | null; activeDiscounts?: Discount[];
  services?: Service[]; combos?: Combo[]; categories?: {name: string; gender: string; order: number}[]; reviews?: Review[]; phone?: string;
};
export type Status = 'pending' | 'confirmed' | 'arrived' | 'completed' | 'cancelled' | 'rejected' | 'expired' | 'no_show' | 'rescheduled' | 'reschedule_requested';
export type Booking = {
  id: string; salonId: string; salonName: string; salonPhone?: string | null; salonAddress?: string; salonCity?: string; latitude?: number | null; longitude?: number | null;
  services: {id: string; name: string; price: number; memberPrice?: number; duration?: string; isCombo?: boolean; totalDurationMinutes?: number}[];
  date: string; timeSlot: string; chairNumber?: string | null; barberName?: string | null; anyProfessional?: boolean; lockDurationMin?: number;
  status: Status; paymentStatus: string; pendingUntil?: string | null; originalTotal: number; finalTotal: number; advanceAmount: number; remainingAmount: number;
  appliedCoupon?: {code: string; discountAmount: number} | null; isMembership?: boolean; planName?: string; isEdgeSlot?: boolean;
  otpUnlockAt?: string; refundAmount?: number; refundStatus?: string; rejectionReason?: string; cancellationReason?: string;
  rescheduleRequest?: {newDate: string; newTime: string; status: string} | null;
};
export type Usage = {remaining: number; userLimit: number; userRemaining: number; resetsAt: string};
export type Looks = {styles: {id: string; gender: 'women' | 'men'; name: string; detail: string}[]; colours: {id: string; name: string; hex: string}[]; usage: Usage; ready?: boolean};
export type Me = {uid: string; firstName: string; lastName: string; name: string; email: string | null; emailVerified?: boolean; phone: string; profilePicture: string | null};
export type Membership = {
  purchaseId: string; plan: {id: string; name: string}; salon: {id: string; name: string; logo: string | null; area?: string; city?: string; phone?: string | null} | null;
  status: string; startDate: string; expiryDate: string; balanceDue: number; credits: {available: number}; cashbackBalance: number;
  visitsUsed: number; visitsRemaining: number | null; benefits: string[]; bookable: boolean;
  memberServices?: {serviceId: string; name: string; originalPrice: number; memberPrice: number; discountPct: number; usesLeft: number | null}[];
};
export type Note = {id: string; type: string; title: string; body: string; bookingId?: string; read: boolean; createdAt?: unknown};
