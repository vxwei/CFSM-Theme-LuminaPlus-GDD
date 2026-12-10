// 与后端 computeUsedByType 保持一致，空或未知类型按 max 处理。
export interface TrafficDisplay {
  fraction: number;
  color: string;
  remainingLabel: string;
  detail: string;
  typeLabel: string;
  /** 流量重置倒计时文案，如“剩余 12 天”；无重置日时为空串（悬停提示用） */
  resetLabel: string;
  /** 倒计时天数简写，如“26 天”；无重置日时为空串（卡片行与详情页可见文案用，
      单位本身已说明是天数，不再重复“剩余”） */
  resetDaysLabel: string;
}

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * 按节点的 `traffic_limit_type` 从累计上/下行总量算出已用流量。默认(空/未知)为 "max",与后端一致。
 */
export function computeTrafficUsed(
  type: string | null | undefined,
  up: number,
  down: number,
): number {
  const safeUp = nonNegative(up);
  const safeDown = nonNegative(down);
  switch ((type ?? "").trim().toLowerCase()) {
    case "up":
      return safeUp;
    case "down":
      return safeDown;
    case "sum":
      return safeUp + safeDown;
    case "min":
      return Math.min(safeUp, safeDown);
    case "max":
    default:
      return Math.max(safeUp, safeDown);
  }
}

interface TrafficUsage {
  used: number;
  limit: number;
  unlimited: boolean;
  remaining: number;
  fraction: number;
}

// 首页卡片与实例详情共用同一归约口径。
export function resolveTrafficUsage(
  type: string | null | undefined,
  up: number,
  down: number,
  limit: number,
): TrafficUsage {
  const used = computeTrafficUsed(type, up, down);
  const unlimited = !(limit > 0);
  const remaining = unlimited ? 0 : Math.max(0, limit - used);
  const fraction = unlimited ? 0 : Math.max(0, Math.min(1, used / limit));
  return { used, limit, unlimited, remaining, fraction };
}

export function trafficTypeLabel(type: string | null | undefined): string {
  switch ((type ?? "").trim().toLowerCase()) {
    case "up":
      return "仅上行";
    case "down":
      return "仅下行";
    case "sum":
      return "上行+下行";
    case "min":
      return "上下取小";
    case "max":
    default:
      return "上下取大";
  }
}

export interface TrafficReset {
  /** 下次重置时刻（UTC 00:00）；无重置日时为 null */
  nextReset: Date | null;
  /** 剩余整天数（向上取整）；无重置日时为 null */
  daysLeft: number | null;
  /** 显示文案，如“剩余 12 天”；无重置日时为空串 */
  label: string;
  /** 天数简写，如“26 天”；无重置日时为空串 */
  daysLabel: string;
}

const MS_PER_DAY = 86_400_000;

/**
 * 流量重置倒计时：流量按 reset_day 在每月 UTC 00:00（北京时间 08:00）清零，
 * 与 agent 侧的月累计口径一致。reset_day 缺失/为 0 时不显示。
 * 剩余天数向上取整：重置当天 08:00（北京）前算 1 天，过后滚到下个周期。
 * reset_day 为 29–31 时遇小月按当月最后一天算。
 */
export function resolveTrafficReset(
  resetDay: number | null | undefined,
  now: Date = new Date(),
): TrafficReset {
  const empty: TrafficReset = { nextReset: null, daysLeft: null, label: "", daysLabel: "" };
  const day = Math.floor(Number(resetDay) || 0);
  if (day < 1 || day > 31) return empty;
  const daysInMonth = (year: number, month: number): number =>
    new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  let next = new Date(Date.UTC(year, month, Math.min(day, daysInMonth(year, month))));
  if (next.getTime() <= now.getTime()) {
    const nextMonth = month + 1;
    next = new Date(Date.UTC(year, nextMonth, Math.min(day, daysInMonth(year, nextMonth))));
  }
  const daysLeft = Math.ceil((next.getTime() - now.getTime()) / MS_PER_DAY);
  return { nextReset: next, daysLeft, label: `剩余 ${daysLeft} 天`, daysLabel: `${daysLeft} 天` };
}

/**
 * 流量剩余 + 重置倒计时的一行文案，如“剩余 410 GB · 26 天”；无重置日时只写“剩余 410 GB”。
 * 大卡左列、紧凑卡、列表、详情页共用这套文案（迷你卡不显示倒计时）。
 */
export function formatRemainingReset(remainingLabel: string, resetDaysLabel: string): string {
  return `剩余 ${remainingLabel}${resetDaysLabel ? ` · ${resetDaysLabel}` : ""}`;
}
