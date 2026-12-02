import React from 'react';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="px-modal-card guide-modal" onClick={(e) => e.stopPropagation()}>
        <div className="px-modal-head sleep-modal-head">
          <div>
            <span className="px-modal-tag">FIELD MANUAL // 操作与经营指南</span>
            <h2>聚缘小灶操作手册</h2>
          </div>
          <button className="px-cwin-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="guide-grid">
          <section className="guide-block">
            <h3>1. 物品与网格交互（深空当铺 1:1）</h3>
            <ul>
              <li>
                <strong>拖拽与旋转</strong>：左键拖动，拖拽中 <code>滚轮</code> / <code>Q</code> /{' '}
                <code>E</code> / <code>R</code> 旋转，<code>中键</code> / <code>F</code> 翻转 180°，
                <code>右键</code> 取消并放回原位。
              </li>
              <li>
                <strong>容器嵌套</strong>：<code>双击</code> 菜篮（3×3 → 5×5）或餐盘堆（2×2 → 2×6）在附近弹出小窗；直接把生鲜/餐盘拖到容器图标上可快速装入。
              </li>
              <li>
                <strong>快捷操作</strong>：<code>Ctrl + 点击</code> 跨桌面/仓库/容器秒移；在空白处{' '}
                <code>左键拖框</code> 或 <code>Shift + 点击</code> 多选整组拖拽；<code>右键物品/空白格</code>{' '}
                呼出功能菜单与智能整理。
              </li>
              <li>
                <strong>连续手持模式</strong>：营业时右键 <code>菜籽油 / 黑椒</code> 选择「手持连续使用」，直接左键点锅即可连续倒油撒料，右键放下。
              </li>
            </ul>
          </section>

          <section className="guide-block">
            <h3>2. 灶台做菜与出餐流程</h3>
            <ul>
              <li>
                <strong>备料整备</strong>：在下方切换 <code>灶台桌面</code> 与 <code>后厨仓库</code>，把今日要用的锅、油、餐盘与食材放到桌面（营业开始后仓库自动锁闭）。
              </li>
              <li>
                <strong>热油不糊锅</strong>：把菜籽油拖向平底锅预热，油温进入绿区即可下菜；仅放油会恒温保温，不会烧焦。
              </li>
              <li>
                <strong>洗切与装盘</strong>：青菜/番茄先拖到左台面 <code>水槽</code> 洗净，星菇/肉排先拖到右台面{' '}
                <code>砧板</code> 切配，晨露鲜蛋免处理直接下锅；熟后拖 <code>餐盘</code> 装盘或直接从锅拖给窗口顾客！
              </li>
              <li>
                <strong>清理废料</strong>：不要的食材或菜品可直接拖到画面最左下角的 <code>垃圾桶</code>。
              </li>
            </ul>
          </section>

          <section className="guide-block guide-block-wide">
            <h3>3. 四时段开店流派、水培与睡前排班</h3>
            <ul>
              <li>
                <strong>四个营业时段</strong>：<code>早饭（极速翻台）</code>、<code>中饭（套餐补贴）</code>、
                <code>晚饭（精品品控）</code>、<code>夜宵（黑市暴击）</code> 各自拥有不同的主打菜谱、触发事件与采购特供货源。
              </li>
              <li>
                <strong>打烊采购与水培</strong>：营业结束后，在窗口向当期供应商采购，或切至 <code>水培培育舱</code> 排布净水塔、水路管、生态灯与营养泵收获 A/S 级鲜材。
              </li>
              <li>
                <strong>睡前排班</strong>：整理完毕后点击右下角 <code>睡袋</code>，先选择今晚入睡时间（影响次日洗切速度、采购折扣与能否赶早饭档），再决定明天开哪个时段！
              </li>
            </ul>
          </section>
        </div>

        <button className="px-btn-open px-btn-full" onClick={onClose}>
          返回小灶
        </button>
      </div>
    </div>
  );
};
