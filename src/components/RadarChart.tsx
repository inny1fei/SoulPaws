import React from 'react';
import { motion } from 'framer-motion';

interface RadarChartProps {
  data: Record<string, number>;
}

const RadarChart: React.FC<RadarChartProps> = ({ data }) => {
  const elements = ['木', '火', '土', '金', '水'];
  const centerX = 100;
  const centerY = 100;
  const radius = 60;

  const points = elements.map((_, i) => {
    const angle = (i * 2 * Math.PI) / elements.length - Math.PI / 2;
    const value = data[elements[i]] || 50;
    const r = (value / 100) * radius;
    return {
      x: centerX + r * Math.cos(angle),
      y: centerY + r * Math.sin(angle),
      labelX: centerX + (radius + 20) * Math.cos(angle),
      labelY: centerY + (radius + 20) * Math.sin(angle),
    };
  });

  const pathData = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ') + ' Z';

  return (
    <div className="relative w-48 h-48 mx-auto">
      <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
        {/* 背景圆环 */}
        {[0.2, 0.4, 0.6, 0.8, 1].map((r, i) => (
          <circle key={i} cx={centerX} cy={centerY} r={radius * r} fill="none" stroke="rgba(44, 48, 50, 0.05)" strokeWidth="1" />
        ))}
        {/* 放射轴 */}
        {elements.map((_, i) => {
          const angle = (i * 2 * Math.PI) / elements.length - Math.PI / 2;
          return (
            <line key={i} x1={centerX} y1={centerY} x2={centerX + radius * Math.cos(angle)} y2={centerY + radius * Math.sin(angle)} stroke="rgba(44, 48, 50, 0.05)" strokeWidth="1" />
          );
        })}
        {/* 数据区域 */}
        <motion.path
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 2, ease: "easeInOut" }}
          d={pathData}
          fill="rgba(243, 229, 245, 0.4)"
          stroke="#D3B8B8"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* 标签 */}
        {elements.map((el, i) => (
          <text key={i} x={points[i].labelX} y={points[i].labelY} textAnchor="middle" alignmentBaseline="middle" className="text-xs font-serif fill-ink/60">
            {el}
          </text>
        ))}
      </svg>
    </div>
  );
};

export default RadarChart;
