import type { MetadataRoute } from "next";
import { getAllArticles } from "../../../lib/queries";
import { withStaticArticles } from "../../../lib/staticArticles";
import { NOINDEX_SLUGS } from "../../../lib/noindex";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = withStaticArticles(await getAllArticles());

  return [
    {
      url: "https://alcalspark.com/blog/",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...articles.filter((article) => !NOINDEX_SLUGS.has(article.slug.current)).map((article) => ({
      url: `https://alcalspark.com/blog/${article.slug.current}/`,
      lastModified: article.date ? new Date(article.date) : new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
