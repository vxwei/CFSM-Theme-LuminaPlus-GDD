import { useId, type ReactNode } from "react";
import { useVersionInfo } from "@/hooks/useVersionInfo";
import { formatVersionLabel } from "@/utils/versionCompare";

/**
 * 站点底部署名：后端项目 + 本主题，各带 GitHub 链接。
 *
 * 后端链接指向站长自己的定制版仓库 vxwei/CFSM-GDD（2026-12-10 由上游原版改过来），
 * 两条都放到每一页的最下面。链接写死在这里而不是走后台配置：这是「这套面板由什么构成」
 * 的事实，不是站长可配置的展示项。
 *
 * 版本号不直接显示，鼠标放到名字上才在上方弹出（站长要页脚保持干净）。有新版本时名字后面跟一个「新版 vX」
 * 小标签，只给登录站长看 —— 访客升级不了，后端也只对登录请求下发最新版本号。这是唯一的更新提醒入口：
 * 快捷栏上的小点做过又撤掉了，站长不要。
 */

const BACKEND_REPO_URL = "https://github.com/vxwei/CFSM-GDD";
// 后端新版检测读的是上游 version.json（后端 src/utils/version.js），所以「新版」
// 标签仍链上游原版；名字链接链站长自己的定制版仓库。
const BACKEND_UPSTREAM_URL = "https://github.com/huilang-me/CF-Server-Monitor";
const THEME_REPO_URL = "https://github.com/vxwei/CFSM-Theme-LuminaPlus-GDD";
const THEME_CHANGELOG_URL = `${THEME_REPO_URL}/blob/main/CHANGELOG.md`;

export function SiteFooter() {
  const { backend, theme } = useVersionInfo();
  return (
    <footer className="site-footer">
      <span className="site-footer-item">
        Powered by{" "}
        <FooterLink href={BACKEND_REPO_URL} hint={versionHint(backend.current)}>
          <GithubIcon />
          CFSM-GDD
        </FooterLink>
        {backend.update && (
          <UpdateBadge href={BACKEND_UPSTREAM_URL} current={backend.current} update={backend.update} />
        )}
      </span>
      <span className="site-footer-sep" aria-hidden>
        ·
      </span>
      <span className="site-footer-item">
        Theme by{" "}
        <FooterLink href={THEME_REPO_URL} hint={versionHint(theme.current)}>
          <GithubIcon />
          LuminaPlus-GDD
        </FooterLink>
        {theme.update && (
          <UpdateBadge href={THEME_CHANGELOG_URL} current={theme.current} update={theme.update} />
        )}
      </span>
    </footer>
  );
}

/**
 * GitHub 图标：lucide-react 0.473 已不带品牌图标，这里直接内联 GitHub mark，
 * 12px、跟随链接文字颜色，放在每个仓库链接的前面。
 */
function GithubIcon() {
  return (
    <svg
      className="site-footer-github"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function versionHint(version: string | null): string | null {
  return version ? formatVersionLabel(version) : null;
}

/**
 * 悬停时在上方弹出的小提示。不用原生 `title`：浏览器只会把它弹在光标下方、样式也改不了，
 * 而站长要的是「在上方弹、只写版本号」。
 */
function HintBubble({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} role="tooltip" className="site-footer-tooltip">
      {children}
    </span>
  );
}

function FooterLink({
  href,
  hint,
  children,
}: {
  href: string;
  hint: string | null;
  children: ReactNode;
}) {
  const hintId = useId();
  const link = (
    <a
      className="site-footer-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-describedby={hint ? hintId : undefined}
    >
      {children}
    </a>
  );
  if (!hint) return link;
  return (
    <span className="site-footer-hint">
      {link}
      <HintBubble id={hintId}>{hint}</HintBubble>
    </span>
  );
}

/** 「新版 vX」标签；悬停同样在上方弹，写「当前 → 新版」（当前版本拿不到时只写新版本）。 */
function UpdateBadge({
  href,
  current,
  update,
}: {
  href: string;
  current: string | null;
  update: string;
}) {
  const hintId = useId();
  const next = formatVersionLabel(update);
  return (
    <span className="site-footer-hint site-footer-update-hint">
      <a
        className="site-footer-update"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-describedby={hintId}
      >
        新版 {next}
      </a>
      <HintBubble id={hintId}>{current ? `${formatVersionLabel(current)} → ${next}` : next}</HintBubble>
    </span>
  );
}
