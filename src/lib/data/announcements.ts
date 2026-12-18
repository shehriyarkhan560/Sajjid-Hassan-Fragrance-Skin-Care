import { AnnouncementBarSettings, AnnouncementItem } from "@/types";

export const DEFAULT_ANNOUNCEMENT_SETTINGS: AnnouncementBarSettings = {
  isEnabled: true,
  direction: "ltr",
  speedSeconds: 28,
  pauseOnHover: true,
};

export const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "ann-1",
    text: "FREE DELIVERY ACROSS KARACHI ON ORDERS ABOVE RS. 5,000",
    icon: "truck",
    link: "/products",
    isActive: true,
    displayOrder: 1,
  },
  {
    id: "ann-2",
    text: "DISCOVER OUR EXCLUSIVE FRAGRANCE COLLECTION",
    icon: "sparkles",
    link: "/categories/imported-perfumes",
    isActive: true,
    displayOrder: 2,
  },
  {
    id: "ann-3",
    text: "CUSTOMIZE YOUR OWN SIGNATURE PERFUME",
    icon: "star",
    link: "/custom-perfume",
    isActive: true,
    displayOrder: 3,
  },
  {
    id: "ann-4",
    text: "VISIT OUR STORE AT OCEAN MALL, CLIFTON, KARACHI • OPEN DAILY 11:30 AM – 11:00 PM",
    icon: "map-pin",
    link: "/contact",
    isActive: true,
    displayOrder: 4,
  },
];
