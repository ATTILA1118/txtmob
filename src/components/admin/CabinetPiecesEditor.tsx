import { useState, useMemo } from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown, Copy, Info } from 'lucide-react';
import { CabinetPiece, PieceType, PIECE_TYPE_LABELS } from '../../lib/types';

// ── Types ──────────────────────────────────────────────────────────────────

type DraftPiece = Omit<CabinetPiece, 'id' | 'cabinet_type_id' | 'created_at'> & {
  _key: string; // local React key before DB save
};

interface Props {
  cabinetId?: string;
  width_mm: number;
  height_mm: number;
  depth_mm: number;
  initialPieces: CabinetPiece[];
  onChange: (pieces: DraftPiece[]) => void;
}

// ── Constants ───────────────────────────────────────────────────────────────

const PIECE_COLORS: Record<PieceType, { fill: string; stroke: string; label: string }> = {
  laterala_s:  { fill: '#c9b89a', stroke: '#7a5c3a', label: 'LS' },
  laterala_d:  { fill: '#c9b89a', stroke: '#7a5c3a', label: 'LD' },
  fund:        { fill: '#b8a88a', stroke: '#6b4f2e', label: 'F' },
  capac:       { fill: '#b8a88a', stroke: '#6b4f2e', label: 'C' },
  legatura_o:  { fill: '#a89878', stroke: '#5a4020', label: 'LO' },
  legatura_v:  { fill: '#a89878', stroke: '#5a4020', label: 'LV' },
  polita:      { fill: '#d4c4a8', stroke: '#8a6840', label: 'P' },
  spate:       { fill: '#c4b4a0', stroke: '#806040', label: 'SP' },
  sertar_corp: { fill: '#e8d8bc', stroke: '#9a7448', label: 'SC' },
  custom:      { fill: '#d0d0d0', stroke: '#888888', label: '?' },
};

const MATERIAL_OPTIONS = [
  { value: 'corp', label: 'PAL Corp' },
  { value: 'spate', label: 'PAL Spate (HDF)' },
  { value: 'front', label: 'MDF Front' },
  { value: 'blat', label: 'Blat' },
  { value: 'aluminiu', label: 'Aluminiu' },
  { value: 'alt', label: 'Alt material' },
];

const TEMPLATE_PRESETS: { label: string; pieces: Omit<DraftPiece, '_key'>[] }[] = [
  {
    label: 'Corp standard (2 laterale + fund + capac + spate + polita)',
    pieces: [
      { piece_index: 0, piece_type: 'laterala_s',  label: 'Laterala stanga', width_mm: 18, height_mm: 0, qty: 1, material_override: 'corp', note: 'H = inaltime corp' },
      { piece_index: 1, piece_type: 'laterala_d',  label: 'Laterala dreapta', width_mm: 18, height_mm: 0, qty: 1, material_override: 'corp', note: 'H = inaltime corp' },
      { piece_index: 2, piece_type: 'fund',         label: 'Fund', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: 'L = latime - 36mm' },
      { piece_index: 3, piece_type: 'capac',        label: 'Capac', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: 'L = latime - 36mm' },
      { piece_index: 4, piece_type: 'spate',        label: 'Spate', width_mm: 0, height_mm: 0, qty: 1, material_override: 'spate', note: 'L = latime - 36mm, H = inaltime - 36mm' },
      { piece_index: 5, piece_type: 'polita',       label: 'Polita', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: 'L = latime - 36mm' },
    ],
  },
  {
    label: 'Corp cuptor (2 laterale + 2 legaturi + fund + spate)',
    pieces: [
      { piece_index: 0, piece_type: 'laterala_s',  label: 'Laterala stanga', width_mm: 18, height_mm: 0, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 1, piece_type: 'laterala_d',  label: 'Laterala dreapta', width_mm: 18, height_mm: 0, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 2, piece_type: 'fund',         label: 'Fund', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 3, piece_type: 'legatura_o',  label: 'Legatura orizontala sus', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 4, piece_type: 'legatura_o',  label: 'Legatura orizontala jos', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 5, piece_type: 'spate',        label: 'Spate', width_mm: 0, height_mm: 0, qty: 1, material_override: 'spate', note: '' },
    ],
  },
  {
    label: 'Corp chiuveta (2 laterale + legatura + spate + fund)',
    pieces: [
      { piece_index: 0, piece_type: 'laterala_s',  label: 'Laterala stanga', width_mm: 18, height_mm: 0, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 1, piece_type: 'laterala_d',  label: 'Laterala dreapta', width_mm: 18, height_mm: 0, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 2, piece_type: 'fund',         label: 'Fund', width_mm: 0, height_mm: 18, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 3, piece_type: 'legatura_o',  label: 'Legatura orizontala sus', width_mm: 0, height_mm: 80, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 4, piece_type: 'legatura_v',  label: 'Legatura verticala spate', width_mm: 80, height_mm: 0, qty: 1, material_override: 'corp', note: '' },
      { piece_index: 5, piece_type: 'spate',        label: 'Spate', width_mm: 0, height_mm: 0, qty: 1, material_override: 'spate', note: '' },
    ],
  },
];

// ── SVG Preview ─────────────────────────────────────────────────────────────

function PiecesSVGPreview({
  pieces,
  W, H, D,
}: { pieces: DraftPiece[]; W: number; H: number; D: number }) {
  const SVG_W = 480;
  const SVG_H = 380;
  const ML = 54, MT = 28, MB = 48, MR = 16;
  const SIDE_BUDGET = 90;

  const maxW = SVG_W - ML - SIDE_BUDGET - MR - 24;
  const maxH = SVG_H - MT - MB;

  const scale = W > 0 && H > 0
    ? Math.min(maxW / W, maxH / H, 0.75)
    : 0.4;

  const fw = W * scale;
  const fh = H * scale;
  const fx = ML;
  const fy = MT;

  // Side view
  const ss = scale * 0.55;
  const sw = D * ss;
  const sh = H * ss;
  const sx = fx + fw + 22;
  const sy = fy + (fh - sh) / 2;

  const STROKE_C = '#334155';
  const ANNO = '#64748b';
  const WALL = Math.max(2, 18 * scale);

  // Map piece_type to a visual rectangle in front view
  function pieceToRect(p: DraftPiece): { x: number; y: number; w: number; h: number } | null {
    const pw = p.width_mm > 0 ? p.width_mm * scale : WALL;
    const ph = p.height_mm > 0 ? p.height_mm * scale : WALL;

    switch (p.piece_type) {
      case 'laterala_s':  return { x: fx,            y: fy,           w: pw, h: fh };
      case 'laterala_d':  return { x: fx + fw - pw,  y: fy,           w: pw, h: fh };
      case 'fund':        return { x: fx + WALL,      y: fy + fh - ph, w: fw - 2 * WALL, h: ph };
      case 'capac':       return { x: fx + WALL,      y: fy,           w: fw - 2 * WALL, h: ph };
      case 'legatura_o':  return { x: fx + WALL,      y: fy + fh * 0.15, w: fw - 2 * WALL, h: ph };
      case 'legatura_v':  return { x: fx + fw / 2 - pw / 2, y: fy + WALL, w: pw, h: fh - 2 * WALL };
      case 'polita':      return { x: fx + WALL,      y: fy + fh * 0.5, w: fw - 2 * WALL, h: ph };
      case 'spate':       return { x: fx + WALL,      y: fy + WALL,    w: fw - 2 * WALL, h: fh - 2 * WALL };
      case 'sertar_corp': return { x: fx + WALL + 4,  y: fy + fh * 0.65, w: fw - 2 * WALL - 8, h: ph > 0 ? ph : fh * 0.2 };
      case 'custom':      return { x: fx + WALL,      y: fy + fh * 0.3, w: fw - 2 * WALL, h: ph };
      default: return null;
    }
  }

  const rects = pieces.map(p => ({ p, rect: pieceToRect(p) })).filter(r => r.rect !== null);

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
      className="w-full"
    >
      {/* Background */}
      <rect width={SVG_W} height={SVG_H} fill="#f8f7f5" rx="10" />
      {Array.from({ length: 9 }, (_, c) =>
        Array.from({ length: 7 }, (_, r) => (
          <circle key={`${c}-${r}`} cx={22 + c * 50} cy={22 + r * 50} r="1" fill="#e5e0db" />
        ))
      )}

      {/* Carcass outline */}
      {W > 0 && H > 0 && (
        <rect x={fx} y={fy} width={fw} height={fh}
          fill="none" stroke={STROKE_C} strokeWidth="1.2" strokeDasharray="4,3" rx="1" />
      )}

      {/* Pieces */}
      {rects.map(({ p, rect }, i) => {
        const col = PIECE_COLORS[p.piece_type] ?? PIECE_COLORS.custom;
        return (
          <g key={p._key ?? i}>
            <rect
              x={rect!.x} y={rect!.y} width={rect!.w} height={rect!.h}
              fill={col.fill} stroke={col.stroke} strokeWidth="1" rx="0.5" opacity="0.88"
            />
            {rect!.w > 18 && rect!.h > 10 && (
              <text
                x={rect!.x + rect!.w / 2} y={rect!.y + rect!.h / 2 + 3}
                textAnchor="middle" fontSize="7.5" fill={col.stroke}
                fontWeight="700" opacity="0.85"
              >
                {p.label || col.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Side view */}
      {D > 0 && H > 0 && (
        <g opacity="0.8">
          <rect x={sx} y={sy} width={sw} height={sh}
            fill="#c9b89a" stroke={STROKE_C} strokeWidth="1" rx="1" />
          <text x={sx + sw / 2} y={sy + sh + 12}
            textAnchor="middle" fontSize="7.5" fill={ANNO} fontWeight="500">
            Sectiune lat.
          </text>
        </g>
      )}

      {/* Dimension annotations */}
      {W > 0 && H > 0 && (
        <>
          {/* Width bottom */}
          <line x1={fx} y1={fy + fh + 14} x2={fx + fw} y2={fy + fh + 14}
            stroke={ANNO} strokeWidth="0.9" />
          <line x1={fx} y1={fy + fh + 9} x2={fx} y2={fy + fh + 19}
            stroke={ANNO} strokeWidth="0.7" />
          <line x1={fx + fw} y1={fy + fh + 9} x2={fx + fw} y2={fy + fh + 19}
            stroke={ANNO} strokeWidth="0.7" />
          <text x={fx + fw / 2} y={fy + fh + 28}
            textAnchor="middle" fontSize="9" fill={ANNO} fontWeight="700">
            {W} mm
          </text>
          {/* Height left */}
          <line x1={fx - 14} y1={fy} x2={fx - 14} y2={fy + fh}
            stroke={ANNO} strokeWidth="0.9" />
          <line x1={fx - 9} y1={fy} x2={fx - 19} y2={fy}
            stroke={ANNO} strokeWidth="0.7" />
          <line x1={fx - 9} y1={fy + fh} x2={fx - 19} y2={fy + fh}
            stroke={ANNO} strokeWidth="0.7" />
          <text
            x={fx - 26} y={fy + fh / 2}
            textAnchor="middle" fontSize="9" fill={ANNO} fontWeight="700"
            transform={`rotate(-90, ${fx - 26}, ${fy + fh / 2})`}
          >
            {H} mm
          </text>
        </>
      )}

      {W === 0 || H === 0 ? (
        <text x={SVG_W / 2} y={SVG_H / 2 - 8}
          textAnchor="middle" fontSize="12" fill="#94a3b8">
          Introdu dimensiunile corpului
        </text>
      ) : null}

      {/* Label */}
      <text x={fx + fw / 2} y={fy - 10}
        textAnchor="middle" fontSize="8.5" fill={ANNO} fontWeight="600" letterSpacing="0.5">
        VEDERE FRONTALĂ
      </text>
    </svg>
  );
}

// ── Main Editor ─────────────────────────────────────────────────────────────

let _keyCounter = 0;
function newKey() { return `pk_${++_keyCounter}`; }

function toDraft(p: CabinetPiece): DraftPiece {
  return { ...p, _key: newKey() };
}

function emptyPiece(index: number): DraftPiece {
  return {
    _key: newKey(),
    piece_index: index,
    piece_type: 'custom',
    label: '',
    width_mm: 0,
    height_mm: 0,
    qty: 1,
    material_override: 'corp',
    note: '',
  };
}

export type { DraftPiece };

export default function CabinetPiecesEditor({
  width_mm, height_mm, depth_mm, initialPieces, onChange,
}: Props) {
  const [pieces, setPieces] = useState<DraftPiece[]>(() =>
    initialPieces.length > 0
      ? initialPieces.map(toDraft)
      : []
  );
  const [showPresetMenu, setShowPresetMenu] = useState(false);

  function emit(next: DraftPiece[]) {
    const indexed = next.map((p, i) => ({ ...p, piece_index: i }));
    setPieces(indexed);
    onChange(indexed);
  }

  function addPiece() {
    emit([...pieces, emptyPiece(pieces.length)]);
  }

  function removePiece(key: string) {
    emit(pieces.filter(p => p._key !== key));
  }

  function duplicatePiece(key: string) {
    const idx = pieces.findIndex(p => p._key === key);
    if (idx < 0) return;
    const copy = { ...pieces[idx], _key: newKey() };
    const next = [...pieces];
    next.splice(idx + 1, 0, copy);
    emit(next);
  }

  function movePiece(key: string, dir: -1 | 1) {
    const idx = pieces.findIndex(p => p._key === key);
    const target = idx + dir;
    if (target < 0 || target >= pieces.length) return;
    const next = [...pieces];
    [next[idx], next[target]] = [next[target], next[idx]];
    emit(next);
  }

  function updatePiece(key: string, field: keyof DraftPiece, value: unknown) {
    emit(pieces.map(p => p._key === key ? { ...p, [field]: value } : p));
  }

  function applyPreset(presetIdx: number) {
    const preset = TEMPLATE_PRESETS[presetIdx];
    if (!preset) return;
    const drafted = preset.pieces.map(p => ({ ...p, _key: newKey() }));
    emit(drafted);
    setShowPresetMenu(false);
  }

  // Total material area per material_override group
  const materialSummary = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of pieces) {
      const area = (p.width_mm * p.height_mm * p.qty) / 1_000_000;
      map[p.material_override] = (map[p.material_override] ?? 0) + area;
    }
    return map;
  }, [pieces]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-stone-700">Piese constructive</h3>
          <span className="text-xs text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">
            {pieces.length} piese
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Preset loader */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPresetMenu(v => !v)}
              className="text-xs px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors font-medium"
            >
              Template
            </button>
            {showPresetMenu && (
              <div className="absolute right-0 top-full mt-1 z-20 w-80 bg-white border border-stone-200 rounded-xl shadow-lg py-1">
                {TEMPLATE_PRESETS.map((pr, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyPreset(i)}
                    className="w-full text-left text-xs px-4 py-2.5 hover:bg-stone-50 text-stone-700 transition-colors"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={addPiece}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-stone-800 text-white hover:bg-stone-700 transition-colors font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Adauga piesa
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Left: piece list */}
        <div className="space-y-2">
          {pieces.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-stone-200 rounded-xl text-stone-400">
              <Info className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm font-medium">Nicio piesa adaugata</p>
              <p className="text-xs mt-1">Foloseste un template sau adauga piese manual</p>
            </div>
          )}

          {pieces.map((p, idx) => {
            const col = PIECE_COLORS[p.piece_type] ?? PIECE_COLORS.custom;
            return (
              <div
                key={p._key}
                className="bg-white border border-stone-200 rounded-xl p-3 space-y-2 hover:border-stone-300 transition-colors"
              >
                {/* Row 1: index badge + type + label + actions */}
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-bold w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: col.fill, color: col.stroke, border: `1px solid ${col.stroke}` }}
                  >
                    {idx + 1}
                  </span>

                  <select
                    value={p.piece_type}
                    onChange={e => updatePiece(p._key, 'piece_type', e.target.value as PieceType)}
                    className="text-xs border border-stone-200 rounded-lg px-2 py-1.5 bg-stone-50 text-stone-700 flex-1 min-w-0"
                  >
                    {(Object.keys(PIECE_TYPE_LABELS) as PieceType[]).map(t => (
                      <option key={t} value={t}>{PIECE_TYPE_LABELS[t]}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={p.label}
                    onChange={e => updatePiece(p._key, 'label', e.target.value)}
                    placeholder="Denumire piesa"
                    className="text-xs border border-stone-200 rounded-lg px-2 py-1.5 bg-white flex-1 min-w-0 text-stone-700 placeholder-stone-300"
                  />

                  {/* Move up/down + duplicate + delete */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => movePiece(p._key, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded hover:bg-stone-100 text-stone-400 disabled:opacity-20 transition-colors"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePiece(p._key, 1)}
                      disabled={idx === pieces.length - 1}
                      className="p-1 rounded hover:bg-stone-100 text-stone-400 disabled:opacity-20 transition-colors"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicatePiece(p._key)}
                      className="p-1 rounded hover:bg-stone-100 text-stone-400 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePiece(p._key)}
                      className="p-1 rounded hover:bg-red-50 text-stone-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Row 2: dimensions + qty + material */}
                <div className="grid grid-cols-5 gap-2">
                  <div className="col-span-2">
                    <label className="text-xs text-stone-400 block mb-0.5">Latime (mm)</label>
                    <input
                      type="number"
                      min={0}
                      value={p.width_mm || ''}
                      onChange={e => updatePiece(p._key, 'width_mm', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5 text-stone-700 bg-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-stone-400 block mb-0.5">Inaltime (mm)</label>
                    <input
                      type="number"
                      min={0}
                      value={p.height_mm || ''}
                      onChange={e => updatePiece(p._key, 'height_mm', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5 text-stone-700 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-stone-400 block mb-0.5">Buc</label>
                    <input
                      type="number"
                      min={1}
                      value={p.qty}
                      onChange={e => updatePiece(p._key, 'qty', Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5 text-stone-700 bg-white"
                    />
                  </div>
                </div>

                {/* Row 3: material + note */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-stone-400 block mb-0.5">Material</label>
                    <select
                      value={p.material_override}
                      onChange={e => updatePiece(p._key, 'material_override', e.target.value)}
                      className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5 bg-stone-50 text-stone-700"
                    >
                      {MATERIAL_OPTIONS.map(m => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-stone-400 block mb-0.5">Nota</label>
                    <input
                      type="text"
                      value={p.note}
                      onChange={e => updatePiece(p._key, 'note', e.target.value)}
                      placeholder="Observatii..."
                      className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5 text-stone-700 bg-white placeholder-stone-300"
                    />
                  </div>
                </div>

                {/* Area preview */}
                {p.width_mm > 0 && p.height_mm > 0 && (
                  <div className="text-xs text-stone-400 text-right">
                    {((p.width_mm * p.height_mm) / 1_000_000).toFixed(4)} m²
                    {p.qty > 1 && ` × ${p.qty} = ${((p.width_mm * p.height_mm * p.qty) / 1_000_000).toFixed(4)} m²`}
                  </div>
                )}
              </div>
            );
          })}

          {/* Material summary */}
          {Object.keys(materialSummary).length > 0 && (
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 mt-2">
              <p className="text-xs font-semibold text-stone-600 mb-2">Sumar materiale</p>
              <div className="space-y-1">
                {Object.entries(materialSummary).map(([mat, area]) => {
                  const label = MATERIAL_OPTIONS.find(m => m.value === mat)?.label ?? mat;
                  return (
                    <div key={mat} className="flex justify-between text-xs text-stone-600">
                      <span>{label}</span>
                      <span className="font-semibold tabular-nums">{area.toFixed(4)} m²</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: SVG preview */}
        <div className="sticky top-4">
          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <p className="text-xs font-semibold text-stone-500 mb-2 uppercase tracking-wide">Previzualizare schita</p>
            <PiecesSVGPreview pieces={pieces} W={width_mm} H={height_mm} D={depth_mm} />
            {pieces.length > 0 && (
              <p className="text-xs text-stone-400 text-center mt-1">
                Schita este orientativa – piesele sunt pozitionate dupa tip
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
