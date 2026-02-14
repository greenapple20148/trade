
import React from 'react';

interface StatsCardProps {
  title: string;
  value: string;
  icon: string;
  color: string;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon, color }) => {
  return (
    <div className="glass p-5 rounded-xl transition-transform hover:scale-[1.02] duration-200">
      <div className="flex justify-between items-start mb-3">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{title}</p>
        <div className={`w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center ${color}`}>
          <i className={`fa-solid ${icon}`}></i>
        </div>
      </div>
      <p className="text-2xl font-bold tracking-tight text-white">{value}</p>
    </div>
  );
};

export default StatsCard;
