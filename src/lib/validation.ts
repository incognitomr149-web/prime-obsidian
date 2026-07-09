import { z } from "zod";

export const emailSchema = z.string().email("Invalid email address").max(254);
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[0-9]/, "Include at least one number");

export const registerSchema = z.object({
  name: z.string().min(2, "Name is required").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const requestResetSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

export const verifyEmailSchema = z.object({ token: z.string().min(10) });

export const productCreateSchema = z.object({
  name: z.string().min(2).max(140),
  slug: z.string().min(2).max(160).optional(),
  sku: z.string().min(2).max(80),
  description: z.string().min(10),
  features: z.array(z.string()).default([]),
  specs: z.record(z.string()).default({}),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  categoryId: z.string().min(1),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isLimited: z.boolean().default(false),
  images: z.array(z.object({ url: z.string().url(), altText: z.string().optional() })).default([]),
  variants: z
    .array(
      z.object({
        name: z.string(),
        value: z.string(),
        priceAdjustment: z.number().default(0),
        stock: z.number().int().min(0).default(0),
      }),
    )
    .default([]),
});

export const reviewCreateSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(2).max(120),
  comment: z.string().min(5).max(2000),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.number().int().min(1).max(99),
});

export const addressSchema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().min(5).max(30),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2).max(100),
  state: z.string().max(100).optional(),
  postalCode: z.string().min(2).max(20),
  country: z.string().min(2).max(80).default("Bangladesh"),
  isDefault: z.boolean().default(false),
});

export const checkoutSchema = z.object({
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  paymentMethod: z.enum(["STRIPE", "BKASH"]),
  couponCode: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const couponSchema = z.object({
  code: z.string().min(2).max(40).toUpperCase(),
  description: z.string().max(200).optional(),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().positive(),
  minOrder: z.number().min(0).default(0),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  startsAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
