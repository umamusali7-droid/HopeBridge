import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitch } from './LanguageSwitch';

export interface SidebarItem {
  id: string;
  label: string;
  badge?: number;
  to?: string;
}

export function DashboardLayout({
  roleTitle,
  items,
  activeItem,
  onSelectItem,
  children,
}: {
  roleTitle: string;
  items: SidebarItem[];
  activeItem: string;
  onSelectItem: (id: string) => void;
  children: ReactNode;
}) {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5FAF7] flex flex-col md:flex-row">
      <aside className="w-full md:w-[252px] shrink-0 bg-white border-b md:border-b-0 md:border-r border-[#D9E6DF] flex flex-col">
        <div className="p-5 border-b border-[#EAF2ED]">
          <div className="text-xs font-medium text-[#16865E]">{roleTitle}</div>
          <div className="mt-1 font-display text-sm font-semibold text-[#18352D] truncate">
            {user?.fullName}
          </div>
          <div className="text-xs text-[#526B62] truncate">{user?.email}</div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible flex-1" aria-label="Workspace navigation">
          {items.map((item) => {
            const active = activeItem === item.id;
            const classes = `flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-[#EAF5EF] text-[#18352D]'
                : 'text-[#526B62] hover:bg-[#F5FAF7] hover:text-[#18352D]'
            }`;

            if (item.to) {
              return (
                <Link key={item.id} to={item.to} className={classes}>
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item.id)}
                className={classes}
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="font-mono text-xs text-[#16865E] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block p-4 border-t border-[#EAF2ED] space-y-3">
          <LanguageSwitch compact />
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#526B62] hover:text-[#9F2D2D] hover:bg-[#FDF2F2] rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 max-w-[1160px] w-full">
        {children}
      </main>
    </div>
  );
}
