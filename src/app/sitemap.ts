import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/metadata";
import { locales } from "@/i18n/routing";
import { projects } from "@/content/projects";
import { configured, database } from "@/lib/blog/server";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles: string[] = [];
  if (configured()) {
    for (let start = 0; ; start += 500) {
      const { data, error } = await database()
        .from("blog_posts")
        .select("slug")
        .order("id")
        .range(start, start + 499);
      if (error || !data) break;
      articles.push(...data.map((post) => "/blog/" + post.slug));
      if (data.length < 500) break;
    }
  }
  const paths = [
    "",
    "/about",
    "/journey",
    "/projects",
    "/skills",
    "/studio",
    "/services",
    "/pricing",
    "/contact",
    "/blog",
    ...articles,
    ...projects.map((project) => `/projects/${project.slug}`),
  ];
  return paths.flatMap((path) =>
    locales.map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      alternates: {
        languages: {
          ...Object.fromEntries(
            locales.map((lang) => [lang, `${siteUrl}/${lang}${path}`]),
          ),
          "x-default": `${siteUrl}/en${path}`,
        },
      },
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
  );
}
