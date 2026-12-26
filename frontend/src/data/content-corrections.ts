/**
 * Temporary display corrections for catalogue records that are wrong in the
 * database. Nothing here writes to the database; the admin panel still shows
 * the saved values.
 *
 * Each rule applies only while the saved value is exactly the known bad one,
 * so a value corrected in the admin panel takes over immediately. Delete a
 * rule once its record is fixed.
 */
import type { ProductRecord } from "@/lib/api-types";

type Field = "imageSrc" | "imageAlt" | "tagline" | "description";

type Correction = {
  productId: string;
  field: Field;
  bad: string;
  /** null hides the value: no trustworthy replacement exists yet. */
  replacement: string | null;
};

const QORMA = "7778356";
const LEHSUN = "257484544";
const NEHARI = "nehari-masala";

const corrections: Correction[] = [
  // Qorma: the saved pack image carries another company's branding.
  { productId: QORMA, field: "imageSrc", bad: "/images/Screenshot%202026-11-16%20191440.png", replacement: null },
  { productId: QORMA, field: "imageAlt", bad: "RASAM Lehsun Powder packaging – front view", replacement: "RASAM Qorma Masala packaging – front view" },
  { productId: QORMA, field: "tagline", bad: "Tatse that enhance mughal kitchens", replacement: "Taste that enhance mughal kitchens" },
  // Qorma: the saved description is the Coriander Powder text.
  { productId: QORMA, field: "description", bad: "Bring home the authentic taste of Indian kitchens with Rasam Coriander Powder. Made from whole coriander seeds, it delivers a naturally rich aroma and distinctive flavour to your everyday cooking. Perfect for curries, dals, gravies, and traditional Indian recipes, it adds warmth and depth to every dish.", replacement: null },
  // Lehsun: placeholder keyboard input.
  { productId: LEHSUN, field: "tagline", bad: "hbcdcdghjbe", replacement: null },
  { productId: LEHSUN, field: "description", bad: "csljdnhjsnejl", replacement: null },
  // Nehari: the saved pack image is another company's (Shan) product box.
  { productId: NEHARI, field: "imageSrc", bad: "/images/dmkd.png", replacement: null },
  // Nehari: the saved description is the Garam Masala text, cut off mid-word.
  { productId: NEHARI, field: "description", bad: "Bring depth and aromatic richness to your cooking with Rasam Garam Masala. A flavourful blend of warming spices, it complements curries, dals, gravies, and vegetable dishes, adding a delicious finishing touch to everyday meals and spec", replacement: null },
];

export function correctProductRecord(record: ProductRecord): ProductRecord {
  const corrected = { ...record };
  for (const { productId, field, bad, replacement } of corrections) {
    if (corrected.id === productId && corrected[field] === bad) {
      corrected[field] = replacement;
    }
  }
  return corrected;
}
