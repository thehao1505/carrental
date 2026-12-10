// The Vietnamese article page, lifted verbatim from the old
// src/app/tin-tuc/[slug] route.
//
// There is no English counterpart: posts (managed in /admin) have no
// `language` field, so every article body is Vietnamese. /en/news/<slug> 404s rather than
// serving Vietnamese prose under an English URL — see page.tsx.

import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { generateBreadcrumb } from "@/lib/schema";
import { getOtherPosts, getPostBySlug } from "@/lib/posts/queries";
import { renamedTo } from "@/lib/posts/slugs";
import { PostBody } from "@/features/tin-tuc/post-body";
import { bodyFacts } from "@/features/tin-tuc/post-text";
import { parseKeywords } from "@/features/admin/seo/analyze";
import { relatedServices } from "./related-services";

/** Byline for every post until posts carry a per-post author. */
const AUTHOR_NAME = "Luke Nguyễn";

function pickRandom<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

const siteUrl = "https://www.dvdldaiduong.com";

/** Uploaded images can be site-relative ("/uploads/…"); schema.org wants full URLs. */
const absolute = (url: string) => (url.startsWith("/") ? `${siteUrl}${url}` : url);

export async function buildMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const post = await getPostBySlug(resolvedParams.slug);

  if (!post) {
    return {
      title: "Bài viết không tồn tại",
    };
  }

  const postImageUrl = post.coverUrl;

  const canonicalUrl = `${siteUrl}/tin-tuc/${resolvedParams.slug}`;

  const description = post.metaDescription || post.excerpt;

  return {
    // A custom SEO title is used exactly as typed, without the site suffix.
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title || "Tin Tức",
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    description:
      description ||
      "Khám phá hành trình du lịch cùng DVDL Đại Dương Ban Mê - chuyên tour nội địa, thuê xe đời mới.",
    keywords: [
      ...parseKeywords(post.focusKeyword),
      "DVDL Đại Dương Ban Mê",
      "du lịch Đắk Lắk",
      "cẩm nang du lịch Buôn Ma Thuột",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.seoTitle || post.title || "Tin Tức | DVDL Đại Dương Ban Mê",
      description:
        description ||
        "Chúng tôi mang đến trải nghiệm du lịch cá nhân hóa, an toàn, minh bạch và tận tâm.",
      url: canonicalUrl,
      locale: "vi_VN",
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [
        postImageUrl
          ? {
              url: postImageUrl,
              width: 1200,
              height: 630,
              alt: post.coverAlt || post.title,
            }
          : {
              url: "/og-image.jpg",
              width: 1200,
              height: 630,
              alt: "DVDL Đại Dương Ban Mê",
            },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seoTitle || post.title || "Tin Tức | DVDL Đại Dương Ban Mê",
      description:
        description ||
        "Cẩm nang du lịch Buôn Ma Thuột từ DVDL Đại Dương Ban Mê.",
      images: [postImageUrl || "/og-image.jpg"],
    },
  };
}

export default async function Content({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const [post, allRelated] = await Promise.all([
    getPostBySlug(resolvedParams.slug),
    getOtherPosts(resolvedParams.slug),
  ]);
  const relatedPosts = pickRandom(allRelated, 4);

  if (!post) {
    // The proxy redirects renamed posts, but its slug cache can be up to 30s
    // stale right after a rename; this catches that window.
    const target = await renamedTo(resolvedParams.slug);
    if (target) permanentRedirect(`/tin-tuc/${encodeURIComponent(target)}`);
    return notFound();
  }

  const postImageUrl = post.coverUrl;

  // Shown only when the post was edited on a later day than it went out, so
  // the line means something when it appears.
  const publishedDay = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("vi-VN")
    : null;
  const updatedDay = post.updatedAt
    ? new Date(post.updatedAt).toLocaleDateString("vi-VN")
    : null;
  const updatedLabel =
    updatedDay && updatedDay !== publishedDay ? updatedDay : null;

  const facts = bodyFacts(post.body);
  const readMinutes = Math.max(1, Math.round(facts.words / 220));
  // A contents box once the article has enough sections to need one.
  const toc = facts.headings.filter((h) => h.level === 2);

  // JSON-LD BlogPosting schema
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    ...(post.seoTitle && post.seoTitle !== post.title ? { alternativeHeadline: post.seoTitle } : {}),
    description: post.metaDescription || post.excerpt || "",
    inLanguage: "vi-VN",
    wordCount: facts.words,
    ...(post.focusKeyword ? { keywords: parseKeywords(post.focusKeyword) } : {}),
    image: postImageUrl ? [absolute(postImageUrl)] : [`${siteUrl}/og-image.jpg`],
    url: `${siteUrl}/tin-tuc/${resolvedParams.slug}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      "@type": "Person",
      name: AUTHOR_NAME,
      url: `${siteUrl}/gioi-thieu`,
      worksFor: { "@id": `${siteUrl}/#business` },
    },
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#business`,
      name: "DVDL Đại Dương Ban Mê",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/logo-light.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/tin-tuc/${resolvedParams.slug}`,
    },
  };

  const breadcrumbSchema = generateBreadcrumb([
    { name: "Trang chủ", url: siteUrl },
    { name: "Tin Tức", url: `${siteUrl}/tin-tuc` },
    { name: post.title, url: `${siteUrl}/tin-tuc/${resolvedParams.slug}` },
  ]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 text-gray-800">
      {/* JSON-LD Article */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-sm text-gray-500">
          <li>
            <Link href="/" className="hover:text-forest-500">
              Trang chủ
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/tin-tuc" className="hover:text-forest-500">
              Tin tức
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li
            className="text-gray-700 truncate max-w-[200px]"
            aria-current="page"
          >
            {post.title}
          </li>
        </ol>
      </nav>

      <h1 className="text-3xl font-bold text-forest-600 mb-4">{post.title}</h1>
      <div className="flex items-center gap-3 text-sm text-gray-500 mb-6">
        {post.publishedAt && (
          <span>{new Date(post.publishedAt).toLocaleDateString("vi-VN")}</span>
        )}
        {updatedLabel && (
          <>
            <span aria-hidden="true">·</span>
            <span>Cập nhật: {updatedLabel}</span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>{readMinutes} phút đọc</span>
        <span aria-hidden="true">·</span>
        <span>
          Bài viết bởi:{" "}
          <Link href="/gioi-thieu" className="text-forest-600 hover:underline font-medium">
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
            Nội dung bài viết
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
          Dịch vụ liên quan
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {relatedServices(resolvedParams.slug, post.title).map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="block h-full rounded-xl border border-forest-100 bg-forest-50 p-4 hover:border-forest-300 hover:bg-white transition"
              >
                <span className="block font-semibold text-forest-700">
                  {s.label}
                </span>
                <span className="block text-sm text-gray-600 mt-1">{s.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="text-center mt-10">
        <h3 className="text-lg text-moss-500 mb-4">
          Bạn cần đặt xe hoặc báo giá?
        </h3>
        <Link
          href="/lien-he"
          className="inline-block bg-forest-500 text-lemon-500 px-8 py-3 rounded-full text-lg font-semibold hover:bg-forest-600 transition motion-safe:hover:scale-105"
        >
          Liên hệ ngay
        </Link>
      </div>

      {relatedPosts.length > 0 && (
        <section className="mt-14 border-t pt-10">
          <h2 className="text-xl font-bold text-forest-600 mb-6">
            Bài viết liên quan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {relatedPosts.map((related) => {
              const relatedImageUrl = related.coverUrl;
              return (
                <Link
                  key={related.id}
                  href={`/tin-tuc/${related.slug}`}
                  className="flex gap-4 group rounded-xl border p-3 hover:shadow-md transition-shadow bg-white"
                >
                  {relatedImageUrl ? (
                    <Image
                      src={relatedImageUrl}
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
                      {related.publishedAt
                        ? new Date(related.publishedAt).toLocaleDateString("vi-VN")
                        : ""}
                    </p>
                    <h3 className="text-sm font-semibold text-forest-700 group-hover:text-forest-500 line-clamp-2 leading-snug">
                      {related.title}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
