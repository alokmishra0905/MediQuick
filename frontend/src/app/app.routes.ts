import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards';

// Module 14 - lazy-loaded routes protected by guards.
export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/customer/home.component').then((m) => m.HomeComponent), title: 'MediQuick - Online Pharmacy' },
  { path: 'login', loadComponent: () => import('./features/customer/auth.components').then((m) => m.LoginComponent), title: 'Log in' },
  { path: 'register', loadComponent: () => import('./features/customer/auth.components').then((m) => m.RegisterComponent), title: 'Register' },
  { path: 'medicines', loadComponent: () => import('./features/customer/catalog.component').then((m) => m.CatalogComponent), title: 'Medicines' },
  { path: 'medicines/:id', loadComponent: () => import('./features/customer/medicine-detail.component').then((m) => m.MedicineDetailComponent), title: 'Medicine details' },

  { path: 'cart', canActivate: [roleGuard('Customer')], loadComponent: () => import('./features/customer/cart.component').then((m) => m.CartComponent), title: 'Shopping cart' },
  { path: 'checkout', canActivate: [roleGuard('Customer')], loadComponent: () => import('./features/customer/checkout.component').then((m) => m.CheckoutComponent), title: 'Checkout' },
  { path: 'prescriptions', canActivate: [roleGuard('Customer')], loadComponent: () => import('./features/customer/prescriptions.component').then((m) => m.PrescriptionsComponent), title: 'My prescriptions' },
  { path: 'orders', canActivate: [roleGuard('Customer')], loadComponent: () => import('./features/customer/orders.component').then((m) => m.OrdersComponent), title: 'My orders' },
  { path: 'orders/:id', canActivate: [roleGuard('Customer')], loadComponent: () => import('./features/customer/order-tracking.component').then((m) => m.OrderTrackingComponent), title: 'Order tracking' },
  { path: 'profile', canActivate: [authGuard], loadComponent: () => import('./features/customer/profile.component').then((m) => m.ProfileComponent), title: 'My profile' },
  { path: 'notifications', canActivate: [authGuard], loadComponent: () => import('./features/customer/notifications.component').then((m) => m.NotificationsComponent), title: 'Notifications' },

  {
    path: 'admin',
    canActivate: [roleGuard('Admin')],
    children: [
      { path: '', loadComponent: () => import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent), title: 'Admin dashboard' },
      { path: 'medicines', loadComponent: () => import('./features/admin/admin-medicines.component').then((m) => m.AdminMedicinesComponent), title: 'Manage medicines' },
      { path: 'categories', loadComponent: () => import('./features/admin/admin-categories.component').then((m) => m.AdminCategoriesComponent), title: 'Manage categories' },
      { path: 'inventory', loadComponent: () => import('./features/staff/inventory.component').then((m) => m.InventoryComponent), title: 'Inventory' },
      { path: 'orders', loadComponent: () => import('./features/staff/staff-orders.component').then((m) => m.StaffOrdersComponent), title: 'Manage orders' },
      { path: 'prescriptions', loadComponent: () => import('./features/staff/staff-prescriptions.component').then((m) => m.StaffPrescriptionsComponent), title: 'Prescriptions' },
      { path: 'prescriptions/:id', loadComponent: () => import('./features/staff/prescription-review.component').then((m) => m.PrescriptionReviewComponent), title: 'Prescription' },
      { path: 'customers', loadComponent: () => import('./features/admin/admin-customers.component').then((m) => m.AdminCustomersComponent), title: 'Customers' },
      { path: 'coupons', loadComponent: () => import('./features/admin/admin-coupons.component').then((m) => m.AdminCouponsComponent), title: 'Coupons' },
      { path: 'reports', loadComponent: () => import('./features/admin/admin-reports.component').then((m) => m.AdminReportsComponent), title: 'Sales reports' }
    ]
  },
  {
    path: 'pharmacist',
    canActivate: [roleGuard('Pharmacist')],
    children: [
      { path: '', loadComponent: () => import('./features/pharmacist/pharmacist-dashboard.component').then((m) => m.PharmacistDashboardComponent), title: 'Pharmacist dashboard' },
      { path: 'prescriptions', loadComponent: () => import('./features/staff/staff-prescriptions.component').then((m) => m.StaffPrescriptionsComponent), title: 'Prescription queue' },
      { path: 'prescriptions/:id', loadComponent: () => import('./features/staff/prescription-review.component').then((m) => m.PrescriptionReviewComponent), title: 'Review prescription' },
      { path: 'orders', loadComponent: () => import('./features/staff/staff-orders.component').then((m) => m.StaffOrdersComponent), title: 'Order processing' },
      { path: 'inventory', loadComponent: () => import('./features/staff/inventory.component').then((m) => m.InventoryComponent), title: 'Medicine availability' }
    ]
  },
  { path: '**', redirectTo: '' }
];
