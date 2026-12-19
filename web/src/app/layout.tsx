import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ShieldCheck } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pdf.mpluskj.com"),
  title: "PDF·이미지 스튜디오 — 서버 업로드 없는 100% 무료 PDF 합치기·분할·이미지 압축",
  description:
    "파일을 서버로 전송하지 않고 브라우저에서 즉시 처리하는 무료 PDF 합치기, PDF 분할, 이미지 PDF 변환, 이미지 용량 압축, 여권·증명사진 규격 자르기 도구입니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "PDF·이미지 스튜디오",
  },
  verification: {
    google: "2XiZVIMaTlvqy2yl8ekmTR9_Ja0qOdhzS90-oYXXeqA",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const adsenseId =
    process.env.NEXT_PUBLIC_ADSENSE_ID || "ca-pub-5710532873615835";

  return (
    <html lang="ko" style={{ colorScheme: "only light" }}>
      <head>
        <meta name="color-scheme" content="only light" />
        {adsenseId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseId}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-extrabold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-indigo-600 text-white shadow">
                <FileText className="h-4.5 w-4.5" />
              </span>
              <span className="text-base sm:text-lg tracking-tight">PDF·이미지 스튜디오</span>
            </Link>
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>서버 전송 0% · 개인정보 안전</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">{children}</main>

        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-5xl px-4 space-y-2">
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-medium text-slate-600">
              <a href="https://play.mpluskj.com" className="hover:text-indigo-600">Game Collection</a>
              <a href="https://timer.mpluskj.com" className="hover:text-indigo-600">타이머</a>
              <a href="https://tax.mpluskj.com" className="hover:text-indigo-600">연봉·세금 계산기</a>
              <a href="https://money.mpluskj.com" className="hover:text-indigo-600">금리·대출 계산기</a>
              <a href="https://house.mpluskj.com" className="hover:text-indigo-600">부동산 계산기</a>
              <a href="https://car.mpluskj.com" className="hover:text-indigo-600">자동차 계산기</a>
              <a href="https://jiwon.mpluskj.com" className="hover:text-indigo-600">정부지원금</a>
            </div>
            <p>모든 파일 변환·압축은 사용자의 브라우저 메모리 내에서만 처리되며 외부 서버로 업로드되지 않습니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
