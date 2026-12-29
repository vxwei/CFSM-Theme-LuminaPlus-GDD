import { memo, useState } from "react";

/**
 * 提供商网站图标：放在系统图标前面，只展示、不做跳转。
 * 图标来源优先用后台填的「提供商网址」（provider_url），
 * 没填时回退到购买链接（aff_link）的域名。
 * 两者都没填、链接不合法、或图标加载失败时直接不渲染，不占位。
 *
 * 只取域名根目录的 /favicon.ico，不走第三方图标服务
 * （Google/DuckDuckGo 的图标接口在国内不一定能打开）。
 */
export function providerFavicon(
  providerUrl?: string | null,
  affLink?: string | null,
): { src: string; hostname: string } | null {
  const raw = (providerUrl || "").trim() || (affLink || "").trim();
  if (!raw) return null;
  // 后台允许直接填域名，这里同样兜底补 https://。
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    return { src: `${url.origin}/favicon.ico`, hostname: url.hostname };
  } catch {
    return null;
  }
}

export const ProviderIcon = memo(function ProviderIcon({
  affLink,
  providerUrl,
  size = 15,
}: {
  affLink?: string | null;
  providerUrl?: string | null;
  size?: number;
}) {
  const favicon = providerFavicon(providerUrl, affLink);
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
