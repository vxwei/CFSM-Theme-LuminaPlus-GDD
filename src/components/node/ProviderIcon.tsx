import { memo, useState } from "react";

/**
 * 提供商网站图标：从购买链接（aff_link）的域名自动取 favicon，
 * 放在系统图标前面。没填购买链接、链接不合法、或图标加载失败时
 * 直接不渲染，不占位、不留空框。
 *
 * 只取域名根目录的 /favicon.ico，不走第三方图标服务
 * （Google/DuckDuckGo 的图标接口在国内不一定能打开）。
 */
export function providerFavicon(
  affLink?: string | null,
): { src: string; hostname: string } | null {
  if (!affLink) return null;
  try {
    const url = new URL(affLink);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    return { src: `${url.origin}/favicon.ico`, hostname: url.hostname };
  } catch {
    return null;
  }
}

export const ProviderIcon = memo(function ProviderIcon({
  affLink,
  size = 15,
}: {
  affLink?: string | null;
  size?: number;
}) {
  const favicon = providerFavicon(affLink);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!favicon || failedSrc === favicon.src) return null;

  return (
    <img
      className="provider-icon"
      src={favicon.src}
      alt=""
      title={favicon.hostname}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(favicon.src)}
      style={{ "--provider-icon-size": `${size}px` } as React.CSSProperties}
    />
  );
});
