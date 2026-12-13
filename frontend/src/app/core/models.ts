// Module 13 - TypeScript interfaces, union types and generics describing the API contract.

export type Role = 'Admin' | 'Pharmacist' | 'Customer';
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'OutForDelivery' | 'Delivered' | 'Cancelled';
export type PrescriptionStatus = 'Pending' | 'Approved' | 'Rejected';
export type PaymentMethod = 'CashOnDelivery' | 'Online';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  phone?: string | null;
  address?: string | null;
  loyaltyPoints: number;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

/** Generic wrapper for paged API results. */
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Category { id: number; name: string; description?: string | null; medicineCount: number; }

export interface Medicine {
  id: number;
  name: string;
  description: string;
  manufacturer: string;
  dosage: string;
  price: number;
  stockQuantity: number;
  lowStockThreshold: number;
  requiresPrescription: boolean;
  expiryDate: string;
  imageUrl?: string | null;
  categoryId: number;
  categoryName: string;
  isActive: boolean;
  isLowStock: boolean;
  isExpired: boolean;
}

export type MedicineForm = Omit<Medicine, 'id' | 'categoryName' | 'isLowStock' | 'isExpired'>;

export interface MedicineQuery {
  search?: string;
  categoryId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: string;
  page?: number;
  pageSize?: number;
  includeInactive?: boolean;
}

export interface CartItem {
  medicineId: number;
  name: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  stockQuantity: number;
  requiresPrescription: boolean;
  lineTotal: number;
}
export interface Cart { items: CartItem[]; subTotal: number; itemCount: number; requiresPrescription: boolean; }

export interface OrderItem { medicineId: number; medicineName: string; imageUrl?: string | null; quantity: number; unitPrice: number; lineTotal: number; }

export interface Order {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  subTotal: number;
  discount: number;
  total: number;
  shippingAddress: string;
  createdAt: string;
  updatedAt?: string | null;
  customerId: number;
  customerName: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  prescriptionId?: number | null;
  requiresPrescription: boolean;
  canCancel: boolean;
  loyaltyPointsUsed: number;
  loyaltyPointsEarned: number;
  items: OrderItem[];
}

export interface PlaceOrderRequest {
  shippingAddress: string;
  paymentMethod: PaymentMethod;
  prescriptionId?: number | null;
  couponCode?: string | null;
  useLoyaltyPoints: boolean;
  simulatePaymentFailure: boolean;
}

export interface ReorderResult { addedCount: number; skipped: string[]; }

export interface Prescription {
  id: number;
  userId: number;
  customerName: string;
  patientName: string;
  doctorName: string;
  originalFileName: string;
  contentType: string;
  status: PrescriptionStatus;
  reviewNote?: string | null;
  uploadedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export interface Coupon { id: number; code: string; description?: string | null; discountPercent: number; expiryDate: string; isActive: boolean; }
export interface CouponValidation { code: string; discountPercent: number; discountAmount: number; message: string; }
export interface AppNotification { id: number; type: string; subject: string; message: string; isRead: boolean; createdAt: string; }
export interface SalesPoint { label: string; orders: number; revenue: number; }

export interface AdminDashboard {
  totalCustomers: number;
  totalMedicines: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockCount: number;
  expiringSoonCount: number;
  totalSales: number;
  recentOrders: Order[];
  lowStockMedicines: Medicine[];
  salesLast7Days: SalesPoint[];
}

export interface PharmacistDashboard {
  pendingPrescriptions: number;
  ordersToProcess: number;
  prescriptionOrders: number;
  lowStockCount: number;
  latestPrescriptions: Prescription[];
}
