"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, X } from "lucide-react";
import { getLinkedInEmbedUrl, type LinkedInPostFields } from "./linkedin-post";

type LinkedInPostCardProps = {
  post: LinkedInPostFields & { initials: string };
  children: ReactNode;
};

export default function LinkedInPostCard({ post, children }: LinkedInPostCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);
  const embedUrl = getLinkedInEmbedUrl(post.url);
  const postText = post.postText?.trim() || [post.title, post.description].filter(Boolean).join("\n\n");

  useEffect(() => {
    const textElement = textRef.current;
    if (!textElement) return;

    const measureOverflow = () => {
      setIsTruncated(textElement.scrollHeight > textElement.clientHeight + 1);
    };

    measureOverflow();
    const observer = new ResizeObserver(measureOverflow);
    observer.observe(textElement);
    return () => observer.disconnect();
  }, [postText]);

  useEffect(() => {
    if (!isExpanded) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsExpanded(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isExpanded]);

  const postHeader = (
    <div className="post-card-header">
      {post.avatarData ? (
        <Image className="post-avatar" src={post.avatarData} alt={`صورة ${post.name}`} width={46} height={46} unoptimized />
      ) : (
        <div className="post-avatar post-avatar-fallback" aria-hidden="true">{post.initials}</div>
      )}
      <div className="post-author">
        <strong>{post.name}</strong>
        <span>@{post.handle}</span>
      </div>
    </div>
  );

  const postActions = (
    <div className="post-card-actions">
      <a href={post.url} target="_blank" rel="noreferrer">المصدر <ExternalLink size={14} /></a>
      {children}
    </div>
  );

  return (
    <>
      <article className="nominee-card post-card">
        {postHeader}
        <div className="post-card-copy">
          <p ref={textRef} className="post-preview-text" dir="auto">{postText}</p>
          {(isTruncated || embedUrl) && (
            <button className="post-more-button" type="button" onClick={() => setIsExpanded(true)}>
              {isTruncated ? "عرض المزيد" : "فتح المنشور كاملاً"}
            </button>
          )}
        </div>
        {post.imageData ? (
          <button className="post-card-media" type="button" onClick={() => setIsExpanded(true)} aria-label="عرض صورة المنشور بالحجم الكامل">
            <Image
              src={post.imageData}
              alt={`صورة منشور ${post.name}`}
              fill
              sizes="(max-width: 650px) 100vw, (max-width: 900px) 50vw, 33vw"
              className="post-card-image"
              unoptimized
            />
          </button>
        ) : embedUrl ? (
          <iframe
            className="post-card-embed"
            src={embedUrl}
            title={`منشور LinkedIn لـ ${post.name}`}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <div className="post-card-media post-card-media-empty" style={{ background: post.visual || "linear-gradient(135deg,#d9f3fb,#8bd5eb)" }}>
            <span>{post.title}</span>
          </div>
        )}
        {postActions}
      </article>
      {isExpanded && typeof document !== "undefined" && createPortal(
        <div className="post-detail-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsExpanded(false);
        }}>
          <section className="post-detail-modal" role="dialog" aria-modal="true" aria-label={`منشور ${post.name}`}>
            <button className="post-detail-close" type="button" onClick={() => setIsExpanded(false)} aria-label="إغلاق المنشور">
              <X size={20} />
            </button>
            {postHeader}
            <div className="post-detail-body">
              <p dir="auto">{postText}</p>
              {post.imageData && (
                <Image
                  src={post.imageData}
                  alt={`صورة منشور ${post.name}`}
                  width={1200}
                  height={900}
                  className="post-detail-image"
                  unoptimized
                />
              )}
              {embedUrl && (
                <iframe
                  className="post-detail-embed"
                  src={embedUrl}
                  title={`التضمين الرسمي لمنشور ${post.name}`}
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              )}
            </div>
            {postActions}
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
