import { PdfImageStudio } from "@/components/PdfImageStudio";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-6 py-8 text-white shadow-xl">
        <div className="max-w-2xl space-y-2.5">
          <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-indigo-200">
            100% 무료 · 로그인 불필요 · 워터마크 없음
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            PDF 합치기·분할 &amp; 이미지 압축·증명사진 스튜디오
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            민감한 계약서·신분증·사진을 외부 서버에 올리지 마세요. 브라우저 안에서 즉시 안전하게 변환하고 바로 다운로드할 수 있습니다.
          </p>
        </div>
      </section>

      <PdfImageStudio />

      <section className="grid gap-4 sm:grid-cols-3 text-sm">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900 mb-1.5">개인정보 유출 걱정 제로</h2>
          <p className="text-slate-600 leading-relaxed">
            모든 PDF 병합·분할과 이미지 압축은 내 PC·스마트폰 브라우저 내부에서 직접 연산됩니다.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900 mb-1.5">용량 제한·워터마크 없음</h2>
          <p className="text-slate-600 leading-relaxed">
            횟수 제한이나 강제 회원가입 없이 필요한 만큼 즉시 결과물을 다운로드하세요.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900 mb-1.5">실무·취업 필수 도구 통합</h2>
          <p className="text-slate-600 leading-relaxed">
            이력서 PDF 합치기, 서류 페이지 추출, 블로그용 WebP 압축, 여권·반명함 규격 자르기를 한 곳에서 해결합니다.
          </p>
        </div>
      </section>
    </div>
  );
}
