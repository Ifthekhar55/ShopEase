/** Business details shown in the footer and on the contact page. */
export const SITE = {
  name: "ShopEase",
  email: "support@shopease.com",
  phoneDisplay: "+880 1608365971",
  phoneHref: "tel:+8801608365971",
  address: "18 No. Building, Mirzarpul Housing Society, Mirzarpul, Panchlaish, Chattogram",
  hours: "Mon-Fri, 8am to 5pm",
} as const;

/** Bangladesh administrative divisions, used for the checkout/address "state" field. */
export const DIVISIONS = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"] as const;

/** Matches local mobile numbers like 01712345678 or +8801712345678. */
export const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;
