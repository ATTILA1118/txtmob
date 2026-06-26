import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { BodyV2Config, PanelConfig, LateralConfig, PanelConstruction, CornerJoint, RailOrientation } from '../../lib/types';

interface Props {
  config: BodyV2Config;
  onChange: (cfg: BodyV2Config) => void;
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs text-stone-500 shrink-0 w-36">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function NumInput({ value, onChange, min = 0, max = 9999, unit = 'mm' }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; unit?: string;
}) {
  const [local, setLocal] = useState(String(value));
  const [focused, setFocused] = useState(false);

  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        value={focused ? local : String(value)}
        onChange={e => {
          setLocal(e.target.value);
          const n = parseFloat(e.target.value);
          if (!isNaN(n) && n >= min && n <= max) onChange(n);
        }}
        onFocus={e => { setLocal(String(value)); setFocused(true); e.target.select(); }}
        onBlur={() => {
          setFocused(false);
          const n = parseFloat(local);
          const clamped = isNaN(n) ? min : Math.min(max, Math.max(min, n));
          onChange(clamped);
          setLocal(String(clamped));
        }}
        className="w-full border border-stone-200 rounded px-2 py-1 text-xs font-mono text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
      {unit && <span className="text-xs text-stone-400 shrink-0">{unit}</span>}
    </div>
  );
}

function Select<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value as T)}
      className="w-full border border-stone-200 rounded px-2 py-1 text-xs text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-amber-400"
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer py-1">
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        className="w-3.5 h-3.5 accent-amber-500"
      />
      <span className="text-xs text-stone-600">{label}</span>
    </label>
  );
}

// ─── Section accordion ────────────────────────────────────────────────────────

function Section({ title, accent, children, defaultOpen = false }: {
  title: string; accent?: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-stone-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-stone-50 hover:bg-stone-100 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          {accent && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: accent }} />}
          <span className="text-xs font-semibold text-stone-700 uppercase tracking-wide">{title}</span>
        </div>
        {open
          ? <ChevronDown size={13} className="text-stone-400" />
          : <ChevronRight size={13} className="text-stone-400" />}
      </button>
      {open && <div className="px-3 py-2 space-y-0.5 bg-white">{children}</div>}
    </div>
  );
}

// ─── Panel config (Capac / Fund) ──────────────────────────────────────────────

const CONSTRUCTION_OPTIONS: { value: PanelConstruction; label: string }[] = [
  { value: 'full',       label: 'Capac / Fund plin' },
  { value: 'rail_front', label: '1 traversa fata' },
  { value: 'rail_back',  label: '1 traversa spate' },
  { value: 'two_rails',  label: '2 traverse' },
  { value: 'none',       label: 'Fara' },
];

const JOINT_OPTIONS: { value: CornerJoint; label: string }[] = [
  { value: 'inset',   label: 'Incadrat' },
  { value: 'overlay', label: 'Exterior' },
];

const RAIL_ORI_OPTIONS: { value: RailOrientation; label: string }[] = [
  { value: 'horizontal', label: 'Orizontal' },
  { value: 'vertical',   label: 'Vertical' },
];

function PanelEditor({ label, panel, onChange, showIncludes }: {
  label: string;
  panel: PanelConfig;
  onChange: (p: PanelConfig) => void;
  showIncludes: boolean;
}) {
  function set<K extends keyof PanelConfig>(k: K, v: PanelConfig[K]) {
    onChange({ ...panel, [k]: v });
  }

  const hasFront = panel.construction === 'rail_front' || panel.construction === 'two_rails';
  const hasBack  = panel.construction === 'rail_back'  || panel.construction === 'two_rails';
  const isFull   = panel.construction === 'full';

  return (
    <div className="space-y-0.5">
      <Row label="Constructie">
        <Select value={panel.construction} onChange={v => set('construction', v)} options={CONSTRUCTION_OPTIONS} />
      </Row>

      {panel.construction !== 'none' && (
        <Row label="Grosime material">
          <NumInput value={panel.thickness_mm} onChange={v => set('thickness_mm', v)} min={6} max={40} />
        </Row>
      )}

      {isFull && (
        <>
          <Row label="Imbinare colt stanga">
            <Select value={panel.joint_left} onChange={v => set('joint_left', v)} options={JOINT_OPTIONS} />
          </Row>
          <Row label="Imbinare colt dreapta">
            <Select value={panel.joint_right} onChange={v => set('joint_right', v)} options={JOINT_OPTIONS} />
          </Row>
          <Row label="Retragere din fata">
            <NumInput value={panel.setback_front_mm ?? 0} onChange={v => set('setback_front_mm', v)} />
          </Row>
          <Row label="Retragere din spate">
            <NumInput value={panel.setback_back_mm ?? 0} onChange={v => set('setback_back_mm', v)} />
          </Row>
          {(panel.joint_left === 'inset' || panel.joint_right === 'inset') && (
            <div className="pl-2 border-l-2 border-amber-200 mt-1 space-y-0.5">
              <Row label="Distanta cuplare">
                <NumInput value={panel.coupling_distance_mm ?? 0} onChange={v => set('coupling_distance_mm', v)} />
              </Row>
              {showIncludes && (
                <>
                  {panel.joint_left === 'inset' && (
                    <Checkbox
                      label="Inclusiv laterala corp stanga"
                      checked={panel.include_lateral_left}
                      onChange={v => set('include_lateral_left', v)}
                    />
                  )}
                  {panel.joint_right === 'inset' && (
                    <Checkbox
                      label="Inclusiv laterala corp dreapta"
                      checked={panel.include_lateral_right}
                      onChange={v => set('include_lateral_right', v)}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {hasFront && (
        <div className="pl-2 border-l-2 border-teal-200 mt-1 space-y-0.5">
          <p className="text-xs font-medium text-stone-500 pt-1">Traversa fata</p>
          <Row label="Orientare">
            <Select value={panel.rail_front_orientation} onChange={v => set('rail_front_orientation', v)} options={RAIL_ORI_OPTIONS} />
          </Row>
          <Row label="Latime traversa">
            <NumInput value={panel.rail_front_width_mm} onChange={v => set('rail_front_width_mm', v)} min={30} max={400} />
          </Row>
          <Row label="Retragere">
            <NumInput value={panel.rail_front_setback_mm} onChange={v => set('rail_front_setback_mm', v)} min={0} max={500} />
          </Row>
        </div>
      )}

      {hasBack && (
        <div className="pl-2 border-l-2 border-teal-200 mt-1 space-y-0.5">
          <p className="text-xs font-medium text-stone-500 pt-1">Traversa spate</p>
          <Row label="Orientare">
            <Select value={panel.rail_back_orientation} onChange={v => set('rail_back_orientation', v)} options={RAIL_ORI_OPTIONS} />
          </Row>
          <Row label="Latime traversa">
            <NumInput value={panel.rail_back_width_mm} onChange={v => set('rail_back_width_mm', v)} min={30} max={400} />
          </Row>
          <Row label="Retragere">
            <NumInput value={panel.rail_back_setback_mm} onChange={v => set('rail_back_setback_mm', v)} min={0} max={500} />
          </Row>
        </div>
      )}
    </div>
  );
}

// ─── Lateral config ───────────────────────────────────────────────────────────

function LateralEditor({ label, lat, onChange }: {
  label: string;
  lat: LateralConfig;
  onChange: (l: LateralConfig) => void;
}) {
  function set<K extends keyof LateralConfig>(k: K, v: LateralConfig[K]) {
    onChange({ ...lat, [k]: v });
  }

  return (
    <div className="space-y-0.5">
      <Row label="Constructie">
        <Select
          value={lat.present ? 'yes' : 'no'}
          onChange={v => set('present', v === 'yes')}
          options={[{ value: 'yes', label: 'Cu laterala corp' }, { value: 'no', label: 'Fara laterala corp' }]}
        />
      </Row>
      {lat.present && (
        <>
          <Row label="Grosime">
            <NumInput value={lat.thickness_mm} onChange={v => set('thickness_mm', v)} min={6} max={40} />
          </Row>
          <Row label="Retragere din fata">
            <NumInput value={lat.setback_front_mm} onChange={v => set('setback_front_mm', v)} />
          </Row>
          <Row label="Retragere din spate">
            <NumInput value={lat.setback_back_mm} onChange={v => set('setback_back_mm', v)} />
          </Row>
        </>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function LeftPanel({ config, onChange }: Props) {
  const { dims, gaps } = config;

  function setDim<K extends keyof typeof dims>(k: K, v: number) {
    onChange({ ...config, dims: { ...dims, [k]: v } });
  }
  function setGap<K extends keyof typeof gaps>(k: K, v: number) {
    onChange({ ...config, gaps: { ...gaps, [k]: v } });
  }

  return (
    <div className="h-full overflow-y-auto space-y-2 px-3 py-3">

      {/* I. Setari de baza */}
      <Section title="I. Setari de baza" accent="#f59e0b" defaultOpen>
        <Row label="Inaltime">
          <NumInput value={dims.height_mm} onChange={v => setDim('height_mm', v)} min={100} max={3000} />
        </Row>
        <Row label="Latime">
          <NumInput value={dims.width_mm} onChange={v => setDim('width_mm', v)} min={65} max={3000} />
        </Row>
        <Row label="Adancime">
          <NumInput value={dims.depth_mm} onChange={v => setDim('depth_mm', v)} min={100} max={1200} />
        </Row>
        <Row label="Grosime material">
          <NumInput value={dims.thickness_mm} onChange={v => setDim('thickness_mm', v)} min={6} max={40} />
        </Row>

        <div className="border-t border-stone-100 mt-2 pt-2">
          <p className="text-xs font-medium text-stone-400 mb-1 uppercase tracking-wide">Rosturi fronturi</p>
          <Row label="Rost sus">
            <NumInput value={gaps.top_mm} onChange={v => setGap('top_mm', v)} min={0} max={50} />
          </Row>
          <Row label="Rost jos">
            <NumInput value={gaps.bottom_mm} onChange={v => setGap('bottom_mm', v)} min={0} max={50} />
          </Row>
          <Row label="Rost stanga">
            <NumInput value={gaps.left_mm} onChange={v => setGap('left_mm', v)} min={0} max={50} />
          </Row>
          <Row label="Rost dreapta">
            <NumInput value={gaps.right_mm} onChange={v => setGap('right_mm', v)} min={0} max={50} />
          </Row>
          <Row label="Rost intermediar">
            <NumInput value={gaps.middle_mm} onChange={v => setGap('middle_mm', v)} min={0} max={50} />
          </Row>
        </div>
      </Section>

      {/* II. Capac superior */}
      <Section title="II. Capac superior" accent="#f97316">
        <PanelEditor
          label="Capac"
          panel={config.top}
          onChange={p => onChange({ ...config, top: p })}
          showIncludes
        />
      </Section>

      {/* III. Fund */}
      <Section title="III. Fund" accent="#f59e0b">
        <PanelEditor
          label="Fund"
          panel={config.bottom}
          onChange={p => onChange({ ...config, bottom: p })}
          showIncludes
        />
      </Section>

      {/* IV. Laterala stanga */}
      <Section title="IV. Laterala stanga" accent="#3b82f6">
        <LateralEditor
          label="Laterala stanga"
          lat={config.lateral_left}
          onChange={l => onChange({ ...config, lateral_left: l })}
        />
      </Section>

      {/* V. Laterala dreapta */}
      <Section title="V. Laterala dreapta" accent="#3b82f6">
        <LateralEditor
          label="Laterala dreapta"
          lat={config.lateral_right}
          onChange={l => onChange({ ...config, lateral_right: l })}
        />
      </Section>

      {/* Spate */}
      <Section title="Spate / HDF" accent="#94a3b8">
        <Row label="Cu spate HDF">
          <Select
            value={config.has_back ? 'yes' : 'no'}
            onChange={v => onChange({ ...config, has_back: v === 'yes' })}
            options={[{ value: 'yes', label: 'Da' }, { value: 'no', label: 'Nu' }]}
          />
        </Row>
        {config.has_back && (
          <>
            <Row label="Grosime HDF">
              <NumInput value={config.back_thickness_mm} onChange={v => onChange({ ...config, back_thickness_mm: v })} min={1} max={18} />
            </Row>
            <Row label="Rost HDF">
              <NumInput value={config.back_gap_mm ?? 1} onChange={v => onChange({ ...config, back_gap_mm: v })} min={0} max={10} />
            </Row>
            <Row label="Retragere spate">
              <NumInput value={config.back_setback_mm ?? 0} onChange={v => onChange({ ...config, back_setback_mm: v })} min={0} max={config.dims.depth_mm} />
            </Row>
            <div className="mt-1 mb-0.5">
              <p className="text-xs font-medium text-stone-400 mb-1 uppercase tracking-wide">Retragere laterala HDF</p>
              <Row label="Sus">
                <NumInput value={config.back_inset_top_mm ?? 0} onChange={v => onChange({ ...config, back_inset_top_mm: v })} min={0} max={config.dims.height_mm} />
              </Row>
              <Row label="Jos">
                <NumInput value={config.back_inset_bottom_mm ?? 0} onChange={v => onChange({ ...config, back_inset_bottom_mm: v })} min={0} max={config.dims.height_mm} />
              </Row>
              <Row label="Stanga">
                <NumInput value={config.back_inset_left_mm ?? 0} onChange={v => onChange({ ...config, back_inset_left_mm: v })} min={0} max={config.dims.width_mm} />
              </Row>
              <Row label="Dreapta">
                <NumInput value={config.back_inset_right_mm ?? 0} onChange={v => onChange({ ...config, back_inset_right_mm: v })} min={0} max={config.dims.width_mm} />
              </Row>
            </div>
          </>
        )}
      </Section>

    </div>
  );
}
