import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Star, Loader2, X, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Props {
  images: string[];
  folder: 'cabinets' | 'products';
  onChange: (images: string[]) => void;
}

export default function ImageGalleryEditor({ images, folder, onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const uploadFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    setUploadProgress(0);

    const uploaded: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${folder}/${Date.now()}_${i}.${ext}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: false, contentType: file.type });
      if (!error) {
        const { data } = supabase.storage.from('product-images').getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
      setUploadProgress(Math.round(((i + 1) / files.length) * 100));
    }

    onChange([...images, ...uploaded]);
    setUploading(false);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    uploadFiles(files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    uploadFiles(files);
  };

  const removeImage = (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    onChange(next);
  };

  const setMainImage = (idx: number) => {
    if (idx === 0) return;
    const next = [...images];
    const [moved] = next.splice(idx, 1);
    next.unshift(moved);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div
        onDrop={handleDrop}
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-amber-400 bg-amber-50' : 'border-stone-200 hover:border-amber-300 hover:bg-stone-50'
        } ${uploading ? 'pointer-events-none opacity-70' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/jpg"
          className="hidden"
          onChange={handleFileSelect}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 size={24} className="animate-spin text-amber-500" />
            <p className="text-sm text-stone-600">Se uploadează... {uploadProgress}%</p>
            <div className="w-full max-w-xs bg-stone-100 rounded-full h-1.5">
              <div className="bg-amber-500 h-1.5 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <ImagePlus size={24} className={isDragging ? 'text-amber-500' : 'text-stone-300'} />
            <p className="text-sm font-medium text-stone-600">Trage imaginile aici sau click pentru selectare</p>
            <p className="text-xs text-stone-400">PNG, JPG, WebP — max. 5 MB/imagine</p>
            <button
              type="button"
              className="flex items-center gap-1.5 mt-1 text-xs text-amber-600 hover:text-amber-700 font-medium"
            >
              <Upload size={13} /> Selectează imagini
            </button>
          </div>
        )}
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {images.map((img, i) => (
            <div key={i} className={`relative group rounded-xl overflow-hidden border-2 aspect-square bg-stone-100 ${i === 0 ? 'border-amber-500' : 'border-stone-200'}`}>
              <img src={img} alt="" className="w-full h-full object-cover" onError={e => { (e.currentTarget as HTMLImageElement).src = ''; }} />
              {i === 0 && (
                <div className="absolute top-1.5 left-1.5 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                  <Star size={9} /> Principal
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={() => setMainImage(i)}
                    title="Setează ca principală"
                    className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center hover:bg-amber-600 transition-colors"
                  >
                    <Star size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  title="Șterge imaginea"
                  className="w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
          <div
            onClick={() => !uploading && fileInputRef.current?.click()}
            className="aspect-square rounded-xl border-2 border-dashed border-stone-200 hover:border-amber-300 hover:bg-amber-50 flex items-center justify-center cursor-pointer transition-colors"
          >
            <div className="flex flex-col items-center gap-1">
              <ImagePlus size={20} className="text-stone-300" />
              <span className="text-xs text-stone-400">Adaugă</span>
            </div>
          </div>
        </div>
      )}

      {images.length > 1 && (
        <p className="text-xs text-stone-400 flex items-center gap-1">
          <Star size={11} className="text-amber-500" />
          Prima imagine este cea principală. Apasă <Star size={11} className="text-amber-500 mx-0.5" /> pe oricare imagine pentru a o seta ca principală.
        </p>
      )}
    </div>
  );
}
