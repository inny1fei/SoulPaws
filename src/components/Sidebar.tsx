import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { cn } from '../utils.ts';
import type { PetProfile, ActiveView } from '../types';

interface SidebarProps {
  profiles: PetProfile[];
  currentProfileId: string | null;
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  onProfileChange: (id: string) => void;
  onAddNew: () => void;
}

const HandIconOrbit = ({ active }: { active: boolean }) => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className={cn("shrink-0", active ? "opacity-100" : "opacity-80")}>
    <path d="M14 4.5c4.9 0 8.9 4 8.9 8.9S18.9 22.3 14 22.3 5.1 18.3 5.1 13.4 9.1 4.5 14 4.5Z" stroke="rgba(68,68,68,0.7)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M4 16.6c3.1-3 7.2-4.7 11.7-4.7 3.2 0 6.2.8 8.9 2.2" stroke="rgba(68,68,68,0.25)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M19.8 8.8c-1.6 1.1-3.6 1.7-5.8 1.7-2.2 0-4.2-.6-5.9-1.7" stroke="rgba(68,68,68,0.25)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M17.6 16.8c0 1.8-1.6 3.3-3.6 3.3s-3.6-1.5-3.6-3.3 1.6-3.3 3.6-3.3 3.6 1.5 3.6 3.3Z" fill={active ? "rgba(252,228,236,0.9)" : "rgba(225,245,254,0.65)"} stroke="rgba(68,68,68,0.5)" strokeWidth="1.5"/>
  </svg>
);

const HandIconDiary = ({ active }: { active: boolean }) => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className={cn("shrink-0", active ? "opacity-100" : "opacity-80")}>
    <path d="M8 6.2h11.3c1.5 0 2.7 1.2 2.7 2.7v12c0 1.5-1.2 2.7-2.7 2.7H8c-1.5 0-2.7-1.2-2.7-2.7v-12c0-1.5 1.2-2.7 2.7-2.7Z" fill={active ? "rgba(243,229,245,0.85)" : "rgba(255,249,196,0.55)"} stroke="rgba(68,68,68,0.7)" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M9 10h9.5" stroke="rgba(68,68,68,0.35)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M9 13.7h8.2" stroke="rgba(68,68,68,0.35)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M9 17.4h6.5" stroke="rgba(68,68,68,0.35)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M7.2 7.3c.8 1.1 1.2 2.6 1.2 4.3v12.1" stroke="rgba(68,68,68,0.25)" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const HandIconGuardian = ({ active }: { active: boolean }) => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className={cn("shrink-0", active ? "opacity-100" : "opacity-80")}>
    <path d="M14 4.4c2.8 2 5.4 2.7 7.9 3v7.4c0 5.1-3.2 8.6-7.9 9.8-4.7-1.2-7.9-4.7-7.9-9.8V7.4c2.5-.3 5.1-1 7.9-3Z" fill={active ? "rgba(225,245,254,0.85)" : "rgba(252,228,236,0.55)"} stroke="rgba(68,68,68,0.7)" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M10.2 14.5l2.3 2.4 5.3-5.6" stroke="rgba(68,68,68,0.6)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7.6 9.2c1.5.6 3.5.9 6.4.9 2.8 0 4.8-.3 6.4-.9" stroke="rgba(68,68,68,0.22)" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const HandIconBond = ({ active }: { active: boolean }) => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className={cn("shrink-0", active ? "opacity-100" : "opacity-80")}>
    <path d="M14 24.3c-5.1-3-8.7-6.4-8.7-10.4 0-2.7 2.1-4.7 4.7-4.7 1.7 0 3.1.7 4 2 1-1.3 2.4-2 4-2 2.6 0 4.7 2 4.7 4.7 0 4-3.6 7.4-8.7 10.4Z" fill={active ? "rgba(252,228,236,0.95)" : "rgba(243,229,245,0.6)"} stroke="rgba(68,68,68,0.7)" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M8.2 13.8c.6-1.6 2-2.8 3.8-2.8" stroke="rgba(68,68,68,0.22)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M19.8 13.8c-.6-1.6-2-2.8-3.8-2.8" stroke="rgba(68,68,68,0.22)" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const navItems: Array<{ id: ActiveView; label: string; Icon: (p: { active: boolean }) => React.ReactNode }> = [
  { id: 'fate', label: '今日星轨', Icon: HandIconOrbit },
  { id: 'diary', label: '契约手账', Icon: HandIconDiary },
  { id: 'guardian', label: '守护中心', Icon: HandIconGuardian },
  { id: 'compatibility', label: '缘分合盘', Icon: HandIconBond },
];

const Sidebar: React.FC<SidebarProps> = ({ 
  profiles, 
  currentProfileId, 
  activeView, 
  onViewChange, 
  onProfileChange, 
  onAddNew 
}) => {
  return (
    <aside className="sidebar">
      <div className="flex flex-col h-full">
        <h1 className="text-4xl font-serif text-ink mb-16 pl-2 rotate-[-2deg]">🐾 SoulPaws</h1>
        
        {/* 导航区 */}
        <nav className="space-y-4 mb-12">
          {navItems.map(item => (
            <button 
              key={item.id} 
              onClick={() => onViewChange(item.id)}
              className={cn(
                "w-full text-left p-4 rounded-2xl flex items-center space-x-4 transition-all duration-300 font-serif text-lg",
                activeView === item.id 
                  ? "bg-mint-green/60 text-ink shadow-sm rotate-1 scale-105" 
                  : "text-ink/60 hover:bg-lemon-yellow/30 hover:rotate-[-1deg]"
              )}
            >
              <item.Icon active={activeView === item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* 宠物列表 */}
        <div className="flex-grow overflow-y-auto pr-2 -mr-4 space-y-4">
          <h3 className="text-sm font-serif text-ink/40 mb-4 pl-4 uppercase tracking-widest italic">契约档案</h3>
          {profiles.map(p => (
            <button 
              key={p.id} 
              onClick={() => onProfileChange(p.id)}
              className={cn(
                "w-full text-left p-3 rounded-2xl flex items-center space-x-4 transition-all duration-300",
                currentProfileId === p.id 
                  ? "bg-white shadow-md border-b-4 border-sakura-pink/60 -translate-y-1" 
                  : "hover:bg-white/40"
              )}
            >
              <div 
                className="w-10 h-10 rounded-full flex-shrink-0 border-2 shadow-inner overflow-hidden"
                style={{ 
                  borderColor: p.baziResult.element.color + '44',
                  background: `radial-gradient(circle at 30% 30%, white, ${p.baziResult.element.color}44)`
                }}
              />
              <span className="font-serif text-ink/80 text-base truncate">{p.petName}</span>
              {currentProfileId === p.id && (
                <motion.div 
                  layoutId="profile-highlight" 
                  className="w-2 h-2 bg-sakura-pink rounded-full ml-auto animate-pulse" 
                />
              )}
            </button>
          ))}
        </div>

        {/* 添加新契约 */}
        <div className="pt-6 border-t border-ink/5 mt-6">
          <button 
            onClick={onAddNew}
            className="w-full p-4 rounded-2xl flex items-center justify-center space-x-3 text-ink/40 hover:text-ink hover:bg-lemon-yellow/40 transition-all duration-300 border-2 border-dashed border-ink/10 hover:border-lemon-yellow/60 font-serif"
          >
            <Plus size={20} />
            <span className="text-base">缔结新契约</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
