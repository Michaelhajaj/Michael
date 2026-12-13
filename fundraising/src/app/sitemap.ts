import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/story", "/donate", "/transparency", "/faq", "/contact", "/terms", "/privacy"].map((p) => ({ url: SITE_URL + p, changeFrequency: "weekly" as const }));
}
