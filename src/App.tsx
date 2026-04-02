import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Solar } from 'lunar-javascript';
import { 
  Heart, 
  Send, 
  Star, 
  Loader2,
  Sparkles,
  AlertCircle,
  Plus,
  X,
  BookOpen,
  Users,
  Smile,
  Zap
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import RadarChart from './components/RadarChart';
import { cn } from './utils.ts';
import type { PetMood, ActiveView, DiaryEntry, PetProfile } from './types';
import { LLM_CONFIG, ELEMENT_MAP, CLASH_MAP } from './constants';

// --- Main App ---
export default function App() {
  const [step, setStep] = useState(1);
  const [profiles, setProfiles] = useState<PetProfile[]>([]);
  const [currentProfileId, setCurrentProfileId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('fate');

  const handleSwitchProfile = (id: string) => {
    loadProfile(id, profiles);
  };

  const handleAddNew = () => {
    setStep(1);
    setPetName('');
    setPetBreed('');
    setPetBirth('2023-05-20T13:14');
    setOwnerBirth('');
    setBaziResult(null);
    setCurrentProfileId(null);
  };

  // Form State
  const [petName, setPetName] = useState('');
  const [petBreed, setPetBreed] = useState('');
  const [petBirth, setPetBirth] = useState('2023-05-20T13:14');
  const [ownerBirth, setOwnerBirth] = useState('');

  // Business State
  const [baziResult, setBaziResult] = useState<PetProfile['baziResult'] | null>(null);
  const [diaryInput, setDiaryInput] = useState('');
  const [isDiaryLoading, setIsDiaryLoading] = useState(false);
  const [diaryReplies, setDiaryReplies] = useState<DiaryEntry[]>([]);
  const [weatherForecast, setWeatherForecast] = useState<string>('');
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);
  const [todayPillars, setTodayPillars] = useState<string[]>([]);
  const [clashStatus, setClashStatus] = useState<{ isClash: boolean; type: string | null }>({ isClash: false, type: null });
  const [isHealthLoading, setIsHealthLoading] = useState(false);
  const [isCompatibilityLoading, setIsCompatibilityLoading] = useState(false);
  const [isDosLoading, setIsDosLoading] = useState(false);
  const [mischiefLevel, setMischiefLevel] = useState(0);
  const [isCareModalOpen, setIsCareModalOpen] = useState(false);
  const [careDraft, setCareDraft] = useState<{ vaccine: string; deworming: string; bath: string; grooming: string }>({
    vaccine: '',
    deworming: '',
    bath: '',
    grooming: '',
  });
  const [breedResearch, setBreedResearch] = useState<{ breed: string; items: string[]; sources: string[]; updatedAt: number } | null>(null);
  const [isBreedResearchLoading, setIsBreedResearchLoading] = useState(false);
  const [weatherNow, setWeatherNow] = useState<{ tempC: number; precipitationMm: number; windKmh: number; code: number; label: string } | null>(null);
  const [isWeatherNowLoading, setIsWeatherNowLoading] = useState(false);

  // 1. Init
  useEffect(() => {
    // 随机生成今日调皮值
    setMischiefLevel(Math.floor(Math.random() * 60) + 40);
    const savedProfiles = localStorage.getItem('soulpaws_profiles');
    const savedCurrentId = localStorage.getItem('soulpaws_current_id');
    if (savedProfiles) {
      try {
        const parsedProfiles: PetProfile[] = JSON.parse(savedProfiles);
        setProfiles(parsedProfiles);
        if (parsedProfiles.length > 0) {
          const idToLoad = savedCurrentId && parsedProfiles.find(p => p.id === savedCurrentId) ? savedCurrentId : parsedProfiles[0].id;
          loadProfile(idToLoad, parsedProfiles);
          setStep(2);
        }
      } catch (e) { console.error(e); }
    }
    const solar = Solar.fromDate(new Date());
    const eightChar = solar.getLunar().getEightChar();
    setTodayPillars([eightChar.getYear(), eightChar.getMonth(), eightChar.getDay()]);
  }, []);

  const loadProfile = (id: string, allProfiles: PetProfile[]) => {
    const profile = allProfiles.find(p => p.id === id);
    if (profile) {
      setCurrentProfileId(id);
      setPetName(profile.petName);
      setPetBreed(profile.petBreed);
      setPetBirth(profile.petBirth);
      setOwnerBirth(profile.ownerBirth);
      setBaziResult(profile.baziResult);
      setDiaryReplies(profile.diaryHistory || []);
      localStorage.setItem('soulpaws_current_id', id);
      checkClashes(profile);
      if (!profile.healthTips) generateHealthTips(profile, allProfiles);
      if (profile.ownerBirth && !profile.compatibility) generateCompatibility(profile, allProfiles);
      if (!profile.dosAndDonts) fetchDosAndDonts(profile, allProfiles);
    }
  };

  const checkClashes = (profile: PetProfile) => {
    const today = Solar.fromDate(new Date()).getLunar().getEightChar();
    const todayDayBranch = today.getDay().split('')[1];
    const petDayBranch = profile.baziResult.pillars[2].split('')[1];
    if (CLASH_MAP[todayDayBranch] === petDayBranch) setClashStatus({ isClash: true, type: '日冲' });
    else setClashStatus({ isClash: false, type: null });
  };

  const generateHealthTips = async (profile: PetProfile, allProfiles: PetProfile[]) => {
    if (isHealthLoading) return;
    setIsHealthLoading(true);
    const ageMonths = getAgeMonths(profile.petBirth);
    const ageText = formatAge(ageMonths);
    const element = profile.baziResult.element.label;
    let research = breedResearch && breedResearch.breed === profile.petBreed ? breedResearch : null;
    try {
      if (!research || research.items.length === 0 || Date.now() - research.updatedAt > 1000 * 60 * 60 * 24 * 14) {
        setIsBreedResearchLoading(true);
        const fetched = await fetchBreedResearch(profile.petBreed);
        if (fetched) {
          setBreedResearch(fetched);
          research = fetched;
        }
      }
    } finally {
      setIsBreedResearchLoading(false);
    }

    const researchText = research?.items?.length ? research.items.map((t, i) => `${i + 1}. ${t}`).join('\n') : '（未获取到可用的品种资料，按常规护理建议生成）';
    const systemPrompt = `你是宠物健康顾问，文案风格是“医生叮嘱”：专业、平实、直白，不卖萌。\n\n已知信息：\n- 品种：${profile.petBreed}\n- 年龄：${ageText}\n- 八字日主五行：${element}\n- 八字：${profile.baziResult.pillars.join(' ')}\n\n品种检索摘要（来自公开检索结果的要点，不要逐字照抄）：\n${researchText}\n\n请输出严格 JSON：{\"tips\":[\"...\",\"...\",\"...\"],\"note\":\"一句话提醒：仅供日常参考，异常及时就医\"}。\n要求：每条建议15-28字，尽量具体到可执行动作（饮食/运动/环境/观察点）。`;
    try {
      const response = await fetch(LLM_CONFIG.BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}` },
        body: JSON.stringify({ model: LLM_CONFIG.MODEL, messages: [{ role: 'system', content: systemPrompt }], response_format: { type: "json_object" } }),
      });
      if (response.ok) {
        const data = await response.json();
        const parsed = JSON.parse(data.choices[0].message.content) as { tips?: string[]; note?: string };
        const tips = Array.isArray(parsed?.tips) ? parsed.tips : [];
        const cleaned = tips.filter(Boolean).slice(0, 5);
        const finalTips = parsed?.note ? [...cleaned, parsed.note] : cleaned;
        const updated = allProfiles.map(p => p.id === profile.id ? { ...p, healthTips: finalTips } : p);
        persistProfiles(updated);
      }
    } catch (e) { console.error(e); } finally { setIsHealthLoading(false); }
  };

  const generateCompatibility = async (profile: PetProfile, allProfiles: PetProfile[]) => {
    if (isCompatibilityLoading || !profile.ownerBirth) return;
    setIsCompatibilityLoading(true);
    const ownerSolar = Solar.fromDate(new Date(profile.ownerBirth));
    const ownerEightChar = ownerSolar.getLunar().getEightChar();
    const ownerBazi = `${ownerEightChar.getYear()} ${ownerEightChar.getMonth()} ${ownerEightChar.getDay()}`;
    const systemPrompt = `你是一位“有性格的伙伴型占星师”，语气自然、幽默、去低幼化。根据主人八字[${ownerBazi}]与宠物八字[${profile.baziResult.pillars.join(' ')}]做一段约100字的合盘解读：可以吐槽、可以温柔，但像成年人讲话，不用颜文字。输出严格 JSON：{\"analysis\":\"...\",\"scores\":{\"communication\":0-100,\"growth\":0-100,\"healing\":0-100}}。`;
    try {
      const response = await fetch(LLM_CONFIG.BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}` },
        body: JSON.stringify({ model: LLM_CONFIG.MODEL, messages: [{ role: 'system', content: systemPrompt }], response_format: { type: "json_object" } }),
      });
      if (response.ok) {
        const data = await response.json();
        const result = JSON.parse(data.choices[0].message.content);
        const updated = allProfiles.map(p => p.id === profile.id ? { ...p, compatibility: result } : p);
        setProfiles(updated);
        localStorage.setItem('soulpaws_profiles', JSON.stringify(updated));
      }
    } catch (e) { console.error(e); } finally { setIsCompatibilityLoading(false); }
  };

  const fetchDosAndDonts = async (profile: PetProfile, allProfiles: PetProfile[]) => {
    if (isDosLoading) return;
    setIsDosLoading(true);
    const today = Solar.fromDate(new Date()).getLunar().getEightChar().getDay();
    const systemPrompt = `你是“有分寸的占星伙伴”。根据宠物日主[${profile.baziResult.dayGan}]和今日流日[${today}]，生成3条宜和3条忌，尽量与宠物日常相关（运动、梳毛、洗澡、社交、复查等）。不要使用颜文字或幼稚语气。输出严格 JSON：{\"dos\":[\"宜...\",\"宜...\",\"宜...\"],\"donts\":[\"忌...\",\"忌...\",\"忌...\"]}。`;
    try {
      const response = await fetch(LLM_CONFIG.BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}` },
        body: JSON.stringify({ model: LLM_CONFIG.MODEL, messages: [{ role: 'system', content: systemPrompt }], response_format: { type: "json_object" } }),
      });
      if (response.ok) {
        const data = await response.json();
        const result = JSON.parse(data.choices[0].message.content);
        const updated = allProfiles.map(p => p.id === profile.id ? { ...p, dosAndDonts: result } : p);
        setProfiles(updated);
        localStorage.setItem('soulpaws_profiles', JSON.stringify(updated));
      }
    } catch (e) { console.error(e); } finally { setIsDosLoading(false); }
  };

  const fetchWeatherForecast = async () => {
    if (!baziResult || !currentProfileId) return;
    setIsWeatherLoading(true);
    const today = Solar.fromDate(new Date()).getLunar().getEightChar().getDay();
    const systemPrompt = `你以宠物【${petName}】的口吻写一段“今日状态预报”，自然、有趣、去低幼化，不用颜文字。参考信息：日主[${baziResult.dayGan}]，今日流日[${today}]。控制在60字以内。`;
    try {
      const response = await fetch(LLM_CONFIG.BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}` },
        body: JSON.stringify({ model: LLM_CONFIG.MODEL, messages: [{ role: 'system', content: systemPrompt }] }),
      });
      if (response.ok) {
        const data = await response.json();
        setWeatherForecast(data.choices[0].message.content.trim());
      }
    } catch (e) { console.error(e); } finally { setIsWeatherLoading(false); }
  };

  useEffect(() => {
    if (baziResult && currentProfileId) fetchWeatherForecast();
  }, [baziResult, currentProfileId]);

  useEffect(() => {
    if (activeView !== 'guardian' || !currentProfile) return;
    fetchWeatherNow();
    if (currentProfile.petBreed) {
      setIsBreedResearchLoading(true);
      fetchBreedResearch(currentProfile.petBreed)
        .then((r) => { if (r) setBreedResearch(r); })
        .finally(() => setIsBreedResearchLoading(false));
    }
    if (!currentProfile.healthTips) generateHealthTips(currentProfile, profiles);
  }, [activeView, currentProfileId]);

  const handleSendDiary = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!diaryInput.trim() || isDiaryLoading) return;
    setIsDiaryLoading(true);
    const systemPrompt = `你以宠物【${petName}】的口吻回复主人的碎碎念：“${diaryInput}”。语气自然、有趣、去低幼化，可以幽默吐槽但不使用颜文字，也不要过度卖萌。输出严格 JSON：{\"content\":\"...\",\"mood\":\"energetic|calm|mischievous|sentimental\"}。`;
    try {
      const response = await fetch(LLM_CONFIG.BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}` },
        body: JSON.stringify({ model: LLM_CONFIG.MODEL, messages: [{ role: 'system', content: systemPrompt }], response_format: { type: "json_object" } }),
      });
      if (response.ok) {
        const data = await response.json();
        const result = JSON.parse(data.choices[0].message.content);
        const newEntry = { content: result.content, mood: result.mood as PetMood, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        const updatedHistory = [newEntry, ...diaryReplies];
        setDiaryReplies(updatedHistory);
        setDiaryInput('');
        if (currentProfileId) {
          const updated = profiles.map(p => p.id === currentProfileId ? { ...p, currentMood: newEntry.mood, diaryHistory: updatedHistory } : p);
          setProfiles(updated);
          localStorage.setItem('soulpaws_profiles', JSON.stringify(updated));
        }
      }
    } catch (e) { console.error(e); } finally { setIsDiaryLoading(false); }
  };

  const handleReveal = () => {
    if (petName && petBreed) {
      const date = new Date(petBirth);
      const eightChar = Solar.fromDate(date).getLunar().getEightChar();
      const dayGan = eightChar.getDayGan();
      const element = ELEMENT_MAP[dayGan] || ELEMENT_MAP['庚'];
      const result = { pillars: [eightChar.getYear(), eightChar.getMonth(), eightChar.getDay(), eightChar.getTime()], dayGan, element };
      const newProfile: PetProfile = { id: Date.now().toString(), petName, petBreed, petBirth, ownerBirth, baziResult: result };
      const updated = [...profiles, newProfile];
      setProfiles(updated);
      setBaziResult(result);
      setCurrentProfileId(newProfile.id);
      localStorage.setItem('soulpaws_profiles', JSON.stringify(updated));
      localStorage.setItem('soulpaws_current_id', newProfile.id);
      setStep(2);
    }
  };

  const getRadarData = () => {
    if (!baziResult) return { '木': 50, '火': 50, '土': 50, '金': 50, '水': 50 };
    return {
      '木': baziResult.dayGan === '甲' || baziResult.dayGan === '乙' ? 90 : 45,
      '火': baziResult.dayGan === '丙' || baziResult.dayGan === '丁' ? 90 : 60,
      '土': baziResult.dayGan === '戊' || baziResult.dayGan === '己' ? 90 : 75,
      '金': baziResult.dayGan === '庚' || baziResult.dayGan === '辛' ? 90 : 30,
      '水': baziResult.dayGan === '壬' || baziResult.dayGan === '癸' ? 90 : 85,
    };
  };

  const currentProfile = profiles.find(p => p.id === currentProfileId);

  const persistProfiles = (next: PetProfile[]) => {
    setProfiles(next);
    localStorage.setItem('soulpaws_profiles', JSON.stringify(next));
  };

  const getAgeMonths = (iso: string) => {
    const birth = new Date(iso);
    if (Number.isNaN(birth.getTime())) return null as number | null;
    const now = new Date();
    return (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  };

  const formatAge = (months: number | null) => {
    if (months === null) return '未知年龄';
    const y = Math.floor(months / 12);
    const m = months % 12;
    if (y <= 0) return `${m}个月`;
    if (m === 0) return `${y}岁`;
    return `${y}岁${m}个月`;
  };

  const fetchBreedResearch = async (breed: string) => {
    const normalized = breed.trim();
    if (!normalized) return null;
    const cacheKey = `soulpaws_breed_research_${normalized}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as { breed: string; items: string[]; sources: string[]; updatedAt: number };
        const isFresh = Date.now() - parsed.updatedAt < 1000 * 60 * 60 * 24 * 14;
        if (isFresh && parsed.breed === normalized && Array.isArray(parsed.items)) return parsed;
      } catch {}
    }

    const query = `${normalized} 常见遗传病 科学饲养 禁忌`;
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const items: string[] = [];
    const sources: string[] = [];
    if (typeof data?.AbstractText === 'string' && data.AbstractText.trim()) items.push(data.AbstractText.trim());
    if (typeof data?.AbstractURL === 'string' && data.AbstractURL.trim()) sources.push(data.AbstractURL.trim());
    if (Array.isArray(data?.Results)) {
      for (const r of data.Results) {
        if (typeof r?.Text === 'string' && r.Text.trim()) items.push(r.Text.trim());
        if (typeof r?.FirstURL === 'string' && r.FirstURL.trim()) sources.push(r.FirstURL.trim());
      }
    }
    const related = Array.isArray(data?.RelatedTopics) ? data.RelatedTopics : [];
    for (const t of related) {
      if (typeof t?.Text === 'string' && t.Text.trim()) items.push(t.Text.trim());
      if (typeof t?.FirstURL === 'string' && t.FirstURL.trim()) sources.push(t.FirstURL.trim());
      if (Array.isArray(t?.Topics)) {
        for (const tt of t.Topics) {
          if (typeof tt?.Text === 'string' && tt.Text.trim()) items.push(tt.Text.trim());
          if (typeof tt?.FirstURL === 'string' && tt.FirstURL.trim()) sources.push(tt.FirstURL.trim());
        }
      }
    }

    const dedupItems = Array.from(new Set(items)).slice(0, 6);
    const dedupSources = Array.from(new Set(sources)).slice(0, 4);
    const payload = { breed: normalized, items: dedupItems, sources: dedupSources, updatedAt: Date.now() };
    localStorage.setItem(cacheKey, JSON.stringify(payload));
    return payload;
  };

  const getWeatherLabel = (code: number) => {
    if (code === 0) return '晴';
    if (code === 1 || code === 2) return '多云';
    if (code === 3) return '阴';
    if ([45, 48].includes(code)) return '雾';
    if ([51, 53, 55, 56, 57].includes(code)) return '毛毛雨';
    if ([61, 63, 65, 66, 67].includes(code)) return '下雨';
    if ([71, 73, 75, 77].includes(code)) return '下雪';
    if ([80, 81, 82].includes(code)) return '阵雨';
    if ([95, 96, 99].includes(code)) return '雷雨';
    return '天气多变';
  };

  const fetchWeatherNow = async () => {
    if (isWeatherNowLoading) return;
    setIsWeatherNowLoading(true);
    try {
      const getCoords = async () => {
        if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
          const coords = await new Promise<{ latitude: number; longitude: number } | null>((resolve) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
              () => resolve(null),
              { enableHighAccuracy: false, timeout: 2500 }
            );
          });
          if (coords) return coords;
        }
        const ipRes = await fetch('https://ipapi.co/json/');
        if (!ipRes.ok) return null;
        const ipData = await ipRes.json();
        if (typeof ipData?.latitude === 'number' && typeof ipData?.longitude === 'number') {
          return { latitude: ipData.latitude as number, longitude: ipData.longitude as number };
        }
        return null;
      };

      const coords = await getCoords();
      if (!coords) {
        setWeatherNow(null);
        return;
      }
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,precipitation,weather_code,wind_speed_10m&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const c = data?.current;
      const code = typeof c?.weather_code === 'number' ? (c.weather_code as number) : 0;
      const next = {
        tempC: typeof c?.temperature_2m === 'number' ? (c.temperature_2m as number) : 0,
        precipitationMm: typeof c?.precipitation === 'number' ? (c.precipitation as number) : 0,
        windKmh: typeof c?.wind_speed_10m === 'number' ? (c.wind_speed_10m as number) : 0,
        code,
        label: getWeatherLabel(code),
      };
      setWeatherNow(next);
    } finally {
      setIsWeatherNowLoading(false);
    }
  };

  const BRANCH_TIME: Record<string, string> = {
    '子': '23:00-01:00',
    '丑': '01:00-03:00',
    '寅': '03:00-05:00',
    '卯': '05:00-07:00',
    '辰': '07:00-09:00',
    '巳': '09:00-11:00',
    '午': '11:00-13:00',
    '未': '13:00-15:00',
    '申': '15:00-17:00',
    '酉': '17:00-19:00',
    '戌': '19:00-21:00',
    '亥': '21:00-23:00',
  };

  const getRecentClashWarnings = () => {
    if (!currentProfile) return [];
    const petDayBranch = currentProfile.baziResult.pillars[2]?.split('')[1];
    if (!petDayBranch) return [];
    const warnings: Array<{ dateLabel: string; dayGZ: string; type: string; timeWindow: string }> = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const eightChar = Solar.fromDate(d).getLunar().getEightChar();
      const dayGZ = eightChar.getDay();
      const dayBranch = dayGZ.split('')[1];
      if (CLASH_MAP[dayBranch] === petDayBranch) {
        const dateLabel = d.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
        const timeWindow = BRANCH_TIME[dayBranch] ? `${dayBranch}时 ${BRANCH_TIME[dayBranch]}` : '当日注意作息波动';
        warnings.push({ dateLabel, dayGZ, type: i === 0 ? '今日日冲' : `+${i}天日冲`, timeWindow });
      }
    }
    return warnings;
  };

  const getCareCountdown = (lastDate: string | undefined, monthsCycle: number) => {
    if (!lastDate) return { progress: 0, daysLeft: null as number | null };
    const last = new Date(lastDate);
    const next = new Date(last);
    next.setMonth(next.getMonth() + monthsCycle);
    const now = new Date();
    const totalDays = Math.max(1, Math.round((next.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)));
    const leftDays = Math.round((next.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const progress = Math.min(100, Math.max(0, Math.round(((totalDays - leftDays) / totalDays) * 100)));
    return { progress, daysLeft: leftDays };
  };

  // --- Views ---
  const renderFateView = () => (
    <div className="space-y-8">
      {/* Top: Weather */}
      <div className="card-base p-10 bg-mint-green/30 border-none relative min-h-[260px]">
        <div className="absolute top-0 right-0 p-4 text-lilac-purple/20">
          <Star size={120} strokeWidth={1} />
        </div>
        <div className="flex justify-between items-start mb-6 relative z-10">
          <div>
            <div className="text-[12px] text-ink/40 font-bold tracking-[0.2em] uppercase mb-2">Today's Vibe</div>
            <div className="text-2xl font-serif text-ink flex items-center">
              {todayPillars.join(' ')} 
              {clashStatus.isClash && (
                <span className="ml-3 px-3 py-1 bg-sakura-pink/40 text-ink text-xs rounded-full font-bold tracking-wider flex items-center rotate-3 shadow-sm">
                   {clashStatus.type}！
                </span>
              )}
            </div>
          </div>
          <motion.div 
            animate={{ 
              y: [0, -10, 0],
              rotate: [0, 10, -10, 0]
            }}
            transition={{ repeat: Infinity, duration: 3 }}
            className="text-sakura-pink"
          >
            <Smile size={56} strokeWidth={1.5} />
          </motion.div>
        </div>
        <div className="relative z-10">
          <p className="text-lg font-serif text-ink leading-[1.9] max-w-[90%] mx-auto text-center">
            {isWeatherLoading ? '正在读取今日状态…' : (weatherForecast || '今天精力偏满，你要不要安排一次外出？')}
          </p>
        </div>

        {/* 今日调皮值进度条 */}
        <div className="mt-8 pt-6 border-t border-ink/5 relative z-10">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-serif text-ink/60 flex items-center italic">
              今日调皮值 <Zap size={14} className="ml-1 text-lemon-yellow fill-lemon-yellow" />
            </span>
            <span className="text-sm font-bold text-ink/80">{mischiefLevel}%</span>
          </div>
          <div className="h-4 bg-white/50 rounded-full overflow-hidden relative border border-ink/5">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${mischiefLevel}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-lemon-yellow via-sakura-pink to-lilac-purple relative"
            >
              <div className="absolute inset-0 flex">
                <div className="w-full h-full animate-wave opacity-30 bg-[url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 20%22 preserveAspectRatio=%22none%22%3E%3Cpath d=%22M0 10 Q25 0 50 10 T100 10 V20 H0 Z%22 fill=%22white%22/%3E%3C/svg%3E')] bg-[length:50px_100%] bg-repeat-x" />
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Middle: Radar + DosAndDonts */}
      <div className="grid grid-cols-2 gap-8">
        <div className="card-base p-8 flex flex-col items-center bg-white/60">
          <h3 className="text-[12px] text-ink/30 font-bold tracking-[0.2em] uppercase mb-6 italic">Energy Radar</h3>
          <RadarChart data={getRadarData()} />
        </div>
        <motion.div 
          whileHover={{ rotate: 0 }}
          className="card-base p-10 relative bg-lemon-yellow/20 rotate-1 transition-transform cursor-default border-none min-h-[260px]"
        >
          <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/20 rounded-full blur-xl" />
          <h3 className="text-[12px] text-ink/30 font-bold tracking-[0.2em] uppercase mb-6 italic">Today's Plans</h3>
          <div className="space-y-8 font-serif">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-4 justify-center max-w-[90%] mx-auto">
                {isDosLoading ? (
                  <div className="h-6 w-32 bg-ink/5 rounded-full animate-pulse" />
                ) : (
                  currentProfile?.dosAndDonts?.dos.map((doItem, i) => (
                    <span key={i} className="tape-do font-bold text-ink/80">{doItem}</span>
                  ))
                )}
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-4 justify-center max-w-[90%] mx-auto">
                {isDosLoading ? (
                  <div className="h-6 w-32 bg-ink/5 rounded-full animate-pulse" />
                ) : (
                  currentProfile?.dosAndDonts?.donts.map((dontItem, i) => (
                    <span key={i} className="tape-dont font-bold text-ink/80">{dontItem}</span>
                  ))
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom: Latest Reply + Input */}
      <div className="card-base p-8 bg-lilac-purple/20 border-none relative">
        <div className="absolute top-2 right-4 text-ink/5">
          <Sparkles size={40} />
        </div>
        <h3 className="text-[12px] text-ink/30 font-bold tracking-[0.2em] uppercase mb-6 italic">Soul Connection</h3>
        <AnimatePresence mode="wait">
          {diaryReplies.length > 0 ? (
            <motion.div 
              key={diaryReplies[0].time}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-8 p-6 bg-white/60 rounded-3xl border border-white shadow-sm text-lg text-ink font-serif leading-relaxed relative"
              style={{ borderRadius: '40px 10px 40px 10px' }}
            >
              “{diaryReplies[0].content}”
            </motion.div>
          ) : (
            <div className="mb-8 text-lg text-ink/25 italic font-serif pl-4">今天还没收到你的碎碎念。要不要先说一句？</div>
          )}
        </AnimatePresence>
        
        <form onSubmit={handleSendDiary} className="flex items-center space-x-4 p-5 bg-white/80 rounded-3xl shadow-inner transition-all focus-within:ring-4 focus-within:ring-lilac-purple/20">
          <input 
            value={diaryInput}
            onChange={(e) => setDiaryInput(e.target.value)}
            placeholder="写点今天的事，或者吐槽一下也行。"
            className="flex-1 bg-transparent border-none focus:ring-0 text-lg font-serif placeholder:text-ink/20"
          />
          <button 
            type="submit" 
            disabled={isDiaryLoading || !diaryInput.trim()} 
            className={cn(
              "p-4 rounded-2xl transition-all duration-300",
              diaryInput.trim() ? "bg-sakura-pink text-ink shadow-lg shadow-sakura-pink/20 hover:scale-110 rotate-3" : "bg-ink/5 text-ink/20"
            )}
          >
            {isDiaryLoading ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
          </button>
        </form>
      </div>
    </div>
  );

  const renderDiaryView = () => (
    <div className="space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto pr-4 scroll-smooth">
      {diaryReplies.length > 0 ? diaryReplies.map((entry, i) => (
        <motion.div 
          key={i} 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="card-base p-6 bg-white/60 hover:bg-white transition-all"
        >
          <div className="flex justify-between items-center text-[10px] text-ink/30 mb-4 font-serif">
            <span className="tracking-widest">{entry.time}</span>
            <div className="flex items-center space-x-2">
              <div className={cn(
                "w-1.5 h-1.5 rounded-full",
                entry.mood === 'energetic' ? "bg-lotus-pink" : 
                entry.mood === 'sentimental' ? "bg-smoky-blue" : "bg-powder-gray"
              )} />
              <span className="uppercase tracking-[0.2em] font-bold">{entry.mood}</span>
            </div>
          </div>
          <p className="text-sm font-serif text-ink/80 leading-relaxed italic border-l-2 border-ink/5 pl-4">“{entry.content}”</p>
        </motion.div>
      )) : (
        <div className="h-full flex flex-col items-center justify-center text-ink/20 py-20">
          <BookOpen size={48} className="mb-4 opacity-10" />
          <p className="font-serif italic">契约手账尚未留下痕迹...</p>
        </div>
      )}
    </div>
  );

  const renderGuardianView = () => {
    const profile = currentProfile;
    if (!profile) return null;

    const ageMonths = getAgeMonths(profile.petBirth);
    const ageText = formatAge(ageMonths);
    const element = profile.baziResult.element.label;
    const warnings = getRecentClashWarnings();

    const isBrachy = /法斗|法国斗牛犬|巴哥|斗牛犬|北京犬|西施犬/.test(profile.petBreed);
    const isThunder = weatherNow?.code !== undefined && [95, 96, 99].includes(weatherNow.code);
    const isHot = typeof weatherNow?.tempC === 'number' && weatherNow.tempC >= 28;

    const weatherRisk =
      !weatherNow ? null :
      isThunder ? '今日可能有雷雨，尽量别去户外折腾，情绪容易紧。' :
      (weatherNow.precipitationMm >= 2 ? '外面潮湿或有雨，回家擦干脚底和腹部。' : null);

    const hasBreedResearch = !!(breedResearch && breedResearch.breed === profile.petBreed && breedResearch.items.length);
    const breedRisk =
      isBrachy && isHot ? '短鼻犬高温更危险：今天别剧烈运动，尽量在阴凉处活动。' :
      (hasBreedResearch ? '品种相关风险已纳入“体质锦囊”，按建议观察重点。' : null);

    const getCareDate = (type: 'vaccine' | 'deworming' | 'bath' | 'grooming') => profile.careRecords?.find(r => r.type === type)?.lastDate;
    const vaccineCountdown = getCareCountdown(getCareDate('vaccine'), 12);
    const dewormCountdown = getCareCountdown(getCareDate('deworming'), 3);
    const bathCountdown = getCareCountdown(getCareDate('bath'), 1);
    const groomingCountdown = getCareCountdown(getCareDate('grooming'), 1);

    const isSoon = (d: number | null) => d !== null && d <= 7;
    const formatDays = (d: number | null) => {
      if (d === null) return '未记录';
      if (d < 0) return `已超期${Math.abs(d)}天`;
      return `${d}天`;
    };

    const openCareModal = () => {
      setCareDraft({
        vaccine: getCareDate('vaccine') || '',
        deworming: getCareDate('deworming') || '',
        bath: getCareDate('bath') || '',
        grooming: getCareDate('grooming') || '',
      });
      setIsCareModalOpen(true);
    };

    const applyCareDraftToStorage = (draft: typeof careDraft) => {
      const nextRecords = (type: 'vaccine' | 'deworming' | 'bath' | 'grooming', date: string) => ({ type, lastDate: date });
      const raw = profile.careRecords || [];
      const keep = raw.filter(r => !['vaccine', 'deworming', 'bath', 'grooming'].includes(r.type));
      const add: Array<{ type: 'vaccine' | 'deworming' | 'bath' | 'grooming'; lastDate: string }> = [];
      if (draft.vaccine) add.push(nextRecords('vaccine', draft.vaccine));
      if (draft.deworming) add.push(nextRecords('deworming', draft.deworming));
      if (draft.bath) add.push(nextRecords('bath', draft.bath));
      if (draft.grooming) add.push(nextRecords('grooming', draft.grooming));
      const updatedProfiles = profiles.map(p => p.id === profile.id ? { ...p, careRecords: [...keep, ...add] } : p);
      persistProfiles(updatedProfiles);
    };

    const updateCareDraft = (patch: Partial<typeof careDraft>) => {
      setCareDraft(prev => {
        const next = { ...prev, ...patch };
        applyCareDraftToStorage(next);
        return next;
      });
    };

    const saveCareModal = () => {
      setIsCareModalOpen(false);
    };

    const CareIcon = ({ kind }: { kind: 'vaccine' | 'deworming' | 'bath' | 'grooming' }) => (
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" className="opacity-90">
        {kind === 'vaccine' && (
          <>
            <path d="M9 6l11 11" stroke="rgba(68,68,68,0.55)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M7 10l2-2 8 8-2 2c-1 1-2.5 1-3.4.1L7.1 13.4c-.9-.9-.9-2.4-.1-3.4Z" fill="rgba(225,245,254,0.8)" stroke="rgba(68,68,68,0.45)" strokeWidth="1.8" strokeLinejoin="round"/>
            <path d="M18 8l2-2 3 3-2 2" fill="rgba(255,249,196,0.8)" stroke="rgba(68,68,68,0.45)" strokeWidth="1.8" strokeLinejoin="round"/>
          </>
        )}
        {kind === 'deworming' && (
          <>
            <path d="M6 16c3-5 9-7 14-4 2 1 3 3 3 5" stroke="rgba(68,68,68,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M6 18c2 3 7 4 11 2 3-1 5-3 6-6" stroke="rgba(68,68,68,0.22)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M9 12c1-2 4-3 6-2 2 1 3 3 2 5-1 2-3 3-5 3-2 0-4-1-5-3" fill="rgba(243,229,245,0.7)" stroke="rgba(68,68,68,0.4)" strokeWidth="1.6"/>
          </>
        )}
        {kind === 'bath' && (
          <>
            <path d="M7 16c0 3 2 5 6 5s6-2 6-5" stroke="rgba(68,68,68,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M9 16c0-3 2-6 4-7 2 1 4 4 4 7" fill="rgba(252,228,236,0.7)" stroke="rgba(68,68,68,0.45)" strokeWidth="1.8" strokeLinejoin="round"/>
            <path d="M6 9c1 0 1.8.8 1.8 1.8S7 12.6 6 12.6 4.2 11.8 4.2 10.8 5 9 6 9Z" fill="rgba(225,245,254,0.65)"/>
            <path d="M20 7.6c1 0 1.8.8 1.8 1.8S21 11.2 20 11.2s-1.8-.8-1.8-1.8S19 7.6 20 7.6Z" fill="rgba(255,249,196,0.65)"/>
          </>
        )}
        {kind === 'grooming' && (
          <>
            <path d="M7 18c2-4 5-6 6-6s4 2 6 6" stroke="rgba(68,68,68,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M9 9l8 8" stroke="rgba(68,68,68,0.3)" strokeWidth="2" strokeLinecap="round"/>
            <path d="M9 17c-1 0-2-.8-2-2s.8-2 2-2 2 .8 2 2-.8 2-2 2Z" fill="rgba(255,249,196,0.75)" stroke="rgba(68,68,68,0.35)" strokeWidth="1.5"/>
            <path d="M17 17c-1 0-2-.8-2-2s.8-2 2-2 2 .8 2 2-.8 2-2 2Z" fill="rgba(225,245,254,0.75)" stroke="rgba(68,68,68,0.35)" strokeWidth="1.5"/>
          </>
        )}
      </svg>
    );

    const ProgressBar = ({ progress, gradient, warn }: { progress: number; gradient: string; warn: boolean }) => (
      <div className={cn("h-4 rounded-full overflow-hidden bg-ink/5 border border-ink/5", warn && "warn-pulse")}>
        <div className={cn("h-full", gradient)} style={{ width: `${progress}%` }} />
      </div>
    );

    return (
      <>
        <div className="flex items-center justify-between mb-6">
          <div className="text-base text-ink/60">
            <span className="font-serif">{profile.petBreed}</span>
            <span className="mx-2 text-ink/20">/</span>
            <span className="font-serif">{ageText}</span>
            <span className="mx-2 text-ink/20">/</span>
            <span className="font-serif">日主{element}</span>
          </div>
          <button
            onClick={openCareModal}
            className="px-5 py-3 rounded-3xl bg-white/70 border border-white shadow-sm hover:shadow-md transition-all flex items-center space-x-2"
          >
            <Plus size={18} className="text-ink/60" />
            <span className="font-serif text-ink/70">记录契约</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="card-base p-8 bg-white/65 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-serif text-ink/70 tracking-widest">科学体质锦囊</h3>
              {isBreedResearchLoading && <div className="text-xs text-ink/30">正在检索品种资料…</div>}
            </div>
            <div className="space-y-4">
              {isHealthLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <div key={i} className="h-14 bg-ink/5 rounded-3xl animate-pulse" />)}
                </div>
              ) : (profile.healthTips?.length ? (
                profile.healthTips.slice(0, 4).map((tip, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="p-5 bg-mint-green/25 rounded-[28px] border border-white/60 shadow-sm text-base text-ink/85 font-serif leading-relaxed"
                  >
                    {tip}
                  </motion.div>
                ))
              ) : (
                <div className="p-5 bg-ink/5 rounded-3xl text-ink/45">
                  暂时没有建议。你可以刷新一下，或者稍后再进来看看。
                </div>
              ))}
            </div>
            {breedResearch && breedResearch.breed === profile.petBreed && breedResearch.sources.length ? (
              <div className="pt-2 border-t border-ink/5 text-sm text-ink/35 space-y-1">
                <div className="font-bold tracking-widest uppercase text-[11px]">参考来源</div>
                {breedResearch.sources.slice(0, 2).map((s, i) => (
                  <a key={i} href={s} target="_blank" rel="noreferrer" className="block truncate hover:underline">
                    {s}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div className="card-base p-8 bg-white/65 space-y-6">
            <h3 className="text-sm font-serif text-ink/70 tracking-widest">避坑清单</h3>

            <div className="space-y-4">
              <div className="text-xs text-ink/35 font-bold tracking-widest uppercase">玄学维次</div>
              {warnings.length > 0 ? (
                warnings.map((w, i) => (
                  <div key={i} className="p-5 bg-sakura-pink/25 rounded-[28px] border border-white/60">
                    <div className="flex items-center justify-between">
                      <div className="text-base font-serif text-ink/85">{w.type}</div>
                      <div className="w-10 h-10 rounded-full bg-white/70 border border-white shadow-inner flex items-center justify-center">
                        <AlertCircle size={18} className="text-ink/45" />
                      </div>
                    </div>
                    <div className="mt-1 text-sm text-ink/45 tracking-widest">{w.dateLabel} · {w.dayGZ}</div>
                    <div className="mt-2 text-sm text-ink/55">建议避开：{w.timeWindow} 做洗澡/打针/长途外出。</div>
                  </div>
                ))
              ) : (
                <div className="p-5 bg-lemon-yellow/25 rounded-[28px] border border-white/60 text-ink/55">
                  未来三天未见明显日冲，按正常节奏安排即可。
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="text-xs text-ink/35 font-bold tracking-widest uppercase">环境维次</div>
              <div className="p-5 bg-lilac-purple/18 rounded-[28px] border border-white/60">
                <div className="flex items-center justify-between">
                  <div className="text-base font-serif text-ink/85">
                    {isWeatherNowLoading ? '正在获取当地天气…' : weatherNow ? `当前：${weatherNow.label} ${Math.round(weatherNow.tempC)}℃` : '未获取到天气'}
                  </div>
                  {isThunder && <div className="text-sm font-bold text-ink/70">雷雨提示</div>}
                </div>
                <div className="mt-2 text-sm text-ink/55">
                  {weatherRisk || (weatherNow ? `降水 ${weatherNow.precipitationMm}mm · 风速 ${Math.round(weatherNow.windKmh)}km/h` : '如无法获取天气，请按实际情况调整外出。')}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-xs text-ink/35 font-bold tracking-widest uppercase">品种维次</div>
              <div className="p-5 bg-mint-green/18 rounded-[28px] border border-white/60 text-sm text-ink/60">
                {breedRisk || '暂无额外的品种专项提示。继续观察饮食与排便即可。'}
              </div>
            </div>
          </div>

          <div className="col-span-2 card-base p-8 bg-white/70 space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-serif text-ink/70 tracking-widest">动态契约管理</h3>
              <div className="text-sm text-ink/35">数据会随宠物档案同步保存</div>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <CareIcon kind="vaccine" />
                    <div className="text-base font-serif text-ink/85">年度疫苗</div>
                  </div>
                  <div className="text-sm text-ink/45">{formatDays(vaccineCountdown.daysLeft)}</div>
                </div>
                <ProgressBar progress={vaccineCountdown.progress} gradient="bg-gradient-to-r from-mint-green to-lilac-purple" warn={false} />
                <div className="text-sm text-ink/40">上次：{getCareDate('vaccine') ? new Date(getCareDate('vaccine') as string).toLocaleDateString() : '无'}</div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <CareIcon kind="deworming" />
                    <div className="text-base font-serif text-ink/85">季度驱虫</div>
                  </div>
                  <div className={cn("text-sm", isSoon(dewormCountdown.daysLeft) ? "text-red-600 font-bold" : "text-ink/45")}>{formatDays(dewormCountdown.daysLeft)}</div>
                </div>
                <ProgressBar progress={dewormCountdown.progress} gradient={isSoon(dewormCountdown.daysLeft) ? "bg-red-500" : "bg-gradient-to-r from-sakura-pink to-lemon-yellow"} warn={isSoon(dewormCountdown.daysLeft)} />
                <div className="text-sm text-ink/40">上次：{getCareDate('deworming') ? new Date(getCareDate('deworming') as string).toLocaleDateString() : '无'}</div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <CareIcon kind="bath" />
                    <div className="text-base font-serif text-ink/85">洗澡</div>
                  </div>
                  <div className="text-sm text-ink/45">{formatDays(bathCountdown.daysLeft)}</div>
                </div>
                <ProgressBar progress={bathCountdown.progress} gradient="bg-gradient-to-r from-lilac-purple to-mint-green" warn={false} />
                <div className="text-sm text-ink/40">上次：{getCareDate('bath') ? new Date(getCareDate('bath') as string).toLocaleDateString() : '无'}</div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <CareIcon kind="grooming" />
                    <div className="text-base font-serif text-ink/85">理发/剪指甲</div>
                  </div>
                  <div className="text-sm text-ink/45">{formatDays(groomingCountdown.daysLeft)}</div>
                </div>
                <ProgressBar progress={groomingCountdown.progress} gradient="bg-gradient-to-r from-lemon-yellow to-sakura-pink" warn={false} />
                <div className="text-sm text-ink/40">上次：{getCareDate('grooming') ? new Date(getCareDate('grooming') as string).toLocaleDateString() : '无'}</div>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isCareModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] flex items-center justify-center p-8"
            >
              <div className="absolute inset-0 bg-white/30 backdrop-blur-xl" onClick={() => setIsCareModalOpen(false)} />
              <motion.div
                initial={{ y: 18, scale: 0.98, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ y: 12, scale: 0.98, opacity: 0 }}
                className="relative w-full max-w-xl card-base p-10 bg-white/85"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <div className="text-2xl font-serif text-ink">记录契约</div>
                    <div className="text-sm text-ink/45">把关键日期记下来，系统会自动算进度。</div>
                  </div>
                  <button onClick={() => setIsCareModalOpen(false)} className="p-2 rounded-2xl hover:bg-ink/5 transition-all">
                    <X size={18} className="text-ink/60" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm text-ink/55 tracking-widest font-bold">年度疫苗</label>
                    <input type="date" value={careDraft.vaccine} onChange={(e) => updateCareDraft({ vaccine: e.target.value })} className="form-input relative z-10 text-base" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-ink/55 tracking-widest font-bold">季度驱虫</label>
                    <input type="date" value={careDraft.deworming} onChange={(e) => updateCareDraft({ deworming: e.target.value })} className="form-input relative z-10 text-base" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-ink/55 tracking-widest font-bold">洗澡日期</label>
                    <input type="date" value={careDraft.bath} onChange={(e) => updateCareDraft({ bath: e.target.value })} className="form-input relative z-10 text-base" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-ink/55 tracking-widest font-bold">理发/剪指甲</label>
                    <input type="date" value={careDraft.grooming} onChange={(e) => updateCareDraft({ grooming: e.target.value })} className="form-input relative z-10 text-base" />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-10">
                  <button onClick={() => setIsCareModalOpen(false)} className="px-5 py-3 rounded-3xl bg-ink/5 text-ink/60 hover:bg-ink/10 transition-all">
                    关闭
                  </button>
                  <button onClick={saveCareModal} className="px-6 py-3 rounded-3xl bg-gradient-to-r from-sakura-pink to-mint-green text-ink shadow-lg shadow-sakura-pink/25 hover:scale-[1.02] transition-all">
                    保存
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  };

  const renderCompatibilityView = () => {
    const profile = currentProfile;

    const Section = ({ children }: { children: React.ReactNode }) => (
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        {children}
      </motion.section>
    );

    const Divider = () => (
      <div className="py-6">
        <svg viewBox="0 0 1000 70" className="w-full h-[54px]" fill="none">
          <path
            d="M20 38 C 140 14, 240 62, 360 38 S 580 14, 700 38 S 860 62, 980 38"
            stroke="rgba(68,68,68,0.18)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="8 14"
          />
          <path
            d="M20 38 C 140 54, 240 10, 360 38 S 580 54, 700 38 S 860 10, 980 38"
            stroke="rgba(243,229,245,0.35)"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>
      </div>
    );

    if (!profile?.ownerBirth) {
      return (
        <div className="card-base p-10 bg-white/75 border-none">
          <div className="py-10 flex flex-col items-center text-center">
            <Users size={48} className="text-ink/10 mb-6" />
            <p className="text-lg font-serif text-ink/45 leading-[1.9] max-w-[90%] mx-auto">
              请先在档案里录入主人的生辰，合盘模块才能开始工作。
            </p>
          </div>
        </div>
      );
    }

    if (isCompatibilityLoading) {
      return (
        <div className="card-base p-10 bg-white/75 border-none">
          <div className="py-16 flex flex-col items-center text-center">
            <Loader2 className="animate-spin text-ink/40 mb-6" size={40} />
            <p className="text-lg font-serif text-ink/45 leading-[1.9] max-w-[90%] mx-auto">
              正在生成合盘内容，请稍等。
            </p>
          </div>
        </div>
      );
    }

    const ownerSolar = Solar.fromDate(new Date(profile.ownerBirth));
    const ownerEightChar = ownerSolar.getLunar().getEightChar();
    const ownerDayGan = ownerEightChar.getDayGan();
    const ownerElement = (ELEMENT_MAP[ownerDayGan]?.label || '土') as '木' | '火' | '土' | '金' | '水';
    const petElement = profile.baziResult.element.label as '木' | '火' | '土' | '金' | '水';

    const gen = ['木', '火', '土', '金', '水'] as const;
    const controls: Record<(typeof gen)[number], (typeof gen)[number]> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
    const indexOf = (e: (typeof gen)[number]) => gen.indexOf(e);
    const generates = (a: (typeof gen)[number], b: (typeof gen)[number]) => gen[(indexOf(a) + 1) % 5] === b;
    const isControlled = (a: (typeof gen)[number], b: (typeof gen)[number]) => controls[a] === b;

    const relationText = () => {
      if (petElement === ownerElement) return `你们同元素（${petElement}），更像同频搭档。`;
      if (generates(petElement, ownerElement)) return `宠物在生旺主人的${ownerElement}气。`;
      if (generates(ownerElement, petElement)) return `主人在生旺宠物的${petElement}气。`;
      if (isControlled(petElement, ownerElement)) return `宠物的${petElement}对主人的${ownerElement}有克制感，注意节奏。`;
      if (isControlled(ownerElement, petElement)) return `主人的${ownerElement}对宠物的${petElement}有克制感，注意压力。`;
      return `元素关系较中性，重点看日常互动。`;
    };

    const baseline = profile.compatibility?.scores
      ? Math.round((profile.compatibility.scores.communication + profile.compatibility.scores.growth + profile.compatibility.scores.healing) / 3)
      : 72;

    const hash = (s: string) => {
      let h = 0;
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return h;
    };
    const clamp = (n: number) => Math.max(0, Math.min(100, n));

    const week = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const e = Solar.fromDate(d).getLunar().getEightChar();
      const dayGan = e.getDayGan();
      const dayEl = (ELEMENT_MAP[dayGan]?.label || '土') as (typeof gen)[number];
      let score = baseline;
      if (dayEl === petElement) score += 6;
      if (dayEl === ownerElement) score += 6;
      if (generates(petElement, dayEl) || generates(ownerElement, dayEl)) score += 4;
      if (isControlled(dayEl, petElement) || isControlled(dayEl, ownerElement)) score -= 5;
      score += (hash(`${profile.id}-${e.getDay()}`) % 9) - 4;
      score = clamp(score);
      return {
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        score,
      };
    });

    const linePoints = week.map((p, i) => {
      const x = (i / 6) * 600;
      const y = 140 - (p.score / 100) * 110;
      return { x, y };
    });
    const path = linePoints
      .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
      .join(' ');

    const boostNotes = (() => {
      if (generates(petElement, ownerElement)) {
        return [
          `把互动安排在“轻运动 + 夸奖”，更容易把${ownerElement}气带起来。`,
          `少用强指令，多用固定仪式感（比如固定饭点/散步路线）。`,
        ];
      }
      if (generates(ownerElement, petElement)) {
        return [
          `你多给稳定节奏（作息/喂食/训练），它会更快进入状态。`,
          `今天适合做“短而密”的互动：3分钟训练 + 3分钟抚摸。`,
        ];
      }
      if (petElement === ownerElement) {
        return [
          `你们同频时，记得给彼此留出冷静空间，别把情绪叠加。`,
          `用一个“共同任务”增温：一起散步、一起整理玩具、一起拍照。`,
        ];
      }
      return [
        `冲突多发生在“节奏不一致”：把喂食、运动时间固定下来。`,
        `把奖励做得更明确：对的行为立刻给到零食或夸奖。`,
      ];
    })();

    const analysis = profile.compatibility?.analysis || '暂无合盘解读。你可以点击“重新生成”。';

    return (
      <div className="space-y-8">
        <Section>
          <div className="card-base bg-white/75 border-none p-10">
            <div className="max-w-[90%] mx-auto">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="text-[12px] text-ink/35 font-bold tracking-[0.24em] uppercase">Destiny</div>
                  <div className="text-2xl font-serif font-bold text-ink/85 tracking-wide">缘分合盘</div>
                </div>
                <button
                  onClick={() => generateCompatibility(profile, profiles)}
                  className="px-5 py-3 rounded-3xl bg-white/70 border border-white shadow-sm hover:shadow-md transition-all text-ink/70 font-serif"
                >
                  重新生成
                </button>
              </div>

              <div className="mt-8 flex justify-around items-center">
                <div className="space-y-3 text-center">
                  <div className="w-16 h-16 bg-mint-green/35 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <Heart size={30} className="text-ink/55" />
                  </div>
                  <div className="text-sm font-serif font-bold text-ink/65 tracking-widest">{petName}</div>
                </div>
                <div className="flex flex-col items-center space-y-2">
                  <div className="h-px w-24 bg-gradient-to-r from-transparent via-ink/10 to-transparent" />
                  <Sparkles size={22} className="text-ink/25" />
                  <div className="h-px w-24 bg-gradient-to-r from-transparent via-ink/10 to-transparent" />
                </div>
                <div className="space-y-3 text-center">
                  <div className="w-16 h-16 bg-sakura-pink/35 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <Smile size={30} className="text-ink/55" />
                  </div>
                  <div className="text-sm font-serif font-bold text-ink/65 tracking-widest">主人</div>
                </div>
              </div>

              <div className="mt-8 p-10 bg-white/55 border border-white rounded-[40px]">
                <p className="text-lg font-serif text-ink/80 leading-[2.0] max-w-[90%] mx-auto text-center">
                  {analysis}
                </p>
              </div>
            </div>
          </div>
        </Section>

        <Divider />

        <Section>
          <div className="card-base bg-white/70 border-none p-10">
            <div className="max-w-[90%] mx-auto space-y-6">
              <div className="text-xl font-serif font-bold text-ink/80">五行互补天平</div>
              <div className="text-lg font-serif text-ink/70 leading-[1.9]">
                {relationText()}
              </div>

              <div className="grid grid-cols-3 gap-6 items-center">
                <div className="p-6 bg-mint-green/22 rounded-[32px] border border-white/70 text-center">
                  <div className="text-sm text-ink/40 tracking-widest">宠物日主</div>
                  <div className="text-3xl font-serif font-bold text-ink/80 mt-2">{petElement}</div>
                </div>

                <div className="flex items-center justify-center">
                  <svg width="220" height="90" viewBox="0 0 220 90" fill="none">
                    <path d="M20 56 C 70 30, 150 30, 200 56" stroke="rgba(68,68,68,0.28)" strokeWidth="4" strokeLinecap="round"/>
                    <path d="M110 16 V56" stroke="rgba(68,68,68,0.22)" strokeWidth="4" strokeLinecap="round"/>
                    <path d="M58 62 C 72 78, 92 78, 106 62" stroke="rgba(252,228,236,0.55)" strokeWidth="10" strokeLinecap="round"/>
                    <path d="M114 62 C 128 78, 148 78, 162 62" stroke="rgba(225,245,254,0.55)" strokeWidth="10" strokeLinecap="round"/>
                  </svg>
                </div>

                <div className="p-6 bg-sakura-pink/22 rounded-[32px] border border-white/70 text-center">
                  <div className="text-sm text-ink/40 tracking-widest">主人日主</div>
                  <div className="text-3xl font-serif font-bold text-ink/80 mt-2">{ownerElement}</div>
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Divider />

        <Section>
          <div className="card-base bg-white/70 border-none p-10">
            <div className="max-w-[90%] mx-auto space-y-6">
              <div className="text-xl font-serif font-bold text-ink/80">周默契曲线</div>
              <div className="text-lg font-serif text-ink/65 leading-[1.9]">
                基于本周流日元素与合盘基准分，给你一个“趋势感”参考。
              </div>

              <div className="bg-white/55 border border-white rounded-[40px] p-8">
                <svg viewBox="0 0 600 160" className="w-full h-[180px]">
                  <defs>
                    <linearGradient id="bondStroke" x1="0" x2="1">
                      <stop offset="0" stopColor="rgba(252,228,236,0.95)" />
                      <stop offset="0.5" stopColor="rgba(243,229,245,0.95)" />
                      <stop offset="1" stopColor="rgba(225,245,254,0.95)" />
                    </linearGradient>
                    <linearGradient id="bondArea" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0" stopColor="rgba(243,229,245,0.35)" />
                      <stop offset="1" stopColor="rgba(255,255,255,0)" />
                    </linearGradient>
                  </defs>
                  <path d={path + ` L 600 150 L 0 150 Z`} fill="url(#bondArea)" />
                  <path d={path} fill="none" stroke="url(#bondStroke)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                  {linePoints.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="6" fill="rgba(255,255,255,0.9)" stroke="rgba(68,68,68,0.18)" strokeWidth="2" />
                  ))}
                </svg>

                <div className="grid grid-cols-7 gap-2 mt-4 text-center">
                  {week.map((d, i) => (
                    <div key={i} className="text-sm text-ink/55">
                      <div className="font-serif font-bold">{d.label}</div>
                      <div className="text-ink/35">{d.score}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Divider />

        <Section>
          <div className="card-base bg-white/70 border-none p-10">
            <div className="max-w-[90%] mx-auto space-y-6">
              <div className="text-xl font-serif font-bold text-ink/80">互旺小卡片</div>
              <div className="grid grid-cols-2 gap-8">
                {boostNotes.slice(0, 2).map((t, i) => (
                  <div
                    key={i}
                    className="p-10 bg-lemon-yellow/20 border border-white/70 shadow-sm"
                    style={{ borderRadius: '40px 14px 44px 18px' }}
                  >
                    <div className="text-[12px] text-ink/35 font-bold tracking-[0.24em] uppercase">Note {i + 1}</div>
                    <div className="mt-4 text-lg font-serif text-ink/80 leading-[2.0] max-w-[90%] mx-auto">
                      {t}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>
      </div>
    );
  };

  const renderCreateProfileView = () => (
    <div className="max-w-lg mx-auto card-base p-12 space-y-10 bg-white shadow-2xl border-none">
      <div className="text-center">
        <h2 className="text-3xl font-serif text-ink mb-2">缔结新契约</h2>
        <p className="text-sm text-ink/40 uppercase tracking-[0.2em] font-bold">New Soul Contract</p>
      </div>
      <div className="space-y-8 font-serif relative z-10">
        <div className="space-y-2">
          <label className="text-sm text-ink/50 uppercase font-bold tracking-widest pl-1">它的名字</label>
          <input 
            placeholder="比如：旺财"
            value={petName}
            onChange={e => setPetName(e.target.value)}
            className="form-input relative z-10"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm text-ink/50 uppercase font-bold tracking-widest pl-1">它的品种</label>
          <input 
            placeholder="比如：中华田园猫"
            value={petBreed}
            onChange={e => setPetBreed(e.target.value)}
            className="form-input relative z-10"
          />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-ink/50 uppercase font-bold tracking-widest pl-1">它的生日</label>
            <input 
              type="datetime-local" 
              value={petBirth} 
              onChange={e => setPetBirth(e.target.value)} 
              className="form-input relative z-10 text-base"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-ink/50 uppercase font-bold tracking-widest pl-1">你的生日</label>
            <input 
              type="datetime-local" 
              value={ownerBirth} 
              onChange={e => setOwnerBirth(e.target.value)} 
              className="form-input relative z-10 text-base"
            />
          </div>
        </div>
        <button 
          onClick={handleReveal} 
          disabled={!petName || !petBreed}
          className={cn(
            "w-full py-5 rounded-2xl shadow-xl transition-all duration-300 font-serif tracking-widest text-xl",
            petName && petBreed 
              ? "bg-gradient-to-r from-sakura-pink to-lemon-yellow text-ink shadow-lg shadow-sakura-pink/30 hover:scale-105"
              : "bg-ink/5 text-ink/20 cursor-not-allowed grayscale"
          )}
        >
          ✨ 开启命运手帐
        </button>
      </div>
    </div>
  );

  // --- Main Render ---
  return (
    <div className="min-h-screen bg-linen flex">
      <div className="doodle-layer">
        <svg className="doodle" style={{ top: 18, left: 14, width: 120, height: 120 }} viewBox="0 0 120 120" fill="none">
          <path d="M20 60c12-18 32-28 54-26 18 1 31 10 36 22" stroke="rgba(68,68,68,0.45)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M30 84c10-10 24-16 40-16 19 0 35 8 45 20" stroke="rgba(68,68,68,0.22)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M56 38l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1 4-8Z" fill="rgba(255,249,196,0.7)" stroke="rgba(68,68,68,0.35)" strokeWidth="2" strokeLinejoin="round"/>
        </svg>
        <svg className="doodle" style={{ top: 22, right: 22, width: 120, height: 120, transform: 'rotate(6deg)' }} viewBox="0 0 120 120" fill="none">
          <path d="M34 76c-3-10 3-22 16-26 7-2 14-1 20 2 2-6 7-11 14-13 13-4 26 3 29 16" stroke="rgba(68,68,68,0.35)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M30 76c2 12 14 18 27 15 4-1 8-3 11-6 6 6 15 8 24 5 11-4 16-15 12-27" stroke="rgba(68,68,68,0.22)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M55 62c2-2 6-2 8 0" stroke="rgba(68,68,68,0.35)" strokeWidth="3" strokeLinecap="round"/>
        </svg>
        <svg className="doodle" style={{ bottom: 24, left: 18, width: 140, height: 140, transform: 'rotate(-4deg)' }} viewBox="0 0 140 140" fill="none">
          <path d="M44 96c-7-12-6-26 2-36 10-12 28-14 42-4 12 8 18 25 11 41-6 14-22 22-39 18" stroke="rgba(68,68,68,0.28)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M62 90c2 7 12 9 17 4 5-6 1-15-7-16" stroke="rgba(68,68,68,0.18)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M50 58c2-8 10-14 20-14 11 0 20 7 21 17" stroke="rgba(68,68,68,0.18)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M36 70c6 0 10 4 10 10s-4 10-10 10-10-4-10-10 4-10 10-10Z" fill="rgba(252,228,236,0.55)" stroke="rgba(68,68,68,0.28)" strokeWidth="2"/>
          <path d="M104 70c6 0 10 4 10 10s-4 10-10 10-10-4-10-10 4-10 10-10Z" fill="rgba(225,245,254,0.55)" stroke="rgba(68,68,68,0.28)" strokeWidth="2"/>
        </svg>
        <svg className="doodle" style={{ bottom: 16, right: 16, width: 150, height: 150, transform: 'rotate(8deg)' }} viewBox="0 0 150 150" fill="none">
          <path d="M50 86c-6 3-13 2-18-3-6-6-6-15 0-21 6-6 15-6 21 0 5 5 6 12 3 18" stroke="rgba(68,68,68,0.28)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M98 86c6 3 13 2 18-3 6-6 6-15 0-21-6-6-15-6-21 0-5 5-6 12-3 18" stroke="rgba(68,68,68,0.28)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M68 100c-3 6-10 10-18 10-8 0-15-4-18-10" stroke="rgba(68,68,68,0.22)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M82 100c3 6 10 10 18 10 8 0 15-4 18-10" stroke="rgba(68,68,68,0.22)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M62 62c4-6 8-10 13-10s9 4 13 10" stroke="rgba(68,68,68,0.22)" strokeWidth="3" strokeLinecap="round"/>
          <path d="M58 66c-6 0-10 4-10 9 0 6 4 10 10 10 5 0 9-4 9-10 0-5-4-9-9-9Z" fill="rgba(243,229,245,0.55)" stroke="rgba(68,68,68,0.25)" strokeWidth="2"/>
          <path d="M92 66c-6 0-10 4-10 9 0 6 4 10 10 10 5 0 9-4 9-10 0-5-4-9-9-9Z" fill="rgba(255,249,196,0.55)" stroke="rgba(68,68,68,0.25)" strokeWidth="2"/>
        </svg>
      </div>
      <Sidebar 
        profiles={profiles}
        currentProfileId={currentProfileId}
        activeView={activeView}
        onViewChange={setActiveView}
        onProfileChange={handleSwitchProfile}
        onAddNew={handleAddNew}
      />
      
      <main className="main-content flex-1 h-screen overflow-y-auto custom-scrollbar">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div key="create" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex items-center justify-center p-10">
              {renderCreateProfileView()}
            </motion.div>
          ) : (
            <motion.div
              key={activeView}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
              className="max-w-5xl mx-auto pt-12 pb-24 px-10"
            >
              <header className="mb-12 flex justify-between items-end border-b border-ink/5 pb-8">
                <div>
                  <h2 className="text-4xl font-serif text-ink mb-3 tracking-tight">
                    {activeView === 'fate' ? '今日星轨' : activeView === 'diary' ? '契约手账' : activeView === 'guardian' ? '守护中心' : '缘分合盘'}
                  </h2>
                  <div className="flex items-center space-x-3">
                    <span className="text-[9px] text-ink/30 uppercase tracking-[0.3em] font-bold">{activeView} module</span>
                    <div className="w-1 h-1 bg-ink/10 rounded-full" />
                    <span className="text-[9px] text-ink/30 uppercase tracking-[0.3em] font-bold">paws & fate core</span>
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-base font-serif text-ink/80">{petName} <span className="text-ink/30 mx-1">/</span> {petBreed}</div>
                  <div className="text-[9px] text-ink/30 uppercase font-bold tracking-widest italic opacity-60">Contract: {currentProfileId?.slice(-8)}</div>
                </div>
              </header>

              {activeView === 'fate' && renderFateView()}
              {activeView === 'diary' && renderDiaryView()}
              {activeView === 'guardian' && renderGuardianView()}
              {activeView === 'compatibility' && renderCompatibilityView()}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
