export const salon = {
  name: "Top Star Beauty World",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  address: process.env.SALON_ADDRESS || "46 Jeffery St, Gillingham ME7 1BZ, United Kingdom",
  city: process.env.SALON_CITY || "Gillingham",
  phone: process.env.SALON_PHONE,
  whatsapp: process.env.SALON_WHATSAPP,
  email: process.env.SALON_EMAIL || "admin@topstarbeautyworld.com",
  hours: process.env.SALON_HOURS,
  map: process.env.SALON_MAP_URL,
  mapEmbed: process.env.SALON_MAP_EMBED_URL,
  social: [process.env.SALON_INSTAGRAM, process.env.SALON_FACEBOOK, process.env.SALON_TIKTOK].filter(Boolean),
  timezone: process.env.SALON_TIMEZONE || "Europe/London",
  currency: process.env.SALON_CURRENCY || "GBP",
  cancellationHours: Number(process.env.CANCELLATION_HOURS || 24),
  deposit: Number(process.env.BOOKING_DEPOSIT_PENCE || 0),
};
export const money = (pence: number,currency=salon.currency) => new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(pence / 100);
const photo = (id: string) => "https://images.unsplash.com/" + id;
export const photos = {
  hero: "/salon-images/braids-portrait.jpg",
  hair: photo("photo-1562322140-8baeececf3df"),
  colour: photo("photo-1524504388940-b1c1722653e1"),
  beauty: photo("photo-1560066984-138dadb4c035"),
  care: photo("photo-1608248543803-ba4f8c70ae0b"),
};
export const sampleServices = [
  { slug: "cut-and-finish", name: "Cut & Finish", category: "Hair", description: "A consultation, precision cut and salon blow-dry tailored to your hair and everyday routine.", duration: 60, price: 4500, image: photos.hair },
  { slug: "bespoke-colour", name: "Bespoke Colour", category: "Colour", description: "A personalised colour appointment for richer tones, softness and dimension. A consultation and patch test may be required.", duration: 120, price: 9500, image: photos.colour },
  { slug: "signature-blow-dry", name: "Signature Blow-Dry", category: "Styling", description: "A smooth finish, soft waves or a full-bodied blow-dry, styled around your plans.", duration: 45, price: 3200, image: photos.beauty },
  { slug: "deep-conditioning", name: "Deep Conditioning", category: "Treatments", description: "A nourishing salon treatment for hair that feels dry, stressed or difficult to manage.", duration: 30, price: 2800, image: photos.hair },
  { slug: "occasion-styling", name: "Occasion Styling", category: "Bridal & events", description: "An appointment for refined updos, polished waves and event-ready styling.", duration: 75, price: 6500, image: photos.colour },
  { slug: "gel-manicure", name: "Gel Manicure", category: "Nails", description: "Nail shaping, cuticle care and a glossy gel finish in your choice of shade.", duration: 45, price: 3500, image: photos.beauty },
];
export const sampleProducts = [
  { slug: "silk-finish-hair-oil", name: "Silk Finish Hair Oil", category: "Styling", description: "A lightweight finishing oil for smoothing the ends and adding shine.", image: photos.care, price: 2200 },
  { slug: "moisture-repair-mask", name: "Moisture Repair Mask", category: "Treatments", description: "A weekly conditioning mask for dry lengths and ends.", image: photos.care, price: 2600 },
  { slug: "gentle-daily-shampoo", name: "Gentle Daily Shampoo", category: "Cleansing", description: "A gentle everyday cleanse for hair and scalp.", image: photos.care, price: 1850 },
];
export const articles = [
  { slug: "prepare-for-your-colour-appointment", title: "Preparing for your colour appointment", body: "Bring one or two reference photos and tell your stylist about any previous colour, bleach or chemical treatments. Ask about patch testing when you make the booking. Your consultation is the time to agree the shade, maintenance and appointment length." },
  { slug: "care-for-your-blow-dry", title: "How to make your blow-dry last", body: "Let your hair cool fully before tying it back. Use a loose scrunchie overnight and keep styling products light at the roots. If you refresh the ends with heat, use a heat protectant first." },
];

export const hairGallery = [
  { id: "braiding", image: "/salon-images/braiding-detail.jpg", alt: "A stylist hand-braiding neatly parted textured hair", title: "Braiding artistry", beforeImage: null },
  { id: "curls", image: "/salon-images/natural-curls.jpg", alt: "Woman with full, defined natural curls", title: "Natural texture", beforeImage: null },
  { id: "locs", image: "/salon-images/sculptural-locs.jpg", alt: "Woman with a sculptural loc updo", title: "Sculptural locs", beforeImage: null },
];
