// The article page, in either locale. Vietnamese posts are the originals;
// English posts are their translations (posts.translation_of), with their own
// slug under /en/news. When both versions are public they declare each other
// with hreflang, which also lets the language switcher jump between them.

import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { generateBreadcrumb } from "@/lib/schema";
import { getOtherPosts, getPostBySlug, getPostVersions } from "@/lib/posts/queries";
import { renamedTo } from "@/lib/posts/slugs";
import { PostBody } from "@/features/tin-tuc/post-body";
import { bodyFacts } from "@/features/tin-tuc/post-text";
import { parseKeywords } from "@/features/admin/seo/analyze";
import { defaultLocale, intlLocale, locales, ogLocale, path, postPath, postUrl, siteUrl, type Locale } from "@/lib/i18n";
import { relatedServices } from "./related-services";

/** Byline for every post until posts carry a per-post author. */
const AUTHOR_NAME = "Luke Nguyễn";

const text = {
  vi: {
    missing: "Bài viết không tồn tại",
    fallbackTitle: "Tin Tức",
    siteName: "DVDL Đại Dương Ban Mê",
    fallbackDescription: "Khám phá hành trình du lịch cùng DVDL Đại Dương Ban Mê - chuyên tour nội địa, thuê xe đời mới.",
    ogFallbackDescription: "Chúng tôi mang đến trải nghiệm du lịch cá nhân hóa, an toàn, minh bạch và tận tâm.",
    twitterFallbackDescription: "Cẩm nang du lịch Buôn Ma Thuột từ DVDL Đại Dương Ban Mê.",
    keywords: ["DVDL Đại Dương Ban Mê", "du lịch Đắk Lắk", "cẩm nang du lịch Buôn Ma Thuột"],
    inLanguage: "vi-VN",
    home: "Trang chủ",
    news: "Tin tức",
    newsCrumb: "Tin Tức",
    updated: "Cập nhật",
    minutes: (n: number) => `${n} phút đọc`,
    by: "Bài viết bởi",
    toc: "Nội dung bài viết",
    related: "Dịch vụ liên quan",
    ctaQuestion: "Bạn cần đặt xe hoặc báo giá?",
    cta: "Liên hệ ngay",
    relatedPosts: "Bài viết liên quan",
  },
  en: {
    missing: "Article not found",
    fallbackTitle: "News",
    siteName: "DVDL Dai Duong Ban Me",
    fallbackDescription: "Travel guides for Buon Ma Thuot and Dak Lak from DVDL Dai Duong Ban Me, car rental with a driver.",
    ogFallbackDescription: "Travel guides for Buon Ma Thuot and Dak Lak from DVDL Dai Duong Ban Me.",
    twitterFallbackDescription: "Buon Ma Thuot travel guides from DVDL Dai Duong Ban Me.",
    keywords: ["DVDL Dai Duong Ban Me", "Dak Lak travel", "Buon Ma Thuot travel guide"],
    inLanguage: "en",
    home: "Home",
    news: "News",
    newsCrumb: "News",
    updated: "Updated",
    minutes: (n: number) => `${n} min read`,
    by: "Written by",
    toc: "In this article",
    related: "Related services",
    ctaQuestion: "Need a car or a quote?",
    cta: "Contact us",
    relatedPosts: "Related articles",
  },
} satisfies Record<Locale, unknown>;

function pickRandom<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

/** Uploaded images can be site-relative ("/uploads/…"); schema.org wants full URLs. */
const absolute = (url: string) => (url.startsWith("/") ? `${siteUrl}${url}` : url);

/** hreflang for an article: only when another public version exists. */
async function articleLanguages(postId: number): Promise<Record<string, string> | undefined> {
  const versions = await getPostVersions(postId);
  const present = locales.filter((l) => versions[l]);
  if (present.length < 2) return undefined;
  const languages: Record<string, string> = {};
  for (const l of present) languages[l] = postUrl(l, versions[l]!);
  languages["x-default"] = postUrl(versions[defaultLocale] ? defaultLocale : present[0], versions[defaultLocale] ?? versions[present[0]]!);
  return languages;
}

export async function buildMetadata(locale: Locale, slug: string): Promise<Metadata> {
  const t = text[locale];
  const post = await getPostBySlug(locale, slug);
  if (!post) return { title: t.missing };

  const postImageUrl = post.coverUrl;
  const canonicalUrl = postUrl(locale, slug);
  const description = post.metaDescription || post.excerpt;
  const languages = post.noindex ? undefined : await articleLanguages(post.id);

  return {
    // A custom SEO title is used exactly as typed, without the site suffix.
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title || t.fallbackTitle,
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    description: description || t.fallbackDescription,
    keywords: [...parseKeywords(post.focusKeyword), ...t.keywords],
    alternates: { canonical: canonicalUrl, ...(languages ? { languages } : {}) },
    openGraph: {
      title: post.seoTitle || post.title || `${t.fallbackTitle} | ${t.siteName}`,
      description: description || t.ogFallbackDescription,
      url: canonicalUrl,
      locale: ogLocale[locale],
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [
        postImageUrl
          ? { url: postImageUrl, width: 1200, height: 630, alt: post.coverAlt || post.title }
          : { url: "/og-image.jpg", width: 1200, height: 630, alt: t.siteName },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seoTitle || post.title || `${t.fallbackTitle} | ${t.siteName}`,
      description: description || t.twitterFallbackDescription,
      images: [postImageUrl || "/og-image.jpg"],
    },
  };
}

export default async function Article({ locale, slug }: { locale: Locale; slug: string }) {
  const t = text[locale];
  const dateFormat = intlLocale[locale];
  const [post, allRelated] = await Promise.all([getPostBySlug(locale, slug), getOtherPosts(locale, slug)]);
  const relatedPosts = pickRandom(allRelated, 4);

  if (!post) {
    // The proxy redirects renamed posts, but its slug cache can be up to 30s
    // stale right after a rename; this catches that window.
    const target = await renamedTo(slug, locale);
    if (target) permanentRedirect(postPath(locale, encodeURIComponent(target)));
    return notFound();
  }

  const postImageUrl = post.coverUrl;
  const homeUrl = locale === defaultLocale ? siteUrl : `${siteUrl}${path("home", locale)}`;
  const newsPath = path("news", locale)!;
  const selfUrl = postUrl(locale, slug);

  // Shown only when the post was edited on a later day than it went out, so
  // the line means something when it appears.
  const publishedDay = post.publishedAt ? new Date(post.publishedAt).toLocaleDateString(dateFormat) : null;
  const updatedDay = post.updatedAt ? new Date(post.updatedAt).toLocaleDateString(dateFormat) : null;
  const updatedLabel = updatedDay && updatedDay !== publishedDay ? updatedDay : null;

  const facts = bodyFacts(post.body);
  const readMinutes = Math.max(1, Math.round(facts.words / 220));
  // A contents box once the article has enough sections to need one.
  const toc = facts.headings.filter((h) => h.level === 2);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    ...(post.seoTitle && post.seoTitle !== post.title ? { alternativeHeadline: post.seoTitle } : {}),
    description: post.metaDescription || post.excerpt || "",
    inLanguage: t.inLanguage,
    wordCount: facts.words,
    ...(post.focusKeyword ? { keywords: parseKeywords(post.focusKeyword) } : {}),
    image: postImageUrl ? [absolute(postImageUrl)] : [`${siteUrl}/og-image.jpg`],
    url: selfUrl,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      "@type": "Person",
      name: AUTHOR_NAME,
      url: `${siteUrl}${path("about", locale)}`,
      worksFor: { "@id": `${siteUrl}/#business` },
    },
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#business`,
      name: "DVDL Đại Dương Ban Mê",
      logo: { "@type": "ImageObject", url: `${siteUrl}/images/logo-light.png` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": selfUrl },
  };

  const breadcrumbSchema = generateBreadcrumb([
    { name: t.home, url: homeUrl },
    { name: t.newsCrumb, url: `${siteUrl}${newsPath}` },
    { name: post.title, url: selfUrl },
  ]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 text-gray-800">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      <nav aria-label="breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-sm text-gray-500">
          <li>
            <Link href={path("home", locale) ?? "/"} className="hover:text-forest-500">
              {t.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={newsPath} className="hover:text-forest-500">
              {t.news}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-700 truncate max-w-[200px]" aria-current="page">
            {post.title}
          </li>
        </ol>
      </nav>

      <h1 className="text-3xl font-bold text-forest-600 mb-4">{post.title}</h1>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 mb-6">
        {publishedDay && <span>{publishedDay}</span>}
        {updatedLabel && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              {t.updated}: {updatedLabel}
            </span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>{t.minutes(readMinutes)}</span>
        <span aria-hidden="true">·</span>
        <span>
          {t.by}:{" "}
          <Link href={path("about", locale) ?? "/"} className="text-forest-600 hover:underline font-medium">
            {AUTHOR_NAME}
          </Link>
        </span>
      </div>

      {postImageUrl && (
        <Image
          src={postImageUrl}
          alt={post.coverAlt || post.title}
          width={1600}
          height={800}
          sizes="(max-width: 768px) 100vw, 768px"
          className="rounded-xl mb-6 w-full h-auto object-cover"
          priority
        />
      )}

      {toc.length >= 3 && (
        <nav aria-labelledby="toc-heading" className="mb-8 rounded-xl border border-forest-100 bg-forest-50/60 p-5">
          <h2 id="toc-heading" className="mb-2 text-base font-semibold text-forest-700">
            {t.toc}
          </h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-700">
            {toc.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`} className="hover:text-forest-600 hover:underline">
                  {h.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <article className="prose prose-sm md:prose-base prose-forest max-w-none">
        <PostBody body={post.body} />
      </article>

      <section className="mt-10 border-t pt-8" aria-labelledby="related-services">
        <h2 id="related-services" className="text-xl font-bold text-forest-600 mb-4">
          {t.related}
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {relatedServices(locale, slug, post.title).map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="block h-full rounded-xl border border-forest-100 bg-forest-50 p-4 hover:border-forest-300 hover:bg-white transition"
              >
                <span className="block font-semibold text-forest-700">{s.label}</span>
                <span className="block text-sm text-gray-600 mt-1">{s.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="text-center mt-10">
        <h3 className="text-lg text-moss-500 mb-4">{t.ctaQuestion}</h3>
        <Link
          href={path("contact", locale) ?? "/"}
          className="inline-block bg-forest-500 text-lemon-500 px-8 py-3 rounded-full text-lg font-semibold hover:bg-forest-600 transition motion-safe:hover:scale-105"
        >
          {t.cta}
        </Link>
      </div>

      {relatedPosts.length > 0 && (
        <section className="mt-14 border-t pt-10">
          <h2 className="text-xl font-bold text-forest-600 mb-6">{t.relatedPosts}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {relatedPosts.map((related) => (
              <Link
                key={related.id}
                href={postPath(locale, related.slug)}
                className="flex gap-4 group rounded-xl border p-3 hover:shadow-md transition-shadow bg-white"
              >
                {related.coverUrl ? (
                  <Image
                    src={related.coverUrl}
                    alt={related.title}
                    width={120}
                    height={80}
                    className="w-[120px] h-[80px] object-cover rounded-lg flex-shrink-0"
                  />
                ) : (
                  <div className="w-[120px] h-[80px] bg-gray-100 rounded-lg flex-shrink-0" />
                )}
                <div className="flex flex-col justify-center gap-1 min-w-0">
                  <p className="text-sm text-gray-500">
                    {related.publishedAt ? new Date(related.publishedAt).toLocaleDateString(dateFormat) : ""}
                  </p>
                  <h3 className="text-sm font-semibold text-forest-700 group-hover:text-forest-500 line-clamp-2 leading-snug">
                    {related.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
