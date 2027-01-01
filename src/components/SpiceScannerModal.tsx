import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Flame,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ALL_SPICE_RACK_ITEMS, isPepperCatalogItem } from '../config';
import { CustomSpiceItem, CustomSpiceKind } from '../types';
import {
  foldSpiceText,
  MAX_SCAN_PHOTOS,
  PreparedScanPhoto,
  preparePhotoForScan,
  revokePreparedPhotos,
  scanSpicePhotos,
  SpiceScanError,
  SpiceScanProgress,
  SpiceScanResult,
} from '../utils/spiceScanner';
import { HerbIcon, PepperIcon } from './KitchenIcons';

interface SpiceScannerModalProps {
  open: boolean;
  ownedSpices: string[];
  customSpices: CustomSpiceItem[];
  onClose: () => void;
  onApplyScannedSpices: (
    builtInSpices: string[],
    customItems: CustomSpiceItem[],
  ) => void;
}

type ModalStage = 'capture' | 'scanning' | 'review';

const BUILT_IN_BY_FOLDED = new Map<string, string>(
  ALL_SPICE_RACK_ITEMS.map((item) => [foldSpiceText(item), item]),
);

export const SpiceScannerModal: React.FC<SpiceScannerModalProps> = ({
  open,
  ownedSpices,
  customSpices,
  onClose,
  onApplyScannedSpices,
}) => {
  const [stage, setStage] = useState<ModalStage>('capture');
  const [photos, setPhotos] = useState<PreparedScanPhoto[]>([]);
  const [isPreparingPhotos, setIsPreparingPhotos] = useState(false);
  const [scanProgress, setScanProgress] = useState<SpiceScanProgress | null>(
    null,
  );
  const [scanResult, setScanResult] = useState<SpiceScanResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canOfferLocalFallback, setCanOfferLocalFallback] = useState(false);

  // Review selection state
  const [detectedBuiltIn, setDetectedBuiltIn] = useState<string[]>([]);
  const [selectedBuiltIn, setSelectedBuiltIn] = useState<Set<string>>(
    () => new Set(),
  );
  const [detectedCustom, setDetectedCustom] = useState<CustomSpiceItem[]>([]);
  const [selectedCustomNames, setSelectedCustomNames] = useState<Set<string>>(
    () => new Set(),
  );

  // Manual quick-add inside Review screen
  const [manualDraft, setManualDraft] = useState('');
  const [manualKind, setManualKind] = useState<CustomSpiceKind>('spice');
  const [isDragging, setIsDragging] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const photosRef = useRef<PreparedScanPhoto[]>([]);
  photosRef.current = photos;

  const ownedLowerSet = useMemo(
    () => new Set(ownedSpices.map((s) => s.toLowerCase())),
    [ownedSpices],
  );
  const existingCustomLowerSet = useMemo(
    () => new Set(customSpices.map((c) => c.name.toLowerCase())),
    [customSpices],
  );

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      revokePreparedPhotos(photosRef.current);
    };
  }, []);

  // Reset modal state cleanly when closed
  useEffect(() => {
    if (!open) {
      revokePreparedPhotos(photosRef.current);
      setPhotos([]);
      setStage('capture');
      setScanProgress(null);
      setScanResult(null);
      setErrorMessage(null);
      setCanOfferLocalFallback(false);
      setDetectedBuiltIn([]);
      setSelectedBuiltIn(new Set());
      setDetectedCustom([]);
      setSelectedCustomNames(new Set());
      setManualDraft('');
      setManualKind('spice');
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage !== 'scanning') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stage, onClose]);

  const handleFilesSelected = useCallback(async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).filter((f) =>
      f.type.startsWith('image/'),
    );
    if (incoming.length === 0) {
      setErrorMessage('Please choose JPEG, PNG, or WebP photo files.');
      return;
    }

    const remainingSlots = MAX_SCAN_PHOTOS - photosRef.current.length;
    if (remainingSlots <= 0) {
      setErrorMessage(
        `You can scan up to ${MAX_SCAN_PHOTOS} photos in a single batch.`,
      );
      return;
    }

    const toProcess = incoming.slice(0, remainingSlots);
    setErrorMessage(
      incoming.length > remainingSlots
        ? `Added ${remainingSlots} photo${remainingSlots === 1 ? '' : 's'} (maximum ${MAX_SCAN_PHOTOS} per scan).`
        : null,
    );
    setCanOfferLocalFallback(false);
    setIsPreparingPhotos(true);

    try {
      const prepared: PreparedScanPhoto[] = [];
      for (const file of toProcess) {
        const item = await preparePhotoForScan(file);
        prepared.push(item);
      }
      setPhotos((prev) => [...prev, ...prepared].slice(0, MAX_SCAN_PHOTOS));
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not read one of the selected photos.',
      );
    } finally {
      setIsPreparingPhotos(false);
    }
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) revokePreparedPhotos([target]);
      return prev.filter((p) => p.id !== id);
    });
  }, []);

  const runScan = useCallback(
    async (forceLocalOcr = false) => {
      if (photos.length === 0) return;
      setStage('scanning');
      setErrorMessage(null);
      setCanOfferLocalFallback(false);
      setScanProgress({
        phase: forceLocalOcr ? 'ocr_init' : 'ai_vision',
        message: forceLocalOcr
          ? 'Preparing on-device label reader…'
          : `Analyzing ${photos.length} photo${photos.length === 1 ? '' : 's'}…`,
        percent: 15,
      });

      try {
        const result = await scanSpicePhotos(photos, setScanProgress, {
          forceLocalOcr,
        });
        setScanResult(result);
        setDetectedBuiltIn(result.matchedBuiltIn);
        setSelectedBuiltIn(new Set(result.matchedBuiltIn));
        setDetectedCustom(result.customItems);
        setSelectedCustomNames(
          new Set(result.customItems.map((c) => c.name.toLowerCase())),
        );
        setStage('review');
      } catch (err) {
        setStage('capture');
        setScanProgress(null);
        if (err instanceof SpiceScanError) {
          setErrorMessage(err.message);
          setCanOfferLocalFallback(err.canOfferLocalFallback);
        } else {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Could not complete spice scan. Please try again.',
          );
          setCanOfferLocalFallback(true);
        }
      }
    },
    [photos],
  );

  const pepperMatches = useMemo(
    () => detectedBuiltIn.filter((item) => isPepperCatalogItem(item)),
    [detectedBuiltIn],
  );

  const spiceMatches = useMemo(
    () => detectedBuiltIn.filter((item) => !isPepperCatalogItem(item)),
    [detectedBuiltIn],
  );

  const toggleBuiltInItem = useCallback((name: string) => {
    setSelectedBuiltIn((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const toggleCustomItem = useCallback((name: string) => {
    const key = name.toLowerCase();
    setSelectedCustomNames((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const toggleCustomKind = useCallback((name: string) => {
    const key = name.toLowerCase();
    setDetectedCustom((prev) =>
      prev.map((item) =>
        item.name.toLowerCase() === key
          ? { ...item, kind: item.kind === 'pepper' ? 'spice' : 'pepper' }
          : item,
      ),
    );
  }, []);

  const handleManualAdd = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const cleaned = manualDraft.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!cleaned) return;
      const folded = foldSpiceText(cleaned);
      const builtInCanonical = BUILT_IN_BY_FOLDED.get(folded);

      if (builtInCanonical) {
        setDetectedBuiltIn((prev) =>
          prev.includes(builtInCanonical)
            ? prev
            : [...prev, builtInCanonical].sort((a, b) => a.localeCompare(b)),
        );
        setSelectedBuiltIn((prev) => {
          const next = new Set(prev);
          next.add(builtInCanonical);
          return next;
        });
      } else {
        setDetectedCustom((prev) => {
          const exists = prev.some((c) => foldSpiceText(c.name) === folded);
          if (exists) return prev;
          return [...prev, { name: cleaned, kind: manualKind }].sort((a, b) =>
            a.name.localeCompare(b.name),
          );
        });
        setSelectedCustomNames((prev) => {
          const next = new Set(prev);
          next.add(cleaned);
          return next;
        });
      }

      setManualDraft('');
    },
    [manualDraft, manualKind],
  );

  const handleSelectAll = useCallback(() => {
    setSelectedBuiltIn(new Set(detectedBuiltIn));
    setSelectedCustomNames(
      new Set(detectedCustom.map((c) => c.name.toLowerCase())),
    );
  }, [detectedBuiltIn, detectedCustom]);

  const handleSelectNewOnly = useCallback(() => {
    setSelectedBuiltIn(
      new Set(
        detectedBuiltIn.filter((item) => !ownedLowerSet.has(item.toLowerCase())),
      ),
    );
    setSelectedCustomNames(
      new Set(
        detectedCustom
          .filter(
            (c) =>
              !ownedLowerSet.has(c.name.toLowerCase()) &&
              !existingCustomLowerSet.has(c.name.toLowerCase()),
          )
          .map((c) => c.name.toLowerCase()),
      ),
    );
  }, [detectedBuiltIn, detectedCustom, ownedLowerSet, existingCustomLowerSet]);

  const handleClearSelection = useCallback(() => {
    setSelectedBuiltIn(new Set());
    setSelectedCustomNames(new Set());
  }, []);

  const totalDetectedCount = detectedBuiltIn.length + detectedCustom.length;
  const totalSelectedCount = selectedBuiltIn.size + selectedCustomNames.size;

  const newItemsCount = useMemo(() => {
    let count = 0;
    for (const item of selectedBuiltIn) {
      if (!ownedLowerSet.has(item.toLowerCase())) count++;
    }
    for (const name of selectedCustomNames) {
      if (!ownedLowerSet.has(name)) count++;
    }
    return count;
  }, [selectedBuiltIn, selectedCustomNames, ownedLowerSet]);

  const handleConfirmSave = useCallback(() => {
    const builtInToSave = Array.from(selectedBuiltIn);
    const customToSave = detectedCustom.filter((c) =>
      selectedCustomNames.has(c.name.toLowerCase()),
    );
    onApplyScannedSpices(builtInToSave, customToSave);
    onClose();
  }, [
    selectedBuiltIn,
    detectedCustom,
    selectedCustomNames,
    onApplyScannedSpices,
    onClose,
  ]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan spices and peppers from photos"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1E16]/50 backdrop-blur-xs p-0 sm:p-4 print:hidden"
      onClick={() => {
        if (stage !== 'scanning') onClose();
      }}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl bg-white border border-[#D4E2D9] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E3ECE6] bg-gradient-to-b from-[#EDF6F0] to-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#1D4B34] text-[#F5D380] flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#143624] leading-tight">
                {stage === 'review'
                  ? 'Review Detected Spices & Peppers'
                  : 'Scan Your Spice Cabinet'}
              </h2>
              <p className="text-xs text-[#547061] truncate">
                {stage === 'review'
                  ? 'Confirm what to add to your Spice & Chile Rack'
                  : 'Take photos or pick images of spice jars and chile bags'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={stage === 'scanning'}
            onClick={onClose}
            aria-label="Close spice scanner"
            className="min-w-[40px] min-h-[40px] rounded-full bg-white hover:bg-[#EDF4EF] border border-[#D4E2D9] flex items-center justify-center text-[#1D4B34] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Hidden native file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            void handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
          aria-label="Take a photo of your spices"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            void handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
          aria-label="Choose spice photos from your device"
        />

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto cookbook-scroll p-5 space-y-5">
          {stage === 'capture' && (
            <>
              {/* Capture / Upload Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFilesSelected(e.dataTransfer.files);
                }}
                className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors space-y-4 ${
                  isDragging
                    ? 'border-[#1D4B34] bg-[#EAF6EF]'
                    : 'border-[#C9DDD0] bg-[#F4F7F3]'
                }`}
              >
                <div className="mx-auto w-12 h-12 rounded-2xl bg-white border border-[#DCE6DF] text-[#9A421D] flex items-center justify-center shadow-2xs">
                  <PepperIcon className="w-6 h-6" strokeWidth={1.4} />
                </div>

                <div className="space-y-1 max-w-md mx-auto">
                  <p className="text-sm font-bold text-[#152B1F]">
                    Add up to {MAX_SCAN_PHOTOS} photos of your shelves, jars, or dried chiles
                  </p>
                  <p className="text-xs text-[#5B7466] leading-relaxed">
                    Snap your cabinet in sections with jar labels facing forward.
                    We&apos;ll combine everything into one checklist to confirm.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={isPreparingPhotos || photos.length >= MAX_SCAN_PHOTOS}
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-[#1D4B34] hover:bg-[#163A27] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    Take Photo
                  </button>

                  <button
                    type="button"
                    disabled={isPreparingPhotos || photos.length >= MAX_SCAN_PHOTOS}
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-white hover:bg-[#EAF4EE] disabled:opacity-50 border border-[#C6D9CE] text-[#1D4B34] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    Choose Photos
                  </button>
                </div>

                {isPreparingPhotos && (
                  <p className="text-xs text-[#3C5C4B] inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Optimizing photo size…
                  </p>
                )}
              </div>

              {/* Error Banner + optional On-Device OCR recovery */}
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FEF6E2] border border-[#E5C175] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start gap-2.5 text-xs text-[#6F4204]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B37516]" />
                    <p className="leading-relaxed">{errorMessage}</p>
                  </div>
                  {canOfferLocalFallback && photos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void runScan(true)}
                      className="min-h-[38px] px-3.5 rounded-full bg-white hover:bg-[#FDF2D4] border border-[#DFAA42] text-xs font-semibold text-[#6F4204] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Scan on this device instead (OCR)
                    </button>
                  )}
                </div>
              )}

              {/* Selected Photo Batch Grid */}
              {photos.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#2F4C3D] tabular-nums">
                      Selected Photos ({photos.length}/{MAX_SCAN_PHOTOS})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        revokePreparedPhotos(photos);
                        setPhotos([]);
                      }}
                      className="text-xs font-semibold text-[#5B7466] hover:text-[#152B1F] cursor-pointer"
                    >
                      Remove all
                    </button>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="relative aspect-square rounded-2xl overflow-hidden border border-[#D4E2D9] bg-[#EEF4F0] group"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={`Spice photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(photo.id)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[#152B1F]/80 hover:bg-[#152B1F] text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    {photos.length < MAX_SCAN_PHOTOS && (
                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        className="aspect-square rounded-2xl border border-dashed border-[#BFD4C7] bg-[#F6FAF7] hover:bg-[#EAF4EE] text-[#3B5B4A] flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Plus className="w-5 h-5" />
                        <span>Add more</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {stage === 'scanning' && (
            <div className="py-8 px-4 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-[#EAF6EF] border border-[#CFE4D7] text-[#1D4B34] flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>

              <div className="space-y-1.5 max-w-sm">
                <p className="font-display text-lg font-bold text-[#143624]">
                  {scanProgress?.message || 'Scanning your spices & peppers…'}
                </p>
                <p className="text-xs text-[#5B7466]">
                  Identifying spice jars, herbs, blends, and dried chiles across{' '}
                  {photos.length} photo{photos.length === 1 ? '' : 's'}.
                </p>
              </div>

              <div className="w-full max-w-xs h-2 rounded-full bg-[#E5EEE8] overflow-hidden">
                <div
                  className="h-full bg-[#1D4B34] rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(12, scanProgress?.percent ?? 35)}%` }}
                />
              </div>

              {photos.length > 0 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  {photos.slice(0, 5).map((p, i) => (
                    <img
                      key={p.id}
                      src={p.previewUrl}
                      alt={`Scanning photo ${i + 1}`}
                      className="w-12 h-12 rounded-xl object-cover border border-[#D4E2D9] opacity-85"
                    />
                  ))}
                  {photos.length > 5 && (
                    <span className="text-xs font-semibold text-[#5B7466] tabular-nums">
                      +{photos.length - 5}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {stage === 'review' && (
            <>
              {/* Quiet Unboxed Summary & Quick Selection Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[#E7EFEA]">
                <div className="text-xs text-[#4B6858] tabular-nums">
                  <span className="font-semibold text-[#152B1F]">
                    Found {totalDetectedCount}{' '}
                    {totalDetectedCount === 1 ? 'item' : 'items'}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {scanResult?.photoCount ?? photos.length}{' '}
                    {(scanResult?.photoCount ?? photos.length) === 1
                      ? 'photo'
                      : 'photos'}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {scanResult?.method === 'ai_vision'
                      ? 'AI Vision'
                      : 'On-device OCR'}
                  </span>
                </div>

                {totalDetectedCount > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="font-semibold text-[#1D4B34] hover:underline cursor-pointer"
                    >
                      Select all
                    </button>
                    <span className="text-[#9AB1A4]" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={handleSelectNewOnly}
                      className="font-semibold text-[#1D4B34] hover:underline cursor-pointer"
                    >
                      New only
                    </button>
                    <span className="text-[#9AB1A4]" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="font-semibold text-[#5B7466] hover:text-[#152B1F] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {scanResult?.fallbackReason && (
                <p className="text-xs text-[#547061] bg-[#F4F7F3] border border-[#DCE6DF] rounded-xl px-3 py-2">
                  {scanResult.fallbackReason}. You can also type any missed spice
                  or pepper below before saving.
                </p>
              )}

              {totalDetectedCount === 0 ? (
                <div className="rounded-2xl bg-[#F4F7F3] border border-[#DCE6DF] p-5 text-center space-y-2">
                  <p className="text-sm font-bold text-[#152B1F]">
                    No spice or pepper labels were clearly readable
                  </p>
                  <p className="text-xs text-[#5B7466] max-w-md mx-auto leading-relaxed">
                    Try a closer, brighter photo with labels facing the lens, or
                    add any spices and peppers manually below.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Group 1: Peppers & Chiles */}
                  {pepperMatches.length > 0 && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#2F4C3D] flex items-center gap-1.5">
                          <Flame
                            className="w-3.5 h-3.5 text-[#C25423]"
                            aria-hidden="true"
                          />
                          Peppers &amp; Chiles
                        </h3>
                        <span className="text-xs text-[#617A6C] tabular-nums">
                          {
                            pepperMatches.filter((p) => selectedBuiltIn.has(p))
                              .length
                          }
                          /{pepperMatches.length} selected
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {pepperMatches.map((item) => {
                          const checked = selectedBuiltIn.has(item);
                          const alreadyOwned = ownedLowerSet.has(
                            item.toLowerCase(),
                          );
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleBuiltInItem(item)}
                              aria-pressed={checked}
                              className={`min-h-[44px] px-3 py-2 rounded-2xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-[#FDF4F0] border-[#D98E6C] text-[#5B250F]'
                                  : 'bg-[#F8FAF8] border-[#E2EAE4] text-[#5E7668]'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[#C25423] border-[#C25423] text-white'
                                      : 'bg-white border-[#B8CABE]'
                                  }`}
                                >
                                  {checked && (
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  )}
                                </span>
                                <span className="text-sm font-semibold capitalize truncate">
                                  {item}
                                </span>
                              </span>
                              {alreadyOwned && (
                                <span className="text-[11px] text-[#7D665B] shrink-0">
                                  Already in rack
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Group 2: Spices, Herbs & Blends */}
                  {spiceMatches.length > 0 && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#2F4C3D] flex items-center gap-1.5">
                          <HerbIcon
                            className="w-3.5 h-3.5 text-[#1D4B34]"
                            strokeWidth={1.6}
                          />
                          Spices, Herbs &amp; Blends
                        </h3>
                        <span className="text-xs text-[#617A6C] tabular-nums">
                          {
                            spiceMatches.filter((s) => selectedBuiltIn.has(s))
                              .length
                          }
                          /{spiceMatches.length} selected
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {spiceMatches.map((item) => {
                          const checked = selectedBuiltIn.has(item);
                          const alreadyOwned = ownedLowerSet.has(
                            item.toLowerCase(),
                          );
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleBuiltInItem(item)}
                              aria-pressed={checked}
                              className={`min-h-[44px] px-3 py-2 rounded-2xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-[#EAF6EF] border-[#8EC2A2] text-[#153927]'
                                  : 'bg-[#F8FAF8] border-[#E2EAE4] text-[#5E7668]'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                                      : 'bg-white border-[#B8CABE]'
                                  }`}
                                >
                                  {checked && (
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  )}
                                </span>
                                <span className="text-sm font-semibold capitalize truncate">
                                  {item}
                                </span>
                              </span>
                              {alreadyOwned && (
                                <span className="text-[11px] text-[#607A6B] shrink-0">
                                  Already in rack
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Group 3: Custom Spices & Peppers (unlisted items) */}
                  {detectedCustom.length > 0 && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#2F4C3D] flex items-center gap-1.5">
                          <Sparkles
                            className="w-3.5 h-3.5 text-[#1D4B34]"
                            aria-hidden="true"
                          />
                          Custom Spices &amp; Peppers
                        </h3>
                        <span className="text-xs text-[#617A6C] tabular-nums">
                          {selectedCustomNames.size}/{detectedCustom.length}{' '}
                          selected
                        </span>
                      </div>

                      <div className="space-y-2">
                        {detectedCustom.map((item) => {
                          const key = item.name.toLowerCase();
                          const checked = selectedCustomNames.has(key);
                          const alreadyOwned = ownedLowerSet.has(key);
                          return (
                            <div
                              key={key}
                              className={`min-h-[46px] px-3 py-2 rounded-2xl border flex items-center justify-between gap-2 transition-colors ${
                                checked
                                  ? 'bg-[#F3F8F5] border-[#9ECBAE]'
                                  : 'bg-[#F8FAF8] border-[#E2EAE4]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => toggleCustomItem(item.name)}
                                aria-pressed={checked}
                                className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                                      : 'bg-white border-[#B8CABE]'
                                  }`}
                                >
                                  {checked && (
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  )}
                                </span>
                                <span className="text-sm font-semibold text-[#152B1F] capitalize truncate">
                                  {item.name}
                                </span>
                                {alreadyOwned && (
                                  <span className="text-[11px] text-[#607A6B] shrink-0">
                                    Already in rack
                                  </span>
                                )}
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleCustomKind(item.name)}
                                  title="Switch between Spice and Pepper category"
                                  className={`min-h-[32px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                    item.kind === 'pepper'
                                      ? 'bg-[#FDF4F0] border-[#DFAA90] text-[#9A421D]'
                                      : 'bg-white border-[#CFE0D5] text-[#1D4B34]'
                                  }`}
                                >
                                  {item.kind === 'pepper' && (
                                    <Flame
                                      className="w-3 h-3 text-[#C25423]"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {item.kind === 'pepper' ? 'Pepper' : 'Spice'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDetectedCustom((prev) =>
                                      prev.filter(
                                        (c) => c.name.toLowerCase() !== key,
                                      ),
                                    );
                                    setSelectedCustomNames((prev) => {
                                      const next = new Set(prev);
                                      next.delete(key);
                                      return next;
                                    });
                                  }}
                                  aria-label={`Remove ${item.name}`}
                                  className="w-8 h-8 rounded-xl hover:bg-black/5 flex items-center justify-center text-[#6B8275] hover:text-[#152B1F] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* Quick Manual Add for Missed Spices or Peppers */}
              <form
                onSubmit={handleManualAdd}
                className="rounded-2xl bg-[#F4F7F3] border border-[#DCE6DF] p-3.5 space-y-2.5"
              >
                <label
                  htmlFor="scan-manual-spice"
                  className="block text-xs font-bold text-[#2F4C3D]"
                >
                  Missed a jar or pepper? Add it here
                </label>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    id="scan-manual-spice"
                    type="text"
                    value={manualDraft}
                    onChange={(e) => setManualDraft(e.target.value)}
                    placeholder="e.g. hatch chile, adobo seasoning, berbere"
                    autoComplete="off"
                    className="flex-1 min-w-[160px] min-h-[42px] px-3.5 rounded-full bg-white border border-[#CFE0D5] text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
                  />
                  <div
                    role="group"
                    aria-label="Custom item type"
                    className="inline-flex p-0.5 rounded-full bg-[#E5EEE8] border border-[#D4E2D9] shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setManualKind('spice')}
                      className={`min-h-[36px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                        manualKind === 'spice'
                          ? 'bg-[#1D4B34] text-white'
                          : 'text-[#3D594A]'
                      }`}
                    >
                      Spice
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualKind('pepper')}
                      className={`min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        manualKind === 'pepper'
                          ? 'bg-[#C25423] text-white'
                          : 'text-[#3D594A]'
                      }`}
                    >
                      <Flame className="w-3 h-3" aria-hidden="true" />
                      Pepper
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={!manualDraft.trim()}
                    className="min-h-[42px] px-4 rounded-full bg-[#1D4B34] hover:bg-[#163A27] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Pinned Bottom Action Bar */}
        <div className="px-5 py-3.5 border-t border-[#E3ECE6] bg-[#F8FAF8] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {stage === 'capture' && (
            <>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 rounded-full bg-white hover:bg-[#EEF4F0] border border-[#CFE0D5] text-sm font-semibold text-[#355243] cursor-pointer"
                >
                  Cancel
                </button>
                {photos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void runScan(true)}
                    className="text-xs font-semibold text-[#4B6858] hover:text-[#1D4B34] hover:underline cursor-pointer"
                  >
                    Scan on device (OCR)
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={photos.length === 0 || isPreparingPhotos}
                onClick={() => void runScan(false)}
                className="min-h-[44px] px-5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer tabular-nums"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {photos.length === 0
                  ? 'Scan Photos'
                  : `Scan ${photos.length} Photo${photos.length === 1 ? '' : 's'}`}
              </button>
            </>
          )}

          {stage === 'scanning' && (
            <p className="w-full text-center text-xs text-[#5B7466]">
              Your photos are only used for this scan and are never stored on a
              server.
            </p>
          )}

          {stage === 'review' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setStage('capture');
                  setErrorMessage(null);
                  setCanOfferLocalFallback(false);
                }}
                className="min-h-[44px] px-4 rounded-full bg-white hover:bg-[#EEF4F0] border border-[#CFE0D5] text-sm font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Scan More
              </button>

              <button
                type="button"
                disabled={totalSelectedCount === 0}
                onClick={handleConfirmSave}
                className="min-h-[44px] px-5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer tabular-nums"
              >
                <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                {newItemsCount > 0
                  ? `Add ${newItemsCount} New to Rack`
                  : totalSelectedCount > 0
                    ? `Confirm ${totalSelectedCount} in Rack`
                    : 'Select Items to Add'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
