import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/features",
    "/industries",
    "/pricing",
    "/how-it-works",
    "/free-ai-estimate-generator",
    "/migrate",
    "/vs/jobber",
    "/vs/housecall-pro",
    "/vs/joist",
    "/jobber-alternative",
    "/contractor-estimating-software",
    "/about",
    "/contact",
    "/preview",
    "/resources",
    "/privacy",
    "/terms",
    "/login",
    "/register",
  ];

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority:
      route === ""
        ? 1
        : route === "/pricing" ||
            route === "/vs/jobber" ||
            route === "/free-ai-estimate-generator"
          ? 0.9
          : 0.7,
  }));
}
