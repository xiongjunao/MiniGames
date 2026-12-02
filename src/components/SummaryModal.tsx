import React from 'react';
import { getReputationTier, MEAL_SHIFTS, RENT_CYCLE_DAYS } from '../data/gameData';
import { DaySummary } from '../types';

interface SummaryModalProps {
  summary: DaySummary;
  reputation: number;
  cash: number;
  onProceedToAfterHours: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  summary,
  reputation,
  cash,
  onProceedToAfterHours,
}) => {
  const tier = getReputationTier(reputation);
  const shift = MEAL_SHIFTS[summary.shiftId];
  const daysUntilRent = RENT_CYCLE_DAYS - (summary.day % RENT_CYCLE_DAYS);

  return (
    <div className="modal-backdrop">
      <div className="px-modal-card">
        <div className="px-modal-head">
          <span className="px-modal-tag">
            DAY {summary.day} · {shift.enName} // 打烊结算单
          </span>
          <h2>
            第 {summary.day} 天 · {shift.icon} {shift.name}结束
          </h2>
          <p>
            流派 <strong style={{ color: shift.accentColor }}>{shift.playstyleTag}</strong> · 完成{' '}
            <strong>{summary.ordersServed}</strong> 单（完美{' '}
            <strong className="text-amber">{summary.perfectCount}</strong> · 逾期{' '}
            <strong>{summary.ordersMissed}</strong>）
          </p>
        </div>

        <div className="px-ledger">
          <div className="ledger-row">
            <span>
              聚缘庄固定补贴
              <small>
                {summary.ordersServed >= summary.targetOrders
                  ? shift.stipendMult > 1
                    ? `（达标 · ${shift.eventTitle} +${Math.round((shift.stipendMult - 1) * 100)}%）`
                    : '（已达标）'
                  : `（目标 ${summary.targetOrders} 单，按比例发放）`}
              </small>
            </span>
            <strong className="mono text-emerald">+{summary.fixedStipend} 贝</strong>
          </div>
          <div className="ledger-row">
            <span>菜品基础收入</span>
            <strong className="mono text-emerald">+{summary.dishRevenue} 贝</strong>
          </div>
          <div className="ledger-row">
            <span>火候、连击与品质小费</span>
            <strong className="mono text-amber">+{summary.tipsRevenue} 贝</strong>
          </div>
          {summary.eventBonusRevenue > 0 && (
            <div className="ledger-row">
              <span>时段事件赏金（{shift.eventTitle}）</span>
              <strong className="mono text-cyan">+{summary.eventBonusRevenue} 贝</strong>
            </div>
          )}
          {summary.rentPaid > 0 ? (
            <div className="ledger-row text-red">
              <span>场地能源维护费（每 {RENT_CYCLE_DAYS} 天）</span>
              <strong className="mono">-{summary.rentPaid} 贝</strong>
            </div>
          ) : (
            <div className="ledger-row text-muted">
              <span>距离下次维护费结算</span>
              <span className="mono">还剩 {daysUntilRent} 天</span>
            </div>
          )}

          <div className="ledger-divider" />

          <div className="ledger-row ledger-total">
            <span>今日净收支 / 余额</span>
            <span className="mono">
              <strong className={summary.netCashDelta >= 0 ? 'text-emerald' : 'text-red'}>
                {summary.netCashDelta >= 0 ? '+' : ''}
                {summary.netCashDelta} 贝
              </strong>
              <em className="ledger-bal">现有 {cash} 贝</em>
            </span>
          </div>

          <div className="ledger-row">
            <span>食坊信誉变动</span>
            <span className="mono">
              <strong className={summary.repGained >= 0 ? 'text-cyan' : 'text-red'}>
                {summary.repGained >= 0 ? '+' : ''}
                {summary.repGained}
              </strong>{' '}
              · {tier.title}
            </span>
          </div>
        </div>

        <div className="px-modal-tip">
          <strong>{shift.vendorClerkName}</strong> 已在采购窗口就位（{shift.vendorHint}），水培培育舱也已成熟！整理完仓库后别忘了<strong>选择入睡时间并决定明日开店时段</strong>。
        </div>

        <button className="px-btn-open px-btn-full" onClick={onProceedToAfterHours}>
          前往「03 采购与培育」 →
        </button>
      </div>
    </div>
  );
};
