"use client";

import type { MouseEvent } from "react";

const GREETING = "السلام عليكم، عندي استفسار";

function chatUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function WhatsappFloat({ phone }: { phone: string }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const onProduct = window.location.pathname.startsWith("/p/");
    if (!onProduct) return;
    const name = document.querySelector("h1")?.textContent?.trim();
    const text = `${GREETING} عن المنتج ده${name ? `: ${name}` : ""}\n${window.location.origin}${window.location.pathname}`;
    e.currentTarget.href = chatUrl(phone, text);
  };

  return (
    <a
      href={chatUrl(phone, GREETING)}
      onClick={onClick}
      target="_blank"
      rel="noopener noreferrer"
      title="كلمنا على واتساب"
      aria-label="كلمنا على واتساب"
      className="wa-float group fixed start-5 z-[60] isolate flex h-14 items-center gap-2 rounded-full bg-whatsapp ps-4 pe-4 text-ink-deep shadow-lg shadow-black/25 transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-whatsapp-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold sm:start-6"
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M16.04 3C9.02 3 3.3 8.7 3.3 15.72c0 2.24.59 4.43 1.7 6.36L3.2 28.8l6.88-1.8a12.7 12.7 0 0 0 5.96 1.5h.01c7.02 0 12.74-5.7 12.74-12.73 0-3.4-1.33-6.6-3.74-9A12.65 12.65 0 0 0 16.04 3Zm0 23.35h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.08 1.07 1.09-3.98-.25-.41a10.56 10.56 0 0 1-1.62-5.6c0-5.84 4.76-10.6 10.62-10.6 2.83 0 5.5 1.11 7.5 3.12a10.53 10.53 0 0 1 3.1 7.5c0 5.85-4.76 10.6-10.56 10.6Zm5.81-7.94c-.32-.16-1.89-.93-2.18-1.04-.3-.1-.5-.16-.72.16-.21.32-.82 1.04-1 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59a9.6 9.6 0 0 1-1.78-2.2c-.18-.32-.02-.5.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.3.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.08 1.3 3.3.16.2 2.25 3.43 5.44 4.81.76.33 1.35.52 1.81.67.76.24 1.46.2 2 .12.61-.09 1.89-.77 2.15-1.52.27-.74.27-1.38.19-1.52-.08-.13-.29-.21-.61-.37Z" />
      </svg>
      <span className="hidden text-sm font-bold sm:inline">اطلب على واتساب</span>
    </a>
  );
}
