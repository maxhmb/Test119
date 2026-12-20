import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, KeyRound } from 'lucide-react';
import { STAT_CATALOG, STAT_GROUPS } from './statCatalog';
import { statInfo } from './statInfo';
import { hasCustomWording, useWordingVersion } from './statWording';
import StatWordingDialog from './StatWordingDialog';

// Every stat popup the app can show, grouped behind one button - what fires it and where it
// sits in the queue is written beside it, and the key opens its wording
export default function StatCatalogList() {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  useWordingVersion();

  const editing = STAT_CATALOG.find((stat) => stat.id === editingId) || null;

  return (
    <div className="border-t border-slate-200 pt-1.5">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="h-6 w-full justify-start px-1 text-[10px] text-slate-600 hover:bg-slate-100"
      >
        {open ? <ChevronUp className="w-3 h-3 mr-1" /> : <ChevronDown className="w-3 h-3 mr-1" />}
        Edit Live Stat Wording
      </Button>

      {open && (
        <div className="space-y-1">
          <p className="text-[9px] text-slate-400 px-1">
            key = edit wording · trigger and priority are listed under each stat
          </p>

          <div className="max-h-72 overflow-y-auto pr-1 space-y-1.5">
            {STAT_GROUPS.map((group) => {
              const stats = STAT_CATALOG.filter((stat) => stat.group === group);
              if (stats.length === 0) return null;

              return (
                <div key={group} className="space-y-0.5">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{group}</p>
                  {stats.map((stat) => {
                    const info = statInfo(stat.id);

                    return (
                      <div key={stat.id} className="rounded border border-slate-100 bg-white px-1 py-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium text-slate-600">{stat.label}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingId(stat.id)}
                            className="h-4 w-4 p-0 shrink-0"
                            title="Edit wording"
                          >
                            <KeyRound className={`w-2.5 h-2.5 ${hasCustomWording(stat.id) ? 'text-indigo-600' : 'text-slate-400'}`} />
                          </Button>
                        </div>
                        {info && (
                          <>
                            <p className="text-[9px] leading-tight text-slate-500">
                              <span className="font-semibold text-slate-400">Fires: </span>
                              {info.trigger}
                            </p>
                            <p className="text-[9px] leading-tight text-slate-400">
                              <span className="font-semibold">Priority: </span>
                              {info.priority}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <StatWordingDialog stat={editing} onClose={() => setEditingId(null)} />
    </div>
  );
}
