"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  Crop,
  Download,
  FileImage,
  FilePlus2,
  Minimize2,
  Scissors,
  Trash2,
  Upload,
} from "lucide-react";

type ToolTab = "merge" | "split" | "img2pdf" | "compress" | "idphoto";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parsePageRange(input: string, maxPages: number): number[] {
  const pages = new Set<number>();
  for (const part of input.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes("-")) {
      const [s, e] = trimmed.split("-").map((n) => parseInt(n.trim(), 10));
      if (!isNaN(s) && !isNaN(e)) {
        const start = Math.max(1, Math.min(s, e));
        const end = Math.min(maxPages, Math.max(s, e));
        for (let p = start; p <= end; p++) pages.add(p - 1);
      }
    } else {
      const p = parseInt(trimmed, 10);
      if (!isNaN(p) && p >= 1 && p <= maxPages) pages.add(p - 1);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export function PdfImageStudio() {
  const [tab, setTab] = useState<ToolTab>("merge");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  // 1. Merge PDF state
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);

  // 2. Split PDF state
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitPageCount, setSplitPageCount] = useState(0);
  const [splitRange, setSplitRange] = useState("1");

  // 3. Images to PDF state
  const [imgPdfFiles, setImgPdfFiles] = useState<File[]>([]);

  // 4. Image Compress / Convert state
  const [compFile, setCompFile] = useState<File | null>(null);
  const [compQuality, setCompQuality] = useState(0.8);
  const [compFormat, setCompFormat] = useState<"image/webp" | "image/jpeg" | "image/png">("image/webp");
  const [compMaxWidth, setCompMaxWidth] = useState(1920);
  const [compResult, setCompResult] = useState<{ blob: Blob; url: string; width: number; height: number } | null>(null);

  // 5. ID Photo Cropper state
  const [idFile, setIdFile] = useState<File | null>(null);
  const [idPreset, setIdPreset] = useState<"passport" | "half" | "square">("passport");
  const [idPreviewUrl, setIdPreviewUrl] = useState<string | null>(null);

  const handleMerge = async () => {
    if (mergeFiles.length < 2) {
      setStatus("합칠 PDF 파일을 2개 이상 선택해 주세요.");
      return;
    }
    setBusy(true);
    setStatus("PDF 병합 중...");
    try {
      const merged = await PDFDocument.create();
      for (const f of mergeFiles) {
        const bytes = await f.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "merged.pdf");
      setStatus(`완료! 총 ${mergeFiles.length}개 PDF를 하나로 합쳐 다운로드했습니다.`);
    } catch {
      setStatus("오류: 암호화된 PDF이거나 손상된 파일이 포함되어 있습니다.");
    } finally {
      setBusy(false);
    }
  };

  const handleSelectSplitFile = async (file: File | null) => {
    setSplitFile(file);
    setStatus(null);
    if (!file) {
      setSplitPageCount(0);
      return;
    }
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const count = doc.getPageCount();
      setSplitPageCount(count);
      setSplitRange(count > 1 ? `1-${Math.min(2, count)}` : "1");
    } catch {
      setSplitPageCount(0);
      setStatus("PDF를 읽을 수 없습니다 (암호 보호 여부 확인).");
    }
  };

  const handleSplit = async () => {
    if (!splitFile || splitPageCount === 0) return;
    const indices = parsePageRange(splitRange, splitPageCount);
    if (indices.length === 0) {
      setStatus(`올바른 페이지 범위를 입력해 주세요 (예: 1-3, 5 / 최대 ${splitPageCount}p).`);
      return;
    }
    setBusy(true);
    setStatus("페이지 추출 중...");
    try {
      const src = await PDFDocument.load(await splitFile.arrayBuffer());
      const outDoc = await PDFDocument.create();
      const pages = await outDoc.copyPages(src, indices);
      pages.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "extracted.pdf");
      setStatus(`완료! 선택한 ${indices.length}개 페이지를 새 PDF로 저장했습니다.`);
    } catch {
      setStatus("PDF 분할 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const handleImgToPdf = async () => {
    if (imgPdfFiles.length === 0) {
      setStatus("PDF로 변환할 이미지를 1장 이상 선택해 주세요.");
      return;
    }
    setBusy(true);
    setStatus("이미지를 PDF로 변환 중...");
    try {
      const pdf = await PDFDocument.create();
      for (const file of imgPdfFiles) {
        const imgUrl = URL.createObjectURL(file);
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = imgUrl;
        });
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
        }
        URL.revokeObjectURL(imgUrl);
        const jpegBlob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92));
        if (!jpegBlob) continue;
        const embedded = await pdf.embedJpg(await jpegBlob.arrayBuffer());
        const page = pdf.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
      }
      const out = await pdf.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "images.pdf");
      setStatus(`완료! 이미지 ${imgPdfFiles.length}장을 PDF로 변환해 다운로드했습니다.`);
    } catch {
      setStatus("이미지 변환 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const handleCompress = async () => {
    if (!compFile) return;
    setBusy(true);
    setStatus("이미지 최적화 중...");
    try {
      const url = URL.createObjectURL(compFile);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const scale = img.naturalWidth > compMaxWidth ? compMaxWidth / img.naturalWidth : 1;
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        if (compFormat === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
      }
      URL.revokeObjectURL(url);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, compFormat, compQuality));
      if (!blob) throw new Error("Blob failed");
      if (compResult?.url) URL.revokeObjectURL(compResult.url);
      setCompResult({ blob, url: URL.createObjectURL(blob), width: w, height: h });
      const savedPct = Math.round((1 - blob.size / compFile.size) * 100);
      setStatus(
        `완료! ${formatBytes(compFile.size)} → ${formatBytes(blob.size)} (${savedPct >= 0 ? `${savedPct}% 절감` : "변환 완료"})`
      );
    } catch {
      setStatus("이미지 압축 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const handleIdCrop = async () => {
    if (!idFile) return;
    const dims =
      idPreset === "passport"
        ? { w: 413, h: 531, name: "passport_35x45.jpg" }
        : idPreset === "half"
        ? { w: 354, h: 472, name: "id_photo_30x40.jpg" }
        : { w: 600, h: 600, name: "profile_1x1.jpg" };
    setBusy(true);
    try {
      const url = URL.createObjectURL(idFile);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const targetRatio = dims.w / dims.h;
      const srcRatio = img.naturalWidth / img.naturalHeight;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (srcRatio > targetRatio) {
        sw = Math.round(img.naturalHeight * targetRatio);
        sx = Math.round((img.naturalWidth - sw) / 2);
      } else {
        sh = Math.round(img.naturalWidth / targetRatio);
        sy = Math.round((img.naturalHeight - sh) / 3);
      }
      const canvas = document.createElement("canvas");
      canvas.width = dims.w;
      canvas.height = dims.h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, dims.w, dims.h);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dims.w, dims.h);
      }
      URL.revokeObjectURL(url);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.95));
      if (!blob) throw new Error("Crop failed");
      if (idPreviewUrl) URL.revokeObjectURL(idPreviewUrl);
      setIdPreviewUrl(URL.createObjectURL(blob));
      downloadBlob(blob, dims.name);
      setStatus(`완료! ${dims.w}×${dims.h}px 규격으로 자동 크롭 후 다운로드했습니다.`);
    } catch {
      setStatus("증명사진 생성 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const TABS: { id: ToolTab; label: string; icon: typeof FilePlus2 }[] = [
    { id: "merge", label: "PDF 합치기", icon: FilePlus2 },
    { id: "split", label: "PDF 분할", icon: Scissors },
    { id: "img2pdf", label: "이미지→PDF", icon: FileImage },
    { id: "compress", label: "이미지 압축·변환", icon: Minimize2 },
    { id: "idphoto", label: "여권·증명사진", icon: Crop },
  ];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setStatus(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {status && (
        <div className="rounded-xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800 border border-indigo-200">
          {status}
        </div>
      )}

      {tab === "merge" && (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center hover:border-indigo-400 hover:bg-indigo-50/40 transition">
            <Upload className="h-8 w-8 text-indigo-500 mb-2" />
            <span className="text-sm font-bold text-slate-800">합칠 PDF 파일 여러 개 선택 (클릭)</span>
            <span className="text-xs text-slate-500 mt-1">순서는 아래 목록에서 위·아래로 바꿀 수 있습니다</span>
            <input
              type="file"
              accept="application/pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                if (list.length) setMergeFiles((prev) => [...prev, ...list]);
              }}
            />
          </label>
          {mergeFiles.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {mergeFiles.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span className="truncate font-medium text-slate-800">
                    {i + 1}. {f.name} <span className="text-xs text-slate-400">({formatBytes(f.size)})</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() =>
                        setMergeFiles((prev) => {
                          const next = [...prev];
                          [next[i - 1], next[i]] = [next[i], next[i - 1]];
                          return next;
                        })
                      }
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={i === mergeFiles.length - 1}
                      onClick={() =>
                        setMergeFiles((prev) => {
                          const next = [...prev];
                          [next[i + 1], next[i]] = [next[i], next[i + 1]];
                          return next;
                        })
                      }
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            disabled={busy || mergeFiles.length < 2}
            onClick={handleMerge}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            {busy ? "처리 중..." : "PDF 하나로 합쳐서 다운로드"}
          </button>
        </div>
      )}

      {tab === "split" && (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center hover:border-indigo-400 transition">
            <Scissors className="h-8 w-8 text-indigo-500 mb-2" />
            <span className="text-sm font-bold text-slate-800">
              {splitFile ? `${splitFile.name} (총 ${splitPageCount}페이지)` : "분할할 PDF 파일 선택"}
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleSelectSplitFile(e.target.files?.[0] || null)}
            />
          </label>
          {splitPageCount > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-bold text-slate-700">추출할 페이지 범위:</label>
              <input
                type="text"
                value={splitRange}
                onChange={(e) => setSplitRange(e.target.value)}
                placeholder="예: 1-3, 5"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold w-48"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleSplit}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-indigo-700"
              >
                <Download className="h-4 w-4" />
                추출 PDF 다운로드
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "img2pdf" && (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center hover:border-indigo-400 transition">
            <FileImage className="h-8 w-8 text-indigo-500 mb-2" />
            <span className="text-sm font-bold text-slate-800">JPG·PNG·WebP 이미지 여러 장 선택</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                if (list.length) setImgPdfFiles((prev) => [...prev, ...list]);
              }}
            />
          </label>
          {imgPdfFiles.length > 0 && (
            <div className="text-sm text-slate-700 font-medium">
              선택된 이미지: {imgPdfFiles.length}장 ({imgPdfFiles.map((f) => f.name).join(", ")})
            </div>
          )}
          <button
            type="button"
            disabled={busy || imgPdfFiles.length === 0}
            onClick={handleImgToPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            {busy ? "변환 중..." : "이미지를 PDF로 다운로드"}
          </button>
        </div>
      )}

      {tab === "compress" && (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-indigo-400 transition">
            <Minimize2 className="h-8 w-8 text-indigo-500 mb-2" />
            <span className="text-sm font-bold text-slate-800">
              {compFile ? `${compFile.name} (${formatBytes(compFile.size)})` : "압축·변환할 이미지 선택"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                setCompFile(e.target.files?.[0] || null);
                setCompResult(null);
              }}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">출력 포맷</label>
              <select
                value={compFormat}
                onChange={(e) => setCompFormat(e.target.value as "image/webp" | "image/jpeg" | "image/png")}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                <option value="image/webp">WebP (블로그·웹 최적)</option>
                <option value="image/jpeg">JPG (범용 압축)</option>
                <option value="image/png">PNG (무손실)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">품질 ({Math.round(compQuality * 100)}%)</label>
              <input
                type="range"
                min={0.3}
                max={0.95}
                step={0.05}
                value={compQuality}
                onChange={(e) => setCompQuality(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">최대 가로 해상도</label>
              <select
                value={compMaxWidth}
                onChange={(e) => setCompMaxWidth(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                <option value={1200}>1200px (블로그용)</option>
                <option value={1920}>1920px (Full HD)</option>
                <option value={4000}>원본 유지</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy || !compFile}
              onClick={handleCompress}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-40"
            >
              압축·변환 실행
            </button>
            {compResult && (
              <button
                type="button"
                onClick={() => {
                  const ext = compFormat === "image/webp" ? "webp" : compFormat === "image/png" ? "png" : "jpg";
                  downloadBlob(compResult.blob, `optimized.${ext}`);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                결과 다운로드 ({formatBytes(compResult.blob.size)})
              </button>
            )}
          </div>
        </div>
      )}

      {tab === "idphoto" && (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-indigo-400 transition">
            <Crop className="h-8 w-8 text-indigo-500 mb-2" />
            <span className="text-sm font-bold text-slate-800">
              {idFile ? idFile.name : "정면 인물 사진 선택 (자동 중앙 규격 자르기)"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setIdFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "passport", label: "여권사진 (3.5×4.5cm · 413×531px)" },
              { id: "half", label: "반명함·이력서 (3×4cm · 354×472px)" },
              { id: "square", label: "1:1 프로필 (600×600px)" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setIdPreset(p.id as "passport" | "half" | "square")}
                className={`rounded-xl px-4 py-2 text-xs font-bold border transition ${
                  idPreset === p.id
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={busy || !idFile}
              onClick={handleIdCrop}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              규격 자르기 &amp; 다운로드
            </button>
            {idPreviewUrl && (
              <img src={idPreviewUrl} alt="미리보기" className="h-24 rounded-lg border border-slate-300 shadow-sm" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
