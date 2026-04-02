export const LLM_CONFIG = {
  BASE_URL: '/api/chat/completions', 
  MODEL: 'deepseek-chat', 
};

export const ELEMENT_MAP: Record<string, { label: string, color: string, title: string, bgColor: string }> = {
  '甲': { label: '木', color: '#8BA3C7', title: '森之守护者', bgColor: '#E8F5E9' },
  '乙': { label: '木', color: '#8BA3C7', title: '灵动小草灵', bgColor: '#E8F5E9' },
  '丙': { label: '火', color: '#D3B8B8', title: '暖阳小太阳', bgColor: '#FCE4EC' },
  '丁': { label: '火', color: '#D3B8B8', title: '烛火小精灵', bgColor: '#FCE4EC' },
  '戊': { label: '土', color: '#B0B5B9', title: '厚土小磐石', bgColor: '#FFF3E0' },
  '己': { label: '土', color: '#B0B5B9', title: '田园小耕耘', bgColor: '#FFF3E0' },
  '庚': { label: '金', color: '#4A5D4E', title: '坚毅小战士', bgColor: '#F5F5F5' },
  '辛': { label: '金', color: '#4A5D4E', title: '璀璨小珍珠', bgColor: '#F5F5F5' },
  '壬': { label: '水', color: '#8BA3C7', title: '奔涌小浪花', bgColor: '#E3F2FD' },
  '癸': { label: '水', color: '#8BA3C7', title: '静谧小艺术家', bgColor: '#E3F2FD' },
};

export const CLASH_MAP: Record<string, string> = {
  '子': '午', '午': '子',
  '丑': '未', '未': '丑',
  '寅': '申', '申': '寅',
  '卯': '酉', '酉': '卯',
  '辰': '戌', '戌': '辰',
  '巳': '亥', '亥': '巳'
};
