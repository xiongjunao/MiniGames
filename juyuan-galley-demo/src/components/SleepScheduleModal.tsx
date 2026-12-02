import React, { useEffect, useState } from 'react';
import {
  MEAL_SHIFT_ORDER,
  MEAL_SHIFTS,
  RECIPE_BY_ID,
  SLEEP_OPTION_BY_ID,
  SLEEP_OPTIONS,
} from '../data/gameData';
import { MealShiftId, SleepOptionId } from '../types';

interface SleepScheduleModalProps {
  day: number;
  currentShiftId: MealShiftId;
  onConfirmSleep: (sleepOptionId: SleepOptionId, nextShiftId: MealShiftId) => void;
  onClose: () => void;
}

export const SleepScheduleModal: React.FC<SleepScheduleModalProps> = ({
  day,
  currentShiftId,
  onConfirmSleep,
  onClose,
}) => {
  const defaultSleep: SleepOptionId = currentShiftId === 'late_night' ? 'late' : 'early';
  const [sleepId, setSleepId] = useState<SleepOptionId>(defaultSleep);
  const [nextShiftId, setNextShiftId] = useState<MealShiftId>(
    defaultSleep === 'late' ? 'lunch' : 'breakfast'
  );

  const selectedSleep = SLEEP_OPTION_BY_ID[sleepId];
  const selectedNextShift = MEAL_SHIFTS[nextShiftId];
  const currentShift = MEAL_SHIFTS[currentShiftId];

  // If the user switches to a late bedtime that blocks tomorrow's breakfast, auto-shift away from breakfast
  useEffect(() => {
    if (selectedSleep.blocksBreakfastTomorrow && nextShiftId === 'breakfast') {
      setNextShiftId('lunch');
    }
  }, [nextShiftId, selectedSleep.blocksBreakfastTomorrow]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="px-modal-card sleep-modal" onClick={(e) => e.stopPropagation()}>
        <div className="px-modal-head sleep-modal-head">
          <div>
            <span className="px-modal-tag">
              NIGHT {day} // 睡前排班 · 规划第 {day + 1} 天营业
            </span>
            <h2>熄灯入睡与明日开店时段</h2>
            <p>
              今日刚结束 <strong>{currentShift.icon} {currentShift.name}</strong>（{currentShift.timeRange}）。
              先决定今晚几点睡觉，再敲定明天开哪个时段——不同时段流派、菜谱、事件与采购货源完全不同！
            </p>
          </div>
          <button className="px-cwin-close" onClick={onClose} title="先不睡，继续采购/水培">
            ×
          </button>
        </div>

        {/* STEP 1: BEDTIME CHOICE */}
        <div className="sleep-section">
          <div className="sleep-sec-title">
            <span>STEP 1</span> 选择今晚睡觉时间
          </div>
          <div className="sleep-time-grid">
            {SLEEP_OPTIONS.map((opt) => {
              const allowed = opt.minAllowedAfterShifts.includes(currentShiftId);
              const active = sleepId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!allowed}
                  className={`sleep-time-card ${active ? 'st-active' : ''} ${
                    !allowed ? 'st-disabled' : ''
                  }`}
                  onClick={() => allowed && setSleepId(opt.id)}
                >
                  <div className="st-top">
                    <strong className="mono st-clock">{opt.timeLabel}</strong>
                    <span className="st-name">{opt.name}</span>
                  </div>
                  <p className="st-desc">{opt.desc}</p>
                  <div className="st-buff">{opt.buffText}</div>
                  <div className="st-rule">
                    {!allowed
                      ? '今晚夜宵打烊已过此时段'
                      : opt.blocksBreakfastTomorrow
                      ? '⚠ 明日不可选早饭档'
                      : '✓ 明日全时段可选'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 2: TOMORROW'S OPENING MEAL SHIFT */}
        <div className="sleep-section">
          <div className="sleep-sec-title">
            <span>STEP 2</span> 决定第 {day + 1} 天开店时段与流派
          </div>
          <div className="shift-pick-grid">
            {MEAL_SHIFT_ORDER.map((sid) => {
              const s = MEAL_SHIFTS[sid];
              const blocked = sid === 'breakfast' && selectedSleep.blocksBreakfastTomorrow;
              const active = nextShiftId === sid;
              const sigNames = s.signatureRecipeIds
                .map((rid) => RECIPE_BY_ID[rid]?.name)
                .filter(Boolean)
                .join(' / ');

              return (
                <button
                  key={sid}
                  type="button"
                  disabled={blocked}
                  className={`shift-pick-card shift-card-${sid} ${active ? 'sp-active' : ''} ${
                    blocked ? 'sp-blocked' : ''
                  }`}
                  style={{ borderColor: active ? s.accentColor : undefined }}
                  onClick={() => !blocked && setNextShiftId(sid)}
                >
                  <div className="sp-head">
                    <span className="sp-title">
                      {s.icon} {s.name}
                    </span>
                    <span className="sp-tag" style={{ color: s.accentColor }}>
                      {s.playstyleTag}
                    </span>
                  </div>
                  <div className="sp-clock mono">{s.timeRange}</div>

                  {blocked ? (
                    <div className="sp-blocked-msg">
                      熬夜 02:30 入睡起不来赶早市！改选早睡/常规睡可解锁
                    </div>
                  ) : (
                    <>
                      <div className="sp-line">
                        <em>主打：</em>
                        <strong>{sigNames}</strong>
                      </div>
                      <div className="sp-line">
                        <em>事件：</em>
                        <span>{s.eventTitle}</span>
                      </div>
                      <div className="sp-line sp-vendor">
                        <em>采购：</em>
                        <span>{s.vendorHint}</span>
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* CONFIRM BAR */}
        <div className="sleep-confirm-bar">
          <div className="sleep-summary-pill">
            今晚 <strong className="mono text-cyan">{selectedSleep.timeLabel}</strong> 入睡 → 明日{' '}
            <strong style={{ color: selectedNextShift.accentColor }}>
              {selectedNextShift.icon} {selectedNextShift.name}（{selectedNextShift.playstyleTag}）
            </strong>
          </div>
          <button
            className="px-btn-open sleep-go-btn"
            onClick={() => onConfirmSleep(sleepId, nextShiftId)}
          >
            🌙 熄灯睡觉 · 迎接第 {day + 1} 天 →
          </button>
        </div>
      </div>
    </div>
  );
};
