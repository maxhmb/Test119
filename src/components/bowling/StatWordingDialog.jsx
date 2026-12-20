import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2 } from 'lucide-react';
import { getVariants, saveVariants, resetVariants } from './statWording';
import { statPlaceholders } from './statCatalog';
import { statInfo } from './statInfo';

// Edit the wordings one stat can be said in - rewrite them, add more, or leave just one
export default function StatWordingDialog({ stat, onClose }) {
  const [lines, setLines] = useState([]);

  useEffect(() => {
    if (stat) setLines(getVariants(stat));
  }, [stat]);

  if (!stat) return null;

  const update = (index, value) => setLines((prev) => prev.map((line, i) => (i === index ? value : line)));
  const remove = (index) => setLines((prev) => prev.filter((_, i) => i !== index));
  const tokens = statPlaceholders(stat).map((token) => `{${token}}`).join(' ');
  const info = statInfo(stat.id);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{stat.label}</DialogTitle>
          <DialogDescription className="text-xs">
            One line is one wording. The app picks between them as the game goes on.
            {tokens && <> Keep these placeholders where you want them: <span className="font-mono text-slate-600">{tokens}</span></>}
          </DialogDescription>
        </DialogHeader>

        {info && (
          <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] leading-snug text-slate-600 space-y-0.5">
            <p><span className="font-semibold text-slate-500">Fires when: </span>{info.trigger}</p>
            <p><span className="font-semibold text-slate-500">Priority: </span>{info.priority}</p>
          </div>
        )}

        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {lines.map((line, index) => (
            <div key={index} className="flex items-start gap-1">
              <Textarea
                value={line}
                onChange={(event) => update(index, event.target.value)}
                rows={2}
                className="text-xs"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
                disabled={lines.length <= 1}
                className="h-8 w-8 p-0 shrink-0"
                title="Remove this wording"
              >
                <Trash2 className="w-3.5 h-3.5 text-slate-500" />
              </Button>
            </div>
          ))}
        </div>

        <Button variant="outline" size="sm" onClick={() => setLines((prev) => [...prev, ''])} className="h-7 text-xs w-fit">
          <Plus className="w-3 h-3 mr-1" />
          Add wording
        </Button>

        <DialogFooter className="gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { resetVariants(stat.id); onClose(); }}
            className="text-xs"
          >
            Reset
          </Button>
          <Button size="sm" onClick={() => { saveVariants(stat.id, lines); onClose(); }} className="text-xs">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
