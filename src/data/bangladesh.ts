import type { Language, OrderStatus } from '../types/ecommerce.ts';

export const BD_DISTRICTS: Record<string, string[]> = {
  Dhaka: ['Dhanmondi', 'Gulshan', 'Banani', 'Uttara', 'Mirpur', 'Mohammadpur', 'Motijheel', 'Badda', 'Savar', 'Keraniganj'],
  Chattogram: ['Panchlaish', 'Agrabad', 'Halishahar', 'Nasirabad', 'Patenga', 'Kotwali', 'Sitakunda', 'Hathazari'],
  Sylhet: ['Zindabazar', 'Amberkhana', 'Shahjalal Upashahar', 'South Surma', 'Beanibazar', 'Golapganj'],
  Rajshahi: ['Boalia', 'Motihar', 'Rajpara', 'Shah Makhdum', 'Paba', 'Godagari'],
  Khulna: ['Sonadanga', 'Khalishpur', 'Daulatpur', 'Khan Jahan Ali', 'Dumuria', 'Batiaghata'],
  Gazipur: ['Gazipur Sadar', 'Tongi', 'Kaliakair', 'Sreepur', 'Kapasia'],
  Narayanganj: ['Narayanganj Sadar', 'Fatullah', 'Siddhirganj', 'Rupganj', 'Sonargaon'],
  Cumilla: ['Cumilla Adarsha Sadar', 'Kotbari', 'Daudkandi', 'Chandina', 'Laksam'],
  Mymensingh: ['Mymensingh Sadar', 'Trishal', 'Bhaluka', 'Muktagacha'],
  Rangpur: ['Rangpur Sadar', 'Gangachara', 'Pirganj', 'Mithapukur'],
  Barishal: ['Barishal Sadar', 'Bakerganj', 'Banaripara', 'Gournadi'],
  Bogura: ['Bogura Sadar', 'Sherpur', 'Shajahanpur', 'Sariakandi'],
};

export const ORDER_TIMELINE: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const BD_PHONE_REGEX = /^(\+?88)?01[3-9]\d{8}$/;

export function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-IN')}`;
}

export function normalizeBdPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+88')) return cleaned.slice(3);
  if (cleaned.startsWith('880')) return cleaned.slice(2);
  return cleaned;
}

export function isValidBdPhone(phone: string): boolean {
  return BD_PHONE_REGEX.test(normalizeBdPhone(phone));
}

export const UI_COPY: Record<
  Language,
  {
    shop: string;
    flashDeals: string;
    trackOrder: string;
    account: string;
    admin: string;
    searchPlaceholder: string;
    bag: string;
    heroTag: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    shopByCategory: string;
    flashTitle: string;
    flashSubtitle: string;
    featuredTitle: string;
    featuredSubtitle: string;
    viewAllCatalog: string;
    addToBag: string;
    added: string;
    outOfStock: string;
    trustedBrands: string;
    reviewsTitle: string;
    newsletterTitle: string;
    newsletterSubtitle: string;
    subscribe: string;
    supportLabel: string;
    freeDeliveryNote: string;
  }
> = {
  en: {
    shop: 'Shop',
    flashDeals: 'Flash Deals',
    trackOrder: 'Track Order',
    account: 'Account',
    admin: 'Admin',
    searchPlaceholder: 'Search electronics, Jamdani, Panjabi, appliances or SKU...',
    bag: 'Bag',
    heroTag: 'Nationwide Delivery Across All 64 Districts',
    heroTitle: 'Curated everyday essentials for modern Bangladesh.',
    heroSubtitle:
      'Authentic electronics, handloom Dhakai Jamdani, tailored menswear, and contemporary home appliances—backed by verified warranties and instant bKash, Nagad, SSLCommerz, or Cash on Delivery.',
    heroPrimaryCta: 'Explore Marketplace',
    heroSecondaryCta: 'View Flash Deals',
    shopByCategory: 'Shop by Category',
    flashTitle: 'Flash Deals',
    flashSubtitle: 'Limited-stock seasonal markdowns verified in our Dhaka fulfillment center.',
    featuredTitle: 'Featured Collection',
    featuredSubtitle: 'Curated top-rated products ready for same-day dispatch in Dhaka.',
    viewAllCatalog: 'Browse All Products',
    addToBag: 'Add to Bag',
    added: 'Added',
    outOfStock: 'Out of Stock',
    trustedBrands: 'Authorized Partner Brands',
    reviewsTitle: 'Verified Shopper Stories',
    newsletterTitle: 'Get weekly drops and member-only BDT offers.',
    newsletterSubtitle: 'Join 48,000+ shoppers across Dhaka, Chattogram, and Sylhet.',
    subscribe: 'Subscribe',
    supportLabel: 'Support',
    freeDeliveryNote: 'Free delivery over ৳2,500',
  },
  bn: {
    shop: 'শপ',
    flashDeals: 'ফ্ল্যাশ ডিল',
    trackOrder: 'অর্ডার ট্র্যাক',
    account: 'অ্যাকাউন্ট',
    admin: 'অ্যাডমিন',
    searchPlaceholder: 'ইলেকট্রনিক্স, জামদানি, পাঞ্জাবি, হোম অ্যাপ্লায়েন্স বা SKU খুঁজুন...',
    bag: 'ব্যাগ',
    heroTag: 'সারা বাংলাদেশের ৬৪ জেলায় দ্রুত ডেলিভারি',
    heroTitle: 'আধুনিক বাংলাদেশের জন্য বাছাইকৃত সেরা পণ্যের সম্ভার।',
    heroSubtitle:
      'অফিশিয়াল ওয়ারেন্টিসহ ইলেকট্রনিক্স, ঢাকাই জামদানি, আধুনিক মেন্সওয়্যার এবং হোম অ্যাপ্লায়েন্স—বিকাশ, নগদ, SSLCommerz বা ক্যাশ অন ডেলিভারিতে সহজ পেমেন্ট।',
    heroPrimaryCta: 'মার্কেটপ্লেস দেখুন',
    heroSecondaryCta: 'ফ্ল্যাশ ডিল দেখুন',
    shopByCategory: 'ক্যাটাগরি অনুযায়ী কিনুন',
    flashTitle: 'ফ্ল্যাশ ডিল',
    flashSubtitle: 'আমাদের ঢাকা ওয়্যারহাউস থেকে সীমিত স্টকের বিশেষ ছাড়।',
    featuredTitle: 'জনপ্রিয় কালেকশন',
    featuredSubtitle: 'ঢাকায় একই দিনে ডিসপ্যাচের জন্য প্রস্তুত শীর্ষ রেটেড পণ্যসমূহ।',
    viewAllCatalog: 'সব পণ্য দেখুন',
    addToBag: 'ব্যাগে যোগ করুন',
    added: 'যোগ হয়েছে',
    outOfStock: 'স্টক শেষ',
    trustedBrands: 'অনুমোদিত পার্টনার ব্র্যান্ড',
    reviewsTitle: 'ভেরিফায়েড ক্রেতাদের মতামত',
    newsletterTitle: 'সাপ্তাহিক অফার ও নতুন কালেকশনের আপডেট পান।',
    newsletterSubtitle: 'ঢাকা, চট্টগ্রাম ও সিলেটের ৪৮,০০০+ ক্রেতার সাথে যুক্ত হোন।',
    subscribe: 'সাবস্ক্রাইব',
    supportLabel: 'সহায়তা',
    freeDeliveryNote: '৳২,৫০০+ অর্ডারে ফ্রি ডেলিভারি',
  },
};
